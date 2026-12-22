// --- the pass in the air ---------------------------------------------------------------

// where a leaper should meet the pass: the point on its remaining path (z <= maxZ) he can actually reach, nearest the usual timing (`look` s from now).
// A ball too high where it passes is taken lower on the way down (he leaps back toward it, or waits for it to drop into his radius).
const LOW_DIVE = { z: 8, near: 2, meet: 7, lunge: 3 };   // a pass reaching the receiver at z sprite units or lower (or landing within near yd of him): he dives back to meet it where it's still `meet` high (at most lunge yd)
// high = a leaping receiver: of the spots he can get to, the highest one he can reach (attack it at its high point, not at his legs)
function ballSpot(w, R, look, top, maxZ = JUMP_REACH, handX = 0, high = false) {
  const at = p => { const A = passAt(ball, p); return { p, t: (p - ball.p) * ball.T, x: A.x, y: A.y, z: A.z }; };
  const def = at(Math.min(1, ball.p + look / ball.T));
  const need = s => Math.hypot(w.x + handX - s.x, w.y - s.y) - R - top * 0.5 * s.t;   // (> 0: he can't get there)
  if (!high && def.z <= maxZ && need(def) <= 0) return def;
  let best = null, bs = Infinity;
  for (let i = 0; i <= 24; i++) {
    const s = at(ball.p + (1 - ball.p) * i / 24);
    if (s.z > maxZ || (s.t < look * 0.8 && s.p < 1)) continue;
    const n = need(s), sc = n > 0 ? 1 + n : high ? -s.z / (1000 * S) + Math.abs(s.t - look) * 0.001 : Math.abs(s.t - look) * 0.01;   // (reachable ones: whichever fits his timing best (high: the highest); none: the least short)
    if (sc < bs) { bs = sc; best = s; }
  }
  return best || def;
}
// the best catch point of a dive for a pass: the EARLIEST point on its remaining path, low enough (maxZ: where his hands reach laid out), that he can get his hands to
// (his running over the s until the ball is there + the lunge the dive really gets there: diveLunge, and his hands' reach on top); none he can reach: the one nearest him
// (ok false). `lunge` is what startDive will be handed. Hands sit ox yd off his body. { x, y, z, t = s until the ball is there, ok }
function pickDiveSpot(d, maxZ = DIVE_PICK.z, lunge = DIVE_LUNGE, ox = 0) {
  let best = null, bd = Infinity;
  const sp = Math.hypot(d.vx || 0, d.vy || 0), gl = diveGlove(d);
  for (let i = 0; i <= 24; i++) {
    const p = ball.p + (1 - ball.p) * i / 24, A = passAt(ball, p), z = A.z;
    if (z > maxZ) continue;
    const x = A.x, y = A.y, t = (p - ball.p) * ball.T, dd = Math.hypot(x - d.x - ox, y - d.y);
    if (dd - sp * t - gl <= diveLunge(d, x - ox, y, lunge, true)) return { x, y, z, t, ok: true };
    if (dd < bd - 0.05 * YD) { bd = dd; best = { x, y, z, t, ok: false }; }
  }
  return best;
}
// a diving grab at a tipped ball: where the loose ball (falling) is low enough to take, at the first moment he can lay out that far
function looseDiveSpot(p) {
  const sp = Math.hypot(p.vx || 0, p.vy || 0), g = ballG();
  for (let t = 0; t <= 0.6; t += 0.05) {
    const x = ball.x + (ball.vx || 0) * t, y = ball.y + (ball.vy || 0) * t, z = ball.z + (ball.vz || 0) * t - g * t * t / 2;
    if (z < 0) break;
    if (z <= LOOSE_HEIGHT * 0.6 && Math.hypot(x - p.x, y - p.y) - sp * t <= DIVE_LUNGE) return { x, y, t };
  }
  return { x: ball.x, y: ball.y, t: 0.25 };
}
// ONE flight model for a thrown pass. p = the share of its hang time T gone (ball.p). Along the ground it slows a little (drag: b.drag = the share of its
// starting speed lost by the end, light, more on a long ball); its height runs from the hand (z0) to the aimed height at the spot
// (zE: chest high; 0 for a ball driven into the turf). b.h = the arc's bulge over the straight hand-to-spot line at mid-flight, set at the release from
// the throw's length (PASS_AIR.h0 + perYd a yard), so a long ball arches clearly higher than a short one; hang time T is separate. Past the spot (p > 1) the same parabola carries on down to the turf at b.pEnd: a ball nobody caught at the spot is still catchable on the way
// down, and lands where it really falls. Writes PASS_AT (x, y, z, vz world units / s): no objects made. Everything that asks where a pass is or will be asks this
const PASS_AT = { x: 0, y: 0, z: 0, vz: 0, gk: 1 };
function passAt(b, p) {
  const c = b.drag || 0, n = 1 - c / 2, g = (p - c * p * p / 2) / n, z0 = b.z0 || 0, ze = b.zE || 0;
  PASS_AT.x = b.fx + (b.tx - b.fx) * g; PASS_AT.y = b.fy + (b.ty - b.fy) * g;
  PASS_AT.z = z0 + (ze - z0) * p + 4 * b.h * p * (1 - p);
  PASS_AT.vz = (ze - z0 + 4 * b.h * (1 - 2 * p)) / (b.T || 1);
  PASS_AT.gk = (1 - c * p) / n;   // (ground speed now / the straight line's average)
  return PASS_AT;
}
const passZ = (b, p) => passAt(b, p).z, passX = (b, p) => passAt(b, p).x, passY = (b, p) => passAt(b, p).y;
// the arc's numbers for a pass leaving now (from z0, hang time T): the arch, the light drag, aimed at chest height (zE)
function passArc(b, grounded) {
  const D = Math.hypot(b.tx - b.fx, b.ty - b.fy);
  b.h = S * Math.min(PASS_AIR.hMax, PASS_AIR.h0 + PASS_AIR.perYd * D / YL) * (b.bullet ? PASS_AIR.bulletK : 1);
  b.zE = grounded ? 0 : PASS_AIR.chest * S;
  b.drag = PASS_AIR.drag * Math.min(1, D / (PASS_AIR.dragYd * YL)) * (1 + PASS_AIR.duckDrag * (b.duck || 0));
  // where it reaches the turf: z0 + (zE - z0) p + 4 h p (1 - p) = 0, its root past the spot
  const H = 4 * b.h, B = H + b.zE - (b.z0 || 0);
  b.pEnd = H > 1e-6 ? Math.min(PASS_AIR.endMax, Math.max(1, (B + Math.sqrt(B * B + 4 * H * (b.z0 || 0))) / (2 * H))) : 1;
}
// where a pass in the air is, from its own numbers only (p, age, the throw's from / to / arc): the host's updateFlight and the online guest's drawing share it
function flightPose(b) {
  const A = passAt(b, b.p);
  b.x = A.x; b.y = A.y; b.z = A.z;
  // a thrown spiral: the nose follows the arc (up on the way out, tipping over and down on the way in)
  // while the ball spins about its long axis
  b.nose = Math.atan2((b.ty - b.fy) * A.gk - A.vz * b.T, (b.tx - b.fx) * A.gk);
  b.spiral = b.age * SPIRAL.rate * (b.bullet ? SPIRAL.bullet : 1) * (1 - PRESSURE_THROW.duckSpin * (b.duck || 0));
  if (b.duck) b.nose += b.duck * (0.5 * Math.sin(b.age * 11) + 0.25 * Math.sin(b.age * 4.3));   // wobbling end over end-ish
}
// a leap taken over the shoulder: the same decision as his catch look (catchLookOf: running away, the ball dropping in ahead of him from behind), made in the
// game step as he goes up, and the ball not yet out in front of him. Never a roll, never decided while drawing
function overJumpOK(p, style) {
  if (p.leapBat || !ball.inAir || state !== 'flight' || ball.fx === undefined || style === 'turn') return false;
  if ((p.catchLook || catchLookOf(p)) !== 'over') return false;
  return (ball.x - p.x) * p.face <= OVER_JUMP.ahead * YD;   // (already out in front of him: a normal reach)
}
// the lowest point of the pass's remaining path he can get his hands to (ballSpot's reach test), Infinity = none: an automatic leap only goes for a ball
// whose lowest reachable point is over his standing catch height
function catchLowZ(w, R, top, handX = 0) {
  let lo = Infinity;
  for (let i = 0; i <= 24; i++) {
    const q = ball.p + (1 - ball.p) * i / 24, A = passAt(ball, q), t = (q - ball.p) * ball.T;
    if (A.z < lo && Math.hypot(w.x + handX - A.x, w.y - A.y) - R - top * 0.5 * t <= 0) lo = A.z;
  }
  return lo;
}
const standReach = w => w.reachZ || CONTEST_LEAP.z * S;   // (his standing catch height: hands up on his feet)
// each DB near the catch commits to the BALL or the MAN (CATCH_COMMIT), in the step, from his angle and closing speed to where the ball meets the
// receiver: once a play, then only ever over to the ball (he leaps / swats / lays out for it). Committed to the ball, he never lays a hit stick (catchHit)
function dbCommitTick(rem) {
  const C = CATCH_COMMIT;
  if (rem > C.at || !tgt) return;
  const M = catchMeet(tgt), mx = M.x, my = M.y;
  for (let i = 0; i < back7.length; i++) {
    const d = back7[i], onBall = d.action === 'jump' || d.action === 'swat' || (d.action === 'dive' && !d.tackling) || (CDEC.b === ball && CDEC.who === d);
    if (d.dbcPid === runPid) { if (onBall) d.dbCommit = 'ball'; continue; }
    const dx = mx - d.x, dy = my - d.y, dl = Math.hypot(dx, dy);
    if (dl > C.range * YD) continue;
    const close = ((d.svx ?? d.vx ?? 0) * dx + (d.svy ?? d.vy ?? 0) * dy) / (dl || 1);
    d.dbcPid = runPid;
    d.dbCommit = !onBall && close > C.close * (d.top || 6 * YD) && dl / Math.max(close, 1) <= rem + C.late ? 'man' : 'ball';
  }
}
// the early catch decision (4.1): everyone on the spot he will be on when the ball arrives (CE_X / CE_Y keep the real spots: no objects made), the receiver's
// likely catch (his called mode, else his catch plan), catchDecide's same rolls; then the winner of a pick / breakup goes to the ball's path (catchWinMove)
const CE_X = new Float64Array(40), CE_Y = new Float64Array(40);
const CE_KIND = { jump: 'jump', jumpOne: 'jumpOne', one: 'one', diveOne: 'diveOne', secure: 'secure', dive: 'autoDive' };
function catchEarly(rem) {
  const D = CDEC; if ((D.pid === runPid && D.b === ball) || rem > CATCH_DECIDE.at || rem <= 0.02 || !tgt || tgt.isPasser || tgt.hasBall || ball.bob) return;
  if (Math.hypot(tgt.x + (tgt.vx || 0) * rem - ball.tx, tgt.y + (tgt.vy || 0) * rem - ball.ty) > catchRadius(tgt) * CATCH_DECIDE.near) return;   // (not getting there: decided when (if) it reaches him)
  const plan = tgt.cpPid === runPid ? tgt.cPlan : null, kind = CE_KIND[tgt.catchMode] || CE_KIND[plan] || 'normal';
  const bv = Math.hypot(ball.tx - ball.fx, ball.ty - ball.fy) / (ball.T || 1), tc = Math.max(0, rem - catchRadius(tgt) * 0.87 / (bv || 1));   // (to the moment it reaches his hands, not where it would land)
  let n = 0; const mv = o => { if (!o || n >= 40) return; CE_X[n] = o.x; CE_Y[n] = o.y; n++; o.x += (o.vx || 0) * tc; o.y += (o.vy || 0) * tc; };
  for (let i = 0; i < back7.length; i++) mv(back7[i]); for (let i = 0; i < dl.length; i++) mv(dl[i]); mv(tgt);
  try {
    catchDecide(kind);
    // (a pick the old catch moment would have refused - the ball past his hands where it meets the receiver, his eyes on the man - is no decision: the
    //  receiver's own check decides it live, as it always did. Breakups keep breakUp's own odds)
    if (CDEC.res === 'pick' && CDEC.who && (Math.hypot(CDEC.who.x - tgt.x, CDEC.who.y - tgt.y) > PICK_HANDS.reach * YD || CDEC.who.eyes === 'receiver' || !facingPlay(CDEC.who))) CDEC.res = '';
    // (a breakup: breakUp's own roll on whether his hand gets there, rolled now on these spots (the ball at the receiver's hands); refused = decided live later)
    else if (CDEC.res === 'pbu' && CDEC.who && !(udCtl(CDEC.who) && CDEC.who.userJump)) { if (Math.random() > TIP_ODDS.placed * (facingReceiver(CDEC.who) ? TIP_ODDS.facing : 1)) CDEC.res = ''; else CDEC.sure = true; }
  }
  finally { n = 0; const bk = o => { if (!o || n >= 40) return; o.x = CE_X[n]; o.y = CE_Y[n]; n++; }; for (let i = 0; i < back7.length; i++) bk(back7[i]); for (let i = 0; i < dl.length; i++) bk(dl[i]); bk(tgt); }
  if (D.who && udCtl(D.who)) { D.res = ''; D.sure = false; }   // (the defender you steer is never an early winner: userPickCheck decides his play live)
  D.pid = runPid; D.b = ball; D.tgt = tgt;
  if (D.who) {   // (his spot: on the ball's path, short of the receiver's reach, never behind where the ball already is)
    const ux = ball.tx - ball.fx, uy = ball.ty - ball.fy, ul = Math.hypot(ux, uy) || 1, back = Math.min(catchRadius(tgt) + CATCH_DECIDE.ahead * YD, (1 - ball.p) * ul);
    D.ax = ball.tx - ux / ul * back; D.ay = ball.ty - uy / ul * back;
  }
}
// defendBall's first look: the defender who wins this throw's early decision runs to his spot on its path, facing the ball, eyes on it (true = moved)
function catchWinMove(d, dt) {
  const D = CDEC; if (D.pid !== runPid || D.b !== ball || D.who !== d || udCtl(d) || (D.res !== 'pick' && D.res !== 'pbu') || !ball.inAir) return false;
  const px = d.x, py = d.y, sp = Math.max(d.top || 0, Math.hypot(d.vx || 0, d.vy || 0));
  moveToward(d, D.ax, D.ay, sp * dt); clampField(d); setVelocity(d, px, py, dt);
  d.eyes = 'ball'; d.face = Math.sign(ball.x - d.x) || d.face;
  return true;
}
// the winner's hand meets the ball first: played there (a refused pick / breakup lets the ball go on, decided again at the receiver)
function catchWin() {
  const D = CDEC; if (D.pid !== runPid || D.b !== ball || D.tgt !== tgt || !D.who || (D.res !== 'pick' && D.res !== 'pbu')) return false;
  if (cdecFar(D)) {   // (his hand is not at the ball yet)
    if (dist(tgt, ball) <= catchRadius(tgt) * 0.87) D.res = '';   // (the receiver got to it first: the decision lapses and his own catch decides it live, never played from a defender a step away)
    return false;
  }
  catchApply(D, '', D.kind);
  return state !== 'flight' || !ball.inAir;
}
// a DB's one decision on a ball he plays. -> true = it happened (picked, tipped, broken up, dropped), false = he missed it
function dbOneHand(d, r, dd) {   // beyond his two-handed reach: one hand stretched out
  if (r < ONE_HAND_DB.pick * rm(d, 'ctc', 'ball') * pickK() && facingPlay(d) && facesBall(d)) { popup(d, 'ONE-HANDED PICK', '#ff6b6b'); intercept(d); return true; }
  if (r < ONE_HAND_DB.tip * standTip(dd) && !facingReceiver(d)) { if (pbuMotion(d, { one: true }) === 'swat' && dbTouch(d, true)) popLoose(d, 'Tipped!', 90 * S, 3 * YD); return true; }
  return false;
}
function dbTwoHands(d, r, dd, gap, top, leap) {   // top = how high his hands are (standing reach, or up in his leap)
  // where his eyes are decides how he plays it: on the ball he's quickest to pick it off; on the
  // receiver he's worse at that unless it's thrown right at him, but better at getting a hand in.
  const eyes = d.eyes;
  const pickMult = (eyes === 'ball' ? PICK_EYES.ball : eyes === 'receiver' ? (dd <= PICK_RANGE ? PICK_EYES.near : PICK_EYES.far) : 1) * (facesBall(d) ? 1 : PICK_BLIND) *
                   (1 + DUCK_PICK * (ball.duck || 0)) * dbSkill(d) * (ball.bullet ? BULLET_PICK : 1);   // a wobbler (the QB got hit) hangs up there for him
  const deflMult = (eyes === 'receiver' ? 1.4 : eyes === 'ball' ? 0.85 : 1) * (1 + DB_SKILL.pbu * (dbSkill(d) - 1));
  if (dd <= PICK_RANGE && ball.z <= top * (leap ? 1 : 0.75) && facingPlay(d)) {
    // thrown right into his chest with no receiver near: he should catch it
    const chest = !leap && dd <= PICK_RANGE * 0.6 && gap > 2 * YD;
    if (r >= Math.min(0.97, (chest ? CHEST_PICK : d.pickTry) * pickMult * covOf(d) * pickK() * TWO_HAND_PICK / zoneAwr(d))) return false;   // (two hands on it: picked more often than tipped; still scaled by his ball skills via pickMult / dbSkill)
    const alone = !catchers().some(c => dist(c, d) < 3.5 * YD);   // nobody near him: he rarely drops it
    if (Math.random() < PICK_DROP * (alone ? PICK_DROP_ALONE : 1) / rm(d, 'ctc', 'ball')) {   // (no difficulty here: once he can catch it, tip vs pick is the same at every level)
      if (!leap) d.action = 'swat', d.act = { t: 0, dur: 0.3 };
      popLoose(d, 'Dropped the pick!', 130 * S, 2 * YD); return true;   // (two hands on it and he lets it go: DROPPED)
    }
    intercept(d); return true;
  }
  if (eyes === 'receiver' || r >= (ball.bullet ? PBU.bullet : PBU.lob) * diffX('pbu', d) * deflMult * covOf(d) * standTip(dd) / zoneAwr(d)) return false;   // (a hand only gets in when his eyes are on the ball, not on the receiver)
  // alone with the ball coming right at him and nobody to contest it: he goes for the pick, not a tip
  if (facingPlay(d) && ball.z <= top * 1.1 && !catchers().some(o => o.team !== d.team && Math.hypot(o.x - ball.tx, o.y - ball.ty) < CATCH_RADIUS * 3 + 2 * YD) && Math.random() < 0.85) { intercept(d); return true; }
  // a defender with a hand on it can also come down with it
  if (!facingReceiver(d) && facingPlay(d) && Math.random() < 0.12 * pickMult) { intercept(d); return true; }
  if (!facingReceiver(d)) { breakUp(d); return true; }
  // back to the ball, eyes on his man: no hand play. Once in a while a badly thrown ball caroms off him (a tip).
  if (gap > 2 * YD && dd <= DEFLECT_RANGE * 0.5 && ball.z >= top * 0.5 && dbTouch(d, false) && Math.random() < 0.3 * standTip(dd)) { popLoose(d, 'Tipped!', 90 * S, 3 * YD); return true; }
  return false;
}
function dbLeap(d, gap) {
  d.rolled = true;
  const rk = reachK(d), dd = dist(d, ball) / rk, r = Math.random();
  return d.act.play === 2 && dd > DEFLECT_RANGE ? dbOneHand(d, r, dd) : dbTwoHands(d, r, dd, gap, (d.z || 0) + d.reachZ * rk, true);
}
function updateFlight(dt) {
  if (ball.bob) return bobTick(dt);   // (a bobble in his hands: 04)
  const bx0 = ball.x, by0 = ball.y;   // (where it was last frame: the body check sweeps the whole step, so a fast ball can't skip over a defender)
  ball.age += dt;
  ball.p = Math.min(ball.p + dt / ball.T, ball.pEnd || 1);   // (on past the spot to the turf: passArc's pEnd)
  flightPose(ball);
  const remaining = (1 - ball.p) * ball.T;
  // as it comes down, whichever receiver is clearly closest to the spot becomes the one catching it
  if (remaining < 0.35) {
    const spot = { x: ball.tx, y: ball.ty }, mine = dist(tgt, spot);
    // (only a man the ball really comes down on: a miss is never turned into a clean throw to someone a few yards away)
    const alt = catchers().filter(r => r !== tgt && !r.action && !r.isPasser && dist(r, spot) < mine - YD && dist(r, spot) < MISS_AVOID.handoff * YD).sort((a, b) => dist(a, spot) - dist(b, spot))[0];
    if (alt) { tgt.reach = false; tgt = alt; }
  }
  const gap = dist(tgt, ball);
  userPickCheck(dt);   // (your leap for it)
  if (state !== 'flight') return;
  flagFlight(remaining);   // (interference both ways, a late hit on the QB)
  if (ud && ud.userJump && ud.userJump.won && !ud.userJump.done) return;   // (your won pick is on its way into his hands: nobody else plays the ball meanwhile)
  dbGoPick(remaining);   // (a ball the target won't get to: its cover man goes for it, 05)
  catchEarly(remaining);
  dbCommitTick(remaining);
  if (catchWin()) return;

  // linemen at the line can get a paw on a low, flat throw: mostly bullets, rarely a lob,
  // and much less often while still tied up with a blocker. Once in a while it's tipped and caught.
  // (a deep lob is over everybody's hands: no chance at all)
  const deepLob = !ball.bullet && Math.hypot(ball.tx - ball.fx, ball.ty - ball.fy) > DL_LEAP.deep * YL;
  for (const d of dl) {
    // a lineman with the ball coming past him gets both hands up to tip it (stood up, not blocking-on-the-ground)
    d.tipArms = !deepLob && !d.action && !d.engaged && ball.p < 0.5 && dist(d, ball) < DL_LEAP.armsRange * YD;
    d.tipK = d.tipArms ? Math.min(1, (d.tipK || 0) + TIP_ARMS.raise * 1.5 * dt) : 0;
    const leap = d.leapBat && d.action === 'jump';
    if (deepLob || d.batRolled || (d.action && !leap) || (!ball.bullet && !leap) || ball.p > 0.4 || dist(d, ball) > 1.4 * YD || !dbTouch(d, false, HAND.reach * (ball.bullet ? 1.15 : DL_LEAP.lobReach))) continue;   // (a lob is only tipped by a lineman who leaps and gets a hand to it, never standing; a bullet standing: only a low ball; a leap lifts his reach)
    d.batRolled = true;
    const odds = (SIDE.ctl.off === 'cpu' && !udCtl(d) ? DL_LEAP.userDef : 1) * (leap ? (ball.bullet ? DL_LEAP.batBullet : DL_LEAP.batLob) : (ball.bullet ? DL_LEAP.standBullet : DL_LEAP.standLob) * (d.engagedAtThrow ? 0.3 : 1))
               * Math.max(0.3, 1 + BODY.bat * (hz(d) - hz(qb))) * abilBatK(d);   // a tall QB's release point is over the hands (abilities: Batted Ball, Wall Swatter; Arm Cannon bullets can't be tipped)
    if (Math.random() < odds) {
      xfEvent(d.src, 'bat');
      if (facingPlay(d) && Math.random() < DL_PICK.base * (ball.bullet ? DL_PICK.bulletK : 1)) {
        if (ball.bullet && Math.random() < DL_PICK.tipShare) { if (pbuMotion(d) === 'swat' && dbTouch(d, false)) { popLoose(d, 'Tipped!', 100 * S, 3.5 * YD); knockAway(d); } return; }   // (a bullet he'd have caught is tipped instead)
        return intercept(d);
      }
      return breakUp(d);
    }
  }

  // diving pick: a defender reading the ball lays out for one just beyond his reach
  for (const d of [...back7, ...dl]) if (d.diveTip) {   // a diving tip: it lands only if his fingertips actually get to the ball
    if (d.action !== 'dive') d.diveTip = false;
    else {
      const hx = d.x + Math.cos(d.act.angle) * 30 * S, hy = d.y + Math.sin(d.act.angle) * 30 * S;
      if (Math.hypot(hx - ball.x, hy - ball.y) <= HAND.fingertip && ball.z <= 40 * S) { d.diveTip = false; applyTip(d); return; }
      if (d.act.t >= d.act.dur) d.diveTip = false;
    }
  }
  for (const d of back7) {
    if (d.action === 'dive' && d.divePick) {
      const hx = d.x + Math.cos(d.act.angle) * 30 * S, hy = d.y + Math.sin(d.act.angle) * 30 * S;   // his fingertips
      if (Math.hypot(hx - ball.x, hy - ball.y) <= DIVE_PICK.hands * YD && ball.z <= DIVE_PICK.z) {
        d.divePick = false;
        if (Math.random() < DIVE_PICK.catch * rm(d, 'ctc', 'ball') * pickK()) { const res = intercept(d, true); if (d.hasBall) popup(d, 'DIVING PICK', '#ff6b6b'); return res; }
        if (Math.random() < BAT_SPIKE.fingertip) return batDown(d);
        return popLoose(d, 'Got a fingertip on it!', 60 * S, 2 * YD);
      }
      if (d.act.t >= d.act.dur) d.divePick = false;
      continue;
    }
    if (d.rolled || d.action || d.diveRolled || ball.p < DIVE_PICK.late || d.eyes === 'receiver' || !facingPlay(d) || guardsOther(d)) continue;
    // where the pass comes closest to him low enough to dive at, and when: he waits on his feet until it is a dive's flight away (DIVE_PICK.lead), then lays
    // out timed to it (startDive's arrive), never early at a spot the ball is still well short of
    const sp = pickDiveSpot(d);
    if (!sp) continue;
    const ds = Math.hypot(sp.x - d.x, sp.y - d.y);
    if (ds <= PICK_RANGE || ds > DIVE_PICK.range * YD || ds > Math.hypot(tgt.x - sp.x, tgt.y - sp.y) || sp.t > DIVE_PICK.lead) continue;
    d.diveRolled = true;
    if (Math.random() >= DIVE_PICK.chance * (1 + DB_SKILL.dive * (dbSkill(d) - 1))) continue;
    const aim = diveAim(d, sp.x, sp.y);
    startDive(d, aim.x, aim.y, DIVE_PICK.dur, DIVE_PICK.range * YD, Math.max(0.12, sp.t));
    d.divePick = true;
  }

  const eyesOnBall = d => d.eyes === 'ball' || watchingBall(d);
  for (const d of [...back7].sort((a, b) => dist(a, ball) - dist(b, ball))) {
    if (d.rolled || d.action || ball.p <= 0.25 || pushedOff(d) || (CDEC.pid === runPid && CDEC.b === ball && CDEC.who === d && CDEC.res)) continue;   // shoved off: he can only punch at the catch (this throw's decided winner plays it by his decision: catchWin)
    const rk = reachK(d), dd = dist(d, ball) / rk;   // a taller DB's reach (and catch radius) is bigger
    if (dd <= DEFLECT_RANGE * ONE_HAND_DB.reach && ball.z <= d.reachZ * rk && dd <= gap + PBU.slack) {
      if (dd <= PICK_RANGE || dd > d.prevD || ball.p >= 1) {
        d.rolled = true;
        const r = Math.random(), eyes = d.eyes;
        // a leap is decided later, once, when the ball reaches his hands up there (dbLeap), never at takeoff against his standing reach
        const leapFor = (sp, play) => {
          d.action = 'jump'; d.act = { t: 0, dur: JUMP_TIME, h: Math.max(14 * S, Math.min(JUMP_REACH, Math.min(ball.z, sp.z)) - 16 * S), play };
          const gx = sp.x - d.x, gy = sp.y - d.y, gd = Math.hypot(gx, gy);
          if (gd > 0.25 * YD) { const v = Math.min(gd / (JUMP_TIME * 0.55), 1.1 * (d.top || 8 * YD)); d.vx = gx / gd * v; d.vy = gy / gd * v; d.face = Math.sign(sp.x - d.x) || d.face; }   // (turned to the ball for the leap)
          else { d.vx = d.svx; d.vy = d.svy; }
          d.rolled = false; d.prevD = dd;
        };
        // beyond his two-handed reach he can only stretch one hand out: now and then a fingertip, very rarely a pick
        if (dd > DEFLECT_RANGE) {
          if (!udCtl(d) && !d.action && ball.z > STAND_CATCH * DB_LEAP.low && Math.random() < DB_LEAP.one * (eyesOnBall(d) ? 1.25 : 1)) {   // (a CPU DB stretching for it often jumps for the fingertip / one-hander)
            leapFor(ballSpot(d, PICK_RANGE * rk, JUMP_TIME / 2, Math.max(Math.hypot(d.svx, d.svy), d.top || 0)), 2);
            continue;
          }
          if (dbOneHand(d, r, dd)) return;
          d.prevD = dd;
          continue;
        }
        if ((eyes === 'receiver' || (!udCtl(d) && Math.random() < (eyes === 'ball' || watchingBall(d) ? DB_LEAP.eyesBall : DB_LEAP.ball))) && dd <= PICK_RANGE * 1.2 && !guardsOther(d)) {   // (CPU DBs with eyes on the ball also go up for it more often: DB_LEAP.ball)
          const lands = Math.hypot(d.x - ball.tx, d.y - ball.ty) <= PICK_RANGE * rk * 0.9;   // coming down inside his radius: wait for it
          const sp = ballSpot(d, PICK_RANGE * rk, JUMP_TIME / 2, Math.max(Math.hypot(d.svx, d.svy), d.top || 0));   // (he goes up toward where he can take it, lower on its way down if it's too high)
          if (!lands && ball.z > Math.max(d.reachZ * 0.5, STAND_CATCH) * DB_LEAP.low && sp.z > Math.max(d.reachZ * 0.8, STAND_CATCH) * rk * DB_LEAP.low) {   // (no leap for a ball he can reach standing, or one that's under his hands by the time he's up there)
            leapFor(sp, 1);
            continue;
          } else if (dd > PICK_RANGE * 0.87) { const sp = pickDiveSpot(d); if (sp && sp.t < DIVE_PICK.lead * 1.5) { const aim = diveAim(d, sp.x, sp.y); startDive(d, aim.x, aim.y, DB_DIVE.dur, DIVE_LUNGE, Math.max(0.12, sp.t)); } else startDive(d, ball.x, ball.y, DB_DIVE.dur, DIVE_LUNGE); }   // (timed to where the ball will be)
        }
        if (dbTwoHands(d, r, dd, gap, d.reachZ, false)) return;
      }
      d.prevD = dd;
    } else d.prevD = Infinity;
  }

  // a leaping DB's play: once, when the ball reaches his hands up there
  for (const d of back7) {
    if (d.action !== 'jump' || !d.act.play || d.rolled || d.act.t < d.act.dur * 0.25) continue;
    const rk = reachK(d), dd = dist(d, ball) / rk;
    if (dd > DEFLECT_RANGE * ONE_HAND_DB.reach || ball.z > (d.z || 0) + d.reachZ * rk) { d.prevD = Infinity; continue; }
    if (dd <= PICK_RANGE || dd > d.prevD || ball.p >= 1) { if (dbLeap(d, gap)) return; }
    d.prevD = dd;
  }

  // the ball can't pass through a body: a defender (other than the target) it flies into, standing or in the air, knocks it away
  if (ball.p > 0.1 && ball.p < 1) for (const d of [...back7, ...dl]) {
    if (d === tgt || d.action === 'down' || (d.z || 0) > ball.z + 6 * S) continue;
    const sx = ball.x - bx0, sy = ball.y - by0, sl = sx * sx + sy * sy, u = sl > 1e-6 ? Math.max(0, Math.min(1, ((d.x - bx0) * sx + (d.y - by0) * sy) / sl)) : 1;
    if (Math.hypot(d.x - (bx0 + sx * u), d.y - (by0 + sy * u)) <= BODY_HIT.r * YD && ball.z <= (d.z || 0) + BODY_HIT.h * S) {
      // a man playing this ball takes it in his hands first: his one pick / PBU decision, if it isn't made yet. The tip is for a man not playing it, or a miss
      if (d === ud && ud.userJump && !ud.userJump.done && ud.action === 'jump') { d.act.t = Math.max(d.act.t, d.act.dur * 0.35); userPickCheck(); if (state !== 'flight' || ud.userJump.won) return; }
      else if (!d.rolled && back7.includes(d) && (d.action === 'jump' ? d.act.play : !d.action && d.eyes !== 'receiver' && facingPlay(d))) { if (d.action === 'jump' ? dbLeap(d, gap) : (d.rolled = true, dbTwoHands(d, Math.random(), dist(d, ball) / reachK(d), gap, d.reachZ, false))) return; }
      return applyTip(d);
    }
  }
  // a trailing defender's leap: at the top of it he may get a hand on the ball
  for (const d of back7) {
    if (!d.swatJump || d.action !== 'jump' || d.act.checked || d.act.t < d.act.dur / 2 || facingReceiver(d)) continue;
    d.act.checked = true;
    if (dbTouch(d, false, HAND.reach * 1.15) && ball.z <= JUMP_REACH + 10 * S && Math.random() < 0.5) return breakUp(d);
  }

  // a trailing DB (behind his man, eyes on him) with the ball arriving at the receiver's hands: a good one stabs a single hand in between
  // the ball and the hands for a one-handed tip, if it gets to the ball
  for (const d of back7) {
    if (d.action || d.trailRolled || d.eyes === 'receiver' || ball.p < 0.55 || ball.p >= 1 || tgt.x - d.x < TRAIL_TIP.behind || dist(d, tgt) > TRAIL_TIP.range) continue;
    if (dist(ball, tgt) > TRAIL_TIP.ball || pushedOff(d)) continue;
    d.trailRolled = true;
    if (Math.random() >= TRAIL_TIP.chance * Math.min(1.6, dbSkill(d) * covOf(d))) continue;
    if (!dbTouch(d, true, HAND.trail)) continue;
    d.face = Math.sign(ball.x - d.x) || d.face;
    d.action = 'swat'; d.act = { t: 0, dur: 0.4, one: true, tip: true, trail: true, tipSt: 'rake' };   // (over the shoulder from behind)
    applyTip(d);
    return;
  }

  // hand-fighting a DB on his ball-side arm as it arrives (and no catch called): that arm's tied up; the catch plan is made again with it
  // (one hand standing or leaping if he goes for it, else he fights it in with what he has: HANDFIGHT.catch either way)
  if (tgt.catchMode == null && !tgt.action && !tgt.fightOne && ball.p > 0.6 && back7.some(d => d.fightOn === tgt && d.engaged && (d.x - tgt.x) * (ball.tx - tgt.x) + (d.y - tgt.y) * (ball.ty - tgt.y) > 0)) {
    tgt.fightOne = true; if (tgt.cpPid === runPid) tgt.cPlan = null;
  }
  // catch modes: null (auto), 'jump' (W), 'secure' (S), 'one' (A/D), 'jumpOne' (W + A/D), 'diveOne' (S + A/D).
  // One-handers reach out toward w.hand (bestHand: +1 = the ball is downfield of him, -1 = upfield; world x, whichever of A / D was pressed): more radius, more drops.
  const w = tgt, mode = w.catchMode, R = catchRadius(w) * (ball.bullet ? 0.9 : 1) * (tut || tutCatch() ? TUT_CATCH.radius : 1);   // bullets: a bit less margin (the tutorial's catches are forgiving)
  const oneHand = mode === 'one' || mode === 'jumpOne' || mode === 'diveOne';
  const jumpMode = mode === 'jump' || mode === 'jumpOne';
  const diveMode = mode === 'secure' || mode === 'diveOne';
  const handX = oneHand ? (w.hand || 1) * (ONE_HAND_REACH + ONE_STRETCH.reach) : 0;   // (contorted out for it: ONE_STRETCH)
  const reachGap = () => { const h = w.action === 'dive' && w.act ? diveHands(w, diveGlove(w)) : w; return Math.hypot(h.x + handX - ball.x, h.y - ball.y); };   // (a diver catches with his hands)
  // up in the air a ball is catchable only inside the body's band: from his knees (reaching down for a low one) to his highest reach (k = the timing bonus)
  const inBand = k => ball.z >= (w.z || 0) + CATCH_BAND.knee * S && ball.z <= (w.z || 0) + JUMP_REACH * k;
  if (!w.action) {
    const cpuStride = mode === null && cpuRun(w) && !back7.some(d => !d.action && dist(d, w) <= CPU_JUMP.contest * 0.7);   // (the computer's man, nobody on him: a catch in stride, hands up over the shoulder)
    // no catch called: the catch plan (one decision a throw, catchPlanTick); a called catch is never overridden
    if (mode === null && !w.runCatch && ball.age > WR_READ && ball.p > 0.2 && remaining <= CATCH_PLAN.at) catchPlanTick(w, R, remaining, cpuStride);
    const plan = mode === null && !w.runCatch && w.cpPid === runPid ? w.cPlan : null;   // (this play's plan only)
    const mine = pcrAutoCatch(w), zS = w.toe === 'drag' ? TOE_REACH.drag : cpuStride || mine ? CPU_STRIDE.z : STAND_CATCH;   // (a Career receiver catches a chest / head high ball on him like the computer's men do)
    if (!jumpMode && mode !== 'diveOne' && (mode !== 'secure' || w.toe) && ball.p > 0.2 && ball.z <= zS * (oneHand ? 1.4 : 1) && ball.z >= CATCH_LOW * S && reachGap() <= R * (oneHand ? 1.1 : 0.87) &&
        !(plan === 'one' && w.fightOne)) {
      return tryCatch(oneHand ? 'ONE-HANDED CATCH!' : 'CAUGHT!', oneHand ? 'one' : 'normal');
    }
    // the plan's standing one-hander: only once two hands can't (out of their reach, or the arm the fight ties up)
    if (plan === 'one' && ball.p > 0.5 && remaining < 0.3 && ball.z <= zS * 1.4 && ball.z >= CATCH_LOW * S && Math.hypot(w.x + bestHand() * (ONE_HAND_REACH + ONE_STRETCH.reach) - ball.x, w.y - ball.y) <= R * 1.1) {
      w.catchMode = 'one'; w.hand = bestHand();
      return tryCatch('ONE-HANDED CATCH!', 'one');
    }

    const look = JUMP_TIME / 2;
    // (he only leaps when YOU press W. A computer-run receiver (cpuRun: the CPU's, a Career teammate) and your own Career receiver (pcrAutoCatch) go up for it themselves)
    if (!w.jumped && remaining > 0.05 && ((mode === null && !w.runCatch && (cpuRun(w) || mine)) || jumpMode)) {
      // (a ball too high where it passes is taken lower on the way down: he turns back to it and meets it inside his radius)
      const spot = ballSpot(w, R * (jumpMode ? (oneHand ? 1.6 : 1.4) : 1), look, Math.max(Math.hypot(w.vx, w.vy), w.topBase || WR_TOP), JUMP_REACH, handX, jumpMode);   // (W pressed: the highest point he can reach; automatic: the ball's height where it gets to him, so he only leaps for a ball that really is high or a fight)
      const bx = spot.x, by = spot.y, bz = spot.z, tSpot = spot.t;
      // the computer's receiver: when the plan says leap, it also gets him a ball just outside his normal radius, or one he has to fight a defender for
      // (a one-handed leap reaches one arm further)
      const cpuJump = mode === null && !w.runCatch && cpuRun(w);
      const goUp = cpuJump && (plan === 'jump' || plan === 'jumpOne');
      const close = Math.hypot(w.x + handX + w.vx * Math.min(tSpot, 2 * look) - bx, w.y + w.vy * Math.min(tSpot, 2 * look) - by) <= (jumpMode ? R * (oneHand ? 1.6 : 1.4) : goUp ? R * CPU_JUMP.reach + (plan === 'jumpOne' ? ONE_HAND_REACH : 0) : R);
      // (a W pressed early is held until the ball is a leap away from its high point: he peaks with it, not long before it comes down at his legs)
      if ((close && bz <= JUMP_REACH && tSpot <= look + (jumpMode ? 0.12 : 0.06) && (jumpMode || catchLowZ(w, R, Math.max(Math.hypot(w.vx, w.vy), w.topBase || WR_TOP), handX) > standReach(w))) || (jumpMode && remaining <= look)) {   // (a contested ball at his chest or lower is caught on his feet: a leap only for one over his standing reach)   // (W called: he always goes up, whatever the ball's height)   // (an automatic leap waits until the ball is a leap away from the spot he'll take it at)
        // ball leading him: launch forward and reach out; ball short/at him: turn back to it and go straight up
        const spd = Math.hypot(w.vx, w.vy) || 1;
        const ahead = ((ball.tx - w.x) * w.vx + (ball.ty - w.y) * w.vy) / spd;
        const style = ahead > 0.8 * YD ? 'lead' : 'turn';
        w.action = 'jump';
        if (goUp && plan === 'jumpOne') { w.catchMode = 'jumpOne'; w.hand = bestHand(); }   // (the plan's leaping one-hander: read as one from the next frame)
        const agiK = Math.max(0.75, Math.min(1.3, rm(w, 'agi', 0.3)));   // (change of direction: a quicker man gets off the ground faster and turns toward the ball sooner)
        w.act = { t: 0, dur: JUMP_TIME * JUMP_SLOW / agiK, h: Math.max((jumpMode ? 14 : CONTEST_LEAP.minH) * S, bz - 20 * S) * (style === 'turn' ? 1.15 : 0.95), checked: false, style, catchP: spot.p, over: overJumpOK(w, style) };   // (catchP: where on its path he's taking it; the grab is checked when it gets there)
        if (style === 'turn') w.face = Math.sign(ball.fx - w.x) || -1;
        {  // he goes up toward the ball (to where it'll be at the top of his leap), not straight up on the spot
          const gx = bx - handX - w.x, gy = by - w.y, gd = Math.hypot(gx, gy);
          // over his head and behind him, no high-pointing it: he goes back after it, face up, and comes down on his back
          w.act.back = style === 'turn' && gd > JUMP_GO.backYd * YD && gx * w.face < 0;
          if (gd > 0.25 * YD) {   // (his velocity swings to where he meets the ball, a quicker man all the way)
            const sp = Math.min(gd / Math.max(JUMP_GO.minT, Math.min(tSpot, JUMP_TIME * 0.55)), Math.max(JUMP_GO.top * (w.topBase || WR_TOP), Math.hypot(w.vx, w.vy))), tk = Math.min(1, JUMP_GO.turn * agiK);
            w.vx += (gx / gd * sp - w.vx) * tk; w.vy += (gy / gd * sp - w.vy) * tk;
          }
          else { w.vx *= 0.4; w.vy *= 0.4; }
        }
        w.jumped = true;
        // a defender right on him goes up too: a jump ball
        const rival = back7.filter(d => !d.action && !pushedOff(d) && dist(d, w) <= 1.5 * YD).sort((a, b) => dist(a, w) - dist(b, w))[0];
        if (rival) {
          rival.action = 'jump';
          rival.act = { t: 0, dur: JUMP_TIME, h: w.act.h * (0.85 + Math.random() * 0.2) };
          {  // he goes up toward the ball too (and faces it), not on whatever line he was already running when it's behind him
            const rx = bx - rival.x, ry = by - rival.y, rd = Math.hypot(rx, ry);
            if (rd > 0.25 * YD) { const v = Math.min(rd / (JUMP_TIME * 0.55), 1.1 * (rival.top || 8 * YD)); rival.vx = rx / rd * v; rival.vy = ry / rd * v; }
            else { rival.vx = rival.svx; rival.vy = rival.svy; }
            rival.face = Math.sign(ball.fx - rival.x) || rival.face;
          }
          w.act.rival = rival;
        }
      }
    }

    // S: lay out only if he has to (extra reach); S + A/D always lays out one-handed; auto dives when needed
    if (!w.action && remaining <= DIVE_PACE.window && remaining > 0.05 && ball.age > WR_READ && (mode === null || diveMode)) {
      const d = Math.hypot(ball.tx - w.x, ball.ty - w.y);
      const atK = 1 + DIVE_PACE.attempt * Math.min(1, Math.hypot(w.vx, w.vy) / DIVE_FEEL.fullSpeed);   // (flying along, he can lay out from further)
      // only if he can't get there on his feet: flat out (still accelerating) he'd come up short of his catch radius
      const vEnd = Math.min(effTop(w, w.topBase || WR_TOP), w.speed + WR_ACCEL * remaining);
      const needed = d - (w.speed + vEnd) / 2 * remaining > R * DIVE_NEED && !(Math.hypot(w.vx || 0, w.vy || 0) < 2.5 * YD && btInPath(w, R * 0.8, STAND_CATCH));   // (waiting where he came back to meet it: it's coming through his hands, no lay-out for the landing spot)
      const toeStay = w.toe && !needed;   // (S / W at the sideline: he stays on his feet for the toe drag / tap unless he'd never get there)
      if (!toeStay && (diveMode && SIDE.ctl.off !== 'cpu' ? true : mode === 'diveOne' ? d <= DIVE_ATTEMPT * 1.4 * atK : mode === 'secure' ? d <= DIVE_ATTEMPT * 1.3 * atK : needed && d <= DIVE_ATTEMPT * atK * (plan === 'diveOne' ? 1.4 : 1))) {   // (the plan's fingertip dive reaches further)   // (S always lays out, even for a ball that's right on him)
        // (a ball coming in at his feet: he lays out the way it is travelling, onto it, not in whatever direction a tiny gap points)
        let dx = ball.tx - handX, dy = ball.ty, lunge = DIVE_LUNGE * (diveMode ? 1.35 : 1), diveT = remaining, lowDive = null;
        // a ball that reaches him at his feet or lower (low / short): he dives back AT it, to meet it while it's still off the turf, never upfield past it
        const at = p => { const A = passAt(ball, p); return { x: A.x, y: A.y, z: A.z }; };
        let pc = 1, bd = Infinity;
        for (let i = 0; i <= 20; i++) { const p = ball.p + (1 - ball.p) * i / 20, s = at(p), g = Math.hypot(s.x - w.x - handX, s.y - w.y); if (g < bd) { bd = g; pc = p; } }
        const feel = diveFeel(w), sp = pickDiveSpot(w, STAND_CATCH, Math.max(lunge, DIVE_ATTEMPT * 1.4 * atK) / feel, handX);
        if (at(pc).z <= LOW_DIVE.z * S || d <= LOW_DIVE.near * YD) {   // (low at him, or coming down right by him)
          let pm = pc;
          for (let p = pc; p > ball.p; p -= 0.01) if (at(p).z >= LOW_DIVE.meet * S) { pm = p; break; }
          const m = at(pm); dx = m.x - handX; dy = m.y; lowDive = Math.min(Math.hypot(dx - w.x, dy - w.y), LOW_DIVE.lunge * YD);   // (lands on the ball, not a yard past it)
          diveT = Math.max(0.15, Math.min(remaining, (pm - ball.p) * ball.T));   // (hands there when the ball is)
        } else if (sp) { dx = sp.x - handX; dy = sp.y; diveT = Math.max(0.15, Math.min(remaining, sp.t));   // (the best catch point on the ball's path he can reach first, hands there as the ball is)
        } else if (d < 1.5 * YD) { const fl = Math.hypot(ball.tx - ball.fx, ball.ty - ball.fy) || 1; dx += (ball.tx - ball.fx) / fl * 1.2 * YD; dy += (ball.ty - ball.fy) / fl * 1.2 * YD; lunge = Math.max(lunge, 1.2 * YD); }
        if (plan === 'diveOne') { w.catchMode = 'diveOne'; w.hand = bestHand(); }   // (past his two-hand dive reach: he stretches it out one-handed)
        // (he lays out toward where the ball comes down, whichever way that is - sideways, back toward the line, across the middle - his HANDS covering the
        //  whole gap to it: the body aims short of the spot by the hands' reach (diveAim). startDive shortens a lunge for a slow start, so it is scaled up the same way userLunge does)
        const aim = diveAim(w, dx, dy); dx = aim.x; dy = aim.y;
        if (lowDive != null) lowDive = Math.min(Math.hypot(dx - w.x, dy - w.y), LOW_DIVE.lunge * YD);
        const doomed = mode === null && lowDive == null && sp && !sp.ok;   // (the ball is past what a dive covers: he runs on for it, no doomed lay-out)
        const gapTo = Math.hypot(dx - w.x, dy - w.y);
        if (!doomed) startDive(w, dx, dy, diveT, (lowDive != null ? Math.max(0.5 * YD, lowDive) : Math.max(lunge, Math.min(gapTo, DIVE_ATTEMPT * 1.4 * atK))) / feel, diveT);   // (hands there as the ball is)
        if (!doomed && (plan === 'dive' || plan === 'diveOne') && w.act && toSideline(w) < TOE_DIVE.near * YD) w.act.toeDive = true;   // (the plan's dive by the sideline: a diving toe tap if his feet are still in at the catch)
      }
    }
  }

  if (w.action === 'jump' && !w.act.checked && w.act.t >= w.act.dur / 2 && (w.act.catchP == null || ball.p >= w.act.catchP - 0.01 || w.act.t >= w.act.dur * 0.8)) {
    w.act.checked = true;
    // timing: 1 when he called the jump right as the ball was JUMP_TIME/2 out (peaking as it arrives), 0 if way off
    w.jumpQ = jumpMode && w.jumpPress != null ? Math.max(0, 1 - Math.abs(w.jumpPress - JUMP_TIME / 2 - JUMP_TIMING.lead) / (JUMP_TIMING.window * (tut ? TUT_CATCH.timing : 1))) : 0;
    // a well-timed leap gets up higher and reaches further for it
    if (reachGap() <= R * (oneHand ? 1.25 : 1) * (1 + JUMP_TIMING.reach * w.jumpQ) && inBand(1 + JUMP_TIMING.reach * w.jumpQ)) {
      const rival = w.act.rival;
      if (rival && dist(rival, ball) <= 1.8 * YD) {
        // (they meet at the ball: his leap's run-up, aimed to get him there by the top, is spent on the contact)
        rival.vx *= JUMP_BALL.carry; rival.vy *= JUMP_BALL.carry;
        const r = Math.random();
        const jc = Math.min(0.9, contEase(JUMP_BALL.catch) * pcrPerkK(w, 'wrJump') * (w.jumpMult || 1) * (1 + JUMP_TIMING.contest * w.jumpQ) * styleX('jump'));   // tall wideouts (and good timing) win more of them
        if (r < jc || tutCatch()) {
          // now and then the DB gets both hands on it first and the receiver rips it right out of them (a Moss)
          if (!oneHand && Math.random() < Math.min(MOSS_RIP.max, MOSS_RIP.chance * rm(w, 'ctc', 'catch') * rm(w, 'str', 0.5))) w.ripNext = rival;
          return catchBall('Won the jump ball!');
        }
        if (r < jc + JUMP_BALL.pick / contK() * (1 - JUMP_TIMING.pbu * w.jumpQ) * rm(rival, 'ctc', 'ball') * pickK() * styleX('jump') && facingPlay(rival)) return intercept(rival);
        return breakUp(rival);
      }
      return tryCatch(oneHand ? 'ONE-HANDED GRAB!' : jumpMode ? 'HIGH-POINTED IT!' : 'JUMPING CATCH!', oneHand ? 'jumpOne' : 'jump');
    }
  }
  // (the leap's check came up empty, but the ball still runs into him while he's up there - at his chest / hands: he catches that one too)
  if (w.action === 'jump' && w.act.checked && !w.act.second && ball.p > 0.4 && reachGap() <= R * 0.9 && inBand(0.85)) {
    w.act.second = true;
    return tryCatch(oneHand ? 'ONE-HANDED GRAB!' : 'JUMPING CATCH!', oneHand ? 'jumpOne' : 'jump');
  }

  if (w.action === 'dive' && tutCatch() && ball.p > 0.7 && ball.z < 40 * S && Math.min(reachGap(), dist(w, ball)) <= R) return tryCatch('Secured it,', 'dive');   // (PRACTICE: laid out at the ball, it is his at any height)
  if (ball.p >= (ball.pEnd || 1)) {   // (on the turf: past the spot it fell on down from chest height)
    if (w.action === 'dive') {
      const radius = R * (mode === 'diveOne' ? 1.35 : mode === 'secure' ? 1.15 : 1);
      if (reachGap() <= radius) {
        return tryCatch(mode === 'diveOne' ? 'One-handed diving catch,' : 'Diving catch,', mode === 'diveOne' ? 'diveOne' : mode === 'secure' ? 'dive' : 'autoDive');
      }
    }   // (on his feet: a ball that reached the turf is incomplete, never caught off it)
    // easter egg: a throw nobody was anywhere near gets a sandwich where it lands
    if (!tut && !allPlayers().some(o => o !== qb && dist(o, ball) <= ICON.sandwichYd * YD)) popup(qb, 'SANDWICH', '#ffffff', undefined, true, false, { k: 'sandwich', sx: ball.x, sy: ball.y, sz: 0 });
    if (ballLandsOut() && !tut && SIDE.ctl.off !== 'cpu' && throwHeat >= SMART.awayHeat && !catchers().some(r => r !== qb && dist(r, ball) <= SMART.awayClear * YD)) popup(qb, 'SMART THROWAWAY', '#7dff8a');   // (your QB threw it away under pressure)
    incomplete(ballLandsOut() ? 'Out of bounds  -  incomplete' : 'Incomplete');
  }
}

// Ball in the air: W jump, S secure (toe drag on the sideline / dive if needed), A/D one hand.
// Hold S or W and press A/D for a one-handed dive or leap.
const toeNear = p => toSideline(p) < 3 * YD || FIELD + ENDZONE - p.x < 3 * YD;   // close enough to a sideline / the back line that S (toe drag) or W (toe tap) is an attempt at one
let ignoreD = false;   // D was pressed for a one-hander: don't read it as steering until it is released
// the one-handed reach: whichever hand is on the side the ball is coming in on (the more effective one)
const bestHand = () => Math.sign((ball.tx ?? ball.x) - tgt.x) || -1;
// the catch plan: one decision a throw for a receiver with no catch called, kept on him (w.cPlan) and re-made only when where he'll be when it
// arrives moves over CATCH_PLAN.replan (knocked off his line). The first rung that works: 'two' = two hands in stride / over the shoulder /
// running through it, 'jump' = a two-hand leap (computer-run men: you press W for yours), 'dive' = a two-hand lay-out, then one hand last
// ('one' / 'jumpOne' / 'diveOne') past those reaches or with an arm taken away; 'none' = he lets that one go. ctc decides, rolled once a play.
function catchPlanTick(w, R, rem, cpuStride) {
  const vx = w.vx || 0, vy = w.vy || 0, ax = w.x + vx * rem, ay = w.y + vy * rem;
  if (w.cpPid !== runPid) { w.cpPid = runPid; w.cPlan = null; w.cpRoll = null; }   // (a new play: a new plan and a new roll, whoever's offense it is)
  if (w.cPlan != null && Math.hypot(ax - w.cpAx, ay - w.cpAy) <= CATCH_PLAN.replan) return;
  w.cpAx = ax; w.cpAy = ay;
  if (w.cpRoll == null) w.cpRoll = Math.random();
  // where the ball passes him: the point of its remaining path nearest where he'll be, and its height there
  const gm = catchPathGap(ax, ay), zm = CATCH_PATH_Z;
  const zS = cpuStride ? CPU_STRIDE.z : STAND_CATCH, jumps = cpuRun(w), d = Math.hypot(ball.tx - w.x, ball.ty - w.y);
  const vEnd = Math.min(effTop(w, w.topBase || WR_TOP), w.speed + WR_ACCEL * rem), feet = d - (w.speed + vEnd) / 2 * rem <= R * DIVE_NEED;   // (he gets there on his feet)
  const atK = 1 + DIVE_PACE.attempt * Math.min(1, Math.hypot(vx, vy) / DIVE_FEEL.fullSpeed), tied = catchArmTied(w, ax, ay, vx, vy);
  const oneOk = w.cpRoll < Math.max(0.05, Math.min(CATCH_PLAN.tryMax, CATCH_PLAN.try * rm(w, 'ctc', 'catch')));
  let plan = 'none';
  if (zm <= zS && gm <= R * 0.95) plan = tied && oneOk ? 'one' : 'two';                                   // 1 / 2: in stride, over the shoulder
  else if (jumps && catchPlanUp(w, R * CPU_JUMP.reach, zS, JUMP_REACH)) plan = tied && oneOk ? 'jumpOne' : 'jump';   // 3: up for it
  else if (feet) plan = tied && oneOk && zm <= zS * 1.4 ? 'one' : 'two';                                  // 4: runs through it
  else if (d <= DIVE_ATTEMPT * atK) plan = 'dive';                                                          // 5: lays out
  else if (oneOk) {                                                                                         // 6: one hand, last
    if (jumps && catchPlanUp(w, R * CPU_JUMP.reach + ONE_HAND_REACH, zS, JUMP_REACH + CATCH_PLAN.oneZ)) plan = 'jumpOne';
    else if (d <= DIVE_ATTEMPT * 1.4 * atK) plan = 'diveOne';
    else if (zm <= zS * 1.4 && gm <= R + ONE_HAND_REACH * 1.1) plan = 'one';
  }
  w.cPlan = plan;
}
// the nearest the ball's remaining path comes to (x, y) (CATCH_PATH_Z = its height there)
let CATCH_PATH_Z = 0;
function catchPathGap(x, y) {
  let gm = Infinity;
  for (let i = 0; i <= 16; i++) {
    const p = ball.p + (1 - ball.p) * i / 16, A = passAt(ball, p), g = Math.hypot(x - A.x, y - A.y);
    if (g < gm) { gm = g; CATCH_PATH_Z = A.z; }
  }
  return gm;
}
// a leap gets him to it: the highest spot of its path he can reach (ballSpot, as the leap itself picks it) is above stride height and under maxZ, and
// nothing of it he can reach is low enough to take on his feet (catchLowZ over his standing catch height)
function catchPlanUp(w, reach, zS, maxZ) {
  const top = Math.max(Math.hypot(w.vx || 0, w.vy || 0), w.topBase || WR_TOP), s = ballSpot(w, reach, JUMP_TIME / 2, top, maxZ, 0, true);
  return s.z > zS && s.z <= maxZ && Math.hypot(w.x - s.x, w.y - s.y) - reach - top * 0.5 * s.t <= 0 && catchLowZ(w, reach, top) > standReach(w);
}
// an arm taken away as the ball arrives: a jam still on him, a DB on his ball-side arm, or the ball behind his frame on a crosser
function catchArmTied(w, ax, ay, vx, vy) {
  if (w.fightOne || clock < (w.jamUntil || 0)) return true;
  const bx = ball.tx - w.x, by = ball.ty - w.y, bl = Math.hypot(bx, by) || 1, r2 = CATCH_PLAN.dbYd * CATCH_PLAN.dbYd;
  for (let i = 0; i < back7.length; i++) {
    const d = back7[i]; if (d.action || pushedOff(d)) continue;
    const dx = d.x - w.x, dy = d.y - w.y;
    if (dx * dx + dy * dy <= r2 && (dx * bx + dy * by) / bl > 0.3 * YD) return true;
  }
  const sp = Math.hypot(vx, vy);
  return sp > 2 * YD && Math.abs(vy) > Math.abs(vx) && ((ball.tx - ax) * vx + (ball.ty - ay) * vy) / sp < -CATCH_PLAN.behind;
}
// a receiver's jump / dive timing, shown like your defender's leap: hand outlines green for perfect, yellow a bit off, red way off (rem = s until the ball gets there)
function timingPop(p, rem, dive) {
  if (!p || SIDE.ctl.off === 'cpu') return;   // (yours only: the computer's receivers don't show it)
  const want = dive ? DB_DIVE.dur * 0.5 : JUMP_TIME / 2 + JUMP_TIMING.lead, win = dive ? DEF.jump.window : JUMP_TIMING.window * (tut ? TUT_CATCH.timing : 1);
  const q = Math.max(0, 1 - Math.abs(rem - want) / win), perfect = q >= DEF.jump.perfect, f = Math.max(0, Math.min(1, q / DEF.jump.perfect));
  const col = perfect ? ICON.col.hands : `rgb(255,${Math.round(74 + 151 * f)},${Math.round(58 + 16 * f)})`;
  popup(p, perfect ? (dive ? 'PERFECT DIVE' : 'PERFECT JUMP') : rem > want ? 'EARLY' : 'LATE', '#ffd94a', undefined, true, false, { k: 'hands', c: col });
}
function flightAction(code) {
  if (!tgt || tgt.action) return;
  if (pcrWrAny() && tgt.src !== pcrMe()) return;   // (a Career receiver / back: the catch keys only pick his own catch)
  if (code === 'KeyD') ignoreD = true;
  // when he called for the jump: pressed so the jump peaks as the ball gets there is "well timed"
  if ((code === 'KeyW' || (code === 'KeyD' && keys.KeyW)) && tgt.jumpPress == null && state === 'flight') {
    tgt.jumpPress = tutCatch() ? JUMP_TIME / 2 + JUMP_TIMING.lead : (1 - ball.p) * ball.T;   // (PRACTICE times it for him: any press while it is up is right on time)
    timingPop(tgt, tgt.jumpPress, false);
  }
  if ((code === 'KeyS' || (code === 'KeyD' && keys.KeyS)) && tgt.divePress == null && state === 'flight' && !toeNear(tgt)) {
    tgt.divePress = tutCatch() ? DB_DIVE.dur * 0.5 : (1 - ball.p) * ball.T;
    timingPop(tgt, tgt.divePress, true);
  }
  // A (the sprint key, downfield) = catch on the run at full speed; D (the other way) = one hand
  if (code === 'KeyA' || code === 'ShiftLeft' || code === 'ShiftRight') {
    // catch it in stride: full speed through the ball and straight into the run (a little riskier)
    if (state === 'flight' && !tgt.runCatch) { tgt.runCatch = true; msg = 'Catching on the run!'; }
  } else if (code === 'KeyW') {
    if (keys.KeyD) { tgt.catchMode = 'jumpOne'; tgt.hand = bestHand(); msg = 'Leaping one-hander!'; }
    else { tgt.catchMode = 'jump'; if (toeNear(tgt)) tgt.toe = 'tap'; msg = tgt.toe ? 'Toe tap!' : 'Going up!'; }
  } else if (code === 'KeyS') {
    if (keys.KeyD) { tgt.catchMode = 'diveOne'; tgt.hand = bestHand(); msg = 'Diving one-hander!'; }
    else { tgt.catchMode = 'secure'; if (toeNear(tgt)) tgt.toe = 'drag'; msg = tgt.toe ? 'Toe drag!' : 'Securing it!'; }
  } else if (code === 'KeyD') {
    tgt.hand = bestHand();
    if (keys.KeyS) { tgt.catchMode = 'diveOne'; msg = 'Diving one-hander!'; }
    else if (keys.KeyW) { tgt.catchMode = 'jumpOne'; msg = 'Leaping one-hander!'; }
    else { tgt.catchMode = 'one'; msg = 'One hand!'; }
  }
}

function updateLoose(dt = 0) {
  // a tipped ball he won the roll for and laid out at: caught only once his outstretched hands get to it (eased a little toward it), no second roll
  for (const p of back7) if (p.loosePick === runPid) {
    if (p.action !== 'dive' || !p.act) { p.loosePick = null; continue; }
    let h = pickHands(p);
    pickShift(p, p.x + ball.x - h.x, p.y + ball.y - h.y, LOOSE_D.pull * YD * dt); h = pickHands(p);
    if (p.act.t >= p.act.dur * LOOSE_D.catchAt && Math.hypot(ball.x - h.x, ball.y - h.y) <= LOOSE_D.hands * YD && ball.z <= LOOSE_HEIGHT) { p.loosePick = null; return intercept(p, true); }
    if (p.act.t >= p.act.dur) p.loosePick = null;
  }
  for (const p of [tgt, ...back7]) {
    if (state !== 'loose' || ball.tried.has(p) || p.action === 'down') continue;
    const def = p !== tgt;
    if (dist(p, ball) > LOOSE_REACH * (def ? LOOSE_D.reach : 1) || ball.z > LOOSE_HEIGHT * (def ? LOOSE_D.reach : 1) || (ball.z < CATCH_LOW * S && p.action !== 'dive')) continue;   // (at his ankles on his feet: no catch, it is going to the turf)
    ball.tried.add(p);
    const r = Math.random() / (ball.spiked ? BAT_SPIKE.catchK : 1);   // slapped into the turf: almost never held
    if (p === tgt) {
      if (r < Math.min(0.9, 0.5 * rm(p, 'ctc', 'contested'))) return catchBall('Bobbled... CAUGHT!', /one/i.test(p.catchMode || '') ? 'one' : 'normal');   // (the kind he was playing it with: a one-hander re-caught is recorded and drawn as one)
      if (r < 0.75) popLoose(p, 'Bobbled!', 120 * S, 2.5 * YD);
    } else {
      // tipped balls get picked (if he's turned to it): it's heading for the turf, so he usually lays out for it
      if (r < LOOSE_D.pick * rm(p, 'ctc', 'ball') * (facesBall(p) ? 1 : PICK_BLIND) * defTraitK(p, 'pick') && facingPlay(p)) {   // (Takeaway Culture II: more tips become picks)
        const low = ball.z < LOOSE_HEIGHT * 0.6 || ball.vz < 0;
        if (low && !p.action) { const sp = looseDiveSpot(p), aim = diveAim(p, sp.x, sp.y); startDive(p, aim.x, aim.y, 0.25, Math.min(DIVE_LUNGE, Math.hypot(aim.x - p.x, aim.y - p.y)), Math.max(0.12, sp.t)); }
        if (low && p.action === 'dive') { p.loosePick = runPid; return; }   // (the catch waits for his hands: see the top of updateLoose)
        return intercept(p, low);
      }
      if (r < LOOSE_D.pick + LOOSE_D.bobble) popLoose(p, 'Bobbled!', 120 * S, 2.5 * YD);
    }
  }
}

// Interception return: run for the offense's end zone (decreasing x), veering away from the
// nearest chaser. Score and the drive resets.
function updateReturner(d, dt) {
  if (d.action) {
    if (d.stiffLock && d.stiffLock.ret) { d.stiffLock.d.stiffBy = null; d.stiffLock.d.engaged = false; d.stiffLock = null; }
    d.stiff = d.stiffTgt = null; d.stiffSet = false; d.stiffDiver = false;
    updateAction(d, dt);
    // (your dive across the goal line / for the pylon: the score below. Same spotting as the offense: the ball's tip breaks the plane, or touches the pylon)
    const scored = d.retDive && d.action === 'dive' && (Math.min(d.x, ballX(d) - BALL_TIP) <= 0 ||
      (d.act.pylon && pylons.some(p => p.x === 0 && Math.abs(ballX(d) - p.x) < PYLON.hit * 1.3 && Math.abs(d.y - p.y) < PYLON.hit * 1.3)));
    if (scored) d.x = Math.min(d.x, -1);   // (so the touchdown test below sees him over the line)
    if (!scored && d.action === 'dive' && d.act.t >= d.act.dur) {
      if (d.retDive) {   // your dive on the return: he's down where he lands
        d.retDive = false; d.action = 'down'; d.act = { t: 0, fall: true, vx: 0, vy: 0, angle: d.face > 0 ? 0 : Math.PI };
        if (puntRet) return puntReturned(d, 'Dove forward  -  ');
        return pickEnd(d, `${ball.scoopReturn ? 'TURNOVER!' : 'INTERCEPTED!'}  Down on the dive`);
      }
      getUp(d);
    }
    if (!scored) return;
    d.retDive = false; d.action = null; d.act = null; d.z = 0;
  }
  const px = d.x, py = d.y;
  ballArm(d);
  // arm out: the first chaser to close in front of him gets a stiff arm (the shove either knocks him off or he hangs on)
  if (d.stiff) {
    if (udCtl(d) && !d.stiffTgt && dkeys.KeyQ) {   // (your arm's out with nobody on it yet: it stays out while Q is held and takes the first man to close in)
      const ch = retStiffTgt(d);
      if (ch) retStiffOn(d, ch); else d.stiffEnd = Math.max(d.stiffEnd || 0, clock + 0.1);
    }
    if (!d.stiffSet && d.stiffTgt) {   // (first frame: the free hand goes out; the ball's on that side, he flips it over first. Held longer by a stronger, heavier man)
      d.stiffSet = true;
      const ch = d.stiffTgt, side = Math.sign(ch.y - d.y) || 1, pw = stiffPower(d, ch);
      d.stiffSwap = d.ballSide === side;
      if (d.stiffSwap) { d.ballSide = -side; d.ballSwapUntil = clock + STIFF.swapT; }
      d.stiffEnd = clock + BALL_ARM.ret[0] + Math.random() ** (STIFF.skew / Math.max(0.4, pw)) * (BALL_ARM.ret[1] - BALL_ARM.ret[0]);
      if (ch.action === 'dive') { ch.action = null; ch.act = null; ch.z = 0; ch.vx *= 0.3; ch.vy *= 0.3; }   // (an upper-body dive caught on the arm: pulled into the hold-off)
      ch.tackling = false; ch.resolved = true; d.stiffDiver = false;
      const ang = d.saAng || saAngle(d, ch), sk = saSitK(d, ang);
      d.stiffSide = side; d.stiffLock = { d: ch, t0: clock, t: clock, ret: true, win: stiffOdds(d, ch, sk) * (d.stiffSwap ? STIFF.wrong : 1), grip: 0.5,
        rip: STIFF.rip * 0.4 * rm(ch, 'tck', 'tackle') / Math.max(0.4, pw), ang, k: sk, noTug: !!tut };
      ch.stiffBy = d;
      if (typeof saPick === 'function') saPick(d, ch, ang);   // (the same hold-off as the offense's: he's pinned at the end of the arm, fighting it, until one of them wins the struggle)
    }
    if (d.stiffLock && d.stiffLock.ret) {   // (the man held off: eased onto the end of the arm, jostling, like updateStiffLock)
      const L = d.stiffLock, ch = L.d;
      if (ch.action) { ch.stiffBy = null; d.stiffLock = null; }
      else {
        const a = Math.atan2(ch.y - d.y, ch.x - d.x), held = clock - L.t0, wob = Math.sin(held * STIFF.wobRate) * STIFF.wobble, wob2 = Math.sin(held * STIFF.wobRate * 0.63 + 1.1) * STIFF.wobble * 0.7, rr = STIFF.reach + wob2;
        ch.x += (d.x + Math.cos(a) * rr - Math.sin(a) * wob - ch.x) * STIFF.ease; ch.y += (d.y + Math.sin(a) * rr + Math.cos(a) * wob - ch.y) * STIFF.ease;
        ch.vx = d.vx; ch.vy = d.vy; ch.moving = ch.engaged = true; ch.face = d.x >= ch.x ? 1 : -1; ch.reach = Math.sin(held * STIFF.wobRate * 0.5) > -0.2;
        const tdt = Math.max(0, clock - L.t); L.t = clock;
        const tug = stiffTug(L, held, tdt);
        if (tug) {   // the struggle's over: arm torn off and he wraps up, or thrown off
          d.stiff = d.stiffTgt = null; d.stiffSet = false; d.stiffSide = 0; d.stiffLock = null;
          ch.stiffBy = null; ch.engaged = false; ch.reach = false;
          if (tug < 0) return retTackled(d, ch);
          retShove(d, ch, 0.3);
        }
      }
    }
    // (your return: the arm stays out as long as you hold Q, like the offense's: at least STIFF.minHold, at most STIFF.dur[1]; letting go early is the worse "early" shove)
    const mine = udCtl(d) && d.stiffLock && d.stiffLock.ret, heldFor = mine ? clock - d.stiffLock.t0 : 0;
    if (mine && heldFor < STIFF.dur[1] && (dkeys.KeyQ || heldFor < STIFF.minHold) && d.stiffEnd < clock + 0.2) d.stiffEnd = clock + 0.2;
    if (d.stiff && clock >= d.stiffEnd) {
      const ch = d.stiffTgt; d.stiff = d.stiffTgt = null; d.stiffSet = false;
      const heldAll = d.stiffLock && d.stiffLock.ret ? clock - d.stiffLock.t0 : 0, sk = d.stiffLock && d.stiffLock.ret ? d.stiffLock.k ?? 1 : ch ? saSitK(d, d.saAng || saAngle(d, ch)) : 1;
      if (d.stiffLock && d.stiffLock.ret) { if (ch) { ch.stiffBy = null; ch.engaged = false; ch.reach = false; } d.stiffLock = null; }
      d.stiffSide = 0;
      // let go with nobody winning the struggle: the shove (likelier the longer he held him off; worse if you let go early)
      const odds = ch && !ch.action ? Math.min(STIFF.capLong, stiffOdds(d, ch, sk) * (1 + STIFF.grow * heldAll)) * (d.stiffSwap ? STIFF.wrong : 1) * (mine && heldFor < STIFF.minHold ? STIFF.early : 1) : 0, roll = Math.random();
      if (ch && !ch.action && roll < odds) retShove(d, ch, odds - roll);
      else if (ch) ch.resolved = false;   // (he hung on through it: free to go for the tackle again, rolled on contact as usual)
      d.stiffDiver = false;
    }
  } else if (udCtl(d) && dkeys.KeyQ && clock - (d.stiffAt ?? -9) > 0.5) {   // (your return: hold Q and the arm goes out on the first man to close in)
    const ch = retStiffTgt(d);
    if (ch) retStiffOn(d, ch);
  }
  // he's going for six: of a fan of lanes toward the end zone, take the one with the most room
  // (progress, minus every chaser ahead of him near that lane, minus running out of bounds), sticking to his line
  const chasers = [qb, ...rbL(), ...ols, ...recs].filter(p => p.action !== 'down' && p.action !== 'dive' && !(p.recoverUntil > clock));
  let best = null;
  for (const a of PICK_LANES.angles) {
    const ux = -Math.cos(a), uy = Math.sin(a);
    let score = Math.cos(a) * PICK_LANES.progress - Math.abs(a - (d.laneA || 0)) * PICK_LANES.stick;
    const reads = puntRet && !udCtl(d);   // (the computer's kick / punt returner reads his blocks: a man tied up counts for little, a lane behind a block is a good one)
    for (const p of chasers) {
      const rx = p.x - d.x, ry = p.y - d.y, along = rx * ux + ry * uy, perp = Math.abs(rx * uy - ry * ux);
      if (along < -YD || along > PICK_LANES.look * YD) continue;
      score -= Math.exp(-perp / (PICK_LANES.width * YD)) * (along < 6 * YD ? 1.6 : 0.8) * (reads && clock < (p.pickHeldUntil || 0) ? RET_AI.held : 1);
    }
    if (reads) for (const b of [...back7, ...dl]) {
      if (b === d || !b.blockOn || b.action) continue;
      const rx = b.x - d.x, ry = b.y - d.y, along = rx * ux + ry * uy, perp = Math.abs(rx * uy - ry * ux);
      if (along > YD && along < PICK_LANES.look * YD) score += RET_AI.wall * Math.exp(-perp / (PICK_LANES.width * 1.5 * YD));
    }
    const ly = d.y + uy * PICK_LANES.edgeLook * YD;
    if (ly < Y_MIN + YD || ly > Y_MAX - YD) score -= reads ? 8 : 2;   // (the computer's returner stays in bounds unless every lane is worse)
    if (!best || score > best.score) best = { a, ux, uy, score };
  }
  if (!udCtl(d) && !d.stiff) cpuReturnMove(d);   // (a man closing on him: a juke, spin, truck, stiff arm or hurdle, like a computer ball carrier; interception and scoop returns too)
  let steerDir = udCtl(d) ? defDir() : null;
  if (steerDir && d.retKeys0 != null) { if (RET_DIR_KEYS.map(k => dkeys[k] ? 1 : 0).join('') === d.retKeys0) steerDir = null; else d.retKeys0 = null; }   // (keys held since before the pick: no input yet, the open lane)
  // (you carry it: your keys pick his heading, no keys = the open lane)
  const wantA = steerDir ? Math.atan2(steerDir.y, -steerDir.x) : best.a, turn = Math.atan2(Math.sin(wantA - (d.laneA || 0)), Math.cos(wantA - (d.laneA || 0)));
  d.laneA = (d.laneA || 0) + turn * Math.min(1, dt * (steerDir ? 9 : 6));   // (eases into the cut)
  retReverse(d, Math.cos(d.laneA), dt);   // (heading back toward his own goal, then upfield again: a big loss of speed and legs)
  d.slow = Math.max(0, (d.slow || 0) - BREAK_RECOVER * dt);
  d.sprint = false;   // (no sprint key: the speed it gave is built in)
  d.speed = Math.min(d.top * BURST * runFade(d) * (1 - d.slow) * (d.stiff ? 0.92 : 1),(d.speed || 0) + RUN_ACCEL * rm(d, 'spd', 'accel') * dt);   // an ankle grab slows him
  d.x -= Math.cos(d.laneA) * d.speed * dt; d.y += Math.sin(d.laneA) * d.speed * dt;
  clampField(d);
  setVelocity(d, px, py, dt);
  if (d.x <= 0 && patMode === 'two') {
    // a two-point try picked off and taken all the way back: 2 points for the defense
    game.pts[SIDE.def] += 2;
    showBanner('DEFENSIVE 2-PT!');
    endPlay(`Two-point try INTERCEPTED and returned  -  2 points for ${teamName('RED')}`, 0, 'turnover');
  } else if (d.x <= 0) {
    popup(d, puntRet ? (puntPlay && puntPlay.ko ? 'KICK RETURN TD' : 'PUNT RETURN TD') : ball.scoopReturn ? 'SCOOP & SCORE' : 'PICK SIX', SIDE.ctl.off === 'cpu' && !tut && d.team === 'def' ? '#7dff8a' : '#ff6b6b');   // (green when you scored it on defense)
    game.pts[SIDE.def] += 6;                                     // six; then they pick: kick the point or go for two (no try if it ends overtime)
    const lead = game.red - game.blue;
    const goTwo = sheetGoTwo(lead, game.quarter, ocSkillOf(defTeam()), Math.random) || Math.random() < 0.04;
    let tryTxt;
    // playing the defense (SIM DEFENSE off): the try is played, not simulated. Yours: you pick kick or two (your ball, proceed);
    // theirs: the computer picks and you defend the kick / the two-point play (their ball, proceed)
    const pvpTry = !puntRet && !tut && pvpOn() && !(game.quarter >= 5 && lead > 0);   // (two humans, local or online: the scorer gets the normal kick / two choice)
    const liveTry = pvpTry || (!puntRet && !tut && twoP && twoP.ai && !twoP.koOnly && !(game.quarter >= 5 && lead > 0) && (SIDE.ctl.off === 'cpu' ? d.team === 'def' : d.team === 'def'));
    if (liveTry && !ooSb()) { tryFlip = SIDE.def; patNext = true; tryTxt = SIDE.ctl.off === 'cpu' && !pvpTry ? 'your try is next' : 'their try is next'; }
    else if (ooSb() || (game.quarter >= 5 && lead > 0)) tryTxt = 'no try needed';   // (1V1: a touchdown is the whole play)
    else if (goTwo) { const ok = Math.random() < defTry(defTeam(), offTeam()).two; if (ok) game.pts[SIDE.def] += 2; tryTxt = ok ? 'they go for two... and get it' : 'they go for two... and are stopped'; }
    else { const ok = Math.random() < 0.94; if (ok) game.pts[SIDE.def] += 1; tryTxt = ok ? 'extra point is good' : 'extra point is NO GOOD'; }
    kickoffNext = !liveTry && !ooSb();                            // and they kick off to you (a played try comes first)
    endPlay(`${puntRet ? (puntPlay && puntPlay.ko ? 'KICKOFF RETURN TD!' : 'PUNT RETURN TD!') : ball.scoopReturn ? 'SCOOP AND SCORE!  Fumble' : 'PICK SIX!'}  Returned for a touchdown, ${tryTxt}  -  drive resets`, 0, 'turnover');
    // he keeps coasting into the end zone and pulls up before the end line, then celebrates (see celebrations)
    const yours = SIDE.ctl.off === 'cpu' && !tut && d.team === 'def';   // (your pick six on defense)
    d.coast = { v: Math.max(Math.hypot(d.vx, d.vy), 4 * YD), dir: -1 };
    celebAsk('td', d);
    if (yours) { showBanner('TOUCHDOWN!', '#ff2a2a', '#3a0000', who(d)); crowdCheer(1, SIDE.def, false, true, true); }
    else if (!tut) showBanner('TOUCHDOWN!', '#ff2a2a', '#3a0000', `${who(d)}  -  ${tryTxt.replace(/^\w/, c => c.toUpperCase())}`);   // (their return TD gets the banner too, with the try's result under it)   // (the banner's default red: showBanner turns it green for you on defense)
  } else if (!feetInBounds(d)) {
    if (puntRet) puntReturned(d, 'Pushed out  -  ');
    else pickEnd(d, `${ball.scoopReturn ? 'TURNOVER!' : 'INTERCEPTED!'}  Returner pushed out`);
  }
}

// the computer's kick / punt / interception returner: the same move decision as a computer runner (aiMovePick: who is closing, the windows,
// the odds, the move by angle and build); the move then rolls on contact like any carrier's (tackleMiss in chaseReturner, the stiff arm's struggle)
function cpuReturnMove(d) {
  if (d.action || tut) return;
  let ch = null, dd = 1e9;
  for (let i = -2, n = ols.length + recs.length; i < n; i++) {   // (qb, rb, the line, the receivers: no array a frame)
    const p = i === -2 ? qb : i === -1 ? rb : i < ols.length ? ols[i] : recs[i - ols.length];
    if (p.out || !aiTkLive(p) || clock < (p.pickHeldUntil || 0)) continue; const q = dist(p, d); if (q < dd) { dd = q; ch = p; }
  }
  if (!ch) return;
  dd = dd || 1;
  const g = aiMoveGate(d, ch, dd);   // (the same gate as aiRun's)
  if (!g) return;
  const mv = aiMovePick(d, ch, g === 1, g === 2 || dd >= HURDLE.minGap * YD), side = ch.y > d.y ? -1 : 1;
  const act = (code) => { const saved = runner; runner = d; try { runAction(code); } finally { runner = saved; } };
  if (mv === 'spin') act('KeyR');
  else if (mv === 'juke') act(side < 0 ? 'KeyW' : 'KeyS');
  else if (mv === 'truck') { d.truckUntil = clock + 0.6; popup(d, 'TRUCK', '#ffd94a'); }
  else if (mv === 'stiff') { if (!lowTk(ch)) retStiffOn(d, ch); }
  else if (mv === 'hurdle' && Math.hypot(d.vx, d.vy) > 2 * YD && !(d.hurdleReady > clock)) {
    d.action = 'hurdle'; d.act = { t: 0, dur: HURDLE.userDur, vx: d.vx, vy: d.vy, h: HURDLE.userH, user: false, space: true, cleared: [], style: hurdleStyle(false) }; hurdleWings(d, false);
    d.hurdleReady = clock + HURDLE.cooldown;   // (wings only if he gets over someone: chaseReturner)
  }
  if (mv) aiMoveDone(d, mv === 'truck' || (mv === 'stiff' && !lowTk(ch)) || !!d.action);
}
// a pick (or scoop) return that ends in the returner's own end zone is a touchback (ball at INT_TB.yard), whatever ended it
function pickEnd(d, text) {
  const tb = patMode === null && !tut && d.x >= FIELD;
  if (tb) { popup(d, 'TOUCHBACK', '#7fe3ff'); text = `${ball.scoopReturn ? 'TURNOVER' : 'INTERCEPTED'} by ${who(d)} in the end zone  -  TOUCHBACK`; }
  if (!tb && puntBlkEnd(d)) return;
  endPlay(text, 0, 'turnover');
  if (tb && pendingSim) pendingSim = { startYd: INT_TB.yard };
}
const PR_AIM = ppNew(), PR_BASE = ppNew();   // (chaseReturner's pursuitPoint answer and its copy: T-ALLOC)
function chaseReturner(p, d, dt) {
  if (p.push && clock < p.push.until && !p.action) { const px = p.x, py = p.y; p.x += p.push.vx * dt; p.y += p.push.vy * dt; clampField(p); setVelocity(p, px, py, dt); p.moving = true; return; }   // (shoved off by the returner's stiff arm: driven back first)
  if (p.stiffBy) {   // held at arm's length: updateReturner places him and runs the struggle (no lunging out of it)
    if (p.stiffBy === d && d.stiffLock && d.stiffLock.d === p) return;
    p.stiffBy = null; p.engaged = false;
  }
  if (p.action) {
    homeLunge(p, d, dt, false);
    updateAction(p, dt);
    const downed = big => {
      tackleSfx(big);
      if (d.action === 'dive' || d.action === 'getup') {   // (still on the turf from his diving pick: touched down where he lies, never stood up into a tackle fall)
        d.vx = d.vy = d.svx = d.svy = 0; if (d.action === 'getup' && d.act) d.act.hold = true;
        if (puntRet) return puntReturned(d, '');
        return pickEnd(d, `${ball.scoopReturn ? 'TURNOVER!' : 'INTERCEPTED!'}  Down where he made it`);
      }
      if (big) {
        bigHitLaunch(d, p);
        // defensive backs don't protect it like ball carriers: a big hit can knock it loose (a lineman hits hardest)
        if (!puntRet && Math.random() < PICK_RETURN.fumble * (p.big ? PICK_RETURN.bigFumble : 1)) { fumble(d, true); ball.returnFumble = true; return; }
        popup(d, 'BOOM!', '#ff6b6b', SIDE.off, true);   // (you laid the hit on their returner)
      } else wrapTackle(d, p);
      if (puntRet) return puntReturned(d, big ? 'BOOM!  ' : '');
      return pickEnd(d, `${big ? 'BOOM!  ' : ''}${ball.scoopReturn ? 'TURNOVER!' : 'INTERCEPTED!'}  Tackled on the return`);
    };
    // hanging on his ankle: sometimes the returner goes down over him
    if (p.action === 'clasp' && p.act.trip && p.act.t >= p.act.tripAt && p.act.target === d && !d.action) return downed(false);
    if (p.tackling && !p.resolved && dist(p, d) <= CONTACT && !(d.pickSafePid === runPid && clock < (d.pickSafe || 0))) {   // (not before the ball is actually in his hands)
      p.resolved = true;
      const firstTry = puntRet && !d.puntFirst; d.puntFirst = true;   // (the first punt-team man to reach him is the surest)
      // the carrier's own rule (tackleMiss: both men's ratings and his move); an offensive man tackles off his own strength x PICK_RETURN.offTck
      const juked = mvInTime(d, d.jukeT, p.lungeAt, JUKE_LEAD), spun = mvInTime(d, d.spinT, p.lungeAt, SPIN_LEAD), truck = clock < (d.truckUntil || 0);
      let hurdled = false;
      if (d.action === 'hurdle' && d.act && d.act.space) {   // (over him only sometimes, the offense's hurdle roll)
        const cl = d.act.cleared || (d.act.cleared = []);
        hurdled = cl.includes(p) || (cl.length < HURDLE.maxClear && Math.random() < HURDLE.overChance * rm(d, agil(d), 'hurdle') * (p.hitStick ? HURDLE.hitStickK : 1) * Math.max(0.3, 1 - HURDLE.heavy * 1.5 * wz(d) + HURDLE.tallMe * hz(d)) && (cl.push(p), true));
      }
      const miss = hurdled ? 1 : Math.min(0.95, tackleMiss(d, p, juked, spun, truck) / (p.at && p.at.tck != null ? 1 : rm(p, 'str', 'tackle') * PICK_RETURN.offTck)
        / (puntRet ? PUNT.tackleK * (firstTry ? PUNT.firstK : 1) : 1) * (!puntRet ? defTraitK(d, 'ret') : 1));   // (the punt team's first man is the surest; Takeaway Culture III: your returner breaks more)
      // (a returner who dove for it and is still on the ground: any touch puts him down)
      if (Math.random() >= miss || d.action === 'dive' || d.action === 'getup') return downed(p.hitStick);
      // beaten: the same break-tackle reactions as on offense (his reel, rarely the iconic one); no move = bounced / slid off
      const kind = truck ? 'truck' : spun ? 'spin' : juked ? 'juke' : 'plain';
      const ico = missReel(d, p, kind);
      if (!ico && d.action === 'hurdle') popup(d, 'HURDLE', '#7fe3ff');   // (over him: wings round the returner)
      else if (!ico && !(kind === 'plain' && moveCalled(d))) popup(kind === 'plain' || kind === 'stiff' || kind === 'spin' ? d : p, { juke: 'JUKED', spin: 'SPIN MOVE', truck: 'TRUCKED', stiff: 'STIFF ARM', plain: 'BROKEN TACKLE' }[kind], '#ffd94a');
      if (kind === 'truck') truckSfx();
      msg = { juke: 'Juked him!', spin: 'Spun out of it!', truck: 'Trucked him!', stiff: 'Stiff-armed him!', plain: 'Broke the tackle!' }[kind];
      p.hitStick = false; p.downMiss = true; p.recoverUntil = Math.max(p.recoverUntil || 0, clock + MISSED_DOWN);   // left on the turf
      if (kind === 'plain') { autoBreak(d, p); ankleGrab(d, p, false); }
    } else if (p.action === 'dive' && p.act.t >= p.act.dur && clock >= (p.recoverUntil || 0)) getUp(p);
    return;
  }
  const px = p.x, py = p.y;
  // take a real pursuit angle (where he'll be when we get there), not a chase of his tail
  const top = p.topBase || (p.big ? OL_RUN : QB_RUN);
  const held = clock < (p.pickHeldUntil || 0);   // tied up by a return blocker: barely moving
  // cut him off: aim at where he'll be when we get there, pinning him to the sideline if he's headed for it
  const ck = puntRet ? PUNT.chaseK * PUNT_COVER.speed * diffRetCov(d) : 1;   // (a punt team runs lanes and finishes better than a defense chasing a pick)
  let chase = top * ck * (held ? 0.2 : PICK_RETURN.chase);
  const aimAt = pursuitPoint(p, d, top * ck * PICK_RETURN.chase, -1, 1, PR_AIM), base = ppCopy(PR_BASE, aimAt);
  if (puntRet && puntPlay && p.x < d.x + 1.5 * YD) {   // the punt team: the two widest men (the gunners) contain (keep their leverage on the outside), the rest hold lanes in a net between them
    const cv = puntPlay.cover.filter(q => !q.action), lo = cv.reduce((a, b) => (b.y < a.y ? b : a), cv[0]), hi = cv.reduce((a, b) => (b.y > a.y ? b : a), cv[0]);
    const gap = d.x - p.x, reach = Math.min(1, Math.max(0, gap) / PUNT_COVER.net);
    const gun = puntPlay.gunners && puntPlay.gunners.includes(p);
    if (gun) {   // a gunner: a tight angle straight at the cut-off point, only a sliver of outside leverage while he's still far off
      if (dist(p, d) > PUNT_COVER.gunNear * YD) aimAt.y += ((p.y >= d.y ? d.y + PUNT_COVER.gunTight * KICK_COVER.contain : d.y - PUNT_COVER.gunTight * KICK_COVER.contain) - aimAt.y) * 0.5;
    }
    else if (p === lo) aimAt.y = Math.min(aimAt.y, d.y - 0.5 * KICK_COVER.contain); else if (p === hi) aimAt.y = Math.max(aimAt.y, d.y + 0.5 * KICK_COVER.contain);
    else {
      const byY = cv.slice().sort((a, b) => a.y - b.y), i = byY.indexOf(p), n = byY.length;
      if (i > 0 && i < n - 1) {   // lane integrity: each man keeps his slot across the field, the net tightening as it closes on him
        const laneY = d.y + ((i / (n - 1)) - 0.5) * 2 * PUNT_COVER.space * YD * reach;
        aimAt.y += (laneY - aimAt.y) * PUNT_COVER.hold * reach;
      }
      const stack = cv.find(q => q !== p && q.x > p.x && q.x - p.x < PUNT_COVER.stackX * YD && Math.abs(q.y - p.y) < PUNT_COVER.stackY * YD);   // no color stacking: never run right behind a teammate
      if (stack) aimAt.y += (p.y >= stack.y ? 1 : -1) * PUNT_COVER.stackPush * YD;
    }
    if (dist(p, d) < PUNT_COVER.gearRange * YD && !gun) {   // fronting the ball: eyes on his near hip, and the first men in gear down into short, choppy steps (the rest keep coming)
      aimAt.y += (p.y >= d.y ? 1 : -1) * PUNT_COVER.hip * YD;
      if (dist(p, d) > LUNGE_RANGE && cv.filter(q => q !== p && dist(q, d) < dist(p, d)).length < PUNT_COVER.gear) chase *= BREAKDOWN.k;
    }
  }
  if (puntRet && pursuitLate(p, aimAt, base, top * ck * PICK_RETURN.chase)) { aimAt.x = base.x; aimAt.y = base.y; }   // (his lane / contain angle is lost: straight to the meeting point, see pursuitLate)
  const you = p === kcu && kcuOn() && dirFrom(keys.KeyW || keys.ArrowUp, keys.KeyS || keys.ArrowDown, keys.KeyA || keys.ArrowLeft, keys.KeyD || keys.ArrowRight);
  if (you) { aimAt.x = p.x + you.x * 6 * YD; aimAt.y = p.y + you.y * 6 * YD; chase = top * ck * (held ? 0.2 : PICK_RETURN.chase); }   // (you steer him: full speed where you point)
  steer(p, aimAt.x, aimAt.y, chase, PICK_RETURN.accel * YD * (puntRet ? PUNT_COVER.accel : 1) * (you ? DEF.turn : 1), dt);
  clampField(p);
  setVelocity(p, px, py, dt);
  if (Math.abs(p.vx) > 0.5 * YD) p.face = p.vx > 0 ? 1 : -1;   // (running: he faces where he's going, never backpedals after the returner, he takes an angle like the defense)
  else if (Math.abs(d.x - p.x) > 0.3 * YD) p.face = d.x >= p.x ? 1 : -1;   // standing: eyes on the man with the ball
  if (!held && dist(p, d) <= LUNGE_RANGE * PICK_RETURN.lunge) {
    // squared up at speed he sometimes lays the big hit instead of wrapping
    const square = ((p.x - d.x) * (d.vx || -1) + (p.y - d.y) * (d.vy || 0)) > 0;
    p.svx = p.vx; p.svy = p.vy;
    // (a lineman doesn't need a full head of steam: he's just big, and he'll lay into him)
    p.hitStick = square && Math.hypot(p.vx, p.vy) > (p.big ? PICK_RETURN.bigSpeed : 0.7) * top && Math.random() < (p.big ? PICK_RETURN.bigHit : PICK_RETURN.hit);
    const dur = p.hitStick ? 0.2 : 0.25;
    const aimT = tackleAim(p, d, dur);
    startDive(p, aimT.x, aimT.y, dur, LUNGE_DIST * PICK_RETURN.lunge * (p.hitStick ? 1.3 : 1));
    p.tkStyle = p.hitStick ? 'hit' : Math.random() < (square ? GATOR.front : GATOR.other) + saAdapt(p, d) ? 'gator' : 'wrap';   // (picked at launch: a gator roll goes under a stiff arm)
    p.lowDive = !p.hitStick && Math.random() < (square ? 0 : 0.5) + saAdapt(p, d);   // (from behind: often at the ankles)
    p.tackling = true; p.resolved = false; p.lungeAt = clock; p.recoverUntil = clock + 0.95;   // (lungeAt: a move made around it fools him, as on offense)
  }
}

// Interception return: the defense's other players block for the man with the ball. Each goes after the
// chaser closest to the returner (sharing out the work); getting to him he lands a short, sloppy block
// (often whiffs) that holds the chaser for a moment.
// POS_RULES.all: the defender nearest the intended receiver blocks him on a pick return
function prPickT(b, picker) {
  if (!tgt || tgt.team !== 'off' || tgt.action === 'down' || tgt.action === 'dive' || !dfxLive() || !POS_RULES.all.pick || dist(tgt, picker) > 25 * YD) return null;
  const g = dist(b, tgt);
  for (const o of allPlayers()) if (o !== b && o !== picker && o.team === 'def' && !o.action && dist(o, tgt) < g) return null;
  return tgt;
}
function returnBlock(b, picker, dt) {
  if (b.action) {
    updateAction(b, dt);
    if (b.action === 'dive' && b.act.t >= b.act.dur && clock >= (b.recoverUntil || 0)) getUp(b);
    return;
  }
  const px = b.x, py = b.y, top = b.top || 8 * YD;
  // still holding his man up: stay on him, between him and the returner, until he sheds it
  const held = b.blockOn;
  if (held && clock < (held.pickHeldUntil || 0)) {
    const dx = picker.x - held.x, dy = picker.y - held.y, dd = Math.hypot(dx, dy) || 1;
    moveToward(b, held.x + dx / dd * BLOCK_RANGE * 0.7, held.y + dy / dd * BLOCK_RANGE * 0.7, top * dt);
    held.pickBlocker = b;
    b.engaged = held.engaged = true; b.face = Math.sign(held.x - b.x) || b.face;
    setVelocity(b, px, py, dt);
    return;
  }
  b.blockOn = null; b.engaged = false;
  // the dangerous chasers are the ones level with or ahead of the returner (he runs toward x = 0);
  // a teammate already on a man leaves him alone
  const chasers = [qb, ...rbL(), ...ols, ...recs].filter(p => p.action !== 'down' && p.action !== 'dive' && !(clock < (p.pickHeldUntil || 0)));
  const cost = p => dist(p, picker) + dist(p, b) * 0.6 + (p.pickBlocker && p.pickBlocker !== b ? PICK_RETURN.taken * YD : 0) +
                    (p.x < picker.x + 2 * YD ? 0 : PICK_RETURN.behind * YD);
  const t = prPickT(b, picker) || chasers.filter(p => dist(p, picker) < 25 * YD && dist(p, b) < 18 * YD).sort((p, q) => cost(p) - cost(q))[0];   // (POS_RULES: the man nearest the intended receiver has him)
  if (!t) {
    // nobody to block: get out in front of him and lead the way, a little to his side
    steer(b, picker.x - 4 * YD, dfxLive() && POS_RULES.all.pick ? picker.y + (Math.sign(MID - picker.y) || 1) * POS_RULES.all.lead * YD : picker.y + (b.y < picker.y ? -1 : 1) * 1.5 * YD, top, 12 * YD, dt);   // (POS_RULES: lead inside him, a wall up the sideline)
    clampField(b); setVelocity(b, px, py, dt);
    return;
  }
  t.pickBlocker = b;
  // cut him off: get between him and where the returner is about to be
  const rx = picker.x + picker.vx * 0.4, ry = picker.y + picker.vy * 0.4;
  const dx = rx - t.x, dy = ry - t.y, dd = Math.hypot(dx, dy) || 1;
  steer(b, t.x + dx / dd * BLOCK_RANGE * 0.8, t.y + dy / dd * BLOCK_RANGE * 0.8, top, 14 * YD, dt);
  clampField(b);
  setVelocity(b, px, py, dt);
  if (puntRet && dist(b, t) < 10 * YD) b.face = Math.sign(t.x - b.x) || b.face;   // (squared up to the man he's blocking, not running away from him)
  if (dist(b, t) <= BLOCK_RANGE * 1.1 && clock > (b.pickBlockReady || 0)) {
    b.pickBlockReady = clock + PICK_RETURN.retry;
    const shed = puntRet && !(puntPlay && puntPlay.ko);   // (your punt team sheds quicker)
    if (Math.random() < PICK_RETURN.whiff * (shed ? PUNT_SHED.whiff : 1)) return;
    const [lo, hi] = PICK_RETURN.hold;
    t.pickHeldUntil = clock + (lo + Math.random() * (hi - lo)) * (shed ? PUNT_SHED.hold : 1);
    b.blockOn = t;
    b.engaged = t.engaged = true;
  }
}

// A fumble: everyone nearby goes after it; first to get on it keeps it.
// can he pick it up and run with it? (linemen, the QB, blocked kicks, kick plays, tries and fumbled pick returns: always fall on it)
const looseCanRun = p => !ball.blocked && !ball.returnFumble && !kickoffPlay && patMode === null && (p.team === 'def' || (p !== qb && !ols.includes(p)));
const looseTouch = (h, players) => players.some(o => o.team !== h.team && dist(o, h) < LOOSE_DIVE.touch * YD);
// a diver reached it: one arm sweeps it in from where it lay (the dive catch's one-handed pull-in, no extra arm)
function looseGrab(p, players) {
  catchFromSet(p);
  p.hasBall = true; p.diveCaught = clock; p.oneHanded = true;
  ball.vx = ball.vy = ball.vz = 0;
  if (!looseCanRun(p) || looseTouch(p, players)) return fallOnBall(p, true);   // (touched on the turf: down right there)
  ball.loose = ball.live = ball.fumble = false;
  ball.groundBy = p; ball.groundAt = clock;
  popup(p, 'ON IT', p.team === 'def' ? '#ff6b6b' : '#7dff8a');
}
// on the turf holding it: the other team races to touch him down; untouched, he's up and running when his get-up ends
function groundHold(dt, players) {
  const h = ball.groundBy;
  for (const p of players) {
    if (p.action) { updateAction(p, dt); continue; }
    const px = p.x, py = p.y;
    if (p.team !== h.team && dist(p, h) < LOOSE_DIVE.range * YD) steer(p, h.x, h.y, p.top || 8 * YD, (p.accel || 12 * YD) * LOOSE_DIVE.accel, dt);
    clampField(p);
    setVelocity(p, px, py, dt);
  }
  if (looseTouch(h, players) || clock - ball.groundAt > LOOSE_DIVE.maxHold) { ball.groundBy = null; return fallOnBall(h, true); }
  if (!h.action) { ball.groundBy = null; scoop(h, true); }
}
function updateFumble(dt) {
  const players = allPlayers();
  if (ball.groundBy) return groundHold(dt, players);
  // safety net: a loose ball nobody can reach (or a bad position) never hangs the game; the offense falls on it where it lies
  if (clock - fumbleT > 7 || !isFinite(ball.x + ball.y + ball.z)) {
    if (!isFinite(ball.x + ball.y + ball.z)) { ball.x = Number.isFinite(los) ? los : 25 * YL; ball.y = MID; ball.z = 0; }
    ball.loose = ball.live = ball.fumble = false; ball.vx = ball.vy = ball.vz = 0; ball.blocked = false; ball.returnFumble = false;
    return endPlay(`Fumble, offense recovers  ${yardsFrom(ball.x)} yds`, Math.max(YL, Math.min(FIELD - 1, ball.x)));
  }
  let grab = null;
  for (const p of players) {
    if (p.action) {
      updateAction(p, dt);
      // diving on it: his hands (or body) got to it, low enough to cover
      if (!grab && p.action === 'dive' && p.looseDive === fumbleT && ball.z < 10 * S) {
        const hd = diveHands(p, figReach(p, 22 * S));
        if (Math.hypot(ball.x - hd.x, ball.y - hd.y) < LOOSE_DIVE.reach * YD || dist(p, ball) < LOOSE_DIVE.body * YD) grab = p;
      }
      continue;
    }
    const px = p.x, py = p.y;
    if (dist(p, ball) < LOOSE_DIVE.range * YD) { const lv = p === rb ? rbVis(RB_VISION.loose) : 1; steer(p, ball.x, ball.y, (p.top || 8 * YD) * lv, (p.accel || 12 * YD) * lv * LOOSE_DIVE.accel, dt); }   // (flat out for it; the back's vision: first to the loose ball)
    else steer(p, ball.x, ball.y, (p.top || 8 * YD) * LOOSE_DIVE.far, p.accel || 12 * YD, dt);   // (out of range: eases down into a jog toward it, never a dead stop)
    clampField(p);
    setVelocity(p, px, py, dt);
    // close to it on the ground: dive on it (traffic) or run through and scoop it (open field). Chosen for him, once a fumble.
    if (p.looseDecT !== fumbleT && ball.z < 12 * S && dist(p, ball) < LOOSE_DIVE.at * YD) {
      p.looseDecT = fumbleT;
      const opps = players.filter(o => o.team !== p.team && dist(o, ball) < FUMBLE_SCOOP.traffic).length;
      const scoopMan = ball.blocked && p.kp && p.kp.role === 'scoop' && opps <= KPRO.backJobs.scoopTraffic;   // (the scoop man trailing the rush stays on his feet for a blocked kick with room: picks it up and takes a knee, fallOnBall)
      if (!scoopMan && (!looseCanRun(p) || Math.random() < LOOSE_DIVE.base + LOOSE_DIVE.perOpp * opps)) {
        const lead = 0.2;   // (aims a step ahead of a rolling ball)
        startDive(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, LOOSE_DIVE.dur, dist(p, ball) + 0.6 * YD);
        p.looseDive = fumbleT; p.recoverUntil = clock + p.act.dur + 0.3;
      }
    }
  }
  if (grab) return looseGrab(grab, players);
  // squirted over a sideline: dead there, the offense keeps it (a forward fumble comes back to where it came out)
  if (!ball.blocked && !ball.returnFumble && !kickoffPlay && patMode === null && ball.z < 8 * S &&
      (ball.y + 4 * S < 0 || ball.y + 4 * S > FW)) {
    ball.live = ball.fumble = false;   // (dead, but still loose: it keeps rolling / bouncing past the line under updateBall like any ball)
    const spot = Math.max(YL, Math.min(ball.x, ball.fumbleX ?? ball.x));
    return endPlay(`Fumble out of bounds  ${yardsFrom(spot)} yds`, spot);
  }
  const near = players.filter(p => p.action !== 'down' && p.action !== 'dive' && !(clock < (p.scoopMissUntil || 0)))
                     .sort((a, b) => dist(a, ball) - dist(b, ball))[0];
  const timeUp = clock - fumbleT > 4;
  if (near && ((dist(near, ball) <= 0.9 * YD && ball.z < 12 * S) || timeUp)) {
    // scoop and run, or fall on it? In the open he picks it up; in traffic he usually just dives on it.
    // A scoop can be bobbled: the ball squirts away and the scramble goes on. (Linemen and the QB always fall on it.)
    const canScoop = !timeUp && looseCanRun(near);
    if (pcrLooseWin(near)) return canScoop ? scoop(near) : fallOnBall(near);   // (a Career player's timed LOOSE BALL press on a loose ball: his, clean)
    const opps = players.filter(p => p.team !== near.team && dist(p, ball) < FUMBLE_SCOOP.traffic);
    const diving = opps.filter(p => p.action === 'dive' || p.action === 'down').length;   // (defenders already going to the turf for it)
    const traffic = opps.filter(p => p.action !== 'down').length + diving * FUMBLE_SCOOP.diveWeight;
    if (canScoop && diving < FUMBLE_SCOOP.diveMax && Math.random() < Math.max(0, FUMBLE_SCOOP.open - FUMBLE_SCOOP.perOpp * traffic)) {
      if (Math.random() > FUMBLE_SCOOP.clean * (near.team === 'def' ? rm(near, 'ctc', 'ball') : 1)) {
        near.scoopMissUntil = clock + FUMBLE_SCOOP.retry;
        const a = Math.random() * Math.PI * 2;
        ball.vx = Math.cos(a) * 2.5 * YD; ball.vy = Math.sin(a) * 2.5 * YD; ball.vz = 35 * S; ball.z = Math.max(ball.z, 3 * S);
        return;
      }
      return scoop(near);
    }
    fallOnBall(near);
  }
}
// he has it on the turf (fell on it, or laid = already down on it from a dive): the play ends with his recovery
function fallOnBall(near, laid = false) {
  {
    ball.loose = ball.live = ball.fumble = false;
    near.hasBall = true;
    const fall = () => {
      if (ball.blocked && !laid && near.kp && near.kp.role === 'scoop') { near.action = 'kneel'; near.act = { t: 0 }; near.vx = near.vy = 0; return; }   // (the scoop man was right there: scoops it up and takes a knee, it can't be advanced)
      if (!(laid && near.action)) {   // he goes down over it the way he was moving (standing still: toward the ball), sliding a little on his momentum
        const F = FUMBLE_FALL, vx = near.vx || 0, vy = near.vy || 0, moving = Math.hypot(vx, vy) > F.minV * YD, bx = ball.x - near.x, by = ball.y - near.y;
        const angle = moving ? Math.atan2(vy, vx) : (Math.abs(bx) + Math.abs(by) > 1 ? Math.atan2(by, bx) : near.face > 0 ? 0 : Math.PI);
        near.action = 'down'; near.act = { t: 0, fall: true, vx: vx * F.carry, vy: vy * F.carry, slide: F.slide, fallTime: F.time, angle }; } };
    if (ball.returnFumble) {
      // an interception return fumbled: whoever falls on it has it (the offense gets it back with a fresh set of downs)
      ball.returnFumble = false;
      fall();
      if (near.team === 'def') return endPlay('INTERCEPTED!  Fumbled on the return, but the defense recovers', 0, 'turnover');
      showBanner('BALL IS BACK!', '#7dff8a', '#00300a');
      lineToGain = Math.min(lineToGain, near.x);   // counts as a first down at the spot
      return endPlay(`INTERCEPTED... then FUMBLED!  Offense recovers  ${who(near)}`, Math.max(YL, near.x));
    }
    if (puntBlkEnd(near, fall)) return;
    pstRecover(near);
    if (!ball.blocked) popup(near, 'RECOVERED', near.team === 'def' ? '#ff6b6b' : '#7dff8a');   // (RECOVERED! banner naming the team; a blocked kick keeps its BLOCKED KICK! banner)
    // falls on it and cradles it: drawn tucked away between his arms (a diver keeps his dive)
    fall();
    const wasBlock = ball.blocked;
    ball.blocked = false;
    if (near.team === 'def' && wasBlock) showBanner('BLOCKED KICK!');
    if (near.team === 'def') endPlay(wasBlock ? `BLOCKED KICK!  Recovered by ${who(near)}` : `TURNOVER!  Fumble recovered by ${who(near)}`, 0, 'turnover');
    else if (wasBlock) endPlay('Blocked kick, offense recovers  -  no gain', kickoffPlay ? Math.max(YL, near.x) : los);   // (a blocked punt you're returning: where you fell on it)
    else endPlay(`Fumble, offense recovers  ${yardsFrom(near.x)} yds`, near.x);
  }
}

// A blocked punt (ball.puntBlk, set in kproPuntBlocked) that ends in the punt team's hands: the punt team is always the def side (yours mirrored
// or theirs), so ONE rule for both: short of their line to gain = the other team's ball at that spot (turnover on downs);
// past it = their first down (the normal turnover path). The receiving team's recoveries keep the kick-return rules (their ball, 1st and 10).
function puntBlkEnd(d, fall) {
  const pb = ball.puntBlk; ball.puntBlk = null;
  if (!pb || !kickoffPlay || d.team !== 'def' || d.x <= pb.ltg) return false;
  pstRecover(d); if (fall) fall();
  ball.blocked = false; ball.scoopReturn = false;
  showBanner('TURNOVER ON DOWNS');
  endPlay(`Blocked punt, ${who(d)} has it short of the line to gain  -  TURNOVER ON DOWNS`, Math.max(YL, Math.min(FIELD - YL, d.x)));
  return true;
}

// Picked up clean on the run: the offense keeps playing (you run it), the defense returns it like a pick.
// (risen = he fell on it untouched and got up with it: no scoop look, he already has it tucked)
function scoop(p, risen = false) {
  if (!risen) {   // bent low on the run, both hands sweep it up off the turf (CATCH_ST.scoop + the ball gliding up into them); his momentum carries on
    catchFromSet(p);
    p.catchFx = { style: 'scoop', t: clock };
    p.oneHanded = false; p.diveCaught = 0;
  }
  ball.loose = ball.live = ball.fumble = false;
  p.hasBall = true; p.action = null; p.act = null; p.tackling = false;
  popup(p, risen ? 'UP WITH IT' : 'SCOOPED', p.team === 'def' ? '#ff6b6b' : '#7dff8a');
  if (p.team === 'def') {
    state = 'picked'; stiffClearOff();
    ball.scoopReturn = true;
    if (SIDE.ctl.off === 'cpu' && !tut) pickUd(p);   // (on defense: you take over the man who scooped it, like a pick, and return it)
    else if (!tut) kcuPick(p);   // (your fumble: steer a man to chase the scooper)
    msg = `SCOOPED by ${who(p)}!`;
    for (const q of allPlayers()) { q.pickHeldUntil = q.pickBlockReady = 0; q.pickBlocker = null; }   // (the SCOOPED callout above puts up the RECOVERED! banner)
    crowdCheer(0.7, SIDE.def);
    return;
  }
  state = 'run';
  runner = p;
  runStart = -Infinity;
  passer = null; passerMode = false; aim = null;
  p.speed = Math.max(p.speed || 0, 3 * YD);
  msg = 'Scooped it up!  -  ' + RUN_HELP;
}

// Loose balls fly, then bounce a few times with a little randomness before settling.
// (past the ad wall's foot: sideline walls CROWD.wall out, end walls endGap + wall behind the end line)
const inStands = () => ball.y < -CROWD.wall || ball.y > FW + CROWD.wall || ball.x > FIELD + ENDZONE + CROWD.endGap + CROWD.wall || ball.x < -ENDZONE - CROWD.endGap - CROWD.wall;
// the ad wall is solid up to its top (CROWD.wallH): a loose ball that reaches it lower than that comes back off it (keep = share of its speed it keeps);
// higher, it clears the wall into the stands. Looks only: by then the ball is long out of bounds. Players stop at the wall's foot (OOB_ROOM, clampField).
const WALL_BALL = { keep: 0.4 };
function ballWall(x0, y0) {
  if (ball.rollOut || ball.z >= CROWD.wallH) return;
  const W = wallLim(OOB_ROOM.ball), yT = W.yt, yB = W.yb, xL = W.xl, xR = W.xr;   // (the players' wall, 04's wallLim: bowlGeo's faces + its rounded corners)
  let hit = false;
  if (y0 >= yT && ball.y < yT) { ball.y = yT; ball.vy = Math.abs(ball.vy) * WALL_BALL.keep; hit = true; }
  else if (y0 <= yB && ball.y > yB) { ball.y = yB; ball.vy = -Math.abs(ball.vy) * WALL_BALL.keep; hit = true; }
  if (x0 >= xL && ball.x < xL) { ball.x = xL; ball.vx = Math.abs(ball.vx) * WALL_BALL.keep; hit = true; }
  else if (x0 <= xR && ball.x > xR) { ball.x = xR; ball.vx = -Math.abs(ball.vx) * WALL_BALL.keep; hit = true; }
  const k = wallCorner(ball.x, ball.y, W), k0 = wallCorner(x0, y0, W);
  if (k && k.r > k.max && (!k0 || k0.r <= k0.max + YD)) {   // (a rounded corner: back off the curve, its outward speed reflected)
    ball.x = k.cx + k.ux * k.max; ball.y = k.cy + k.uy * k.max;
    const vn = ball.vx * k.ux + ball.vy * k.uy;
    if (vn > 0) { ball.vx -= (1 + WALL_BALL.keep) * vn * k.ux; ball.vy -= (1 + WALL_BALL.keep) * vn * k.uy; }
    hit = true;
  }
  if (hit) { ball.spin = -(ball.spin || 0) * 0.6; bounceSfx(Math.hypot(ball.vx, ball.vy) * 0.5); }
}
// a ball that's come loose: rot = the long axis's pitch from level along its travel, spin = how fast it turns end over end (+ = forward),
// sprl = its turn about the long axis (spiral = that angle), lie = the axis's heading on the turf once it rolls, rock = its tip to tip phase
function ballTumble(pitch, rate, sprl) { ball.rot = pitch; ball.spin = rate; ball.sprl = sprl; ball.lie = null; ball.rock = 0; }
// one step of a ball nobody holds: falling, meeting the turf, rolling out (updateBall, and a kick nobody caught: 08 kickBounce). pass = it can be an incompletion
function ballTurf(dt, pass) {
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= ballG() * dt;
    ball.z += ball.vz * dt;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.rot += (ball.spin || 0) * dt; ball.spiral = (ball.spiral || 0) + (ball.sprl || 0) * dt;
    if (ball.z <= 0) { ball.z = 0; ballGround(pass); }
  } else if (ball.vz < 0) ballGround(pass);
  else ballRoll(dt);
}
function ballGround(pass) {
  if (pass && ball.live && !ball.fumble) {
    ball.live = false;
    endPlay(ball.text === 'Batted down!' ? 'Batted down  -  incomplete' : `${ball.text}  Incomplete`, los);
    ball.incDone = doneAt;   // (updateCamera keeps following the ball as it skips along, not the QB)
  }
  ball.lie = null;
  if (-ball.vz > BOUNCE.softVz * S) bounceSfx(-ball.vz);   // (every time it meets the turf, even the little hops)
  if (-ball.vz <= BOUNCE.minVz * S) { ball.vz = 0; return; }
  ballBounce();
  const pk = wxPlug(ball.x, ball.y); if (pk < 1) { ball.vz *= pk; ball.vx *= pk; ball.vy *= pk; }   // (a puddle / mud: it plugs)
}
// a football isn't round: how it meets the turf decides the hop (see BOUNCE)
function ballBounce() {
  const B = BOUNCE, lean = Math.abs(Math.sin((ball.rot || 0) + (Math.random() - 0.5) * 2 * B.jit));
  const side = Math.random() < 0.5 ? -1 : 1, was = ball.spin || 0;
  let up, keep, turn, spin;
  if (lean > B.pointAt && was >= 0) {   // point first, rolling over forward: a high hop on, tumbling faster
    up = B.noseUp; keep = B.noseKeep; turn = (Math.random() - 0.5) * 2 * B.noseTurn;
    spin = Math.min(B.maxSpin, Math.max(B.minSpin, was) * B.noseSpin);
  } else if (lean > B.pointAt) {   // point first, turning backward: it digs in and pops back, or off sharply to a side
    up = B.digUp; keep = B.digKeep;
    turn = side * (Math.random() < B.backShare ? Math.PI - Math.random() * B.digSpread : B.digSide + Math.random() * B.digSpread);
    spin = B.minSpin * (0.6 + Math.random() * 0.6);
  } else {
    spin = was * 0.4 + B.minSpin * (0.5 + Math.random());   // (the turf catches it and turns it on forward)
    if (lean < B.bellyAt) { up = B.bellyUp; keep = B.bellyKeep; turn = (Math.random() - 0.5) * 2 * B.bellyTurn; }   // flat: a low skid
    else { up = B.sideUp; keep = B.sideKeep; turn = side * (0.5 + Math.random() * 0.5) * B.sideTurn; }   // on a side / the laces: a short skip off line
  }
  ball.vz = -ball.vz * (up[0] + Math.random() * up[1]);
  const a = Math.atan2(ball.vy, ball.vx) + turn, k = Math.hypot(ball.vx, ball.vy) * keep;
  ball.vx = Math.cos(a) * k; ball.vy = Math.sin(a) * k;
  ball.spin = spin; ball.sprl = (ball.sprl || 0) * 0.5;
  ball.wob = Math.sign(turn || 1) * (0.3 + Math.random() * 0.7);   // the way it'll curl as it rolls out
}
// rolling out: it lies across its path and rocks tip to tip, curving round its heavier point; a slow flat spin just before it stops
function ballRoll(dt) {
  const B = BOUNCE;
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  const sp = Math.hypot(ball.vx, ball.vy);
  if (ball.lie == null) { ball.lie = Math.atan2(ball.vy, ball.vx) + Math.PI / 2; ball.rock = 0; }
  if (sp > B.flatAt * YD) {
    const was = ball.rock || 0;
    ball.rock = was + sp / (B.rockYd * YD) * Math.PI * dt;
    ball.spiral = (ball.spiral || 0) + sp / (B.rollR * YD) * dt;
    const curl = (ball.wob || 0) * B.curl * (0.5 + Math.abs(Math.sin(ball.rock))) * dt;
    const vx = ball.vx * Math.cos(curl) - ball.vy * Math.sin(curl);
    ball.vy = ball.vx * Math.sin(curl) + ball.vy * Math.cos(curl); ball.vx = vx;
    ball.lie = Math.atan2(ball.vy, ball.vx) + Math.PI / 2;
    // (the point comes down under it with speed still on: now and then it catches and hops)
    if (Math.cos(was) * Math.cos(ball.rock) < 0 && sp > B.hopSp * YD && Math.random() < B.hop) {
      ball.vz = (B.hopUp[0] + Math.random() * B.hopUp[1]) * S;
      ball.rot = Math.PI / 2; ball.spin = B.minSpin * (0.7 + Math.random() * 0.6); ball.lie = null;
    }
  } else if (sp > B.stillAt * YD) ball.lie += Math.sign(ball.wob || 1) * B.flatSpin * dt;
  const f = Math.max(0, 1 - B.roll * dt);
  ball.vx *= f; ball.vy *= f;
}

function updateBall(dt) {
  if (ball.net) return netBallStep();   // (a kick in the net behind the posts: it carries the ball until it drops off at its foot)
  // a ball that lands in the stands is absorbed by the crowd: it stops, fades and is gone
  if ((ball.loose || ball.inAir) && inStands() && !ball.hasHolder && !(ball.rollOut && state === 'done')) {   // (a dead kick rolling out keeps going off the screen)
    ball.absorbT = (ball.absorbT || 0) + dt;
    if (ball.loose) { ball.vx *= 0.8; ball.vy *= 0.8; ball.vz = Math.min(ball.vz, 0); }
  } else if (!inStands()) ball.absorbT = 0;
  if (!ball.loose) return;
  const wx0 = ball.x, wy0 = ball.y;
  ballTurf(dt, true);
  ballWall(wx0, wy0);
}

// is this man's lock-up real right now (not a stale flag)? A blocker: the man he is locked to / assigned is in reach and is being blocked by him;
// a defender: a blocker locked onto him is in reach
function lockReal(p) {
  const R = BLOCK_RANGE * 1.7;
  if (p.team === 'off') {
    const d = p.lockedTo || p.assign;
    return !!d && !d.action && dist(p, d) <= R && (p.lockedTo === d || (!!d.blockers && d.blockers.includes(p) && clock < (d.blockUntil || 0)));
  }
  if (p.blockers && clock < (p.blockUntil || 0) && p.blockers.some(b => !b.action && dist(b, p) <= R)) return true;
  return [...ols, ...recs, ...rbL()].some(b => b.lockedTo === p && !b.action && dist(b, p) <= R);
}
// --- playable defense ------------------------------------------------------------------
// SIM DEFENSE off (settings, the default): the other team's drives are played live (twoP.ai: twoPlayerBall gives them the ball, SIDE.ctl.off = 'cpu'): aiOffense runs their offense: it writes the
// same `keys` a player would press (snap, handoff, aim and release, steering). Your own presses go to `dkeys` and drive one
// defender (`ud`, switched with O / a click).
// Controlled defenders skip their AI through the wrappers at the bottom; blocked linemen / blitzers use userEngage in updateLine.
const DEF = {
  pre: 1.8,              // seconds the offense waits before it snaps
  backAway: 3.5, maxDrop: 9, deepThrow: 15,   // yards: the QB gives ground when a rusher is this close; never deeper than maxDrop behind the line; a throw this far downfield gets a step up first
  minHold: 1.3,        // seconds after the snap before he'll throw at all
  throwSlow: 0.75,  // exponent on the random roll of the release time (under 1 = skewed later; 1 = even)
  throwAt: [2.5, 4.5],  // the QB's release time range, s after the snap (sooner under pressure)
  rushHeat: 0.55,        // pressure() at which he gets rid of it
  open: 1.6,            // yards of separation a receiver needs before he's thrown to (he waits a beat for one)
  aimErr: 0.018,         // base throw miss, x the distance
  runShare: 0.42,        // chance of a run on a normal down (their tendencies shift it)
  blocked: 0.3,          // x your speed while a receiver / blocker has his hands on you
  userZone: 0.9,        // score bonus (about yards of separation) for throwing at the man or zone you cover
  moveRange: 2.4, moveOdds: 0.65, qbMoves: 0.8,   // a runner tries a move when a defender is this close (yards); their QB tries x as many
  tutRun: 5.5,           // the tutorial's runner never goes faster than this (yd/s)
  misread: 0.14,        // base chance the QB throws to the wrong man (more with a poor QB / coordinator)
  handAt: 0.3,          // seconds after the snap the QB hands it off on a run
  xp: 0.995, fgBase: 0.97, fgPerYd: 0.014, fgMin: 0.18,   // their kicker
  dive: { reach: 1.8, recover: 1.5, range: 4.2 },   // (range = how far from the carrier V can start the dive, YD)   // T: dive tackle (x LUNGE_DIST; time down after a miss)
  hit: { window: 0.6, range: 3 },      // C: the hit stick press (always a hit stick, even on a long shot) stays good this long (s), from this close (yards)
  secure: { window: 0.5, range: 2.4, miss: 0.55, fumble: 0.15 },   // G: secure tackle: x miss chance, x fumble odds (and no strip), yards you can start it from, press window (s)
  oneHandPick: 0.3,      // F in the air: a one-hander holds on x this as often as a two-hand leap (it's mostly a tip)
  jump: { window: 0.35, perfect: 0.65, pick: 0.95, range: 7, base: 0.15, perQ: 0.8 },   // W in the air: timing window (s), q for a perfect jump, pick chance, yards from the ball
  rush: { bull: 0.7, swim: 1.1, drop: 0.3, spin: 0.4, dbK: 2.2, dbSpin: 0.75 },   // spin: chance R beats the block (it's always animated); dbK = x bull / swim progress for a DB (a blitzer, or locked up by a blocker), dbSpin = his spin's chance
   // extra block-shed progress per s while pressing a move; hold A this long to let go and drop
  turn: 1.7,             // x the defender's acceleration while you steer him (changes of direction)
  coast: 2.5,           // 1/s: how fast a defender you aren't steering slows down (momentum is kept when you switch to him)
  reengage: 1.6,        // yards: a dropped lineman can lock up a blocker again
  assist: 1.8,          // x how hard your own tackle dive steers toward the ball carrier (aim assist; 1 = same as the computer's)
  idle: 0.6,            // s with no defensive keys before the computer steers your defender (any key hands him straight back; 0 = never)
  tackleLean: 0.35, leanT: 1.2, leanCone: 0.5,   // a live ball carrier ahead: keys within acos(leanCone) (60 deg) of where you meet him bend tackleLean of the way onto it (leanT = longest look-ahead s)
  ballPath: { cone: 0.2, k: 0.7, look: 24 },   // ball in the air, you steering: keys within acos(cone) of his best catch point bend k of the way onto it (the earliest / highest spot he can get to in time); look = samples along the flight
  pick: { missTackle: 0.75, missYd: 2, reach: 1.35, high: 10 * S, timing: 1.3, magnet: 2.5, magnetQ: 0.3, hands: 1.25, twoHand: 0.95, userHands: 0.99,
          pull: 7, pull0: 0.5, pullAcc: 40, grab: 0.7, grabPerf: 1.4, look: 0.6, carry: 0.75, turnYd: 1.5 },   // turnYd = in the air he only turns to a ball this far behind his back (one closer is caught where his hands are, never spun round for);
          // your R leap: x roll distance, + height the roll still allows, x the timing window, yd/s he drifts toward the ball in the air (x timing q, from q >= magnetQ). The leap keeps his launch momentum: a pick is only won when the ball's path passes within grab + carry yd of where his hands are going; then his hands / lean adjust (pull yd/s, from pull0 of it at pullAcc yd/s/s) toward the path, the drift and the adjustment together at most carry yd (x DEFENDER ASSIST), and it is caught only with hands-to-ball <= grab yd and the ball no higher than his hands
};
const dkeys = {};
const DEF_INPUT = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyC', 'KeyV', 'KeyF', 'KeyG', 'KeyR', 'KeyT', 'Tab'];   // (held: you're steering your defender)
let udInputAt = 0, udAuto = false;   // performance.now() of your last defensive key; udAuto = the computer has your defender this frame
const udIdle = () => !tut && pcrDbIdle() > 0 && performance.now() - udInputAt > pcrDbIdle() * 1000;   // (a Career defensive back: his assignment at once)
// this offensive man is run by the computer: the CPU offense, or a Career teammate (never your Career player; on your own offense outside a Career the player has the ball / the target)
const cpuRun = p => !!p && p.team === 'off' && (SIDE.ctl.off === 'cpu' || (pcrGameOn() && !pcrMineP(p)));
const AI_KEYS = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyC', 'KeyQ'];
let ud = null, udIdx = 0, ai = null;
const defenders = () => [...dl, ...back7];
// two players: the side on the right of the matchup screen plays IJKL (offense or defense), the left side WASD and the usual keys.
// These map the right side's physical keys to the usual (default) codes the game reads.
const PV_RIGHT_OFF = { KeyI: 'KeyW', KeyK: 'KeyS', KeyJ: 'ArrowLeft', KeyL: 'ArrowRight', KeyY: 'KeyR', KeyU: 'KeyE', KeyN: 'KeyC', KeyH: 'KeyG', KeyO: 'KeyQ', KeyB: 'KeyV' };   // (no sprint key: the right side sprints by holding the forward key, J or L, see runAction's sprint)
const PV_RIGHT_DEF = { KeyI: 'KeyW', KeyJ: 'KeyA', KeyK: 'KeyS', KeyL: 'KeyD', KeyY: 'KeyR', KeyU: 'KeyO', KeyN: 'KeyC', KeyH: 'KeyG', KeyB: 'KeyV', KeyO: 'KeyF', KeyM: 'KeyQ' };
const pvpRightOff = () => !homeOff();   // the offense (always "you" here) is the road team, on the right of the matchup screen
// a key press in a two-player game -> { code, def } (def: it steers the defender), or null for keys both players share
const PVP_PRE_SHARED = ['KeyB', 'KeyN'];   // keys the left player keeps before the snap in a two-player game
function pvpKey(e) {
  if (ONL.on) return onlPvpKey(e);
  if (!(SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu') || e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter' || e.code === 'Backspace') return null;
  if (state === 'pre' && PVP_PRE_SHARED.includes(e.code)) return null;   // (before the snap B = field goal / N = hint strip for whoever needs it: the right side's B / N moves only exist in a live play)
  const rightOff = pvpRightOff();
  if (e.code in PV_RIGHT_OFF || e.code in PV_RIGHT_DEF) return { code: (rightOff ? PV_RIGHT_OFF : PV_RIGHT_DEF)[e.code] || 'None', def: !rightOff };
  const c = REMAP[e.code] || e.code;
  return GAME_KEYS.includes(c) ? { code: c, def: rightOff } : null;
}
const udCtl = d => d === ud && SIDE.ctl.def !== 'cpu' && !udAuto;   // (udAuto: you've left him alone, the computer runs him: see defTick)
const AI_DECIDE_T = 0.6;   // s the computer takes to pick kick / punt / go for it (after a turnover too)
const newAi = () => ({ t: 0, wait: 2 + Math.random() * 3, snapped: false, throwAt: 0, truckUntil: 0, aud: false });   // (wait: snaps at a random 2-5 s)
const defDir = () => dirFrom(dkeys.KeyW || dkeys.ArrowUp, dkeys.KeyS || dkeys.ArrowDown, dkeys.KeyA || dkeys.ArrowLeft, dkeys.KeyD || dkeys.ArrowRight);

let udFlight = null;   // while a pass is in the air: { manual: you switched yourself, next: when to re-pick the closest man }
function pickUd(d) { if (!d) return; if (d !== ud) { d.svx = d.vx || 0; d.svy = d.vy || 0; } ud = d; udIdx = defenders().indexOf(d); d.userJump = null; }
// O: the defender nearest the ball (where it's headed while it's in the air); again, and it moves on to the next nearest
function switchDefender(eKey, oKey) {
  if (udFlight) udFlight.manual = true;
  // E / O (U on the right side) once the ball is thrown or run: always the nearest man, never directional
  const near = (eKey || oKey) && !['pre', 'drop', 'pocket'].includes(state);
  if (near && state === 'flight' && !ball.pitch) {   // with the ball in the air: the defender nearest the targeted receiver
    const at = tgt && !tgt.hasBall ? tgt : { x: ball.tx, y: ball.ty };
    const best = defenders().filter(d => d.action !== 'down').sort((a, b) => dist(a, at) - dist(b, at))[0];
    if (best) { pickUd(best); return; }
  }
  const dir = ud && !near && defDir();   // holding a direction (WASD / IJKL) while switching: the nearest defender that way from your man
  if (dir) {
    const from = ud, side = defenders().filter(d => d !== from && d.action !== 'down').map(d => {
      const dx = d.x - from.x, dy = d.y - from.y, len = Math.hypot(dx, dy) || 1, cos = (dx * dir.x + dy * dir.y) / len;
      return { d, cos, score: len * (2 - cos) };   // (nearer and straighter ahead is better)
    }).filter(o => o.cos > 0.35).sort((a, b) => a.score - b.score);
    if (side.length) { pickUd(side[0].d); return; }
  }
  const at = state === 'flight' ? { x: ball.tx, y: ball.ty } : runner || ball;
  const car = state !== 'flight' && (runner || allPlayers().find(p => p.hasBall));
  if (near && car) {   // a carrier: the man most likely to tackle him (likelyTackler, also kick coverage / turnover returns); again = the next most likely
    const pk = likelyTackler(defenders(), car), pk2 = pk === ud ? likelyTackler(defenders(), car, ud) : null;
    if (pk) { pickUd(pk2 || pk); return; }
  }
  const list = defenders().filter(d => d.action !== 'down').sort((a, b) => dist(a, at) - dist(b, at));
  pickUd(list[0] === ud && list[1] ? list[1] : list[0]);
}
function defClick(p) {
  const w0 = screenToWorld(p);
  if (TOUCH && ud && ud.stiffBy && Math.hypot(ud.x - w0.x, ud.y - w0.y) < 2.5 * YD) { saChop(); return; }   // (touch: a tap on your held defender = CHOP)
  const w = w0, best = defenders().sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0];
  if (best && Math.hypot(best.x - w.x, best.y - w.y) < 2.5 * YD && !pcrDbOn()) { if (udFlight) udFlight.manual = true; pickUd(best); if (tut) tutEvent('dswitch'); }
}
// CHOP: your defender held off by a stiff arm (either path: the carrier's lock or the returner's) chops at the arm. In the window (every
// STIFF.chop.every s of the hold, for `window` s: drawDefOverlay flashes it) his grip goes toward tearing it off; a mistimed one gives the runner ground
const saChopWin = (L, now) => ((now - L.t0) % STIFF.chop.every) < STIFF.chop.window;
function saChop() {
  const d = ud, r = d && d.stiffBy, L = r && r.stiffLock, C = STIFF.chop;
  if (!L || L.d !== d || (d.chopAt != null && clock >= d.chopAt && clock < d.chopAt + C.cd) || L.noTug) return;
  d.chopAt = clock;
  const good = saChopWin(L, clock);
  L.grip = Math.max(-0.01, Math.min(1, (L.grip ?? 0.5) + (good ? -C.good : C.bad)));
  popup(d, good ? 'CHOP!' : 'MISTIMED', good ? '#7fe3ff' : '#ff9f1c', undefined, true, true);
  if (good) try { stiffSfx(); } catch (e) {}
}
// your presses while you're on defense (true: handled)
function defKeyDown(e) {
  const c = e.code;
  udInputAt = performance.now(); if (udAuto) udTakeBack();   // (any key: your defender is yours again, at once)
  if (state === 'kick' && kick && !kick.kickoff) return userKickRush(c);   // (their FG / PAT / punt: R leaps, V / Tab dives at it once your rusher is free)
  if (state === 'done' || state === 'sim' || state === 'kickoff' || state === 'kick') return false;
  if (c === 'KeyX') { saChop(); return true; }   // X: CHOP at the arm that's holding you off (in its window)
  if (state === 'picked' && ud && ud.hasBall && udCtl(ud) && ['KeyR', 'KeyF', 'KeyC', 'KeyQ', 'KeyE', 'KeyV', 'Tab'].includes(c)) { returnMove(c); return true; }   // the return: R spin, F juke, C truck, Q stiff arm, E hurdle, V / Tab dive (the pylon near the corner)
  if ((c === 'KeyO' || c === 'KeyE' || c === 'KeyQ') && pcrDbLock()) return true;   // (a Career defensive back: his man only, the coordinator calls it)
  if (pcrDbOn() && pcrDbKey(c)) return true;   // (CAREER defensive back: his technique keys, no switching)
  if (fdbKey(c)) return true;   // (steering a corner / safety: jam, hand fight)
  if (c === 'KeyQ' && state === 'pre') { defAudible(); return true; }   // Q: the defensive audible
  if (c === 'KeyO' || c === 'KeyQ' || c === 'KeyE') { switchDefender(c === 'KeyE', c === 'KeyO'); if (tut) tutEvent('dswitch'); return true; }
  if (state === 'pre') return true;   // (the CPU snaps on its own clock: Space never hurries its snap)
  if (!ud || ud.action === 'down') return true;
  if (c === 'KeyC' || c === 'KeyV' || c === 'KeyG') ud.reqLag = lagRew();   // (online guest: the range is also measured on the picture he saw, lagDist in userTackle. The window still counts from the press reaching the host: the rewound range already covers his delay)
  if (c === 'KeyC') { ud.hitReq = clock; }       // C: the hit stick (game 1's tackle lesson)
  else if (c === 'KeyV') { ud.diveReq = clock; } // V: a dive tackle (game 2)
  else if (c === 'KeyF') { if (state === 'flight') defJump(true); } // F: in the air, a one-handed tip / pick
  else if (c === 'KeyG') ud.secureReq = clock; // G: a secure tackle
  else if (c === 'KeyR') { if (ud.engaged && (dl.includes(ud) || ud.blitz || ud.userBlockUntil > clock)) { userSpin(ud); ftHit('rush'); } else defJump(); }   // R: leap for the ball (a mistimed one can still knock it away); engaged: spin
  return true;
}
// a break-tackle move for the defender you carry the interception with (rolled on contact like any carrier's: tackleMiss)
function returnMove(code) {
  const d = ud;
  if (d.action) return;
  if (code === 'Tab' || code === 'KeyV') {   // dive: for the pylon near the goal line's corner, else forward for the last yards (down where he lands)
    const pyl = d.x < PYLON.dive.depth && d.x > 0 && Math.min(d.y, FW - d.y) < PYLON.dive.range ? (d.y < MID ? 0 : FW) : null;
    if (pyl !== null) { startDive(d, -0.6 * YL, pyl, PYLON.dive.dur, PYLON.dive.lunge); d.act.pylon = true; popup(d, 'PYLON DIVE', '#ffd94a'); }
    else { const L = Math.hypot(d.vx, d.vy) || 1; startDive(d, d.x + (d.vx / L || -1) * 3 * YD, d.y + (d.vy / L || 0) * 3 * YD, 0.4, 2.5 * YD); }
    d.retDive = true;
    return;
  }
  if (code === 'KeyE') {   // hurdle (needs some speed)
    if (Math.hypot(d.vx, d.vy) < 2 * YD || d.hurdleReady > clock) return;
    d.action = 'hurdle'; d.act = { t: 0, dur: HURDLE.userDur, vx: d.vx, vy: d.vy, h: HURDLE.userH, user: false, space: true, cleared: [], style: hurdleStyle(false) }; hurdleWings(d, false);
    d.hurdleReady = clock + HURDLE.cooldown;   // (wings only if he gets over someone: chaseReturner)
    return;
  }
  if (code === 'KeyR' || code === 'KeyF') {
    const dir = defDir(), saved = runner; runner = d;
    try { runAction(code === 'KeyR' ? 'KeyR' : (dir && dir.y < 0 ? 'KeyW' : 'KeyS')); } finally { runner = saved; }
  } else if (code === 'KeyC') d.truckUntil = clock + 0.6;
  else retStiffOn(d, retStiffTgt(d));   // Q: the arm always goes out (on the nearest man closing in, a diver too, else straight ahead)
}
// your return's stiff arm: chasers often leave their feet before they reach STIFF_RANGE, so a man already diving at him counts too
// (a man on his feet is held off in the arm's struggle; a diver's tackle is rolled on contact)
function retStiffTgt(d) {
  return [qb, ...rbL(), ...ols, ...recs].filter(p => (!p.action || (p.action === 'dive' && !p.resolved && !lowTk(p))) && p.x < d.x + 0.3 * YD && dist(p, d) <= STIFF_RANGE)
    .sort((a, b) => dist(a, d) - dist(b, d))[0];   // (a man going at his legs goes under the arm)
}
function retStiffOn(d, ch) {
  if (ch && d.stiffTgt && d.stiffTgt !== ch && d.stiffLock && d.stiffLock.ret) return;   // (one arm: only one man held off at a time)
  d.stiffAt = clock; if (!d.stiff) { d.stiff = { t: 0, t0: clock }; saCount(d); }
  d.stiffTgt = ch || null; d.stiffDiver = false;
  d.saAng = ch ? saAngle(d, ch) : null;   // (the angle, read once: before his dive is cancelled below)
  d.stiffEnd = clock + 0.35;
  if (ch) { ch.tackling = false; ch.resolved = true; }
}
// a returner's stiff arm won: the same reactions as the offense's (shoved down or driven back with his head snapped, rarely the iconic one)
function retShove(d, ch, margin = 0.2) {
  saWon(d, ch, margin);   // (the same outcome table as the offense's: 05)
  stiffSfx();
}
// ...or the chaser tore the arm off and wrapped him up
function retTackled(d, p) {
  msg = 'Arm torn away';
  p.saLoss = { k: pickOf(['rip', 'rip', 'duck', 'grab']), t: clock };   // (looks only: how the wrap-up is drawn)
  tackleSfx(false); wrapTackle(d, p);
  if (puntRet) return puntReturned(d, '');
  return pickEnd(d, `${ball.scoopReturn ? 'TURNOVER!' : 'INTERCEPTED!'}  Tackled on the return`);
}
// C (or the button): a defensive audible before the snap: the coverage / pressure call changes and the defense runs to its new look
// (two a play, like the offense; their offense waits for everybody to get set)
// two players: the defender's audible picks a new call from what his coordinator knows (more stars = more, and better, calls to check into)
function pvpAudibleCall() {
  if (goalLineD()) return coverage;
  const st = (STAFF[defTeam()] || STAFF.KC).dc.stars;
  const pool = [...BASE_COVERAGES.slice(0, 2), ...(st > 2 ? [BASE_COVERAGES[2]] : []), ...(st > 3 ? [BASE_COVERAGES[3]] : []),
                ...BLITZ_COVERAGES.slice(0, st > 4.5 ? 6 : st > 3.5 ? 3 : st > 2.5 ? 1 : 0), ...(st > 4.5 ? [COVER_0] : [])].filter(c => c !== coverage);
  return pick(pool);
}
function defAudible() {
  if (state !== 'pre' || defAudLeft <= 0 || fmBusy() || tut || pcrTutLive()) return;
  defAudLeft--; castFull();
  coverage = (SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu') ? pvpAudibleCall() : pickCoverage(coverage);
  const dOld = defenders().map(p => ({ p, x: p.x, y: p.y }));
  alignDefense(); lbExtraBlitz(); spreadZones(); blitzCover();
  fmRun(dOld);
  ols[2].assign = lbM.blitz ? lbM : pick([dl[1], dl[2]]);
  ols[0].assign = dl[0]; ols[4].assign = dl[3]; dropPickup(); castTrim();
  if (!defenders().includes(ud)) ud = defenders()[udIdx] || lbM;
  popup(ud, 'AUDIBLE', '#ffffff', undefined, true);
  if (ai) ai.t = 0;   // (they take a moment to see the new look)
}
// W with the ball in the air: leap for it. Pressed so the jump peaks as the ball gets there is "well timed" (q 0..1)
// (one: F = a one-hander, mostly a tip; a ball headed for the turf is a dive instead, for R or F)
function defJump(one = false) {
  if (state !== 'flight' || ud.action || ud.userJump || grounded(ud)) return;
  const lineman = dl.includes(ud) && !ud.engaged;   // (R off a block: a lineman leaps with his hands up to bat the pass down)
  // where the ball passes closest to him, how high it is there, and how long until it gets there
  // (a ball too high where it passes him is taken lower on the way down: points inside his reach win over a nearer one he'd never touch)
  let nx = ball.tx, ny = ball.ty, nz = 0, np = 1, nd = Infinity, nsc = Infinity;
  const lag = lagRew(), bp = lag && ball.T > 0 ? Math.max(0, ball.p - lag / 1000 / ball.T) : ball.p;
  for (let i = 0; i <= 24; i++) {
    const p = bp + (1 - bp) * i / 24, x = passX(ball, p), y = passY(ball, p);
    const dd = Math.hypot(x - ud.x, y - ud.y), z = passZ(ball, p);
    const sc = dd + (z > JUMP_REACH ? 1000 + z : 0);
    if (sc < nsc) { nsc = sc; nd = dd; nx = x; ny = y; np = p; nz = z; }
  }
  if (nd > DEF.jump.range * (lineman ? 1.6 : 1) * YD) return;
  if (lineman) { ud.leapBat = true; ud.batRolled = false; }
  const rem = Math.max(0, np - bp) * ball.T, low = nz < DB_DIVE.turfZ;   // (only a ball at his shins: anything higher he jumps for, upright, and reaches down to it)
  // (the same timing the receiver's W uses: the jump peaks as the ball gets there)
  const q = Math.max(0, 1 - Math.abs(rem - (low ? DB_DIVE.dur * 0.5 : JUMP_TIME / 2 + JUMP_TIMING.lead)) / ((low ? DEF.jump.window : JUMP_TIMING.window * (tut ? TUT_CATCH.timing : 1)) * DEF.pick.timing));
  if (Math.abs(nx - ud.x) > 0.15 * YD) ud.face = nx > ud.x ? 1 : -1;
  if (low) {   // headed for the turf: he lays out for it
    startDive(ud, nx, ny, DB_DIVE.dur, Math.max(nd, DB_DIVE.lunge * 0.8));
    ud.recoverUntil = clock + ud.act.dur + 0.3; ud.diveTip = true; ud.act.tipOne = one;
    ud.userJump = { q, done: false, one, dive: true, err: Math.abs(rem - DB_DIVE.dur * 0.5) };
  } else {
    ud.action = 'jump';
    ud.act = { t: 0, dur: JUMP_TIME, h: Math.max(6 * S, Math.min(JUMP_REACH, nz) - 18 * S) };   // (up to the height it'll be at when it gets to him, not higher)
    const sp = Math.min(ud.top || 8 * YD, nd / Math.max(0.25, Math.min(rem, JUMP_TIME)) );   // (he leaps toward it)
    const ux = (nx - ud.x) / (nd || 1), uy = (ny - ud.y) / (nd || 1);
    ud.vx = ud.svx = ux * sp; ud.vy = ud.svy = uy * sp;
    if (one) ud.act.one = true;
    ud.userJump = { q, done: false, one, err: Math.abs(rem - (low ? DB_DIVE.dur * 0.5 : JUMP_TIME / 2 + JUMP_TIMING.lead)) };
    if (lag) ud.act.t = Math.min(lag / 1000, JUMP_TIME * 0.3);   // (the leap began on his screen that long ago: it starts part way up here, so it still peaks with the ball)
  }
  if (ud.userJump) ud.userJump.lag = lag;   // (userPickCheck also measures to the ball he saw)
  ud.eyes = 'ball';
  if (ud.userJump) ud.userJump.look = facesBall(ud);   // (he leapt facing the ball: his eyes stay on it through the leap; his back to it, no perfect pick and worse hands)
  // your leap's timing: hand outlines at his hands, green for perfect, else yellow (a bit early / late) shading to red (way off)
  if (!one) {
    const perfect = q >= DEF.jump.perfect, f = Math.max(0, Math.min(1, q / DEF.jump.perfect));
    const col = perfect ? ICON.col.hands : `rgb(255,${Math.round(74 + 151 * f)},${Math.round(58 + 16 * f)})`;
    popup(ud, perfect ? 'PERFECT JUMP' : rem > JUMP_TIME / 2 ? 'EARLY' : 'LATE', '#ffd94a', undefined, true, false, { k: 'hands', c: col });
  }
}
// a Career defensive back's R press by how far it was off the ideal moment (s): perfect (eyes on the ball, hands on it) = a pick pickP of the time, else a drop;
// good = today's odds x goodK. In the pick lesson either one always picks it
const PICK_TIME = { perfect: 0.12, good: 0.25, pickP: 0.85, goodK: 1.3 };
// at the top of his leap: a well-timed one almost always comes down with it, a mistimed one at least gets a hand on it
function userPickCheck(dt = 0) {
  const d = ud, j = d && d.userJump;
  if (!j || j.done || SIDE.ctl.off !== 'cpu') return;
  if (d.action !== 'jump' && !(j.dive && d.action === 'dive')) { if (j.won) return pickLost(d, j); j.done = true; return; }
  if (j.look) pickFace(d);   // (eyes on the ball all the way up)
  if (j.won) return pickCarry(d, j, dt);   // (the pick is already his: carry his hands to the ball, caught only when they get there)
  if (!j.dive && j.q >= DEF.pick.magnetQ && dt > 0) {   // a well-timed leap drifts in under the ball (the better the timing, the more)
    const gx = ball.x - d.x, gy = ball.y - d.y, g = Math.hypot(gx, gy), m = Math.min(g, DEF.pick.magnet * diffX('astDef') * YD * j.q * dt, pickCapLeft(j));
    if (g > 0.05 * YD && m > 0) { d.x += gx / g * m; d.y += gy / g * m; clampField(d); j.cd = (j.cd || 0) + m; }
  }
  if (d.act.t < d.act.dur * (tut ? 0.1 : 0.35)) return;
  const rk = reachK(d) * (tut ? TUT_PICK.reach : 1);   // (tutorial: a much bigger window)
  let dd = dist(d, ball) / rk, bz = ball.z;
  if (j.lag) { const h = histAt(j.lag); if (h) { const dh = Math.hypot(d.x - h.ball[0], d.y - h.ball[1]) / rk; if (dh < dd) { dd = dh; bz = h.ball[2]; } } }   // (an online guest's leap: the ball where his screen had it, if that's closer)
  if (dd <= DEFLECT_RANGE * (1.3 + 0.8 * j.q) * DEF.pick.reach * (j.dive ? 0.7 : 1) && (j.dive || bz <= (d.reachZ || 44 * S) * rk + d.z + 12 * S + DEF.pick.high + (tut ? TUT_PICK.high : 0))) {
    // catching ratings decide the pick; a one-hander is mostly a tip. Whatever he doesn't hold on to is a tip.
    const ctc = rm(d, 'ctc', 'ball'), base = (j.q >= DEF.jump.perfect ? DEF.jump.pick : DEF.jump.base + DEF.jump.perQ * j.q) * (j.look ? 1 : PICK_BLIND);
    // (his own jump: fewer tips and more picks by the same amount, the better his ball skills the more of it)
    const pickP = Math.max(0, Math.min(0.97, Math.min(0.95, base * ctc * (j.one ? DEF.oneHandPick : 1)) * pcrPerkK(d, 'dbHawk') + JUMP_SKILL.flat + JUMP_SKILL.per * (ctc - 1)));   // (BALL HAWK: a Career defensive back holds on to more)
    const twoHands = !j.one && dd <= DEFLECT_RANGE * DEF.pick.hands;   // (the ball's right in his hands: that's a pick, tips are for a ball just out of reach)
    const perfect = (j.q >= DEF.jump.perfect && !j.dive && j.look) || ftPickAuto();   // (perfect timing: whenever the ball is in reach it is a pick, one hand or two, whatever his hands; the rookie's first R press too)
    const inPath = pickPathIn(d, j);
    if (inPath) ftPickUsed();   // (a ball his leap can't reach doesn't use up the rookie's sure pick)
    const tm = !pcrDbMe(d) ? 0 : j.err <= PICK_TIME.perfect && j.look ? 2 : j.err <= PICK_TIME.good ? 1 : 0, lesson = tm > 0 && pcrTutLive(), k = tm ? PICK_TIME.goodK : 1;
    if (lesson || (inPath && (tm === 2 || (tut || perfect ? (tut || Math.random() < 0.99) : ((udCtl(d) && dd <= DEFLECT_RANGE * DEF.pick.hands && Math.random() < DEF.pick.userHands) || (twoHands && Math.random() < DEF.pick.twoHand * k) || Math.random() < pickP * k))))) {   // (a path out of his reach is never a pick: tip or miss)
      // (rolled once: the pick is his, but it is only caught where his hands really are: pickCarry takes them to the ball first)
      j.won = { perf: j.q >= DEF.jump.perfect && dd <= DEFLECT_RANGE * DEF.pick.hands, v: 0 };
      j.sure = tm === 2 || lesson; j.lesson = lesson; j.drop = tm === 2 && !lesson && Math.random() >= PICK_TIME.pickP;
      d.diveTip = false;
      return pickCarry(d, j, 0);
    }   // (a perfectly timed leap with both hands on it is all but a sure pick; the tutorial's lesson: a jump near the ball is always a pick)
    j.done = true;
    if (j.dive) { if (dbTouch(d, true, HAND.reach * 1.5)) applyTip(d); return; }
    if (dbTouch(d, true, HAND.reach * (tut ? TUT_PICK.reach : 1))) applyTip(d);   // (a leap's tip needs the ball inside his one-hander's reach, the catch's own test)
  } else if (d.act.t >= d.act.dur * 0.95) { j.done = true; }   // (A6: a leap with the ball never in reach doesn't use up the rookie's sure pick)
}
// a leaping / diving picker turns to the ball only once it is turnYd behind his back: the ball passing his body never flips his hands to his other side mid-catch
function pickFace(d) { const f = d.face || 1; if ((ball.x - d.x) * f < -DEF.pick.turnYd * YD) { d.face = -f; if (d.act) d.act.face = d.face; } }
// where a picking defender's hands are (the spot a pick is drawn in them: see updateBall's air-catch hold): out at the fingertips on a dive, up ahead of him on a leap
function pickHands(d) {
  return d.action === 'dive' && d.act ? diveHands(d, figReach(d, 22 * S)) : { x: d.x + figX(d, 10 * S) * (d.face || 1), y: d.y };
}
// move a man (and a dive's own path, so it never pops) by up to v px toward (x, y)
function pickShift(d, x, y, step) {
  const gx = x - d.x, gy = y - d.y, g = Math.hypot(gx, gy);
  if (g < 1e-3 || step <= 0) return;
  const m = Math.min(g, step), ox = d.x, oy = d.y;
  d.x += gx / g * m; d.y += gy / g * m; clampField(d);
  if (d.action === 'dive' && d.act && d.act.fx != null) { const sx = d.x - ox, sy = d.y - oy; d.act.fx += sx; d.act.tx += sx; d.act.fy += sy; d.act.ty += sy; }
}
// px of in-air adjustment this leap has left (the drift and the hands' carry share one cap)
function pickCapLeft(j) { return Math.max(0, DEF.pick.carry * diffX('astDef') * YD - (j.cd || 0)); }
// the ball is in his hands' reach: within grab yd and (a leap) no higher than his hands at his height now
function pickInHands(d, j, h) {
  if (Math.hypot(ball.x - h.x, ball.y - h.y) > DEF.pick.grab * YD) return false;
  return !!j.dive || ball.z <= (d.reachZ || 44 * S) * reachK(d) + d.z + 12 * S;
}
// does the ball's path still to come pass within grab + the cap left of where his hands go on his launch momentum (before his leap / dive ends)?
function pickPathIn(d, j) {
  const h = pickHands(d), r = DEF.pick.grab * (j.q >= DEF.jump.perfect && j.look ? DEF.pick.grabPerf : 1) * YD + pickCapLeft(j);
  const rem = (1 - ball.p) * ball.T, look = Math.max(0, Math.min(rem, DEF.pick.look, d.act ? d.act.dur - d.act.t : rem));
  const vx = d.action === 'dive' ? 0 : d.vx || 0, vy = d.action === 'dive' ? 0 : d.vy || 0;   // (a dive's flight carries his hands in pickHands itself)
  for (let i = 0; i <= 12; i++) {
    const t = look * i / 12, p = Math.min(1, ball.p + t / ball.T);
    const x = passX(ball, p), y = passY(ball, p);
    if (Math.hypot(x - h.x - vx * t, y - h.y - vy * t) <= r) return true;
  }
  return false;
}
// a won user pick: his hands / lean adjust (eased, speed-capped, at most the cap left) toward the earliest point still to come on the ball's path they can get to; caught there
function pickCarry(d, j, dt) {
  const P = DEF.pick, grab = P.grab * YD;
  let h = pickHands(d);
  if (pickInHands(d, j, h)) return pickGrab(d, j);
  if (ball.p >= 1 || (d.act && d.act.t >= d.act.dur)) return pickLost(d, j);
  if (dt <= 0) return;
  const vMax = P.pull * diffX('astDef') * YD, left = pickCapLeft(j);
  j.won.v = Math.min(vMax, Math.max(j.won.v, vMax * P.pull0) + P.pullAcc * YD * dt);
  if (left <= 0) return;
  const rem = (1 - ball.p) * ball.T, look = Math.max(dt, Math.min(rem, P.look, d.act ? d.act.dur - d.act.t : rem));   // (only a point he gets to before his leap / dive is over)
  const vx = d.action === 'dive' ? 0 : d.vx || 0, vy = d.action === 'dive' ? 0 : d.vy || 0;
  for (let i = 1; i <= 12; i++) {   // (the hands go to meet it, never chase it from behind; no reachable point = no adjustment)
    const t = look * i / 12, p = Math.min(1, ball.p + t / ball.T);
    const x = passX(ball, p), y = passY(ball, p);
    const hx = h.x + vx * t, hy = h.y + vy * t;
    if (Math.hypot(x - hx, y - hy) - grab * 0.5 - Math.min(vMax * t, left) <= 0) {
      const ox = d.x, oy = d.y;
      pickShift(d, d.x + x - hx, d.y + y - hy, Math.min(j.won.v * dt, left));
      j.cd = (j.cd || 0) + Math.hypot(d.x - ox, d.y - oy);
      break;
    }
  }
  pickFace(d);
  h = pickHands(d);
  if (pickInHands(d, j, h)) return pickGrab(d, j);
}
function pickGrab(d, j) {
  j.done = true;
  if (j.drop) {   // (timed perfectly and it still gets away: off his hands into the turf, never a catch for them)
    popLoose(d, 'Dropped the pick!', 0, BAT_SPIKE.spread); ball.spiked = true; for (const r of catchers()) ball.tried.add(r); return; }
  const res = intercept(d, !!(j.dive || j.lesson));
  if (j.won.perf && d.hasBall) popup(d, 'PERFECT PICK', '#7dff8a');   // (a perfectly timed leap that comes down with it: only called once he really has it, intercept can still refuse on height / a contested ball)
  return res;
}
// his hands never got there (the ball landed / went by, or his leap / dive ended): no pick; a tip if a hand still reaches it
function pickLost(d, j) {
  if (j.lesson && !grounded(d)) return pickGrab(d, j);   // (the pick lesson: a good press is always his)
  j.done = true; j.lost = true;
  if (tgt && dist(d, tgt) <= DEF.pick.missYd * YD && Math.random() < DEF.pick.missTackle) d.pickTkOk = runPid;   // (a missed leap beside the catcher: his landing is free to wrap him up, see userTackle)
  if (grounded(d) || (d.action !== 'jump' && d.action !== 'dive')) return;
  if (dbTouch(d, true, HAND.reach * (j.dive ? 1.5 : tut ? TUT_PICK.reach : 1))) applyTip(d);
}

let tryFlip = null;   // after a pick six / scoop and score played live: the side that scored ('you' / 'opp'), whose try is next (proceed gives it the ball first)
let koUdAt = null;   // the runStart of the kick return where the second player's cover man was picked
// each frame on defense: keep a defender selected, and let a back seven man who crosses the line rush (or drop out of it)
function udTakeBack() {   // the computer had your defender: you get him back with the momentum he has
  udAuto = false;
  if (ud) { ud.svx = ud.vx || 0; ud.svy = ud.vy || 0; }
}
function defTick(dt) {
  if (DEF_INPUT.some(k => dkeys[k])) udInputAt = performance.now();
  const auto = state !== 'pre' && udIdle();   // (before the snap he just stands where you put him)
  if (auto !== udAuto) { if (auto) udAuto = true; else udTakeBack(); }
  if (SIDE.ctl.off === 'cpu' && msg) msg = msg.replace(/^(Release to throw|Drag the QB circle).*$/, '');   // (the offense's prompts aren't yours on defense)
  if (!ud || !defenders().includes(ud)) ud = defenders()[udIdx] || lbM;
  if (pcrDbOn()) pcrDbUd();   // (CAREER defensive back: his man is ud, always)
  if ((SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu') && kickoffPlay && state === 'run' && runner && koUdAt !== runStart) {   // two players, a kick return: only the kicker is the computer's, the other player steers the cover man nearest the returner
    koUdAt = runStart;
    pickUd(defenders().filter(d => !d.action && !d.isKicker).sort((a, b) => dist(a, runner) - dist(b, runner))[0]);
  }
  if (state === 'flight' && !tut && SETTINGS.autoSwitch && !pcrDbOn()) {   // a pass in the air: you're the defender closest to where it's headed (unless you've picked someone yourself since the throw)
    if (!udFlight) { udFlight = { manual: false, next: 0 }; }
    if (!udFlight.manual && !ud.action && performance.now() >= udFlight.next) {
      udFlight.next = performance.now() + 150;
      const at = { x: ball.tx, y: ball.ty }, near = defenders().filter(d => d.action !== 'down' && !(d.engaged && dl.includes(d))).sort((a, b) => dist(a, at) - dist(b, at))[0];
      if (near && near !== ud) pickUd(near);
    }
  } else udFlight = null;
  if (state === 'pre' && !ud.action && !bannerUp()) {   // before the snap you can shuffle around, but not past the ball into the offense's side
    userDefMove(ud, dt);
    // (pinned at the line he stops dead: no running start into the backfield. Only linemen and blitzers may stand on the ball.)
    const lim = los + (dl.includes(ud) || ud.blitz || ud.role === 'CB' ? 0.4 : 1.1) * YL;   // (a press corner lines up on the ball; he was getting shoved back off it every frame)
    if (ud.x < lim) { ud.x = lim; ud.svx = ud.svy = 0; ud.vx = ud.vy = 0; ud.mom = 0; }
  }
  if (back7.includes(ud) && (state === 'drop' || state === 'pocket')) {
    if (!ud.blitz && ud.x < los + YL && !pcrDbNoBlitz()) {
      Object.assign(ud, { blitz: true, edge: Math.abs(ud.y - MID) > 3 * YD, side: Math.sign(ud.y - MID) || 1, rush: ud.rush || (ud.role === 'LB' ? 9 : 9.5) * YD, rushV: 0, push: YD, shedAt: 99, shed: false, rbHit: false, gapY: null });
    } else if (ud.blitz && !ud.engaged) {   // (a disguised blitzer starts off the ball: he only drops out of the blitz once you back him up past where he was at the snap)
      if (ud.bx0Pid !== runPid) { ud.bx0Pid = runPid; ud.bx0 = ud.x; }
      if (ud.x > Math.max(los + 2.5 * YL, ud.bx0 + 1.5 * YL)) ud.blitz = false;
    }
  }
}

// free movement for the player you control (no AI): WASD at his top speed, and the tackle moves once the ball carrier is close
function userDefMove(d, dt) {
  const px = d.x, py = d.y;
  if (clock < (d.frozenUntil || 0) || d.stiffBy) return;
  let dir = defDir();
  if (dir && d.man && ftDefHelp(d)) { const t = d.man, tx = t.x - d.x, ty = t.y - d.y, tl = Math.hypot(tx, ty) || 1; if (tl > YD) { const k = FIELD_TUT.defHelp, nx = dir.x + k * tx / tl, ny = dir.y + k * ty / tl, nl = Math.hypot(nx, ny) || 1; FT_DH.x = nx / nl; FT_DH.y = ny / nl; dir = FT_DH; } }   // (A6: a small lean toward his man, game 1's first defensive drive)
  if (dir && state === 'flight' && !ball.pitch && DEF.ballPath.k > 0) dir = ballPathDir(d, dir);
  else if (dir && state === 'run' && runner && runner.team !== d.team && !runner.awaiting && DEF.tackleLean > 0) dir = carrierLean(d, dir);   // (a pass in the air: your keys toward it take him onto its catch point)
  // pressed up on his man at the snap, your defender jams him automatically (a landed jam holds the receiver and slows him off the line)
  if (!d.jamTried && (state === 'drop' || state === 'pocket') && d.man && !d.man.action && back7.includes(d) && pcrDbAutoJam(d)) {
    const r = d.man, dj = dist(d, r);
    if (dj <= JAM_RANGE * 1.6) { d.jamTried = true; if (Math.random() < JAM.chance * rm(d, 'str', 'jam') / rm(r, 'agi', 'jamEvade') * jamBody(r, d)) landJam(r, d); }
    else if (clock > 0.6) d.jamTried = true;
  }
  // blockers assigned to you (receivers on a run, a QB scramble) really lock on: they engage, you're slowed, and you shed him in a moment
  let blockSc = 1, ubl = null;
  if (!dl.includes(d)) d.engaged = false;
  if (state === 'run' && runner && runner.team === 'off' && !runner.awaiting && !kickoffPlay) {
    const bl = blockerPool().filter(b => b !== runner && b.assign === d && !b.action && !(b.stunUntil > clock) && dist(b, d) <= BLOCK_RANGE * 1.2);
    if (bl.length && clock >= (d.userFreeUntil || 0)) {
      if (!(d.userBlockUntil > clock)) d.userBlockUntil = clock + (1 + Math.random() * 1.5) * (d.role === 'LB' ? 0.65 : 1) * (bl.length > 1 ? 1.4 : 1) / Math.sqrt(rm(d, 'str', 0.15));
      if (clock < d.userBlockUntil) { blockSc = DEF.blocked; ubl = bl; for (const b of bl) b.engaged = b.moving = true; d.engaged = true; userBlockMove(d, dt); }   // (the blockers are placed on him below, after his step: updateBlocker holds still while the lock is yours)
      else { for (const b of bl) { b.stunUntil = clock + 0.8; b.assign = null; if (b.rbp && b.rbp.t === d) b.rbp.rel = true; missMark(b, d); } d.userFreeUntil = clock + 1.5; d.userBlockUntil = 0; d.freedAt = clock; }   // (shed: his stalk is over, so the playbook never walks him straight back into a man he can't lock up for 1.5 s)
    }
  }
  blockSc *= pcrDbSpdK(d);   // (CAREER defensive back: beaten / bit, an on-time flip, CLOSING SPEED)
  if (dir) steer(d, d.x + dir.x * 10 * YD, d.y + dir.y * 10 * YD, effTop(d, Math.max(d.top, d.zoneTop || 0)) * blockSc, (d.accel || 12 * YD) * DEF.turn * blockSc, dt);   // (always at a sprint; DEF.turn = snappier cuts than the AI's)
  else { const k = Math.max(0, 1 - DEF.coast * dt); d.svx *= k; d.svy *= k; d.x += d.svx * dt; d.y += d.svy * dt; }   // (no keys: he coasts on the momentum he had, e.g. the moment you switch to him)
  const face0 = d.face;
  clampField(d); setVelocity(d, px, py, dt);
  d.face = face0;   // (setVelocity flips him on any tiny sideways drift: running straight up or down the field he rocked back and forth; only a real sideways run turns him, below)
  if (ubl) {   // locked up: his blockers stay on his runner's side of him, like a computer defender's block (pursue), one owner of the spot
    const dx = runner.x - d.x, dy = runner.y - d.y, dd = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < ubl.length; i++) { const b = ubl[i], off = ubl.length > 1 ? (i ? 1 : -1) * 0.3 * YD : 0;
      moveToward(b, d.x + dx / dd * BLOCK_RANGE * 0.8 - dy / dd * off, d.y + dy / dd * BLOCK_RANGE * 0.8 + dx / dd * off, 9 * YD * dt);
      if (Math.abs(d.x - b.x) > 0.15 * YD) b.face = d.x >= b.x ? 1 : -1; }
  }
  // a loose ball just out of reach: your defender lays out for it
  if ((state === 'loose' || state === 'fumble') && ball.loose && !d.action && clock >= (d.recoverUntil || 0) && ball.z < 24 * S && dist(d, ball) > 0.8 * YD && dist(d, ball) < 3.2 * YD) {
    startDive(d, ball.x + (ball.vx || 0) * 0.15, ball.y + (ball.vy || 0) * 0.15, DB_DIVE.dur, Math.max(dist(d, ball), DB_DIVE.lunge * 0.7));
    d.recoverUntil = clock + DB_DIVE.dur + 0.4;
  }
  if (Math.abs(d.vx) > (blockSc < 1 ? 2.5 : 0.5) * YD) d.face = d.vx > 0 ? 1 : -1;   // (locked up with a blocker: no flipping back and forth on the small shoves)
  d.eyes = state === 'flight' || state === 'run' ? 'ball' : 'qb';
  if (state === 'run' && runner && runner.team === 'off') userTackle(d, runner);
}
// the best spot to attack a pass in the air: the earliest point on its way down he can get to in time with it still within his leap
// (the high point), else where it lands
function ballCatchPoint(d) {
  const n = DEF.ballPath.look, top = effTop(d, Math.max(d.top, d.zoneTop || 0));
  for (let i = 1; i <= n; i++) {
    const p = ball.p + (1 - ball.p) * i / n, x = passX(ball, p), y = passY(ball, p);
    const z = passZ(ball, p), t = (p - ball.p) * ball.T;
    if (z <= JUMP_REACH && Math.hypot(x - d.x, y - d.y) <= top * t + DEFLECT_RANGE) return { x, y };
  }
  return { x: ball.tx, y: ball.ty };
}
function carrierLean(d, dir) {   // a live ball carrier ahead: bend your heading onto where you meet him (his spot + his speed x the time you need)
  const rx = runner.x - d.x, ry = runner.y - d.y, rd = Math.hypot(rx, ry);
  if (rd < 0.5 * YD) return dir;
  const t = Math.min(DEF.leanT, rd / Math.max(1, d.top)), ix = rx + (runner.vx || 0) * t, iy = ry + (runner.vy || 0) * t, il = Math.hypot(ix, iy) || 1;
  if (dir.x * ix / il + dir.y * iy / il < DEF.leanCone) return dir;   // (only while your keys already point at him)
  const k = DEF.tackleLean * diffX('astDef'), x = dir.x + k * ix / il, y = dir.y + k * iy / il, m = Math.hypot(x, y) || 1;
  return { x: x / m, y: y / m };
}
function ballPathDir(d, dir) {   // bend your heading onto the catch point when you're already steering roughly at it
  const c = ballCatchPoint(d), dx = c.x - d.x, dy = c.y - d.y, L = Math.hypot(dx, dy);
  if (L < 0.3 * YD) return dir;
  const ux = dx / L, uy = dy / L;
  if (dir.x * ux + dir.y * uy < DEF.ballPath.cone) return dir;
  const k = Math.min(1, DEF.ballPath.k * diffX('astDef')), x = dir.x + (ux - dir.x) * k, y = dir.y + (uy - dir.y) * k, m = Math.hypot(x, y) || 1;
  return { x: x / m, y: y / m };
}
function userLunge(d, c, reach, hit) {
  const spd = Math.hypot(d.svx, d.svy), cs = Math.hypot(c.vx, c.vy) || 1;
  const notBehind = ((d.x - c.x) * c.vx + (d.y - c.y) * c.vy) / (dist(d, c) * cs || 1) > -0.2;
  d.hitStick = hit; d.hitSpeed = spd / d.top; d.secure = false;
  const fr = Math.min(1, spd / Math.max(1, d.top)), mom = 0.7 + 0.5 * fr + 0.2 * (d.mom || 0);   // (a dive off a run goes further, and takes longer, than one from a standstill)
  const dur = (hit ? 0.26 : 0.32) * (0.85 + 0.3 * fr);
  const lead = diveEta(d, c.x, c.y);   // (lead him over the dive's real length: no launching the wrong way and swinging round)
  // he launches at the carrier (where he'll be when it lands), never away from him, and covers the whole gap when it's in reach, so the contact is where he lands (no sliding off the wrong way and snapping onto him)
  const lk = hit ? 0.35 : 1;   // (the hit stick leads him only a little: a long lead had him launch off to the side first, then swing back into the carrier)
  const aimT = tackleAim(d, c, lead * lk);
  let ax = aimT.x, ay = aimT.y;
  if ((ax - d.x) * (c.x - d.x) + (ay - d.y) * (c.y - d.y) < 0) { ax = c.x; ay = c.y; }
  if (hit) {   // never more than 35 degrees off the straight line to him
    const ca = Math.atan2(c.y - d.y, c.x - d.x), aa = Math.atan2(ay - d.y, ax - d.x), off = wrapAngle(aa - ca), lim = 0.6;
    if (Math.abs(off) > lim) { const L = Math.hypot(ax - d.x, ay - d.y), na = ca + Math.sign(off) * lim; ax = d.x + Math.cos(na) * L; ay = d.y + Math.sin(na) * L; }
  }
  const base = LUNGE_DIST * reach * mom * (hit ? 1.3 : 1) * (notBehind ? 1 : BEHIND_REACH);
  const feel = DIVE_FEEL.min + (1 - DIVE_FEEL.min) * Math.min(1, Math.hypot(d.vx || 0, d.vy || 0) / DIVE_FEEL.fullSpeed);
  startDive(d, ax, ay, dur, Math.max(base, Math.min(Math.hypot(ax - d.x, ay - d.y), base * 1.25) / feel));
  d.tackling = true; d.resolved = false; d.lungeAt = clock; d.recoverUntil = clock + 0.95;
  d.tkStyle = hit ? (Math.random() < TKV.fold ? 'fold' : 'hit') : Math.random() < TKV.hug ? 'hug' : 'wrap'; d.lowDive = false;   // (your tackle is picked by your button: no gator roll sprung on you at contact; hug / fold are the same tackle, drawn differently)
  ooTk(d);
  if (Math.abs(c.x - d.x) > 0.15 * YD) { d.face = c.x > d.x ? 1 : -1; if (d.act) d.act.face = d.face; }   // (always squared up to the ball carrier himself, not the spot he's led to)
}
function userTackle(d, c) {
  const pickFree = d.pickTkOk === runPid && !d.action;   // (a mistimed leap he landed from within missYd of the catcher: the recovery does not hold the tackle back)
  if (d.action || grounded(d) || (clock < (d.recoverUntil || 0) && !pickFree) || c.awaiting || c.action === 'down' || c.action === 'slide' || (c.action === 'dive' && c.runDive)) return;
  if (c === qb && ucShield()) return;   // (no hit stick at the snap exchange under center)
  const dd = d.reqLag ? lagDist(d, c, d.reqLag) : dist(d, c);   // (online guest's press: the closer of now and what he saw)
  const hk = pcrTutHitOn() ? PCR.tut.hit : null;   // (the Career hit stick lesson: a wider reach and window)
  if (d.hitReq && clock - d.hitReq < DEF.hit.window * (hk ? hk.winK : 1) && dd <= DEF.hit.range * YD * (hk ? hk.reachK : 1)) { d.hitReq = 0; d.userDive = false; return userLunge(d, c, 1, true); }   // T: the hit stick
  if (d.diveReq && (d.engaged || d.userBlockUntil > clock)) d.diveReq = 0;   // (locked up with a blocker: no dive until you shed him)
  if (d.diveReq && clock - d.diveReq < 0.25 && dd <= DEF.dive.range * YD) { d.diveReq = 0; userLunge(d, c, DEF.dive.reach, false); d.userDive = true; d.recoverUntil = clock + DEF.dive.recover; return; }   // F: dive from a distance
  if (d.secureReq && clock - d.secureReq < DEF.secure.window && dd <= DEF.secure.range * YD) { d.secureReq = 0; d.userDive = false; userLunge(d, c, 1, false); d.secure = true; return; }   // G: wrap up, no stick
  if (dd <= LUNGE_RANGE) { d.userDive = false; d.pickTkOk = 0; userLunge(d, c, 1, false); }   // close enough: he wraps up on his own
}
// a lineman (or blitzer) locked up with a blocker: toward the ball = bull rush, around = swim, away = let go and drop out
const TUT_LINE_K = 8;   // the line lesson: bull / swim wear the lone blocker down this many times faster
const TUT_LINE_SAG = 0.6;   // the line lesson: block time the lone blocker loses per second with no move at all
const tutLineK = () => typeof tut !== 'undefined' && tut && tutStep() && tutStep().lineLesson ? TUT_LINE_K : 1;
const rushDbK = d => back7.includes(d) ? DEF.rush.dbK : 1;   // (a DB uses the line's moves with a bigger effect: DEF.rush.dbK)
function userEngage(r, eng, dt) {
  if (r.action === 'down') return false;   // (a lineman on the ground can't bull / swim / drop)
  const goal = runner || qb, dx = goal.x - r.x, dy = goal.y - r.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const dir = defDir();
  if (tutLineK() > 1 && r.shedAt < 50) r.shedAt -= TUT_LINE_SAG * dt;   // (the line lesson: the lone blocker's block falls apart on its own too)
  if (!dir) { r.dropT = 0; return false; }
  const along = dir.x * ux + dir.y * uy, side = Math.abs(dir.x * uy - dir.y * ux);
  if (along < -0.5) {
    r.dropT = (r.dropT || 0) + dt;
    if (r.dropT < DEF.rush.drop) return false;
    r.dropT = 0;
    for (const b of eng) { b.assign = null; b.lockedTo = null; b.stunUntil = clock + 0.5; b.engaged = false; }
    r.engaged = false; r.shed = true; r.freedAt = clock; r.dropped = clock;
    popup(r, 'DROPS', '#7fe3ff');
    return true;
  }
  r.dropT = 0;
  if (r.shedAt < 50) {
    if (along > 0.5) { if (r.userMove !== 'bull') popup(r, 'BULL RUSH', '#ffd94a', undefined, true); r.userMove = r.move = 'bull'; r.shedAt -= DEF.rush.bull * dt * tutLineK() * rushDbK(r); r.bullFx = 0.15; }
    else if (side > 0.5) { if (r.userMove !== 'swim') popup(r, 'SWIM MOVE', '#ffd94a', undefined, true); r.userMove = r.move = 'swim'; r.shedAt -= DEF.rush.swim * dt * tutLineK() * rushDbK(r); if (!(r.swimLeft > 0)) r.swimLeft = DL_SWIM.anim; }
  }
  return false;
}
// any other defender of yours a blocker has locked up (a linebacker / DB on a run): the same moves eat into his block time
// (toward the ball = bull rush, around = swim; R = spin, userSpin)
function userBlockMove(d, dt) {
  if (d.action === 'down') return;
  const goal = runner || qb, dir = defDir();
  if (!dir || !goal) return;
  const dx = goal.x - d.x, dy = goal.y - d.y, L = Math.hypot(dx, dy) || 1, along = (dir.x * dx + dir.y * dy) / L, side = Math.abs(dir.x * dy - dir.y * dx) / L;
  if (along > 0.5) { if (d.userMove !== 'bull') popup(d, 'BULL RUSH', '#ffd94a', undefined, true); d.userMove = d.move = 'bull'; d.userBlockUntil -= DEF.rush.bull * dt * rushDbK(d); d.bullFx = 0.15; }
  else if (side > 0.5) { if (d.userMove !== 'swim') popup(d, 'SWIM MOVE', '#ffd94a', undefined, true); d.userMove = d.move = 'swim'; d.userBlockUntil -= DEF.rush.swim * dt * rushDbK(d); if (!(d.swimLeft > 0)) d.swimLeft = DL_SWIM.anim; }
}
// R while locked up with a blocker: a spin. Always animated; it beats the block only some of the time
function userSpin(r) {
  if (r && r.engaged && !r.action && !(r.spinFx > 0) && r.userBlockUntil > clock) {   // (blocked off the line: a win frees him at once)
    r.spinFx = 0.5; r.userMove = r.move = 'spin';
    if (Math.random() < (back7.includes(r) ? DEF.rush.dbSpin : DEF.rush.spin) * rm(r, 'str', 'quickWin')) { r.userBlockUntil = clock + 0.15; popup(r, 'SPIN MOVE', '#ffd94a', undefined, true); }   // (the tornado only when the spin beats the block)
    return;
  }
  if (!r || !r.engaged || r.action || r.spinFx > 0 || !(r.shedAt < 50)) return;
  r.spinFx = 0.5; r.userMove = r.move = 'spin';
  if (Math.random() < (back7.includes(r) ? DEF.rush.dbSpin : DEF.rush.spin) * rm(r, 'str', 'quickWin')) { r.shedAt = Math.min(r.shedAt, clock + 0.3); popup(r, 'SPIN MOVE', '#ffd94a', undefined, true); }
}
// a free rusher you steer yourself; walk a dropped lineman back into a blocker to lock up again
function userRushMove(r, dt, px, py) {
  if (r.action === 'down') return;   // (on the ground: no steering, no re-engaging)
  const dir = defDir();
  steer(r, r.x + (dir ? dir.x : 0) * 10 * YD, r.y + (dir ? dir.y : 0) * 10 * YD, Math.max(r.rush || 0, r.top), r.accel || 12 * YD, dt);
  clampField(r); setVelocity(r, px, py, dt);
  if (Math.abs(r.vx) > 0.5 * YD) r.face = r.vx > 0 ? 1 : -1;
  if (r.dropped && dir && clock - r.dropped > 0.6) {
    const b = ols.filter(o => !o.action && !(o.stunUntil > clock) && (!o.assign || o.assign.shed) && dist(o, r) < DEF.reengage * YD).sort((p, q) => dist(p, r) - dist(q, r))[0];
    if (b && (b.x - r.x) * dir.x + (b.y - r.y) * dir.y > 0) { r.shed = false; r.dropped = 0; r.move = null; r.shedAt = clock + 1.8; b.assign = r; popup(r, 'ENGAGES', '#7fe3ff'); }
  }
}

// --- formations (Football_Offensive_Formations.pdf; the Wishbone is left out on purpose) ---------------------------
// Each formation: personnel code, QB alignment, every slot (k = label, on = on the line of scrimmage / off = ~1 yd off or in the
// backfield, d = yards behind the line, w = yards from the center (+ = strong / TE side), role = who fills it: formPersonnel),
// strengths / weaknesses, its common plays (good pairings) and bad = calls that don't fit it (weak coordinators still call them).
// sit = how well it fits each situation (formSit), pass = share of pass calls from it, sack = sim sack scale.
// Used by: the roster's formation view (drawFormView), the OC page (ocFavForm / ocCalls) and simulated drives (formCall).
const FORM = {
  favPass: { SHOTGUN: 3, SINGLEBACK: 1.6, PISTOL: 1.4, EMPTY: 0.8 },   // an OC's favorite, by his run / pass tendency (weights)
  favRun: { 'I-FORM': 2.6, SINGLEBACK: 2, PISTOL: 1.4, 'PRO SET': 1.1 },
  favGo: { EMPTY: 1.8, 'I-FORM': 1.4 },   // (go-for-it-on-4th coordinators lean a little more on these)
  favW: 2.2,          // sim: how much more often he lines up in his favorite
  favGain: 1.03,      // sim: gain x in his favorite (his players know it best)
  sitSharp: 3,        // sim: a sharp OC (skill 1) picks the formation that fits the down and distance far more (weight ^ (1 + sitSharp x skill))
  sitGain: 0.12,      // sim: gain x (1 + sitGain x (fit - 0.6)) for how well the formation fits the situation
  goodCall: [0.5, 0.95],   // chance the play called fits the formation, OC skill 0 -> 1 (the rest: a bad pairing from f.bad)
  good: { gain: 1.06, inc: -0.025 },   // a call that fits: gain x, incompletion odds +
  bad: { gain: 0.84, inc: 0.06 },      // a call that doesn't
  fb: { blk: 0.4, ctc: 0.2, spd: 0.2, agi: 0.2 },   // default fullback: balance of blocking (priority), catching, speed, agility
  fbOlSpd: 0.6,       // (an OL's SPEED is on the linemen's scale: counted at this share)
};
const FORM_OL = [['LT', -3], ['LG', -1.5], ['C', 0], ['RG', 1.5], ['RT', 3]].map(([k, w]) => ({ k, on: true, d: 0, w, role: 'OL' }));
const FORMS = [
  { id: 'I-FORM', name: 'I-FORMATION', short: 'I-FORM', pers: '21', qb: 'UNDER CENTER', backs: 'FB + TB in a line',
    slots: [...FORM_OL, { k: 'TE', on: true, d: 0, w: 4.5, role: 'TE' }, { k: 'X', on: true, d: 0, w: -14, role: 'WR' },
            { k: 'QB', d: 0.9, w: 0, role: 'QB' }, { k: 'FB', d: 5.5, w: 0, role: 'FB' }, { k: 'TB', d: 8, w: 0, role: 'RB' }, { k: 'Z', d: 1, w: 11, role: 'WR' }],
    variants: 'Heavy: 22 (a 2nd TE for the flanker). Offset I: the FB shifts beside the TB to change the run strength.',
    strengths: 'Downhill power running; the lead blocker adds a body at the point of attack; play-action off the run fake is very convincing.',
    weaknesses: 'Predictable, so defenses load the box; only 2-3 receivers in routes; slower to throw than spread looks.',
    bestFor: 'Power runs, play-action', drawback: 'Predictable run look',
    notes: 'Ruled the 70s through the 2000s; now mostly short yardage, goal line and play-action. Strong side = the TE side.',
    sit: { norm: 0.6, short: 0.9, goal: 0.85, long: 0.2, two: 0.15 }, pass: 0.35, sack: 1,
    plays: [{ n: 'Iso', t: 'run', how: 'FB leads straight through the hole onto the linebacker; the TB follows him between the tackles.' },
            { n: 'Power O', t: 'run', how: 'The backside guard pulls (sometimes with the FB) and leads through the hole off the tackle.' },
            { n: 'Toss Sweep', t: 'run', how: 'QB pitches to the TB, who runs wide behind pulling linemen and the FB.' },
            { n: 'Counter', t: 'run', how: 'The backs show one way, then a guard and tackle pull the other way to lead the run.' },
            { n: 'PA Boot', t: 'pass', how: 'Fake to the TB, QB rolls out the edge and throws to the TE, the flat or a crosser.' },
            { n: 'PA Deep Post', t: 'pass', how: 'The run fake pulls the linebackers and safeties up; the X runs a post behind them.' }],
    bad: [{ n: 'Four Verticals', t: 'pass', why: 'only 2-3 receivers can get into routes' }, { n: 'Bubble Screen', t: 'pass', why: 'no slot receiver to throw it to' },
          { n: 'Read Option', t: 'run', why: 'the QB is under center: nothing to read from' }] },
  { id: 'SINGLEBACK', name: 'SINGLEBACK (ACE)', short: 'SINGLEBACK', pers: '11', qb: 'UNDER CENTER', backs: '1 RB',
    slots: [...FORM_OL, { k: 'TE', on: true, d: 0, w: 4.5, role: 'TE' }, { k: 'X', on: true, d: 0, w: -14, role: 'WR' },
            { k: 'QB', d: 0.9, w: 0, role: 'QB' }, { k: 'SL', d: 1, w: -8, role: 'SLOT' }, { k: 'Z', d: 1, w: 11, role: 'WR' }, { k: 'RB', d: 5.5, w: 0, role: 'RB' }],
    variants: 'Ace: 12 (1 RB, 2 TE, 2 WR) is the classic look. 10 (4 WR) spreads the field.',
    strengths: 'Balanced run and pass; easy to shift or motion into other looks; extra blockers when two TEs are used.',
    weaknesses: 'A lone back means fewer lead blockers than the I; blitzes can stress the protection.',
    bestFor: 'Balanced zone runs and play-action', drawback: 'Fewer lead blockers',
    notes: 'Shifts and motion disguise the strong side. Under center makes play-action and downhill zone runs more natural than the gun.',
    sit: { norm: 0.85, short: 0.6, goal: 0.5, long: 0.4, two: 0.4 }, pass: 0.5, sack: 1,
    plays: [{ n: 'Inside Zone', t: 'run', how: 'The line blocks zones, not men; the RB reads the blocks and takes the best crease between the guards and tackles.' },
            { n: 'Stretch Zone', t: 'run', how: 'The whole line flows sideways; the RB runs wide and cuts up through the best lane.' },
            { n: 'Draw', t: 'run', how: 'A pass-looking drop, then a delayed handoff to the RB up the middle.' },
            { n: 'PA Dagger', t: 'pass', how: 'Run fake, then a rollout or a deep dig behind the linebackers.' },
            { n: 'Curl-Flat', t: 'pass', how: 'Quick, high-percentage curl / flat or slant throws off a 3-step drop.' },
            { n: 'RB Screen', t: 'pass', how: 'The QB drops, lets the rush come, and dumps it to the RB behind blockers.' }],
    bad: [{ n: 'Iso', t: 'run', why: 'there is no fullback to lead' }, { n: 'Four Verticals', t: 'pass', why: 'a blitz swamps the lone-back protection' }] },
  { id: 'SHOTGUN', name: 'SHOTGUN', short: 'SHOTGUN', pers: '11', qb: '5-7 YDS BACK', backs: '1 RB (offset)',
    slots: [...FORM_OL, { k: 'TE', on: true, d: 0, w: 4.5, role: 'TE' }, { k: 'X', on: true, d: 0, w: -14, role: 'WR' },
            { k: 'SL', d: 1, w: -8, role: 'SLOT' }, { k: 'Z', d: 1, w: 11, role: 'WR' }, { k: 'QB', d: 6, w: 0, role: 'QB' }, { k: 'RB', d: 5.5, w: 3.4, role: 'RB' }],
    variants: '10 (4 WR) on passing downs; 12 (2 TE) for more run.',
    strengths: 'The QB sees the whole defense with more time to read; great for RPOs and quick throws; spreads defenders out.',
    weaknesses: 'The snap can sail or be fumbled; fewer lead blockers, so short-yardage power is harder; runs develop more slowly.',
    bestFor: 'Passing, RPOs, quick game', drawback: 'Snap risk; weaker power run',
    notes: 'Most of today\'s snaps come from the gun. The deeper the QB, the more time he gets, but the riskier the snap.',
    sit: { norm: 0.85, short: 0.35, goal: 0.4, long: 0.9, two: 0.9 }, pass: 0.72, sack: 0.9,
    plays: [{ n: 'Zone Read RPO', t: 'run', how: 'The QB reads a defender: hands off, keeps, or pulls it and throws quick by what he does.' },
            { n: 'Draw', t: 'run', how: 'The line sets to pass, then the RB takes a delayed handoff through the middle.' },
            { n: 'Pin & Pull', t: 'run', boom: true, how: 'A quick pitch to the offset back: covered linemen pin their men inside, uncovered ones pull around to lead him to the edge.' },   // (boom = boom-or-bust in the sims, RBP.pin.sim)
            { n: 'Slant / Hitch', t: 'pass', how: 'Short routes thrown in 3 steps or fewer to beat pressure.' },
            { n: 'Mesh', t: 'pass', how: 'Two receivers cross shallow in opposite directions; the QB takes the open one vs man or zone.' },
            { n: 'Four Verticals', t: 'pass', how: 'All four receivers go deep and stretch the safeties; good vs Cover 3 and Cover 2.' },
            { n: 'Bubble Screen', t: 'pass', how: 'A quick throw behind blockers to get a playmaker the ball in space.' }],
    bad: [{ n: 'Power O', t: 'run', why: 'too few lead blockers for downhill power' }, { n: 'QB Sneak', t: 'run', why: 'the QB is 5-7 yards from the line' },
          { n: 'PA Boot', t: 'pass', why: 'a run fake from the gun sells little' }] },
  { id: 'PISTOL', name: 'PISTOL', short: 'PISTOL', pers: '11', qb: '3-4 YDS BACK', backs: '1 RB directly behind',
    slots: [...FORM_OL, { k: 'TE', on: true, d: 0, w: 4.5, role: 'TE' }, { k: 'X', on: true, d: 0, w: -14, role: 'WR' },
            { k: 'SL', d: 1, w: -8, role: 'SLOT' }, { k: 'Z', d: 1, w: 11, role: 'WR' }, { k: 'QB', d: 3.5, w: 0, role: 'QB' }, { k: 'RB', d: 6.5, w: 0, role: 'RB' }],
    variants: '12 (2 TE) and 21 (a fullback offset beside the RB).',
    strengths: 'The RB gets a downhill start either way; the QB sees like the gun but can still fake handoffs; great for zone read and option runs.',
    weaknesses: 'Less QB depth than the gun for deep drops; at its best only with a QB who can run or read well.',
    bestFor: 'Zone and option runs with play-action', drawback: 'Less drop depth for deep passes',
    notes: 'Created by Chris Ault at Nevada in 2004. The straight-behind back hides which side the run is going.',
    sit: { norm: 0.8, short: 0.55, goal: 0.5, long: 0.5, two: 0.5 }, pass: 0.5, sack: 1,
    plays: [{ n: 'Inside Zone', t: 'run', how: 'The RB runs downhill behind the guards, reads the blocks and cuts to open space.' },
            { n: 'Outside Zone', t: 'run', how: 'The line flows sideways; the RB aims for the edge and cuts up.' },
            { n: 'Read Option', t: 'run', how: 'The QB reads the end man: hands off to the RB or keeps it and runs.' },
            { n: 'Counter Trey', t: 'run', how: 'A guard and tackle pull the opposite way from the RB\'s first step.' },
            { n: 'Play-Action', t: 'pass', how: 'The run fake with the RB straight behind looks just like the handoff.' },
            { n: 'Stick', t: 'pass', how: 'Quick game as in the gun: slants, hitches and stick.' }],
    bad: [{ n: '7-Step Deep Shot', t: 'pass', why: 'too little drop depth for a long-developing deep drop' }, { n: 'Toss Sweep', t: 'run', why: 'the back is too deep to win the edge' }] },
  { id: 'EMPTY', name: 'EMPTY SET (5-WIDE)', short: 'EMPTY', pers: '00', qb: '5-7 YDS BACK', backs: 'None',
    slots: [...FORM_OL, { k: 'X', on: true, d: 0, w: -15, role: 'WR' }, { k: 'Z', on: true, d: 0, w: 15, role: 'WR' },
            { k: 'SL', d: 1, w: -10.5, role: 'SLOT' }, { k: 'SL', d: 1, w: -6.5, role: 'RBX', tag: 'RB' }, { k: 'SL', d: 1, w: 9, role: 'SLOT' }, { k: 'QB', d: 6, w: 0, role: 'QB' }],
    variants: '01 (a TE for a WR) or 10 with the RB split out as a receiver (the RB is one of the slots here).',
    strengths: 'Five receivers to cover; forces defenders into matchups; opens lanes for QB scrambles and draws.',
    weaknesses: 'Only 5 linemen against 6+ rushers; no back to chip or pick up blitzers; the ball has to come out fast.',
    bestFor: '3rd and long, two-minute drill', drawback: 'Pass protection is thin',
    notes: 'A 3x2 look: trips on one side, doubles on the other. Exactly 7 on the line; the QB and 3 slots are off it.',
    sit: { norm: 0.4, short: 0.2, goal: 0.3, long: 1, two: 0.95 }, pass: 0.92, sack: 1.35,
    plays: [{ n: 'Mesh', t: 'pass', how: 'Shallow crossers pick off man defenders; a deep route is added to beat zone.' },
            { n: 'Four Verticals', t: 'pass', how: 'Four go deep with the fifth underneath as the outlet.' },
            { n: 'Stick', t: 'pass', how: 'The inside man stops at 5-6 yards while another goes to the flat; the QB reads the defender.' },
            { n: 'Flood', t: 'pass', how: 'Deep, intermediate and flat routes on one side overload the zone.' },
            { n: 'Bubble Screen', t: 'pass', how: 'A quick throw to a slot behind blockers in space.' },
            { n: 'QB Draw', t: 'run', how: 'With no back, the QB takes off through the gaps when defenders drop into coverage.' }],
    bad: [{ n: 'Inside Zone', t: 'run', why: 'there is no running back in the backfield' }, { n: 'Max-Protect Deep Shot', t: 'pass', why: 'only 5 blockers and no back to chip' }] },
  { id: 'PRO SET', name: 'PRO SET (SPLIT BACKS)', short: 'PRO SET', pers: '21', qb: 'UNDER CENTER', backs: '2 RB split',
    slots: [...FORM_OL, { k: 'TE', on: true, d: 0, w: 4.5, role: 'TE' }, { k: 'X', on: true, d: 0, w: -14, role: 'WR' },
            { k: 'Z', d: 1, w: 11, role: 'WR' }, { k: 'QB', d: 0.9, w: 0, role: 'QB' }, { k: 'RB', d: 5, w: -2.5, role: 'RB' }, { k: 'RB', d: 5, w: 2.5, role: 'SPLIT' }],
    variants: 'Near / Far and Strong / Weak: a back shifted toward or away from the TE.',
    strengths: 'Balanced; either back can carry, lead block or protect; good for play-action and screens.',
    weaknesses: 'The backs are further from the line than in the I, so interior blocking is less direct; it tells the defense you\'re balanced.',
    bestFor: 'Balanced runs, screens and swing passes', drawback: 'Backs farther from the line',
    notes: 'Comes from the old T-formation; a standard set in the 60s-80s, now mostly a two-back variant.',
    sit: { norm: 0.65, short: 0.55, goal: 0.4, long: 0.35, two: 0.3 }, pass: 0.45, sack: 0.9,
    plays: [{ n: 'Toss Sweep', t: 'run', how: 'A pitch to one RB running outside, with the other RB leading.' },
            { n: 'Off-Tackle Power', t: 'run', how: 'A handoff at the tackle with the other back and a pulling guard blocking.' },
            { n: 'Dive', t: 'run', how: 'A quick handoff straight at the gap between the guard and center.' },
            { n: 'Draw', t: 'run', how: 'A pass look, then a delayed handoff up the middle.' },
            { n: 'Flare / Swing', t: 'pass', how: 'A back releases to the flat for a quick catch out of the backfield.' },
            { n: 'Play-Action', t: 'pass', how: 'Fake to either back, then throw deep or over the middle.' }],
    bad: [{ n: 'Iso', t: 'run', why: 'split backs give no lead blocker in line with the hole' }, { n: 'Four Verticals', t: 'pass', why: 'only two wide receivers' }] },
  { id: 'GOAL LINE', name: 'GOAL LINE / HEAVY', short: 'GOAL LINE', pers: '22', qb: 'UNDER CENTER', backs: 'FB + TB, 2 TE',
    slots: [...FORM_OL, { k: 'TE', on: true, d: 0, w: -4.5, role: 'WING', tag: 'WING' }, { k: 'TE', on: true, d: 0, w: 4.5, role: 'TE' },
            { k: 'QB', d: 0.9, w: 0, role: 'QB' }, { k: 'FB', d: 3, w: 0, role: 'FB' }, { k: 'TB', d: 5, w: 0, role: 'RB' }, { k: 'WR', d: 1, w: 12, role: 'WR' }],
    variants: 'Jumbo: an extra lineman replaces the WR (eligible or not by his number and alignment).',
    strengths: 'The most blockers; best chance to move the pile a yard or two; play-action can free a TE in the end zone.',
    weaknesses: 'Very little passing threat; defenses answer with 8+ near the line; little room to run.',
    bestFor: 'Short yardage, goal line', drawback: 'Little passing threat',
    notes: 'Defenses bring their own goal line package. Tackle-eligible: a gadget where a tackle reports eligible and slips out.',
    sit: { norm: 0.05, short: 1, goal: 1, long: 0.02, two: 0.02 }, pass: 0.2, sack: 0.7,
    plays: [{ n: 'QB Sneak', t: 'run', how: 'The QB takes the snap and dives straight behind the center and guards.' },
            { n: 'Dive / Iso', t: 'run', how: 'The FB or TB hits the A or B gap behind a lead block.' },
            { n: 'Power', t: 'run', how: 'A guard pulls and leads the TB at the point of attack off the tackle.' },
            { n: 'Toss', t: 'run', how: 'A pitch to the TB running wide while the TE and FB seal the edge.' },
            { n: 'PA Corner / Flat', t: 'pass', how: 'The run fake draws the defense in; the TE slips to the corner or the flat.' },
            { n: 'Fade', t: 'pass', how: 'A lofted back-shoulder or fade to the outside WR in single coverage.' }],
    bad: [{ n: 'Mesh', t: 'pass', why: 'one receiver: nobody to cross with' }, { n: 'Stretch Zone', t: 'run', why: 'no room to run wide into a crowded front' }] },
];
const FORM_BY = Object.fromEntries(FORMS.map(f => [f.id, f]));
const FORM_RULES = [   // the alignment rules from the guide (shown on the roster's formation page)
  '11 on the field: at least 7 on the line, no more than 4 in the backfield. One man may be in motion at the snap.',
  'Eligible = the two end men + the backfield. A WR on the line outside the TE covers him, so the flanker sets a yard off.',
]
// the situation a play is called in: goal line, short yardage, long (3rd / 4th and long), two-minute, or normal
const formSit = c => c.hurry ? 'two' : c.pos >= 95 || (c.togo <= 2 && c.pos >= 90) ? 'goal' : c.togo <= 2 ? 'short' : c.togo >= 8 && c.down >= 3 ? 'long' : 'norm';
// a team's offensive coordinator's favorite formation: from his run / pass and 4th-down tendencies, the pick within them set by his name
// (a hired coordinator brings his own; STAFF[k].oc.form overrides it)
function ocFavForm(team) {
  const s = STAFF[team] || STAFF.KC, t = tendOf(team);
  if (s.oc.form && FORM_BY[s.oc.form]) return FORM_BY[s.oc.form];
  const W = Object.entries(t.pass ? FORM.favPass : FORM.favRun).map(([k, w]) => [k, w * (t.fourth >= 1.5 ? FORM.favGo[k] || 1 : 1)]);
  let r = seeded(strHash(String(s.oc.name)) % 1000003 + 13)() * W.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of W) if ((r -= w) <= 0) return FORM_BY[k];
  return FORM_BY[W[0][0]];
}
// his go-to calls from a formation (OC page): a sharp coordinator's both fit it, a weak one's include a bad pairing
function ocCalls(team, f) {
  const s = STAFF[team] || STAFF.KC, r = seeded(strHash(String(s.oc.name) + f.id) % 1000003 + 5), sk = ocSkillOf(team), good = FORM.goodCall[0] + (FORM.goodCall[1] - FORM.goodCall[0]) * sk;
  const pickR = L => L[Math.floor(r() * L.length)];
  return ['run', 'pass'].map(t => {
    const ok = f.plays.filter(p => p.t === t), bad = f.bad.filter(p => p.t === t);
    return r() < good || !bad.length ? { ...pickR(ok), good: true } : { ...pickR(bad), good: false };
  });
}
// simulated play: the formation he lines up in and the call from it. c = { down, togo, pos, hurry }, ocS = coordinator skill 0..1
function formCall(key, ocS, c, pass) {
  const fav = ocFavForm(key), sit = formSit(c);
  const w = FORMS.map(f => Math.pow(f.sit[sit], 1 + FORM.sitSharp * ocS) * (pass ? f.pass : 1 - f.pass) * (f === fav ? FORM.favW : 1));
  let r = Math.random() * w.reduce((a, b) => a + b, 0), f = FORMS[0];
  for (let i = 0; i < FORMS.length; i++) if ((r -= w[i]) <= 0) { f = FORMS[i]; break; }
  const t = pass ? 'pass' : 'run', ok = f.plays.filter(p => p.t === t), bad = f.bad.filter(p => p.t === t);
  const good = !bad.length || !ok.length ? !!ok.length : Math.random() < FORM.goodCall[0] + (FORM.goodCall[1] - FORM.goodCall[0]) * ocS;
  const play = pick(good ? ok : bad.length ? bad : ok) || { n: t === 'run' ? 'Run' : 'Pass' };
  const K = good ? FORM.good : FORM.bad, D = dcSimCall(pass);   // (DEF_CALLS: the defense's call, through its counters only)
  const oL = pass ? ocLevel(key) - 3 : 0;   // (his book's size, a small nudge on passes)
  return { f, play, good, sack: f.sack * (D ? D.s : 1), inc: K.inc + (D ? D.i : 0) - OC_LV.simInc * oL, gain: K.gain * (1 + FORM.sitGain * (f.sit[sit] - 0.6)) * (f === fav ? FORM.favGain : 1) * depthSimK(key, f) * (D ? D.g : 1) * (1 + OC_LV.sim * oL) * styleX('sim'),
           tag: `[${f.short}: ${play.n.toUpperCase()}${D ? ' vs ' + D.show : ''}]`, dc: D && D.c };
}
// who lines up where for a team (your roster's formation view, the live fullback, the sims): your depth chart's locked slots first
// (depthLocks: show = keep a hurt locked man in his slot, for the roster view only), then starters, the rules from the formation notes
function formPersonnel(team, f, show = false) {
  const R = (ROSTER[team] || []).filter(p => !isOut(p)), used = new Set(), st = startersOf(team);
  const lk = depthLocksF(team, f, show), map = chartSlotsOf(f), out = map.map(k => (k && lk[k]) || null);
  for (const p of out) if (p) used.add(p);
  const av = (...g) => R.filter(p => g.includes(p.group) && !used.has(p));
  const take = p => { if (p) used.add(p); return p || null; };
  const best = L => L.slice().sort((a, b) => (b.stars || 0) - (a.stars || 0))[0];
  const a = p => p.raw || p.at || {};
  const fbScore = p => { const x = a(p), ol = p.group === 'OL', K = FORM.fb;
    return K.blk * (ol ? ((x.blk || 8) + (x.rbk || 8)) / 2 : (x.str || 8)) + K.ctc * (ol ? 3 : (x.ctc || 8)) + K.spd * (x.spd || 8) * (ol ? FORM.fbOlSpd : 1) + K.agi * (x.agi || x.bal || (x.spd || 8) * 0.8); };
  const order = ['QB', 'OL', 'RB', 'RBX', 'TE', 'WR', 'SPLIT', 'FB', 'WING', 'SLOT'];
  for (const role of order) f.slots.forEach((s, i) => {
    if (s.role !== role || out[i]) return;
    let p = null;
    if (role === 'QB') p = av('QB')[0];
    else if (role === 'OL') p = av('OL').find(q => st.has(q) && q.tag === s.k) || av('OL').find(q => st.has(q)) || av('OL')[0];   // (his tagged spot first)
    else if (role === 'RB' || role === 'RBX') p = av('RB')[0];
    else if (role === 'TE') p = av('TE')[0];
    else if (role === 'WR') p = av('WR')[0];
    else if (role === 'SPLIT') p = av('RB')[0] || best(av('TE'));   // (split backs: the two best backs, else a back and a tight end)
    else if (role === 'FB') p = av('TE', 'RB', 'OL').filter(q => !(q.group === 'OL' && st.has(q))).sort((x, y) => fbScore(y) - fbScore(x))[0];
    else if (role === 'WING') p = av('TE').sort((x, y) => (y.wt || 0) - (x.wt || 0))[0] || av('OL').filter(q => !st.has(q)).sort((x, y) => (x.wt || 999) - (y.wt || 999))[0];   // (the bigger TE, else the smaller backup lineman)
    else if (role === 'SLOT') p = av('WR')[0] || av('TE')[0] || av('RB')[0];
    out[i] = take(p);
  });
  return out;   // (null = not enough players: an unnamed walk-on)
}
// the formation drawn as a diagram: navy = on the ball, orange = off; squares = linemen, circles = skill players
// o.ps = the players per slot (names under the marks), o.hits = an array to collect click boxes
const FORM_COL = { on: '#24406e', off: '#d9822b', field: '#dfe9cf', line: 'rgba(80,110,70,0.5)' };
function drawFormation(f, x, y, w, h, o = {}) {
  const big = !!o.ps, los = o.los != null ? o.los : y + h * (big ? 0.27 : 0.22), sx = w / 41, sy = o.sy != null ? o.sy : (h - (los - y) - (big ? 72 : 12)) / 7.2, INK = '#3b3320', hand = !!o.hand;   // (o.los / o.sy: the binder's fitted layout; o.hand: pencil X-and-O look)
  const lat = v => Math.sign(v) * (Math.min(Math.abs(v), 5) * 2 + Math.max(0, Math.abs(v) - 5) * 0.85);   // (the line is spread out so the names fit; wide men pulled in)
  ctx.save();
  if (hand) { ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(90,140,210,0.28)'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 1; k < 9; k++) penLine(x + 6, y + k * h / 9, x + w - 6, y + k * h / 9, 300 + k, 0.7); ctx.stroke(); penOutline(x, y, w, h, 41, INK, 2.2); ctx.strokeStyle = INK; ctx.lineWidth = 2; }   // (a ruled notebook square, pencil edge)
  else {
  ctx.fillStyle = FORM_COL.field; ctx.fillRect(x, y, w, h); ctx.strokeStyle = FORM_COL.line; ctx.lineWidth = 1;
  for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x, y + k * h / 6); ctx.lineTo(x + w, y + k * h / 6); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, w, h); }
  ctx.beginPath(); penDashLine(x + 4, los, x + w - 4, los, 77, 8, 5, 0.8); ctx.stroke();   // (the line of scrimmage: pencil dashes)
  ctx.fillStyle = 'rgba(59,51,32,0.55)'; ctx.font = `bold ${big ? 13 : 10}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('DEFENSE', x + w / 2, y + (big ? 14 : 9)); ctx.textAlign = 'right'; if (big) ctx.fillText('LINE OF SCRIMMAGE (dashed)', x + w - 8, o.hand ? y + h - 12 : y + 14);   // (the playbook's diagram: bottom corner, its STAMP buttons sit in the top ones)
  const cx = x + w / 2, r = big ? 15 : 7;
  f.slots.forEach((s, i) => {
    const px = cx + lat(s.w) * sx, py = los + (s.on ? r + 2 : r + 2 + s.d * sy), fill = s.on ? FORM_COL.on : FORM_COL.off;
    if (hand) {   // (a marker O, a pencil box for a lineman; the label in pencil)
      const sd = i * 13 + 7, mk = '#2a62b0'; ctx.fillStyle = '#fffdf4'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (s.role === 'OL') { ctx.beginPath(); penPoly([[px - r, py - r], [px + r, py - r], [px + r, py + r], [px - r, py + r], [px - r, py - r]], sd, 1.1); ctx.fill(); ctx.strokeStyle = mk; ctx.lineWidth = 2.6; ctx.stroke(); }
      else { penEllipse(px, py, r, r, sd); ctx.fill(); ctx.strokeStyle = mk; ctx.lineWidth = 2.6; ctx.stroke(); penEllipse(px + 0.8, py - 0.6, r - 1.5, r - 1.2, sd + 3); ctx.lineWidth = 1; ctx.stroke(); }
      if (s.k === 'C') { ctx.fillStyle = '#8a5a2b'; penEllipse(px, py - r - 5, 6, 3.5, sd + 5); ctx.fill(); }   // (the ball)
      ctx.fillStyle = INK; ctx.font = `bold ${s.k.length > 2 ? 10 : 12}px monospace`; ctx.textAlign = 'center'; ctx.fillText(s.k, px, py + 1);
      if (o.pts) o.pts.push([px - r, py - r], [px + r, py + r]);
    } else {
    ctx.fillStyle = fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    if (s.role === 'OL') { ctx.fillRect(px - r, py - r, r * 2, r * 2); ctx.strokeRect(px - r, py - r, r * 2, r * 2); }
    else { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    if (s.k === 'C') { ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(px, py - r - 4, big ? 6 : 4, big ? 3.5 : 2.5, 0, 0, Math.PI * 2); ctx.fill(); }   // (the ball)
    ctx.fillStyle = '#fff'; ctx.font = `bold ${big ? (s.k.length > 2 ? 10 : 12) : 7}px monospace`; ctx.textAlign = 'center'; ctx.fillText(s.k, px, py + 1); }
    if (!big) return;
    // (on-the-line men: name above the mark, staggered so neighbours don't overlap; off the ball: below it)
    const p = o.ps[i], nm = p ? p.name.split(' ').filter(w => !/^(JR|SR|II|III|IV|V)\.?$/i.test(w)).slice(-1)[0].toUpperCase() : 'UNNAMED', up = s.on, stag = up && (s.k === 'LG' || s.k === 'RG' || s.role === 'TE' || s.role === 'WING') ? 26 : 0;
    const ly = up ? py - r - 8 - stag : py + r + 11;
    ctx.fillStyle = p ? INK : 'rgba(59,51,32,0.5)'; ctx.font = `bold ${TOUCH ? 15 : 11}px monospace`; ctx.fillText(nm, px, ly, 72);
    ctx.fillStyle = '#b07a10'; ctx.font = `bold ${TOUCH ? 12 : 10}px monospace`; ctx.fillText(p ? `${p.group}${s.tag && s.tag !== p.group ? '/' + s.tag : ''} ${p.stars || 0}★` : 'WALK-ON', px, up ? ly - 12 : ly + 12, 72);
    const top = up ? ly - 19 : py - r, bot = up ? py + r : ly + 18;
    if (o.pts) o.pts.push([px, top], [px, bot]);
    if (o.hits && p) o.hits.push({ p, b: { x: px - 36, y: top, w: 72, h: bot - top } });
  });
  if (big) {   // legend
    const ly = y + h - 18; ctx.textAlign = 'left'; ctx.font = 'bold 12px monospace';
    ctx.fillStyle = FORM_COL.on; ctx.fillRect(x + 12, ly - 7, 14, 14); ctx.fillStyle = INK; ctx.fillText('ON THE BALL (on the line)', x + 32, ly);
    ctx.fillStyle = FORM_COL.off; ctx.beginPath(); ctx.arc(x + 270, ly, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; ctx.fillText('OFF THE BALL (~1 yd off / backfield)', x + 284, ly);
    ctx.textAlign = 'right'; ctx.fillText('SQUARE = LINEMAN', x + w - 12, ly);
  }
  ctx.restore();
}
// the roster offense tab in FORMATION view (see "roster formation view" in 10-screens.js)
const formView = () => rosterView.side === 'off' && rosterUI.view === 'form' && !rosterView.statsOnly && rosterView.sel == null && unlOn('form');   // (simple cards until FORMATIONS opens)

// live plays: how each formation lines up in the game (reset). gun = shotgun snap, qbD / rb.d / fb.d = yards (YD) behind the line,
// rb.w / fb.w = yards to the side (rb on its random side, a fullback on the other), te(roll) = tight ends, shape = the two sides outside-in
// (only for the two-back / goal line sets: three men on the sides + the fullback), split = the back lines up as a receiver, shift = the
// pre-snap formation shift may run, w = extra pick weight. SHOTGUN keeps the old shotgun looks (its back can split out: then it's EMPTY).
const LIVE_FORM = {
  SHOTGUN: { gun: true, shift: true },
  SINGLEBACK: { gun: false, rb: { d: 6, w: 0 }, te: r => r < 0.35 ? 2 : 1, split: false, shift: true },
  PISTOL: { gun: true, qbD: 3.2, rb: { d: 5.9, w: 0 }, te: r => r < 0.2 ? 2 : 1, split: false, shift: true },
  EMPTY: { gun: true, te: r => r < 0.1 ? 1 : 0, split: true },
  'I-FORM': { gun: false, rb: { d: 8.1, w: 0 }, fb: { d: 5.7, w: 0, role: 'FB' },   // (FB and TB stacked straight behind the QB, a step deeper each)
             shape: { a: ['WR'], b: ['WR', 'TE'] }, split: false },
  'PRO SET': { gun: false, rb: { d: 5.4, w: 2.4 }, fb: { d: 5.4, w: 2.4, role: 'SPLIT' }, shape: { a: ['WR'], b: ['WR', 'TE'] }, split: false },
  'GOAL LINE': { gun: false, rb: { d: 5.6, w: 0 }, fb: { d: 3.9, w: 0.7, role: 'FB' }, shape: { a: ['TE'], b: ['WR', 'TE'] }, split: false },
};
const LIVE_FB = { block: 0.6, routes: ['Flat', 'Hitch', 'Slant'], num: '44' };   // fullback on a pass: stays in to block this often, else one of these short releases
const LIVE_OFF_BALL = 1.5;   // yd a receiver on a tight end's side sets off the line
function liveFormPick() {
  const c = sheetCtx(), oc = ocSkill(), fav = ocFavForm(offTeam());
  const gunOK = patMode === null && los < FIELD - 3 * YL;
  const hurry = (c.q === 2 || c.q >= 4) && c.secs <= lateS(120) && (c.q === 2 || c.trail > 0);
  const milk = c.q >= 4 && c.trail < 0 && c.secs <= CLOCK_OUT.secs;   // (protecting a lead late: no empty sets)
  const sit = formSit({ down: c.down, togo: c.togo, pos: c.pos, hurry });
  const sharp = hurry && SIDE.ctl.off !== 'cpu' && stT('Two-Minute Professor', 'off') ? 2 : 1;   // (Two-Minute Professor: sharper formation picks in the hurry-up)
  const w = FORMS.map(f => { const L = LIVE_FORM[f.id]; return !L || (L.gun && !gunOK) || (f.id === 'EMPTY' && (milk || ooBackHome())) ? 0 : Math.pow(f.sit[sit], (1 + FORM.sitSharp * oc) * sharp) * (f === fav ? FORM.favW : 1) * (L.w || 1) * bookFormK(f.id); });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < FORMS.length; i++) if ((r -= w[i]) <= 0 && w[i] > 0) return FORMS[i].id;
  return gunOK ? 'SHOTGUN' : 'SINGLEBACK';
}
function liveSides(shape) {   // rebuilds the sides from the shape (random which side is on top); tight ends in line just outside the tackles
  const ks = Math.random() < 0.5 ? [shape.a, shape.b] : [shape.b, shape.a], olOut = Math.max(...ols.map(o => Math.abs(o.y - MID)));
  sides = [{ name: 'Top', dir: 1, recs: [] }, { name: 'Bottom', dir: -1, recs: [] }];
  sides.forEach((s, si) => {
    const yds = sideYds(ks[si].filter(k => k !== 'TE').length); let wi = 0;
    for (const k of ks[si]) {
      const r = k === 'TE' ? makePlayer('off', los - 1.0 * YD, MID - s.dir * Math.max(SPLITS.te * YD, olOut + TE_OUT * YD), '')
        : makePlayer('off', los - (wi ? 1.2 : 0.8) * YD, s.dir > 0 ? fromTop(yds[wi]) : fromBot(yds[wi]), '');
      if (k === 'TE') r.isTE = true; else wi++;
      s.recs.push(r);
    }
  });
}
function liveFullback(LF) {
  // (he joins the side with fewer men, offset toward it; split backs: the other back moves to the far side)
  const n0 = sides[0].recs.length, n1 = sides[1].recs.length, s = n0 === n1 ? pick(sides) : n0 < n1 ? sides[0] : sides[1], side = s.dir > 0 ? -1 : 1;
  const fb = makePlayer('off', los - LF.fb.d * YD, MID + LF.fb.w * side * YD, LIVE_FB.num);
  if (LF.fb.role === 'SPLIT') { rb.y = MID - LF.rb.w * side * YD; rb.side = -side; }
  const f = FORM_BY[liveForm], i = f.slots.findIndex(q => q.role === LF.fb.role), who = i >= 0 ? formPersonnel(offTeam(), f)[i] : null;
  Object.assign(fb, recBase({ isTE: true }), { isTE: true, fb: true, color: RB_COLOR, fbGrp: who && (who.group === 'RB' || who.group === 'TE') ? who.group : 'TE' });
  s.recs.push(fb); recs.push(fb);
}
// live play calls by formation: the guide's plays (FORMS plays / bad) as the game's route combos (COMBOS2/3, PRO_COMBOS, Mesh) and run
// schemes (SCHEMES). good / bad = combo names, run = schemes that fit (weight x), badRun = schemes that don't, screen = RB swing screen odds x.
// A sharp coordinator leans hard on the fits and nearly never calls a poor one; a weak one barely tells them apart (LIVE_FIT, x ocSkill).
const LIVE_FIT = { good: [1.3, 3], bad: [1, 0.12], run: [1.3, 2.6], badRun: [1, 0.12] };
const LIVE_CALLS = {
  'I-FORM':    { good: ['Yankee', 'Dagger', 'Post-Dig', 'Mills', 'Flood'], bad: ['Four Verts', 'Bubble', 'Tunnel Screen', 'Spacing'],
                 run: { duo: 1.2, power: 1.2, counter: 1, sweep: 0.6 }, badRun: ['outsideZone'], screen: 0.7 },   // (Iso = duo, Power O, Counter, Toss Sweep; PA Boot / PA Deep Post)
  SINGLEBACK:  { good: ['Dagger', 'Curl-Flat', 'Slant-Flat', 'Y-Cross'], bad: ['Four Verts'], run: { insideZone: 1, outsideZone: 1 }, badRun: ['duo'], screen: 1.5 },   // (no fullback: no Iso; RB screen)
  SHOTGUN:     { good: ['Slant-Flat', 'Double Slants', 'Mesh', 'Four Verts', 'Bubble', 'Tunnel Screen', 'Stick'], bad: ['Yankee'], run: { insideZone: 1, trap: 0.6, pinPull: 1 }, badRun: ['power'], screen: 1.3 },   // (zone read / draw / pin & pull; no power, no PA boot)
  PISTOL:      { good: ['Stick', 'Slant-Flat', 'Hank', 'Yankee'], bad: ['Four Verts', 'Wheel'], run: { insideZone: 1, outsideZone: 1, counter: 1 }, badRun: ['sweep'], screen: 1 },   // (counter trey; no deep drops, no toss)
  EMPTY:       { good: ['Mesh', 'Four Verts', 'Stick', 'Flood', 'Bubble', 'Spacing'], bad: ['Yankee', 'Dagger'], screen: 1 },   // (no max-protect shots; the back is split out)
  'PRO SET':   { good: ['Flood', 'Curl-Flat', 'Yankee', 'Wheel'], bad: ['Four Verts', 'Bubble'], run: { sweep: 1, power: 1, insideZone: 1, trap: 0.6 }, badRun: ['duo'], screen: 1.5 },   // (toss, off-tackle, dive; flare / swing)
  'GOAL LINE': { good: ['Snag', 'Smash', 'Slant-Flat', 'Hoss'], bad: ['Mesh', 'Four Verts', 'Bubble', 'Tunnel Screen', 'Spacing'], run: { duo: 1.3, power: 1.2, sweep: 0.5, insideZone: 0.8 }, badRun: ['outsideZone'], screen: 0.5 },   // (dive / iso, power, toss; PA corner / flat, fade)
};
const liveCalls = () => liveForm && !tut ? LIVE_CALLS[liveForm] : null;
const lerpOc = ([a, b]) => a + (b - a) * ocSkill();
function liveFitK(name) {   // weight x for a pass concept from this formation
  const C = liveCalls(); if (!C) return 1;
  const s = staffFitK(), book = bookCallK(name);   // (your OC's traits sharpen the fits; the binder's circles / cross-outs)
  return (C.good.includes(name) ? lerpOc(LIVE_FIT.good) * s : C.bad.includes(name) ? lerpOc(LIVE_FIT.bad) / s : 1) * book;
}
const liveHurry = () => { const c = sheetCtx(); return (c.q === 2 || c.q >= 4) && c.secs <= lateS(TRAIT_BY['Two-Minute Professor'].secs) && (c.q === 2 || c.trail > 0); };
function staffFitK() {   // x on the good fits (/ on the poor ones) from your OC's traits, your offense only
  if (SIDE.ctl.off === 'cpu' || GAMEMODE.side || tut || !xpcOn()) return 1;
  let k = 1; const T = TRAIT_BY;
  const sw = stV('Script Writer', 'off'); if (sw && (game.scriptN || 0) < sw) k *= T['Script Writer'].fit;
  const rz = stT('Red Zone Artist', 'off'), yd = (FIELD - los) / YL; if (rz && yd <= T['Red Zone Artist'].v[rz - 1]) k *= rz >= 3 && yd <= 5 ? T['Red Zone Artist'].fit5 : T['Red Zone Artist'].fit;
  if (stT('Two-Minute Professor', 'off') >= 2 && liveHurry()) k *= T['Two-Minute Professor'].fit;
  if (stT('Feed the Hot Hand', 'off') && hotHand()) k *= 1.1;
  return k;
}
function hotHand() {   // Feed the Hot Hand: the receiver (or, at III, the back) who is rolling right now, or null
  const L = stT('Feed the Hot Hand', 'off'); if (!L || !game.hot) return null;
  const T = TRAIT_BY['Feed the Hot Hand'], need = T.v[L - 1];
  let best = null; for (const [n, h] of Object.entries(game.hot)) if ((h.c || 0) >= need || (L >= 3 && (h.r || 0) >= T.runs)) best = n;
  return best;
}
function hotNote(p, kind, gain) {   // a catch / a good run for the hot hand tally (from pstPlay's caller: endPlay)
  if (!game || !p || !p.src || SIDE.ctl.off === 'cpu') return; const n = p.src.name, h = game.hot = game.hot || {}; const e = h[n] = h[n] || { c: 0, r: 0 };
  if (kind === 'catch') e.c++; else if (kind === 'run' && gain >= TRAIT_BY['Feed the Hot Hand'].good) e.r++;
}
const livePoor = name => { const C = liveCalls(); return !!C && C.bad.includes(name); };
function liveRunCall() {   // the run scheme from this formation; outside = an outside scheme
  const C = liveCalls(); if (!C || !C.run) return null;
  const L = [...SCHEME_ODDS.inside.map(([k, w]) => [k, w * 0.55, false]), ...SCHEME_ODDS.outside.map(([k, w]) => [k, w * 0.45, true])]
    .map(([k, w, o]) => [k, w * (C.run[k] ? lerpOc(LIVE_FIT.run) * C.run[k] * staffFitK() : 1) * (C.badRun.includes(k) ? lerpOc(LIVE_FIT.badRun) / staffFitK() : 1) * bookCallK(k), o]);
  if (C.run.pinPull && rbpPinOK()) L.push(['pinPull', 0.45 * RBP.pin.w * lerpOc(LIVE_FIT.run) * C.run.pinPull * rbpPinFit(), true]);   // (pin & pull: the shotgun's offset back only, weighted by the look)
  let r = Math.random() * L.reduce((t, x) => t + x[1], 0);
  for (const [k, w, o] of L) if ((r -= w) <= 0) return { scheme: k, outside: o, poor: C.badRun.includes(k) };
  return { scheme: 'insideZone', outside: false, poor: false };
}
// --- offense decision sheet (Offensive Decision Cheat Sheet PDF) ---
// The coordinator's play-calling. A play is called from the sheet with chance sheetFollow(ocSkill): a sharp coordinator nearly always, a poor
// one about a third of the time (the rest is the old odds). The team's tendency (TEND_RAW run / pass, 4th down) shifts the sheet.
const sheetFollow = oc => SHEET.follow[0] + (SHEET.follow[1] - SHEET.follow[0]) * oc;
// a team's coordinator skill 0..1 (the live offense's is ocSkill, the side with the ball's)
function ocSkillOf(key) {
  if (key === offTeam()) return ocSkill();
  const o = (STAFF[key] || STAFF.KC).oc.stars, t = teamStars(key).off;
  return Math.max(0, Math.min(1, ((o - 1) / 4) * OC_MIX + ((t - 1) / 4) * (1 - OC_MIX)));
}
// the situation, live (trail > 0 = the offense is behind; pos = yards from its own goal line)
const sheetCtx = () => ({ down, togo: (lineToGain - los) / YL, pos: los / YL, q: game.quarter, secs: game.secs, trail: game.red - game.blue, key: offTeam(), fourth: tendOf(offTeam()).fourth,
                          qbS: qb && qb.src && qb.src.stars ? qb.src.stars : 2, dto: SIDE.ctl.off === 'cpu' ? game.tos[SIDE.def] : 3 });
// 1) run or pass by down and distance, field position and the clock plan: { pass: odds of a pass, tempo: 'hurry' | 'milk' | null, hail }
function sheetPlan(c) {
  const { down, pos, q, secs, trail } = c, t = Math.round(c.togo), goal = 100 - pos, q4 = q >= 4, lead = -trail, K = lateAll(SHEET.clock), inRange = pos >= 62;
  // (Play-Calling Guide, part 2: base offense by down and distance)
  let pass = down === 1 ? (t >= 15 ? 0.52 : 0.46)                                   // 1st & 10: IR, OR, PA, SP
           : down === 2 ? (t <= 3 ? 0.45 : t <= 6 ? 0.55 : t <= 10 ? 0.72 : 0.78)  // 2nd & short: the PA shot; 2nd & long: MP / screen / SP
           : (t <= 2 ? 0.25 : t <= 6 ? 0.8 : t <= 10 ? 0.9 : 0.94);                // 3rd & 1-2: sneak / IR; 3rd & 7+: mostly passes (a rare draw / screen)
  // field position: backed up IR / SP only; red zone SP, PA, OR; goal line (inside 3) IR / sneak
  if (pos <= 10) pass -= down === 3 && t >= 6 ? 0.1 : 0.16;
  else if (goal <= 3) pass = pass * 0.4 + 0.12;
  else if (goal <= 10) pass = pass * 0.7 + 0.15;
  else if (goal <= 20) pass += 0.03;
  // (part 9: the QB) a 4-5 star QB passes 55-60% on early downs, a 1-2 star one runs 60%+
  const qbS = c.qbS ?? 3;
  if (down <= 2 && pos > 10 && goal > 10) { if (qbS >= 4) pass = Math.max(pass, 0.56); else if (qbS <= 2) pass = Math.min(pass, 0.4); }
  if (qbS <= 2 && down === 3 && t >= 7) pass -= 0.1;
  // (part 4: score x time, Q4 and the end of the half) bands by share of the quarter left
  const pct = secs / QUARTER_SECS, B = SHEET_BANDS, band = pct <= B.final ? 'final' : pct <= B.two ? 'two' : pct <= B.late ? 'late' : null;
  const long3 = down === 3 && t >= 7;
  let tempo = null, hail = false, kneel = false;
  if ((q === 2 || q4) && secs <= SHEET.hail && !inRange && (q === 2 || trail > 0)) hail = true;   // last play of the half: out of range, heave it
  else if (q4 && band) {
    if (lead >= 9) { tempo = 'milk'; pass = band === 'late' ? (long3 ? 0.25 : 0.08) : 0.05; }          // run-run-run, no turnover risk
    else if (lead >= 4) { tempo = 'milk'; pass = band === 'late' ? (long3 ? 0.35 : 0.15) : 0.08; }     // run-heavy, 3rd & long a safe SP / SC
    else if (lead >= 1) { tempo = 'milk'; pass = band === 'late' ? (long3 ? 0.4 : 0.15) : 0.08; }      // IR / OR to burn clock, stay inbounds
    else if (trail === 0) { if (band !== 'late') { tempo = inRange ? 'milk' : 'hurry'; pass = inRange ? 0.25 : 0.65; } }   // drive for a FG, then burn it
    else if (trail <= 3) { if (band !== 'late') { if (inRange) { tempo = 'milk'; pass = 0.25; } else { tempo = 'hurry'; pass = band === 'final' ? 0.97 : 0.9; } } }   // into FG range, then run
    else if (trail <= 8) { tempo = 'hurry'; pass = band === 'late' ? 0.82 : band === 'two' ? 0.93 : 0.97; }   // a TD needed: fast, then all sidelines (down late the computer throws)
    else if (trail <= 16) { tempo = band === 'late' ? null : 'hurry'; pass = band === 'late' ? 0.9 : band === 'two' ? 0.96 : 0.98; }
    else { tempo = 'hurry'; pass = band === 'late' ? 0.95 : 0.98; }                                  // down 17+: no-huddle, all pass
    // (part 5) kneel it out: leading, and the clock left is under what the kneels burn against the defense's timeouts
    if (lead >= 1 && down <= 3 && pct <= SHEET_KNEEL[Math.max(0, Math.min(3, c.dto ?? 3))] * (4 - down) / 3) kneel = true;
  }
  else if (q === 2 && secs <= K.half) {   // the two-minute drill: take the points
    if (lead >= 1) { if (secs <= K.half / 2) tempo = 'milk'; pass = pass * 0.7 + 0.09; }
    else { if (secs <= K.half * 0.75) tempo = 'hurry'; pass = pass * 0.5 + 0.41; }
  }
  return { pass: Math.max(0.04, Math.min(0.96, pass)), tempo, hail, kneel };
}
function sheetClock(c, follows) {
  const q4 = c.q >= 4, plan = sheetPlan(c);
  let hurry = (c.q === 2 && c.secs <= lateS(SIM_CLOCK_MGMT.half)) || (q4 && c.trail >= 0 && c.secs <= lateS(SIM_CLOCK_MGMT.late)), milk = q4 && c.trail < 0 && c.secs <= lateS(SIM_CLOCK_MGMT.milk);
  if (follows) { hurry = plan.tempo === 'hurry'; milk = plan.tempo === 'milk'; }
  return { hurry, milk, plan };
}
// the sheet's pass odds: its lean plus the team's tendency, and now and then the "wrong" call so the defense can't cheat
function sheetPass(plan, lean, rnd) {
  if (plan.hail) return 0.97;
  let s = plan.pass + (plan.tempo ? 0 : lean * SHEET.lean);
  if (!plan.tempo && rnd() < SHEET.mix) s = 1 - s;
  return Math.max(0.04, Math.min(0.96, s * CPU_OFF.pass));
}
// 3) the chance of going for it on 4th down: the chart by field position and distance, then its overrides, then the team's 4th down tendency
function sheetGoP(c) {
  const { pos, togo, q, secs, trail, key } = c, q4 = q >= 4, lead = -trail, t = Math.max(1, Math.round(togo)), fgDist = 100 - pos + 17, G = SHEET.go;
  // (Play-Calling Guide part 3) rows own 1-39, own 40-50, opp 49-35, opp 34-21, opp 20-11, opp 10-goal; columns 4th & 1-2, 3-5, 6+
  const row = pos < 40 ? 0 : pos < 51 ? 1 : pos < 66 ? 2 : pos < 80 ? 3 : pos < 90 ? 4 : 5, col = t <= 2 ? 0 : t <= 5 ? 1 : 2;
  const oc = ocSkillOf(key), offS = teamStars(key).off, theirDef = teamStars(key === offTeam() ? defTeam() : offTeam()).def;
  const KK = kickerFor(key), kS = KK && KK.stars != null ? KK.stars : 2, fgP = pos >= 55 ? kickOdds(KK, fgDist) : 1;
  const cell = SHEET_CHART[row][col];
  let p = cell === 'G' ? G.go : cell === 'K' ? G.kick
        : cell === 'O' ? (offS >= 4 ? G.go : G.kick)          // opp 49-35, 4th & 3-5: go with a 4-5 star offense
        : cell === 'F' ? (kS >= 3 ? G.kick : G.go)            // opp 34-21, 4th & 3-5: the FG with a 3+ star kicker
        : (trail > 0 ? G.go : G.kick);                       // opp 10-goal, 4th & 3-5: go if trailing
  if (row === 0 && col === 0 && q4 && trail > 0 && secs <= SHEET_BANDS.late * QUARTER_SECS) p = G.go;   // own territory, 4th & short: go if trailing late
  // (part 9) an elite kicker takes the FG at 4th & 3-6 inside the opponent's 35
  if (kS >= 4 && pos >= 65 && t >= 3 && t <= 6 && !(q4 && trail > 3)) p = Math.min(p, G.kick);
  if (fgP < 0.5 && pos >= 62) p += 0.15;                  // a kick he probably misses
  p += 0.08 * (oc - 0.5) - 0.03 * (theirDef - STAR_AVG);
  // the late-game override (Q4): trailing with a third of the quarter left, go on any 4th & 5 or less past your own 40; inside the
  // two-minute band, go on every 4th unless a field goal ties or wins it. Leading: kick / punt (4th & 1 near midfield or beyond aside)
  if (q4) {
    const pct = secs / QUARTER_SECS;
    if (trail > 0 && pct <= SHEET_BANDS.two) p = trail <= 3 && pos >= 62 ? G.kick : G.go;
    else if (trail > 0 && pct <= SHEET_BANDS.late && pos >= 40 && t <= 5) p = G.go;
    else if (lead > 0 && pct <= SHEET_BANDS.late) p = pos >= 50 && t <= 1 ? Math.min(p, G.coin) : G.kick;
  }
  p = Math.max(0.02, Math.min(0.97, p));
  const k = (c.fourth || 1) * styleX('go') * styleClose(trail);
  return p * k / (p * k + 1 - p);
}
// 6) go for two? late in the game at the margin after the touchdown (down 2, 5, 8, up 1, 5, 8); a poor coordinator keeps to the old list
function sheetGoTwo(lead, q, oc, rnd) {
  const old = (q >= 4 && [-2, -5, -8, 5, 12].includes(lead)) || (q === 3 && lead === -2);
  return rnd() < sheetFollow(oc) ? (q >= 4 && SHEET_TWO.includes(lead)) || (q === 3 && (lead === -2 || lead === -5)) : old;   // (the guide: down 1 kicks; any other Q4 lead kicks)
}
// the route concepts that suit this down, distance and field position (0..1 each kind; sheetFit averages them over a combo's kinds)
function sheetWant(c) {
  const { down, pos, q, secs, trail } = c, t = Math.round(c.togo), goal = 100 - pos;
  let w;
  if (down === 1) w = t >= 15 ? { quick: 0.8, screen: 1, mid: 0.2, shot: 0, rub: 0.5, cross: 0.4 } : { quick: 0.8, mid: 0.5, shot: 0.5, screen: 0.3, rub: 0.5, cross: 0.6 };   // 1st: the quick game, one shot a series
  else if (down === 2) w = t <= 3 ? { quick: 0.8, rub: 0.7, shot: 1, mid: 0.3, screen: 0.1, cross: 0.3 }   // (the guide: 2nd & short is the PA shot of the drive)
                         : t <= 6 ? { quick: 1, rub: 0.6, mid: 0.6, shot: 0.1, screen: 0.3, cross: 0.6 }
                         : t <= 10 ? { mid: 1, cross: 1, screen: 0.6, quick: 0.4, shot: 0.3, rub: 0.4 }
                         : { quick: 0.7, screen: 1, mid: 0.3, shot: 0, rub: 0.4, cross: 0.3 };
  else w = t <= 2 ? { quick: 1, rub: 0.6, shot: 0.1, mid: 0.1, screen: 0.1, cross: 0.2 }
         : t <= 5 ? { quick: 1, rub: 1, cross: 0.9, mid: 0.3, shot: 0.1, screen: 0.2 }                  // stick, curl-flat, slants, mesh, rubs
         : t <= 9 ? { mid: 1, cross: 0.8, shot: 0.5, quick: 0.2, screen: 0.3, rub: 0.3 }                // past the sticks: in / dig, deep curl, 4 verts, shallow cross
         : { mid: 0.6, screen: 1, cross: 0.5, shot: trail > 0 ? 0.8 : 0.2, quick: 0.1, rub: 0.2 };   // (3rd & 11+: the screen to set up the kick, the deep one if trailing)
  if (pos <= 10) { w.shot = 0; w.mid *= 0.7; w.quick = 1; }
  else if (goal <= 5) { w.shot = 0; w.mid *= 0.3; w.quick = 1; w.rub = 1; }
  else if (goal <= 20) { w.shot *= goal <= 10 ? 0.1 : 0.5; w.mid *= 0.7; w.quick = Math.max(w.quick, 0.9); w.rub = Math.max(w.rub, goal <= 10 ? 1 : 0.8); }
  else if (pos >= 40 && goal > 20) w.shot *= 1.25;   // midfield to the opponent's 40: seek the explosive play
  w.shot *= trail > 0 ? 1.25 : trail < 0 && q >= 3 ? 0.6 : 1;   // protect the ball when ahead, take the high-variance one when behind
  if (q >= 4 && secs <= lateS(120) && trail > 0) { w.shot *= 1.4; w.screen *= 0.2; }
  w.shot *= DEEP_CALL.shot * styleX('shots') * styleClose(trail); w.mid *= DEEP_CALL.mid;   // (more deep and intermediate concepts called, every down)
  if (down === 4 && t <= 4) { w.shot *= 0.15; w.mid *= 0.35; w.screen *= 0.3; w.quick = Math.max(w.quick, 1); w.rub = Math.max(w.rub, 0.9); w.cross = Math.max(w.cross, 0.7); }   // (4th & short: the safe way to the sticks, no shot)
  if ((q === 2 || q >= 4) && secs <= SHEET.hail && pos < 62) return { shot: 1, quick: 0, mid: 0, screen: 0, rub: 0, cross: 0 };   // Hail Mary
  for (const k in w) w[k] = Math.max(0, Math.min(1, w[k]));
  return w;
}
const sheetFit = (c, want) => { const tags = SHEET_TAGS[c.name]; return tags ? tags.reduce((s, k) => s + (want[k] ?? 0.3), 0) / tags.length : 0.5; };
// the live offense's coordinator calls this play from the sheet? (decided once a play)
const aiFollows = () => ai.follows != null ? ai.follows : (ai.follows = !tut && Math.random() < sheetFollow(ocSkill()) * (pcrOn() ? 1 : diffX('cpuCall')));   // (CAREER: your own coordinator gets no difficulty dial)   // (CPU PLAY-CALLING: follows the down-and-distance sheet more)

// --- their offense, played by the computer ---
// How good their offense is, the way simulateDrive works it out: their offense's stars (the difficulty's, if set) against your defense's,
// X-Factors in the zone, a roll of luck per drive (twoP.luck), softened when negative, plus the difficulty. -4..4ish; 0 = even.
// It scales their accuracy, how open a man must be, how long the QB holds it and how often a runner makes a move. (Their OC's route calls
// come from ocSkill, which already reads the live offense's coordinator after the flip.)
function cpuEdge() {
  if (tut) return 0;
  const o = offTeam(), d = defTeam();
  const raw = STAR_GAP * (teamStars(o).off - STAR_AVG) - STAR_GAP * (teamStars(d).def - STAR_AVG) + XF_SIM * (xfLitCount(o, true) - xfLitCount(d, false)) + ((twoP && twoP.luck) || 0);
  return (raw < 0 ? raw * SIM_EDGE.badOff : raw) + diffX('sim') * SIM_DIFF;
}
// pre-snap run/pass nudge from the situation (AI_QB): short yardage and the goal line favor the run, long yardage the pass, a lead leans on the run
function aiRunPassAdj() {
  if (tut) return 0;
  const Q = AI_QB, togo = togoNow(), lead = game.blue - game.red;
  let a = 0;
  if (down <= 3 && togo <= Q.shortTogo) a -= Q.shortRun;
  if ((FIELD - los) / YL <= Q.goalYd) a -= Q.goalRun;
  if (togo >= Q.longTogo) a += Q.longPass;
  if (lead > 0) a -= Q.leadRun * Math.min(1, lead / Q.leadPts) * (game.quarter >= 3 ? 1 : 0.5);
  return a;
}
// may the QB tuck it and run? see AI_QB. Nobody closing and the sticks / end zone in reach, or a fast QB behind a defense that has dropped deep
function aiScrambleOK() {
  if (tut) return true;
  const Q = AI_QB, ds = defenders().filter(d => d.action !== 'down');
  const chasers = ds.filter(d => !d.engaged && d.x > qb.x - YD && dist(d, qb) < Q.chaseR * YD).length;
  if (chasers > Q.chaseMax) return false;
  const spd = rz(qb, 'spd'), reach = Q.reach + Q.reachPer * spd;
  const room = (lineToGain - qb.x) / YL <= reach || (FIELD - qb.x) / YL <= reach;
  const deep = ds.filter(d => d.x > los + Q.dropYd * YL).length >= Q.dropN;
  return room || (spd >= Q.spdZ && deep);
}
// free rushers on top of the QB (a collapsing pocket)
const aiCollapsing = () => [...dl, ...back7.filter(d => d.blitz)].filter(r => !r.engaged && !r.action && r.x >= qb.x - 2 * YD && dist(r, qb) < AI_QB.collapseR * YD).length >= AI_QB.collapseN;
// depth wanted by the situation, in open-ness points for a throw `yd` past the line with `sep` yd of separation under pressure `hp`
function aiDepthBias(yd, sep, hp) {
  const Q = AI_QB, togo = togoNow(), trail = game.red - game.blue;
  let b = 0;
  if (hp >= Q.quickHeat || togo <= Q.shortTogo) b -= Math.max(0, yd - Q.quickMax) * Q.quickPen;
  else if ((down === 2 || down === 3) && togo <= Q.midTogo) b += Math.max(0, 1 - Math.abs(yd - (togo + Q.midPast)) / Q.midSpan) * Q.midBonus;
  if (hp < Q.quickHeat && sep >= Q.deepSep && yd >= AI_DEEP.at) b += (trail > 0 && game.quarter >= 4 && game.secs <= lateS(Q.chunkSecs)) || togo >= Q.longTogo ? Q.deepChunk : Q.deepOpen;
  return b;
}
const TRAIL_PASS = { max: 0.45, pts: 14, curve: 0.6 };   // pass odds added when the computer trails: max x (points behind / pts, capped at 1) x (1 - share of the game left ^ curve)
// run or pass: the sim's own odds (their tendencies, down and distance, the two-minute drill, protecting a lead)
function aiWantsRun() {
  const st = tut && tutStep();
  if (st && st.play) return st.play === 'run';
  if (oo && oo.play) return oo.play === 'run';   // (1v1 practice)
  { const p = pcrTutPlay(); if (p) return p === 'run'; }   // (CAREER tutorial: the lesson's play)
  if (patMode !== null || rb.split) return false;   // (like you: no run call when the back is split out of the backfield)
  const togo = (lineToGain - los) / YL, t = tendOf(offTeam()), lean = t.pass ? TEND_PASS : -TEND_PASS;
  const follows = aiFollows(), { hurry, milk, plan } = sheetClock(sheetCtx(), follows);   // (the decision sheet: its clock plan, down and distance, field position)
  if (follows && plan.hail) return false;
  if (!milk && down >= 3 && togo >= 5) return false;   // third (or fourth) and long: they have to get the first down, so no run
  let passOdds = follows ? sheetPass(plan, lean, Math.random) : hurry ? 0.85 : milk ? 0.22 : togo >= 8 && down >= 2 ? 0.7 + lean / 2 : togo <= 2 ? 0.35 + lean : down === 1 ? 0.45 + lean : 0.55 + lean;
  if (!hurry && !milk) {
    // the coordinator reads the defense (the better he is, the more it counts): a blitz is beaten with a quick pass, a soft two-high
    // shell with the run; and the same call over and over is the run-it-again penalty (the defense keys on it)
    const oc = ocSkill(), blitzers = cpu2On() ? cpu2Shown() : back7.filter(d => d.blitz).length, shell = cpu2On() ? cpu2Shell() : shellKey(coverage);   // (what he is shown, through the disguises)
    if (blitzers >= 2) passOdds += 0.18 * oc; else if (blitzers === 1) passOdds += 0.06 * oc;
    if (shell === 'c2' || shell === 'c4') passOdds -= 0.12 * oc;
    else if (shell === 'c0' || shell === 'c1') passOdds += 0.05 * oc;
    passOdds += 0.3 * (runHeat() / RUN_STREAK.max) * (0.5 + oc) + (runHeat() >= 2 ? 0.2 * oc : 0);   // (a good OC follows a run series with play action)
    passOdds -= 0.25 * (passHeat() / PASS_STREAK.max) * (0.5 + oc);
    passOdds += aiRunPassAdj();
  }
  if (!hurry && !milk) passOdds += (xfLit(qb) ? CPU_OFF.xfQb : 0) - (xfLit(rb) ? CPU_OFF.xfRb : 0);   // (a hot star factor QB: throw more; a hot star factor back: run more)
  if (!milk) { const cx = sheetCtx(), left = Math.max(0, Math.min(1, ((4 - cx.q) * QUARTER_SECS + cx.secs) / (4 * QUARTER_SECS))); passOdds += TRAIL_PASS.max * Math.min(1, Math.max(0, cx.trail) / TRAIL_PASS.pts) * (1 - Math.pow(left, TRAIL_PASS.curve)); }   // (the further behind and the less time left, the more they throw)
  return Math.random() >= Math.max(0.08, Math.min(0.92, passOdds + CPU_OFF.passAdd - wxAiRun()));   // (extreme weather: grind it out)   // (+passAdd: the computer throws a lot more than it runs)
}
// --- the computer's offense v2 (v0.82 offense job, phase 4; tunables CPU2 in 01). One read at a time on the call's timing, eyes the defense reads
// (CPU_EYE -> qeTrack / qsAdjust), a plan at the line from what he is SHOWN, a game plan (game.ocG). Off in the tutorial, 1v1, field-tutorial plays.
let AI_ONLY = null;   // (aiTarget scores only this man while set)
const cpu2On = () => oxLive() && !oo && !(typeof FT !== 'undefined' && FT.play) && !(GAMEMODE.forceInt) && patMode === null;
const cpu2Awr = () => Math.max(0, Math.min(1, (0.5 + 0.25 * diffAwrZ(qb, rz(qb, 'awr'))) * Math.max(0.3, diffX('qbIQ'))));
function cpu2Shown() {   // blitzers he is shown (a disguise hides a real one he missed, a bluff he missed counts)
  let n = 0; for (const d of back7) if (d && ((d.blitz && !(d.dsgHide && !d.awrSeen)) || (d.dsgFake && !d.awrSeen))) n++; return n;
}
function cpu2Type() {   // what kind of passer: scrambler (legs), gunslinger (arm over awareness), game manager (awareness over arm), else pocket passer
  const T = CPU2.types, legs = rz(qb, 'spd') + rz(qb, 'agi'), arm = rz(qb, 'pow') - rz(qb, 'awr');
  return legs > T.scr ? 'scr' : arm > T.gun ? 'gun' : -arm > T.mgr ? 'mgr' : 'pp';
}
function cpu2Game() {   // the game plan, once a game (game.ocG): the hunted cover man, staples by roster, memory
  if (game.ocG) return game.ocG;
  const G = game.ocG = { hunt: null, staples: [], use: {}, gain: {}, stop: {}, last: null, runs: 0, blitzes: 0 };
  const L = ocLevel(offTeam());
  let lo = 1e9; for (const d of [cbT, cbB, sT, sB]) { if (!d) continue; const c = rz(d, 'cov'); if (c < lo) { lo = c; G.hunt = d.num; } }
  const fast = recs.some(r => !r.isTE && rz(r, 'spd') > 0.8), agile = recs.some(r => rz(r, 'agi') > 0.8), bigTE = recs.some(r => r.isTE && rz(r, 'ctc') > 0.5);
  const smart = rz(qb, 'acc') + rz(qb, 'awr') > 1, arm = rz(qb, 'pow') > 0.8, back = rb && rz(rb, 'spd') + rz(rb, 'bal') > 1 && rz(qb, 'acc') < 0;
  const want = [];
  if (fast) want.push('Four Verts', 'Post-Wheel'); if (agile) want.push('Option', 'Comeback-Whip', 'Mesh'); if (bigTE) want.push('Stick', 'Y-Cross', 'Hoss');
  if (smart) want.push('Slant-Flat', 'Speed Out', 'Spacing'); if (arm) want.push('Sail', 'Dagger', 'Comeback-Whip'); if (back) want.push('Tunnel Screen', 'PA Yankee', 'Bubble');
  for (const n of want) if (CONCEPTS[n] && CONCEPTS[n].lv <= L && !G.staples.includes(n) && G.staples.length < (L <= 2 ? 3 : 5)) G.staples.push(n);
  if (!G.staples.length) G.staples.push('Slant-Flat', 'Curl-Flat');
  return G;
}
function cpu2CallK(name) {   // x a concept's weight in the computer's call (assignRoutesOnce): staples, never twice running, shelved, sequencing
  if (SIDE.ctl.off !== 'cpu' || !cpu2On()) return 1;
  const G = cpu2Game(), c = CONCEPTS[name], L = ocLevel(offTeam()); let k = 1;
  if (G.staples.includes(name)) k *= CPU2.stapleK;
  if (G.last === name) k *= CPU2.repeat;
  if (L >= 4 && (G.stop[name] || 0) >= 2) k *= CPU2.shelve;
  if (c) {
    const tg = c.tags;
    if (G.runs >= 2 && c.pa) k *= CPU2.paK;
    if (G.blitzes >= 2 && (tg.includes('screen') || tg.includes('quick'))) k *= tg.includes('screen') ? CPU2.scrK : CPU2.quickK;
    if (los < 10 * YL && tg.includes('screen')) k *= 0.05;   // (backed up: no screens near his own end zone)
    if (FIELD - los < 20 * YL && c.drop >= 7) k *= 0.1;   // (red zone: no 7-step drops)
  }
  return k;
}
function cpu2Note(gain) {   // endPlay: memory (yards per concept, stopped twice, good runs in a row)
  if (SIDE.ctl.off !== 'cpu' || !game.ocG) return;
  const G = game.ocG, n = ocCall && ocCall.row && ocCall.row.name;
  if (isRunPlay) { G.runs = gain >= 4 * YL ? G.runs + 1 : 0; return; }
  G.runs = 0;
  if (!n) return;
  G.last = n; G.use[n] = (G.use[n] || 0) + 1; G.gain[n] = (G.gain[n] || 0) + gain / YL;
  if (gain < CPU2.stopYd * YL) G.stop[n] = (G.stop[n] || 0) + 1;
}
function cpu2Plan() {   // at the snap: the drop's timing, his reads in order, the line steps by awareness (hurry-up: box and blitz only)
  const G = cpu2Game(), aw = cpu2Awr(), P = CPU2.pre, row = ocCall && ocCall.row, hurry = aiFollows() && sheetClock(sheetCtx(), true).hurry;
  const C = { row, type: cpu2Type(), set: CPU2.set[row ? row.drop : 5] || CPU2.set[5], readS: CPU2.readS[0] + (CPU2.readS[1] - CPU2.readS[0]) * aw, reads: [], ri: 0, t0: 0,
              hot: null, hurry: false, done: false, screen: !!(row && row.tags.includes('screen')), look: aw >= CPU2.lookOffAwr && !(row && row.drop === 3), aw };
  if (C.type === 'mgr') C.set *= 0.9;
  const set = !!(oo && pdrDrill() && pdrDrill().play);   // (a back's drill: its run / pass and his job stand)
  if (!ai.run && !set && !hurry && !pcrTutLive() && G.blitzes >= CPU2.stayIn && aw >= P[3] && cpu2Shown() >= 1) {   // (against a blitz-heavy DC the back stays in, else a tight end)
    if (rb.route && !rb.split && !rb.route.screen && !rb.passBlock) rb.passBlock = true; else { const te = recs.find(r => r.isTE && !r.teBlock && r.route && !r.route.screen); if (te) te.teBlock = true; } }
  if (FIELD - los < 20 * YL && C.set > CPU2.set[5]) C.set = CPU2.set[5];
  // 1) box count: a loaded box turns a run into a quick pass
  if (ai.run && !set && aw >= P[0] && !(pcrGameOn() && ai.pre != null)) { let box = 0;   // (a Career's call was shown before the snap with its art: no check at the snap)
    for (const d of [...dl, ...back7]) if (d && d.x - los < 8 * YL && Math.abs(d.y - MID) < 6 * YD) box++; if (box >= CPU2.box && !hurry) { ai.run = false; C.set = CPU2.set[3]; } }
  // the read order: the binder / table order (cRead), else quickest break first; the back last
  for (const r of recs) if (r.route && r.path && r.path.length && !r.teBlock) C.reads.push(r);
  C.reads.sort((a, b) => (a.cRead || 9) - (b.cRead || 9) || a.path[0][0] - b.path[0][0]);
  if (rb.route && !rb.passBlock && rb.path && rb.path.length) { if (rb.cRead === 1) C.reads.unshift(rb); else C.reads.push(rb); }   // (Mesh Rail: the back first)
  const need = down >= 3 || (down === 2 && (lineToGain - los) / YL >= 7);
  if (need) C.reads.sort((a, b) => (b.path[b.path.length - 1][0] >= lineToGain ? 1 : 0) - (a.path[a.path.length - 1][0] >= lineToGain ? 1 : 0));   // (3rd / 4th: past the sticks first)
  if (clockStopWanted(game.quarter, game.secs, game.red - game.blue)) C.reads.sort((a, b) => toSideline({ y: a.path[a.path.length - 1][1] }) - toSideline({ y: b.path[b.path.length - 1][1] }));   // (two-minute: sideline reads first)
  pcrPtReads(C.reads);   // (a Career receiver's game: his QB's trust moves the read order)
  if (!hurry && !set && Math.random() < CPU2.deepShot) { let deep = null; for (const r of C.reads) if (r !== rb && (r.path[r.path.length - 1][0] - los) / YL >= CPU2.deepRouteYd && (!deep || r.path[r.path.length - 1][0] > deep.path[deep.path.length - 1][0])) deep = r; if (deep) { C.reads.splice(C.reads.indexOf(deep), 1); C.reads.unshift(deep); } }   // (the deep ball gets its look: quickest-break order alone leaves it last, past the read clock)
  if (!hurry) {
    // 2) safeties: a mirror call reads the side that beats the shell first
    if (aw >= P[1] && row && row.kind === 'mirror') { const sh = cpu2Shell(), backFirst = sh === 'c2' || sh === 'c4' || sh === '2m'; C.reads.sort((a, b) => cpu2Front(a) === backFirst ? 1 : cpu2Front(b) === backFirst ? -1 : 0); }
    // 3) corners: soft = a hitch alert, press with no help = a fade alert (thrown at the top of the drop)
    if (aw >= P[2]) for (const r of C.reads) { if (r === rb) continue; let cb = null, cd = 1e9; for (const d of [cbT, cbB]) if (d) { const q = Math.abs(d.y - r.y); if (q < cd) { cd = q; cb = d; } }
      if (!cb || cd > 4 * YD) continue; const k = routeKind(r.route), off = (cb.x - r.x) / YL;
      if (off >= CPU2.soft && (k === 'hitch' || k === 'curl' || k === 'stick' || k === 'sit')) { C.alert = r; break; }
      if (off < 2 && k === 'go' && back7.filter(d => d && d.x > los + 10 * YL).length < 2) { C.alert = r; break; } }
    // hunt: the man lined up on the weakest cover man goes first more often (3+ stars)
    if (ocLevel(offTeam()) >= 3 && G.hunt != null && Math.random() < CPU2.huntK) { const h = back7.find(d => d && d.num === G.hunt); if (h) { let best = null, bd = 1e9; for (const r of C.reads) { const q = dist(r, h); if (q < bd) { bd = q; best = r; } } if (best && bd < 6 * YD) { C.reads.splice(C.reads.indexOf(best), 1); C.reads.unshift(best); } } }
  }
  // 4) blitz: the shown rushers and the blitz points name the hot man (the quickest route on that side)
  const shown = cpu2Shown(); if (shown >= 1) G.blitzes++;
  if (aw >= P[3] && shown >= 2) { let side = 0; for (const d of back7) if (d && d.blitz && d.awrSeen) side += Math.sign(d.y - MID); for (const r of recs) if (r.bpI >= 0 && r.bpOk) side += Math.sign(r.y - MID);
    let hot = null; for (const r of C.reads) if (r !== rb && (Math.sign(r.y - MID) === Math.sign(side) || !side) && (!hot || r.path[0][0] < hot.path[0][0])) hot = r; C.hot = hot; C.hotSide = Math.sign(side); }
  if (C.alert) { C.reads.splice(C.reads.indexOf(C.alert), 1); C.reads.unshift(C.alert); C.set = Math.min(C.set, CPU2.set[3]); }
  C2S.ok = false; cpu2See(true); qb.ceX = null;   // (everything fresh at the snap)
  if (pcrWrOn()) { C.set *= PCR.wr.qbHold; C.readS *= PCR.wr.qbHold; }   // (a Career receiver's game: the computer QB takes a beat longer to throw)
  ai.throwAt = C.set + C.reads.length * C.readS + CPU2.clock;   // (the old timers that still run read the end of his progression)
  return C;
}
const cpu2Front = r => { const s = sides.find(q => q.recs.includes(r)); return !!(s && s.cFront); };
// the shell he is shown: deep safeties past CPU2.shellYd at the snap (a Late Rotation safety always reads deep); a sharp QB sees the real call unless a Late Rotation man hides it
function cpu2Shell() {
  let deep = 0, late = false;
  for (const d of back7) { if (!d) continue; const lr = d.role === 'S' && abilOn(d, 'lateRotation'); if (lr) late = true; if (d.role === 'S' && (lr || d.x - los > CPU2.shellYd * YL)) deep++; }
  if (!late && cpu2Awr() >= CPU2.shellAwr) return shellKey(coverage);
  if (deep >= 2) return 'c2';
  if (deep === 0) return 'c0';
  let press = 0; for (const d of [cbT, cbB]) if (d && d.man && Math.abs(d.x - d.man.x) < 2 * YL) press++;
  return press >= 2 ? 'c1' : 'c3';
}
const C2S = { ok: false, x: new Float64Array(16), y: new Float64Array(16), vx: new Float64Array(16), vy: new Float64Array(16) };   // what the computer QB has seen of each defender (dl then back7)
function cpu2See(all) {   // inside his eyes' cone (around CPU_EYE) = fresh; the rest stay where he last looked
  const n = dl.length + back7.length; if (n > C2S.x.length) { C2S.ok = false; return; }
  const ex = CPU_EYE.x - qb.x, ey = CPU_EYE.y - qb.y, el = Math.hypot(ex, ey) || 1, aw = ai && ai.c2 ? ai.c2.aw : cpu2Awr();
  const cs = Math.cos((CPU2.cone[0] + (CPU2.cone[1] - CPU2.cone[0]) * aw) * Math.PI / 360);
  for (let k = 0; k < n; k++) {
    const d = k < dl.length ? dl[k] : back7[k - dl.length];
    if (!all && CPU_EYE.on) { const dx = d.x - qb.x, dy = d.y - qb.y, dd = Math.hypot(dx, dy) || 1; if (dd > 3 * YD && (dx * ex + dy * ey) / (dd * el) < cs) continue; }
    C2S.x[k] = d.x; C2S.y[k] = d.y; C2S.vx[k] = d.vx || 0; C2S.vy[k] = d.vy || 0;
  }
  C2S.ok = true;
}
function cpu2Place(p) {   // where on the man (before the error roll): back shoulder vs a trailing man on a go / fade, away from a man closing on a curl, the hole vs zone
  const r = p && p.r; if (!r || !r.route || r === rb) return;
  let nd = null, nb = 1e9; for (const d of back7) { if (!d) continue; const q = dist(d, r); if (q < nb) { nb = q; nd = d; } }
  if (!nd || nb > CPU2.place.near * YD) return;
  const k = routeKind(r.route), P = CPU2.place, away = Math.sign(r.y - nd.y) || 1;
  if ((k === 'go' || k === 'fade' || k === 'seam') && nd.x < r.x) { p.px -= P.bs * YL; p.py += (Math.sign(r.y - MID) || 1) * 0.5 * YD; }
  else if ((k === 'curl' || k === 'hitch' || k === 'comeback' || k === 'stick' || k === 'sit') && (nd.vx || 0) * (r.x - nd.x) + (nd.vy || 0) * (r.y - nd.y) > 0) p.py += away * P.away * YD;
  else if (!nd.man) { p.py += away * P.hole * YD; p.px += (Math.sign(r.x - nd.x) || 1) * P.hole * 0.5 * YL; }
  p.py = Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, p.py));
}
function cpu2Half() {   // a 5-star OC re-plans at the half: staples re-ranked by yards a call, the shelf cleared
  const G = game.ocG; if (!G || !oxLive() || ocLevel(offTeam()) < 5) return;
  const ypc = n => (G.gain[n] || 0) / Math.max(1, G.use[n] || 0);
  const all = G.staples.slice(); for (const n in G.use) if (CONCEPTS[n] && !all.includes(n)) all.push(n);
  G.staples = all.sort((a, b) => ypc(b) - ypc(a)).slice(0, 5); G.stop = {};
}
function cpu2Audible() {   // a rule, not dice: his call doesn't beat the shell he is shown and a call in his book does (awareness gate); still spends audiblesLeft
  if (audiblesLeft <= 0 || fmBusy() || cpu2Awr() < CPU2.pre[5]) return false;
  const k = cpu2Shell(), good = sides.some(s => s.beats && s.beats.includes(k));   // (the shell he is shown)
  if (good || !sides.some(s => s.cRow)) return false;
  audible(); popup(qb, 'AUDIBLE', '#ffffff');
  return true;
}
// --- CPU QB pocket (CPU2 dropbacks; tunables CPU_POCKET)
// A launch spot, not keys: each step one pass over the rushers he feels rates spots inside the pocket (between the tackles, from his deepest interior
// lineman back to the call's drop depth) by the time before any of them can get there (each man's own speed through steerTop, a blocked man's shed
// clock), and pocketDir steers him to the spot with a 0-1 pace. gx / gy = spots deep / across; reach = yd a rusher's arms add; engT = s a blocked rusher
// not about to win still needs; actT = s a man busy in an action loses; front = x his feel radius for a free man in front of him, blind = for a free man
// behind his off shoulder; cap = s, past it a spot is clean; travel = x his walk there taken off a spot; fwd = s for the front of the pocket (climb; not
// on a 3-step drop); mid = s a yd off the pocket's middle; better = s a new spot must beat the kept one by, hold = s a spot is kept at least
// (/ CPU QB DECISIONS); need = s a spot must give him or he is flushed (x his type's needK, x 1.2 - 0.4 x read); room = yd the pocket runs past the
// drop's depth; body = yd kept behind his interior line (the old step-up's 4.5 yd: never into bodies); arrive = yd = there; paceYd = yd he slows into it over; slideSp = yd/s cap on a slide (under the gait's crossover); reset = s his feet come back
// under him after a move (x 1.3 - 0.6 x read); hitchYd / hitchN = the hitch's step up, one per read change; poor = read under which heat backs him up
// (backYd deeper, back = s a yd) and he looks at the rush while moved (eyeHeat); plant = s to set before the throw (x 1 - plantAwr x read, / CPU QB
// DECISIONS), heatCut = share heat takes off it, past skipHeat a poor QB throws without it; setSp = x QB_SPEED under which his feet are still; unset =
// the throw's moving share for unset feet (CPU_QB.runErr), setHeat = share of CPU_QB.heatErr left with his feet set; drop = yd added to the drop by the
// call's 3 / 5 / 7 steps (under center); secure = read for two hands on it (PROTECT) in a sack he can't avoid (secureT s, a free man within secureYd);
// esc = s between escape moves, close = yd a free rusher sets one off, escW = weights by angle (front / edge / inside / stiff arm)
const CPU_POCKET = { gx: 4, gy: 5, reach: 1, engT: 1.1, actT: 0.4, front: 1.5, blind: 0.45, cap: 2.5, travel: 0.3, fwd: 0.15, mid: 0.03, better: 0.3, hold: 0.5,
  need: 1.4, urgent: 1.2, room: 2, body: 4.5, arrive: 0.35, paceYd: 1.2, slideSp: 3.6, reset: 0.25, hitchYd: 0.7, hitchN: 2, poor: 0.35, backYd: 2.5, back: 0.12, eyeHeat: 0.25,
  plant: 0.12, plantAwr: 0.5, heatCut: 1, skipHeat: 0.2, setSp: 0.35, unset: 0.6, setHeat: 0.6, drop: { 3: -1.5, 5: 0, 7: 2 },
  secure: 0.45, secureT: 0.15, secureYd: 1.3, esc: 1.1, close: 1.8, escW: { spin: 0.5, juke: 0.6, climb: 0.8, stiff: 0.35 },
  engNear: 2.5, engFall: 3, engCl: 1 };   // a blocked rusher: every QB feels him inside engNear yd; his delay (engT at a stalemate) falls to 0 over the last engFall yd before SACK_RANGE, and to engCl x his time to SACK_RANGE at the speed the pair closes on the QB
// his type (cpu2Type) instead of dice: needK = x the time a spot must give him (a scrambler leaves sooner), climb = steps up / hitches,
// lane / roll / commit = tucks it through a lane / on the edge / when nobody is open, away = throws it away on 1st / 2nd down, force = forces one deep
const CPU_QB_TYPE = { pp: { needK: 0.8, climb: true, lane: false, roll: true, commit: false, away: true, force: false },
  scr: { needK: 1.5, climb: false, lane: true, roll: true, commit: true, away: false, force: false },
  gun: { needK: 0.7, climb: true, lane: false, roll: false, commit: false, away: false, force: true },
  mgr: { needK: 1, climb: true, lane: true, roll: true, commit: false, away: true, force: false } };
const QBP = { ai: null, sx: 0, sy: 0, at: 0, mv: 'set', nx: null, k: 0, still: 0, lc: 0, dt: 0, ri: 0, hitch: 0, resetT: 0, bestT: 9, side: 0, plantS: 0.01, pl: -9, wait: false,
  escN: 0, t: 0, top: 1, xB: 0, xF: 0, ym: 0, fw: 0, bk: 0, fr: null, n: 0, rx: new Float64Array(16), ry: new Float64Array(16), rv: new Float64Array(16), rd: new Float64Array(16) };
const QB_RUSH = [];   // this step's rushers (dl, then blitzing back7), filled once by qbRushFill
function qbRushFill() { QB_RUSH.length = 0; for (let i = 0; i < dl.length; i++) QB_RUSH.push(dl[i]); for (let i = 0; i < back7.length; i++) if (back7[i].blitz) QB_RUSH.push(back7[i]); }
function qbRushAhead(back, R) { for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (r.x > qb.x - back && dist(r, qb) < R) return true; } return false; }
function qbRushNear(back, R) { for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (!r.action && r.x >= qb.x - back && dist(r, qb) < R) return true; } return false; }
const PD_CPU = { x: 0, y: 0, k: 1 };
const qbpOn = () => state === 'pocket' && !!ai && !!ai.c2 && QBP.ai === ai && SIDE.ctl.off === 'cpu';
const qbpKeys = () => HELD.ai.KeyW || HELD.ai.KeyS || HELD.ai.KeyA || HELD.ai.KeyD;   // (a scramble rule has taken over: its keys steer him)
const qbpMv = () => (qbpOn() ? QBP.mv : null);
const qbpIQ = () => Math.max(0.3, Math.min(2, diffX('qbIQ')));
const qbpHash = n => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
function qbpDir() {   // pocketDir's computer branch: toward the spot, length 1 with k = the pace
  const P = QBP; if (P.wait || P.k <= 0 || qb.guard) return null;
  const dx = P.sx - qb.x, dy = P.sy - qb.y, d = Math.hypot(dx, dy); if (d < 1e-6) return null;
  PD_CPU.x = dx / d; PD_CPU.y = dy / d; PD_CPU.k = P.k; return PD_CPU;
}
const qbpDrop = () => { const r = ai && ai.c2 && ai.c2.row; return DROP_DEPTH + CPU_QB.extraDrop + (CPU_POCKET.drop[r ? r.drop : 5] || 0) * YD; };   // (under center: the call's drop)
function qbpFeel() {   // the rushers he feels this step: spot, speed, delay into QBP's lanes
  const P = QBP, Q = CPU_POCKET, awK = Math.max(AI_POCKET.min, Math.min(AI_POCKET.max, 1 + AI_POCKET.per * diffAwrZ(qb, rz(qb, 'awr')))) * Math.sqrt(qbpIQ()), bs = qb.lefty ? -1 : 1;
  P.n = 0;
  for (let k = 0; k < QB_RUSH.length && P.n < 16; k++) {
    const r = QB_RUSH[k];
    if (grounded(r)) continue;
    const winning = r.engaged && r.shedAt < 50 && r.shedAt - clock < AI_POCKET.winT;   // (about to beat his block)
    const dq = dist(r, qb), near = r.engaged && !winning && dq < Q.engNear * YD;   // (a blocked man on top of him: every QB feels that)
    if (r.engaged && !winning && !near && awK < AI_POCKET.feelEng) continue;   // (a low-awareness QB only feels the free rushers and the ones breaking free)
    let R = (winning ? AI_POCKET.winR : r.engaged ? 5.5 : 6.5) * YD * awK;
    if (near && R < Q.engNear * YD) R = Q.engNear * YD;
    if (!r.engaged) R *= r.x < qb.x - YD && (r.y - qb.y) * bs > 0 ? Q.blind : r.x >= qb.x ? Q.front : 1;   // (he sees the front; behind his off shoulder he feels it late)
    if (dq > R) continue;
    P.rx[P.n] = r.x; P.ry[P.n] = r.y; P.rv[P.n] = Math.max(YD, steerTop(r, effTop(r, r.top || 6 * YD)));
    let eT = Q.engT;
    if (r.engaged && !winning) {   // (a pair driven back at him is pressure: the delay falls with the room left and the speed it closes; a stalemate at the line stays engT)
      const room = Math.max(0, dq - SACK_RANGE), cl = P.dt > 0 && r.cx != null && qb.cx != null ? (Math.hypot(r.cx - qb.cx, r.cy - qb.cy) - dq) / P.dt : 0;
      eT = Math.min(Q.engT, Q.engT * room / (Q.engFall * YD));
      if (cl > 0.1 * YD) eT = Math.min(eT, Q.engCl * room / cl);
    }
    P.rd[P.n] = (r.engaged ? (winning ? Math.max(0, r.shedAt - clock) : eT) : 0) + (r.action ? Q.actT : 0);
    P.n++;
  }
}
function qbpT(x, y) {   // s before any rusher he feels can be on that spot (capped)
  const P = QBP, rc = CPU_POCKET.reach * YD; let t = CPU_POCKET.cap;
  for (let i = 0; i < P.n; i++) { const q = Math.max(0, Math.hypot(P.rx[i] - x, P.ry[i] - y) - rc) / P.rv[i] + P.rd[i]; if (q < t) t = q; }
  return t;
}
function qbpScore(x, y) {   // a spot's worth: its time, less the walk there, + the front of a clear pocket, + depth for a poor QB under heat, - off the middle
  const P = QBP, Q = CPU_POCKET, t = qbpT(x, y); P.t = t;
  return t - Q.travel * Math.hypot(x - qb.x, y - qb.y) / P.top + P.fw * (x - P.xB) / Math.max(YD, P.xF - P.xB) + P.bk * (qb.x - x) / YD - Q.mid * Math.abs(y - P.ym) / YD;
}
function qbpClear() {   // the old step-up rule: none of his line or theirs within 4.5 yd ahead of him
  for (let i = 0; i < ols.length; i++) { const r = ols[i]; if (r.x > qb.x - YD && dist(r, qb) < 4.5 * YD) return false; }
  for (let i = 0; i < dl.length; i++) { const r = dl[i]; if (r.x > qb.x - YD && dist(r, qb) < 4.5 * YD) return false; }
  return true;
}
function cpu2Feet(heat) {   // the CPU2 reads' feet: the launch spot, the named move to it (climb / slide / hitch / reset / flush / drift), escapes, two hands on a lost cause
  const C = ai.c2, P = QBP, Q = CPU_POCKET, T = CPU_QB_TYPE[C.type] || CPU_QB_TYPE.pp;
  if (P.ai !== ai) {   // (a new play: his type sets what the old dice did)
    P.ai = ai; P.sx = qb.x; P.sy = qb.y; P.at = clock; P.mv = 'set'; P.nx = null; P.k = 0; P.still = 0; P.lc = clock; P.ri = 0; P.hitch = 0; P.resetT = 0; P.escN = 0; P.side = 0; P.plantS = 0.01; P.pl = -9;
    ai.flush = false; ai.laneRoll = T.lane; ai.rollRun = T.roll; ai.commitRoll = T.commit; ai.forceRoll = T.force; ai.awayRoll = T.away && down <= 2;
  }
  P.dt = Math.max(0, clock - P.lc); P.lc = clock; P.wait = false;
  P.still = Math.hypot(qb.vx || 0, qb.vy || 0) < Q.setSp * QB_SPEED && !qb.action ? P.still + P.dt : 0;
  qbpFeel();
  // the pocket: between the tackles, from his deepest interior lineman (less body room) back to the call's depth (deeper for a poor QB under heat)
  let yLo = 1e9, yHi = -1e9, xF = los;
  for (let i = 0; i < ols.length; i++) { const o = ols[i]; if (o.y < yLo) yLo = o.y; if (o.y > yHi) yHi = o.y; }
  if (yLo > yHi) { yLo = qb.y - 3 * YD; yHi = qb.y + 3 * YD; }
  for (let i = 0; i < ols.length; i++) { const o = ols[i]; if (o.y > yLo && o.y < yHi && o.x - Q.body * YD < xF) xF = o.x - Q.body * YD; }
  yLo -= POCKET.width; yHi += POCKET.width;   // (the pocket's own edge past the tackles, as inPocket)
  const poorK = C.aw < Q.poor ? 1 - C.aw / Q.poor : 0, need = Q.need * T.needK * (1.2 - 0.4 * C.aw);
  P.xB = Math.min(qb.x, los - (shotgun ? qbDepth + SHOTGUN.step : qbpDrop())) - (Q.room + poorK * heat * Q.backYd) * YD; P.xF = Math.max(P.xB, xF); P.ym = (yLo + yHi) / 2;
  P.top = Math.max(effTop(qb, QB_RUN * qbTire(true)) * CARRY_BASE, QB_RUN * POCKET_MOVE.topMin);
  P.fw = T.climb && !(C.row && C.row.drop === 3) ? Q.fwd : 0; P.bk = Q.back * heat * poorK;
  let bs = -1e9, bx = qb.x, by = qb.y, bt = 0;
  for (let i = 0; i < Q.gx; i++) for (let j = 0; j < Q.gy; j++) {
    const x = P.xB + (P.xF - P.xB) * i / (Q.gx - 1), y = yLo + (yHi - yLo) * j / (Q.gy - 1), s = qbpScore(x, y);
    if (s > bs) { bs = s; bx = x; by = y; bt = P.t; }
  }
  const cs = qbpScore(P.sx, P.sy), ct = P.t; qbpScore(qb.x, qb.y);
  P.bestT = Math.max(bt, ct, P.t);
  // the nearest free rusher: escapes and ball security
  let fr = null, fd = 1e9; for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (!r.engaged && !r.action) { const q = dist(r, qb); if (q < fd) { fd = q; fr = r; } } }
  P.fr = fr;
  qb.guard = !!fr && fd < Q.secureYd * YD && P.bestT < Q.secureT && C.aw >= Q.secure && !qb.action;   // (a sack he can't get out of: an aware QB puts two hands on it)
  if (P.mv === 'flush' || (P.bestT < need && clock > QUICK_WIN_T.floor && !C.screen)) {   // FLUSH: no spot gives him enough time: out the open side, ball up, still reading
    if (P.mv !== 'flush') { P.mv = 'flush'; ai.flush = true; P.side = qbpT(qb.x, yLo - 3 * YD) > qbpT(qb.x, yHi + 3 * YD) ? -1 : 1; if (toSideline(qb) < 8 * YD && Math.sign(qb.y - MID) === P.side) P.side = -P.side; }
    P.sx = Math.min(los - YD, qb.x + 0.5 * YD); P.sy = P.side < 0 ? Y_MIN + 6 * YD : Y_MAX - 6 * YD; P.k = 1;
  } else {
    if (C.screen && clock > SCREEN2.sellS * 0.8) { P.sx = Math.min(P.sx, los - CPU2.scrDrift * YL - DEF.maxDrop * YL * 0.5); P.nx = 'drift'; }   // (a screen: he drifts back to loft it)
    else if (bs > cs + Q.better && (clock - P.at >= Q.hold / qbpIQ() || ct < need)) { P.sx = bx; P.sy = by; P.at = clock; P.nx = null; }   // (kept until another is clearly better)
    if (T.climb && C.ri > P.ri) {   // HITCH: one short step up as a read changes, on a clean pocket
      if (P.hitch < Q.hitchN && P.bestT >= Q.cap * 0.8 && qb.x + Q.hitchYd * YD <= P.xF) { P.sx = qb.x + Q.hitchYd * YD; P.sy = qb.y; P.at = clock; P.hitch++; P.nx = 'hitch'; }
      P.ri = C.ri;
    }
    if (fr && fd < Q.close * YD && !qb.action && !qb.guard && clock >= (ai.moveAt || 0)) { ai.moveAt = clock + Q.esc; qbpEscape(fr); }
    const dx = P.sx - qb.x, dy = P.sy - qb.y, d = Math.hypot(dx, dy);
    if (d < Q.arrive * YD) {   // RESET: there; his feet come back under him before the next move
      if (P.mv !== 'set' && P.mv !== 'reset') { P.mv = 'reset'; P.resetT = clock + Q.reset * (1.3 - 0.6 * C.aw); P.nx = null; } else if (P.mv === 'reset' && clock >= P.resetT) P.mv = 'set';
      P.k = 0;
    } else if (P.mv === 'reset' && clock < P.resetT && ct >= need) P.k = 0;
    else {
      P.mv = P.nx || (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'climb' : 'drift') : 'slide');   // (CLIMB up between the guards and tackles, SLIDE away from a pushed middle)
      P.k = Math.min(1, d / (Q.paceYd * YD));
      if (P.mv === 'slide' && ct >= Q.urgent) P.k = Math.min(P.k, Q.slideSp * YD / P.top);   // (short shuffle steps, shoulders square, unless the rush is nearly there)
    }
  }
}
function qbpEscape(r) {   // a free rusher on him: the move by the rusher's angle (like aiMoveWeights), weighted by his ratings, picked by a hash of the play
  const P = QBP, W = CPU_POCKET.escW, ay = r.y - qb.y, front = r.x - qb.x > Math.abs(ay) * 0.7, edge = !front && Math.abs(r.y - P.ym) > Math.abs(qb.y - P.ym);
  const agi = Math.max(0.1, 1 + 0.5 * rz(qb, 'agi')), spd = Math.max(0.1, 1 + 0.5 * rz(qb, 'spd')), awr = Math.max(0.1, 1 + 0.5 * diffAwrZ(qb, rz(qb, 'awr'))), str = Math.max(0.05, 1 + 0.8 * rz(qb, 'str'));
  const wS = front ? W.spin * agi : edge ? W.spin * agi * 0.3 : 0, wJ = edge ? 0 : W.juke * (front ? spd : agi), wC = edge ? W.climb * awr : front ? W.climb * awr * 0.3 : 0, wT = W.stiff * str * str;
  let h = qbpHash(runPid * 31 + P.escN++) * (wS + wJ + wC + wT);
  if ((h -= wS) < 0) pocketAction('KeyR');   // (in his face: spin out)
  else if ((h -= wJ) < 0) pocketAction(ay > 0 ? 'KeyW' : 'KeyS');   // (from inside: slide away)
  else if ((h -= wC) < 0) { P.sx = Math.min(Math.max(P.xF, qb.x), qb.x + 1.5 * YD); P.sy = qb.y + Math.sign(P.ym - qb.y) * YD; P.at = clock; P.nx = 'climb'; if (!qb.action) qbLookPick(qb, 'climb', null); }   // (off the edge: climb under him; the step-up look)
  else ai.stiffUntil = clock + 0.7;   // (a strong QB: the stiff arm)
}
function qbpRush(heat) {   // a poor QB looks at the rush while he is moved: his progression waits (the read clock is pushed back)
  const P = QBP, C = ai.c2;
  if (C.aw >= CPU_POCKET.poor || heat < CPU_POCKET.eyeHeat || P.k <= 0 || P.mv === 'flush' || !P.fr) return false;
  C.set += P.dt; CPU_EYE.on = true; CPU_EYE.x = P.fr.x; CPU_EYE.y = P.fr.y;
  return true;
}
function qbpSet(heat) {   // feet set for the throw: a short plant (shorter with his read and CPU QB DECISIONS); heat shortens it, a poor QB under heat skips it
  const P = QBP, Q = CPU_POCKET, aw = ai.c2.aw;
  P.pl = clock;   // (planting for a throw now: the plant look)
  let s = Q.plant * (1 - Q.plantAwr * aw) / qbpIQ();
  if (heat > Q.skipHeat || P.mv === 'flush') { s *= 1 - Q.heatCut * heat; P.plantS = Math.max(0.01, s); if (aw < Q.poor || P.mv === 'flush') return true; }   // (flushed: he throws on the run)
  P.plantS = Math.max(0.01, s);
  return P.still >= s;
}
function qbpClimb(pick, heat) {   // CLIMB before a big throw (long, or a good part of his range: the step-up buff): to the front of a clean pocket, then plant
  const P = QBP, Q = CPU_POCKET;
  if (!P.fw || heat >= 0.45 || P.bestT < Q.cap * 0.8 || qb.action || clock >= ai.throwAt + 2.2 || qb.x >= P.xF - Q.arrive * YD) return false;
  if (pick.px - qb.x <= DEF.deepThrow * 0.75 * YL && Math.hypot(pick.px - qb.x, pick.py - qb.y) <= 0.7 * maxThrow(pick.px - qb.x, pick.py - qb.y)) return false;
  if (P.nx !== 'climb') { P.sx = P.xF; P.sy = qb.y; P.at = clock; P.nx = 'climb'; }
  return true;
}
const qbpUnset = () => 1 - Math.min(1, QBP.still / QBP.plantS);   // (0 = set feet)
// (looks only, read by gaitCalc: how far through a hitch he is (0-1 over the step up to the arrive radius), and how set his plant for a throw is)
const qbpHitchK = () => { const Q = CPU_POCKET, d = Math.max(0, QBP.sx - qb.x) / YD; return Math.max(0, Math.min(1, (Q.hitchYd - d) / Math.max(0.05, Q.hitchYd - Q.arrive))); };
const qbpPlantK = () => (clock >= QBP.pl && clock - QBP.pl < 0.1 && QBP.mv !== 'flush' ? 1 - qbpUnset() : 0);
function cpu2Pick(heat, blitzClose) {   // one read at a time on the drop's clock; the hot man first when a free rusher comes from his side
  const C = ai.c2, bar = CPU2.bar.base + (down >= 3 && togoNow() >= 7 || (game.quarter >= 4 && game.red - game.blue < 0) ? CPU2.bar.need : 0) + (game.quarter >= 4 && game.red - game.blue > 0 ? CPU2.bar.lead : 0);
  let free = null; for (const r of dl) if (!r.engaged && !r.action && dist(r, qb) < 6 * YD) free = r; if (!free) for (const r of back7) if (r && r.blitz && !r.engaged && !r.action && dist(r, qb) < 6 * YD) free = r;
  if (free && C.hot && (Math.sign(free.y - MID) === C.hotSide || !C.hotSide)) { AI_ONLY = C.hot; const p = aiTarget(true); AI_ONLY = null; if (p) { C.hurry = true; return p; } }
  if (free && dist(free, qb) < 3.5 * YD) C.hurry = true;   // (a rusher he never saw: hurried)
  cpu2See(false);   // (only what his eyes cover is fresh)
  if (!C.gapDone && C.aw >= CPU2.userGap.awr && ud && ud.zone && !ud.man && udCtl(ud)) {   // (your defender chased out of his zone: that spot is an alert read)
    const zx = los + (ud.zone.d || 0) * YL, zy = ud.zone.y, rr = Math.max(2, ud.zone.r || 5) * YD;
    if (Math.hypot(ud.x - zx, ud.y - zy) > rr * CPU2.userGap.out) { C.gapDone = true; let bi = -1, bd = CPU2.userGap.yd * YD;
      for (let i = C.ri; i < C.reads.length; i++) { const q = Math.hypot(C.reads[i].x - zx, C.reads[i].y - zy); if (q < bd) { bd = q; bi = i; } }
      if (bi > C.ri) { const m = C.reads[bi]; for (let i = bi; i > C.ri; i--) C.reads[i] = C.reads[i - 1]; C.reads[C.ri] = m; } } }
  if (C.look && clock < C.set * 0.6 + CPU2.lookOff) { let s = null; for (const d of back7) if (d && (!s || d.x > s.x)) s = d; if (s) { CPU_EYE.on = true; CPU_EYE.x = s.x; CPU_EYE.y = s.y; } return null; }   // (he holds the deep safety first)
  const tRead = i => C.set * (C.alert && i === 0 ? 0.7 : 1) + i * C.readS;
  while (C.ri < C.reads.length) {
    const r = C.reads[C.ri];
    if (clock < tRead(C.ri)) { CPU_EYE.on = true; CPU_EYE.x = r.x; CPU_EYE.y = r.y; return null; }   // (his eyes on the read coming up)
    if (r.jammer && clock < (r.jamUntil || 0)) { CPU_EYE.on = true; CPU_EYE.x = r.x; CPU_EYE.y = r.y; if (clock < tRead(C.ri) + 2 * C.readS) return null; }   // (jammed: the window is pushed back)
    CPU_EYE.on = true; CPU_EYE.x = r.x; CPU_EYE.y = r.y;
    AI_ONLY = r; const p = aiTarget(false); AI_ONLY = null;
    if (p && (p.sep >= bar * (1 - 0.4 * heat) * Math.sqrt(cpuDK(qb, 'cpuInt')) || pcrPtForce(p))) return p;   // (CPU INT AVOIDANCE: a careful QB wants a wider window)
    if (clock < tRead(C.ri) + C.readS) return heat > 0.6 || blitzClose ? cpu2Force(r) : null;
    C.ri++;
  }
  const last = C.reads.length ? tRead(C.reads.length - 1) + C.readS : C.set;
  if (clock < last + CPU2.clock * (C.type === 'mgr' ? 0.5 : 1) && heat < 0.6) { const r = C.reads[C.reads.length - 1]; if (r) { CPU_EYE.x = r.x; CPU_EYE.y = r.y; } return null; }
  C.done = true;   // nothing there: by his type (scrambler runs, gunslinger forces the tight window, the others check it down / throw it away)
  const ci = cpuDK(qb, 'cpuInt');   // (CPU INT AVOIDANCE: hard = no blind force, the ball goes away instead)
  if (C.type === 'gun') { const p = aiTarget(true); if (p && p.sep >= Math.max(0, ci - 1) * 3.5) return p; }
  if (C.type !== 'scr') { const out = C.reads[C.reads.length - 1]; if (out) { AI_ONLY = out; const p = aiTarget(true); AI_ONLY = null; if (p && p.sep >= ci) return p; } }
  return null;
}
function cpu2Force(r) { AI_ONLY = r; const p = aiTarget(true); AI_ONLY = null; const ci = cpuDK(qb, 'cpuInt'); if (p && ci > 1 && p.sep < 1.5 * ci && Math.random() < Math.min(0.9, (ci - 1) * 2)) return null; if (p) ai.c2.hurry = true; return p; }   // (CPU INT AVOIDANCE: a careful QB throws a covered man away instead)   // (the rush is on him on this read: he takes it)
const aiMine = () => SIDE.ctl.off === 'cpu' || pcrGameOn() || pcrDrillOn();   // (the computer runs this offense: the other side's, or the QB around a Career player, in a game or a drill)
function aiOffense(dt) {
  if (!aiMine()) return;   // (the choice belongs to the side with the ball: a player's is never made for him)
  if (!ai) ai = newAi();
  for (const k of AI_KEYS) HELD.ai[k] = false; heldSync();   // (the computer's presses live in its own map, HELD.ai; keys = every owner's, heldSync)
  if (state === 'pre') { if (ai.snapped) ai = newAi(); aiPre(dt); }
  else if (state === 'drop' && ai.kneel) {   // victory formation: the QB takes the snap and goes down on a knee (a yard lost, the clock runs)
    aiKneel();
  }
  else if (state === 'drop' && ai.run && !ai.handed && !rb.split) { ai.handed = true; handoff(); }   // the same as yours: the run starts the moment it's snapped (everyone blocks from the snap)
  else if (state === 'pocket' && !ai.kneel) {
    aiPocket();
  }
  else if (state === 'run') { if (!(pcr && runner && runner.src === pcrMe())) aiRun(dt); }   // (a Career player carrying is never the computer's: aiRun starts moves itself (runAction), only his own keys may)
  else if (state === 'done' && !tut && SIDE.ctl.off === 'cpu') aiTimeout();   // (only the computer's own offense: a Career team's timeouts are its coach's, pcrCoachTO, or the player's)
  if (state !== 'pocket' && state !== 'drop') CPU_EYE.on = false;   // (his eyes are only up in the pocket)
  heldSync();
}
// their offense calls a timeout when the same clock logic that has them hurrying says every second counts
function aiKneel() { if (ai.knelt) return; ai.knelt = true; qb.action = 'kneel'; qb.act = { t: 0 }; popup(qb, 'KNEEL', '#7fe3ff'); endPlay(`${teamName('BLUE')} takes a knee`, Math.max(YL, los - YL)); }   // (aiOffense / a Career QB's coach: the snap's knee, once)
function aiTimeout() {   // the computer offense's own timeouts
  if (ai.toDone || toLocked() || game.tos[SIDE.off] <= 0 || game.runoff <= 0 || game.secs <= 0 || game.over || (rec && rec.replaying)) return;   // (at the whistle: the player's click delay is not his)
  ai.toDone = true;
  if (clockTimeoutWanted(game.quarter, game.secs, game.red - game.blue, game.tos[SIDE.off])) callTimeout(true);   // (trailing / tied in the two-minute drill and the runoff would cost a play; never when leading)
}
// their QB checks out of the call at the line: rare when it already beats the shell, likelier when it doesn't; a sharper QB (AWARENESS) and OC call it more
// spike: trailing or tied in the two-minute drill, the clock running (the last play stayed in bounds), no timeouts left, inside AI_CLOCK.spike
// seconds with the ball past AI_CLOCK.spikePos and a down to spare: the QB takes the snap and throws it into the turf
function aiSpikeWanted() {
  if (patMode !== null || down >= 4 || game.lastRunoff <= 0 || game.tos[SIDE.off] > 0 || game.secs <= 0) return false;
  return clockStopWanted(game.quarter, game.secs, game.red - game.blue) && game.secs <= lateS(AI_CLOCK.spike) && los >= AI_CLOCK.spikePos * YL;
}
function aiSpike() {
  bulletMode = true;
  aim = { sx: 0, sy: 0, cx: -MIRROR * (2 * YD) / AIM_POWER, cy: 0 };   // (a couple of yards ahead, straight down)
  popup(qb, 'SPIKE', '#7fe3ff');
  throwBall();
}
const AI_AUD = { base: 0.04, bad: 0.28, qb: 0.25, oc: 0.35, min: 0.2, max: 1.5 };   // odds a play x skill (0.2..1.5 around 1: a 3-star QB / OC)
function aiAudible() {
  if (audiblesLeft <= 0 || fmBusy()) return false;
  const skill = Math.max(AI_AUD.min, Math.min(AI_AUD.max, 1 + AI_AUD.qb * zc(rz(qb, 'awr')) + AI_AUD.oc * (ocSkillOf(defTeam()) - 0.5) * 2));
  const good = sides.some(s => s.beats && s.beats.includes(shellKey(coverage)));
  if (Math.random() >= (good ? AI_AUD.base : AI_AUD.bad) * skill) return false;
  audible();
  popup(qb, 'AUDIBLE', '#ffffff');
  return true;
}
function aiPre(dt) {
  if (bannerUp() || halfHold || performance.now() < tossUntil || game.over || fmBusy()) return;
  if (!ai.tempo) {   // (tempo by the clock plan: no-huddle when hurrying, the play clock run down when milking a lead)
    ai.tempo = true;
    if (aiFollows()) { const k = sheetClock(sheetCtx(), true); if (k.hurry) ai.wait = 0.4 + Math.random() * 0.8; else if (k.milk) ai.wait = 5 + Math.random(); }
    if (pcrWrAny() && ai.wait > 1.25) ai.wait = Math.max(ai.wait, PCR.wr.preWait);   // (CAREER receiver: time to read his route, SPACE = ready; a hurry-up keeps its short wait)
  }
  if (pracLive() && !ai.pracW && !pcrWrDrill()) { ai.pracW = true; ai.wait = Math.min(ai.wait, PRAC_DRILL.cpuSnap); }   // (practice: the computer's offense snaps quickly)
  if (pcrDrillWait()) { msg = ''; return; }   // (a Career drill rep: no snap until READY, pcrStartText says so)
  ai.t += dt;
  if (fourthPending && pcrWrOn() && pcrFourthOK()) return;   // (CAREER receiver with the fourth-down milestone: the choice is his)
  if (fourthPending && ai.t >= AI_DECIDE_T) return aiDecide();   // (4th down / a late kick: decided quickly, not after the full pre-snap wait)
  if (ai.t < ai.wait) return;
  if (ftSnapHold(dt)) return;   // (A6: a pre-snap defense note is up: read it first)
  if (fourthPending) return aiDecide();
  if (!ai.audDone && !tut && !pracLive() && patMode === null && !pcrGameOn()) { ai.audDone = true; if (cpu2On() ? cpu2Audible() : aiAudible()) { ai.t = 0; ai.wait = Math.max(ai.wait, 0.8); return; } }   // (an audible with new personnel: subs get time to run on and set before the snap)   // (at most one audible a play, and only now and then)
  ai.snapped = true;
  ai.throwAt = tut && tutStep() && tutStep().hold ? tutStep().hold : DEF.throwAt[0] + Math.pow(Math.random(), tut ? 1 : DEF.throwSlow) * (DEF.throwAt[1] - DEF.throwAt[0]);   // (slightly slower on average: the same range, skewed toward the late end)   // (the tutorial's rush steps: he holds it so you have time to get there)
  // (he reads the blitz at the line: every extra rusher, and you coming, makes it a quicker throw)
  if (!tut) { const blitzers = back7.filter(d => dfxLive() ? (d.blitz && !(d.dsgHide && !d.awrSeen)) || (d.dsgFake && !d.awrSeen) : d.blitz).length + (ud && back7.includes(ud) && ud.x < los + 4 * YL ? 1 : 0); ai.throwAt *= Math.max(0.45, 1 - 0.18 * blitzers); ai.blitzers = blitzers; }
  // (Play-Calling Guide part 5) leading late with the kneels enough to end it: victory formation
  if (!tut && patMode === null && aiFollows() && sheetPlan(sheetCtx()).kneel) { ai.kneel = true; ai.run = false; snap(false); return; }
  if (!tut && aiSpikeWanted()) { ai.spike = true; ai.run = false; snap(false); return; }   // (spike it: the clock stops for one down)
  if (ooClockOn() || (pracLive() && PDR && PDR.di >= 0 && pdrClockOn(PDR.drills[PDR.di]))) ai.throwAt = Math.min(ai.throwAt, PRAC_DRILL.two.hold - PRAC_DRILL.clock.early);   // (a drill's sack clock: he has thrown before it runs out)
  ai.run = ai.pre != null ? ai.pre : aiWantsRun();   // (a Career decides it before the snap so the field can show it: pcrArtTick)
  ai.c2 = cpu2On() ? cpu2Plan() : null;   // (the computer's offense, CPU2)
  snap(ai.run);   // (always snapped to the QB: on a run he hands it off a beat later, at the mesh)
}
// one or two, decided once, with the sim's own rule (down 2, 5 or 8 late, up 5 or 12 in the 4th, down 2 in the 3rd, a rare hunch)
function aiGoTwo() {
  return sheetGoTwo(game.blue - game.red, game.quarter, pcrGameOn() ? pcrHcSkill() : ocSkill(), Math.random) || Math.random() < 0.02;   // (CAREER: the try is the head coach's call, by his stars)
}
// their 4th down / try: the kicker, the punter, or going for it
const NO_FG_SECS = 150;   // NFL-clock seconds left (lateS scales it): trailing by more than 3 inside this, the computer never takes the field goal
function aiDecide(prevAt, pick) {   // pick = a decision made earlier (aiDecideKind's), else made now
  if (!aiMine()) return;   // (the choice belongs to the side with the ball: a player's is never made for him)
  if (!ai) ai = newAi();
  if (pick === undefined && pcrDecHold()) { pcrDecTick(prevAt); return; }   // (CAREER: the coordinator's call is told first, then played: pcrDecTick)
  ai.snapped = true; fourthPending = false;
  const k = pick !== undefined ? pick : aiDecideKind();
  if (k === 'two') { patMode = 'two'; return; }   // (the goal-line team is already out there: they run it)
  if (k === 'xp') { patMode = 'kick'; los = 85 * YL; return startFieldGoal(prevAt === 'set' ? null : prevAt, prevAt === 'set'); }   // (their kicker takes it on the field: aiKick works the meters)
  if (k === 'fg') return startFieldGoal(prevAt === 'set' ? null : prevAt, prevAt === 'set');
  if (k === 'punt') doPunt();
}
function aiDecideKind() {   // the try / 4th down / late kick decision: 'two' | 'xp' | 'fg' | 'punt' | 'go' | null (not a decision down)
  if (patMode === 'choose') return aiGoTwo() ? 'two' : 'xp';
  // (the sim's 4th down: kick it from their 38 in, go for it when they trail late or it's short near midfield, else punt)
  const togo = (lineToGain - los) / YL, pos = los / YL, trail = game.red - game.blue, q4 = game.quarter >= 4;
  const tendFourth = tendOf(offTeam()).fourth, left = game.secs;
  const noHope = trail > 3 && left <= lateS(NO_FG_SECS);   // down more than a field goal with no time for another drive: a kick doesn't help, they need the touchdown
  const lastKick = left <= SIM_CLOCK_MGMT.kickAt && pos >= 60 && !noHope;
  if (down < 4 && !lastKick && !clockSituation()) return null;
  if (down === 4 && pcrKeyGo() && !((!PCR_TUT.live || PCR_TUT.fin) && trail >= 0 && trail <= 3 && pos >= 117 - 55 * wxXK('kick') * wxFgWind())) return 'go';   // (a Career key drive goes for it, unless a field goal ties or wins once the tutorial is done)
  const needTD = noHope || (q4 && trail > 3 && (left <= lateS(SIM_CLOCK_MGMT.late) || (togo <= 6 && Math.random() < 0.9)));
  const follows = pcrGameOn() ? Math.random() < sheetFollow(pcrHcSkill()) : aiFollows(), sheetGo = down === 4 && follows && Math.random() < sheetGoP(sheetCtx());   // (CAREER: 4th down is the head coach's call: how closely he keeps to the chart = his stars)   // (the decision sheet's 4th down chart, its overrides and the team's 4th down tendency)
  if ((pos >= 117 - 55 * wxXK('kick') * wxFgWind() && !needTD && !sheetGo) || lastKick) return 'fg';   // (extreme weather: a shorter leg, so a shorter try)
  const desperate = (noHope || q4 && trail > 0 && left < lateS(60)) && pos >= 30;
  if (down < 4 || needTD || desperate || sheetGo || (!follows && ((togo <= 2 && pos >= 40 && Math.random() < 0.7 * tendFourth) || (togo <= 4 && pos >= 55 && Math.random() < 0.35 * tendFourth)))) return down < 4 ? null : 'go';   // goes for it
  return 'punt';
}
// their kicker works the power and aim meters. Whether it's good is rolled first, the way the sim does (extra points DEF.xp, field goals by
// distance); a good one clicks inside the green, a bad one is short or wide
const CPU_FG_OP = { set: 1.25, snap: 0.7, aim: 0.05, hit: 0.2, enterMax: 4.5 };   // the computer's field goal / PAT: s set before the snap (yours: 0.6), s into the power phase it snaps, s after the snap the kick click lands, s after the hold is down that his foot meets the ball, most s the unit's run-on may take
function aiKick() {
  if (!kick) return;
  if (kick.aiGood == null) {
    const odds = cpuKOdds(rb, kick.dist - 1.6, patMode === 'kick'), roll = Math.random();   // (CPU KICKER ACCURACY)
    kick.aiGood = roll < odds;   // (kick.dist is 18.6 + yards to goal, the sim's fgDist 17 + yards to goal; rb is his kicker)
    // a roll within DOINK.cpu of his odds = off the post, the same 50/50 and flight as yours (releaseKick reads kick.aiDoink)
    if (Math.abs(roll - odds) < DOINK.cpu && (DOINK.auto || !kAb(rb, 'automatic'))) {
      const r2 = Math.random(), side = r2 < 0.35 ? 0 : (Math.random() < 0.5 ? -1 : 1);
      kick.aiDoink = doinkMake(side === 0 || r2 > 0.88, side, Math.random() < 0.5);
      kick.aiGood = kick.aiDoink.good;
    }
    const dk = kick.aiDoink, short = !kick.aiGood && !dk && Math.random() < 0.4;
    kick.aiPow = Math.min(1, short ? Math.max(0.2, kick.need - 0.12) : dk && dk.bar ? kick.need + 0.01 : kick.need + 0.1 + Math.random() * 0.08);   // (well over what the kick needs; a crossbar doink just makes it)
    kick.aiTol = dk ? kick.window * (dk.side ? 0.97 : 0.3) : kick.aiGood ? kick.window * 0.3 : kick.window * (short ? 0.3 : 1.8);   // (a good one clicks dead center; an upright doink on the edge)
  }
  // (a real operation: snapped as soon as the unit is set, the kicker stepping in during the snap and striking as soon as the hold is down. The meters are not waited on: the click lands on the
  // rolled power, and on the edge of aiTol, where the old sweep-and-wait first caught it)
  if (kick.phase === 'power' && kick.t >= CPU_FG_OP.snap) { kick.meter = kick.aiPow; kickClick(); }
  else if (kickPh() === 'aim' && (kick.phase === 'aim' ? kick.t : kick.at) >= CPU_FG_OP.aim) { kick.pos = (Math.random() < 0.5 ? -1 : 1) * kick.aiTol * (0.85 + 0.15 * Math.random()); kickClick(); }
}
// who to throw to: the most open receiver he can reach, a little favoring depth (force: no waiting for someone to come open)
const togoNow = () => (lineToGain - los) / YL;   // yards to the first down
const CPU_OFF = { pass: 1.15, passAdd: 0, early: 2, earlyRun: 1.2, commit: 1, crazy: 0.25, star: 4, forceStar: 8, xfQb: 0.2, xfRb: 0.25, xfTarget: 3, xfForce: 6, //  xfQb / xfRb = pass odds added / removed with a hot star factor QB / RB; xfTarget / xfForce = open-ness points / forced-throw weight for a receiver with his star factor on; early = yards of separation that make him throw before his release time
 hold: 1.2, soon: 0.7,   // hold / soon = seconds past his throw time when he stops waiting for a trusted look and forces it
 scrBase: 0.9, scrPer: 0.25,   // scrBase / scrPer = odds he commits to a scramble past the line: base + per x (his speed + agility steps over average)
 lead: 1,   // x the lead on a moving receiver (throw to where he is going, not where he stands)
 aim: 0.85, away: 0.85 };   // the computer's offense: x its pass odds, x its throw error (better), heat above which a throw-away is even considered
// the computer's QB plays to his ratings (steps over average): pow = arm (x depth appetite, 0.35 per step), acc = accuracy (read noise, pressure and on-the-run error, stepping up),
// spd = legs (rolling out and throwing on the run). rollBase / rollPer = odds he rolls out to a side this play; runErr = x error throwing on the move; heatErr = x error per unit of pressure
// a CPU QB on a rollout / flush with nobody open: odds he tucks it and runs = base + per x his (speed + accuracy + awareness) rating
// (clamped min..max); wait = s past his throw time before he goes;
// edge = yd from the middle he must be out to count as on the edge; room = yd from the sideline where he bends back inside
const ROLL_RUN = { base: 0.7, per: 0.35, min: 0.2, max: 0.85, wait: 0.25, edge: 4, room: 5, sep: 2.2 };   // sep = yd of separation under which his best man counts as covered (a forced throw)
const CPU_QB = { misreadPow: 2.2, powPer: 0.35, noise: 1.6, rollBase: 0.22, rollPer: 0.25, rollTo: 9, runErr: 0.6, heatErr: 0.7, stepBase: 0.3, stepPer: 0.12, extraDrop: 1.2 * YD, stepStop: 7 * YD, errUp: 1.35 };
const DEEP_CALL = { shot: 1.2, mid: 1.1, sim: 1.5 };   // x the weight of deep / intermediate route concepts in the computer's play calls, x the odds of a deep shot in a simmed drive
const AVG_DEPTH = 11;   // yards a simmed completion is aimed past the line on a normal down
const AI_DEEP = { per: 1.2, shortPen: 3, shortYd: 8, cap: 38, at: 15, bonus: 11, force: 0.3, forceMin: 14, forceHeat: 0.35, scr: 0.5 };   // // scr = base odds he's a scrambler this play; mid / deep shots x1.5 (per, bonus, forced: forceMin 12 -> 8, forceHeat = pressure needed)   // the computer's QB and deep shots: open-ness points per yard downfield (up to cap yd), + bonus for a throw at least `at` yd past the line; force = share of plays where, under pressure with nobody open, he forces it to his deepest man (at least forceMin yd downfield) instead of running / throwing it away
const AI_PAT = { shortYd: 8, shortSep: 1.5, shortWait: 0.9, flushBase: 0.75, flushPer: 0.3, flushHeat: 0.15, flushAwr: 0.06, solidHeat: 0.3, solidAwr: 0.04 };   // flushAwr / solidAwr = per awareness step: a sharp QB only leaves under real heat and stays in a clean pocket longer   // the computer's QB patience: a throw under shortYd past the line needs shortSep more yards of separation to beat his release time, and he waits up to shortWait s past it before settling for one; flush* = odds (base + per x speed+agility steps) he escapes the pocket away from a rusher once pressure passes flushHeat
const AI_SIDE = { cross: 3.5, crossRun: 4, same: 0.7, dir: 0.5 };   // crossRun = extra cross-field penalty when he has open grass to run (a throw across the field is then ruled out until he holds it too long)
// (// the computer's QB, in open-ness points: the penalty for a throw all the way across the field, the pull toward a receiver on his side of the field (and the push off the other), a receiver running the way he is moving
const AI_LEAD = { minSpd: 2, ahead: 0.3, away: 1.6, range: 5 };   // (now in stride)   // the computer's QB leads a moving receiver: min speed (yd/s) to bother, extra yards ahead of him, up to this many yards sideways away from the nearest defender (within `range` yards of the spot)
// the computer's QB throws to where the man is GOING (aiLead2, every CPU throw but the scripted aims): k = master strength (0 = the AI_LEAD spot exactly), headS = s his
// heading is averaged over (off his route: steered, scrambling), offYd = yd off his path where the heading takes over, sharpAwr = QB awareness steps that lead through the
// break before he gets there, deepCos = heading share downfield that counts as a vertical; then by kind: deep = deepYd further + shoulderYd away from the nearest man,
// in = stopped shortYd short of a defender within laneYd of the lane, out = outYd toward the sideline, stop = at his body, backYd toward the QB and awayYd off a man within
// awayRange; sideYd / endYd = margins inside the sidelines / end line
const AI_LEAD2 = { k: 0.5, headS: 0.3, offYd: 2, sharpAwr: 1, deepCos: 0.85, deepYd: 1.25, shoulderYd: 1, laneYd: 1.5, shortYd: 1.5, outYd: 1, backYd: 1, awayYd: 1, awayRange: 4, sideYd: 2, endYd: 1.5 };
const AL2 = { x: 0, y: 0 };   // (aiLead2's answer: scratch, read at once)
function aiLead2(r, T) {   // where he will be when a ball thrown now gets there (T s): his route walked through the break, or his averaged heading off it, at the speed he builds to
  const L = AI_LEAD2, top = effTop(r, r.topBase || WR_TOP) * runFade(r), a = WR_ACCEL * accelK(r), v0 = Math.min(top, Math.hypot(r.vx, r.vy));
  const tu = a > 0 ? Math.max(0, Math.min(T, (top - v0) / a)) : 0, d = v0 * tu + 0.5 * a * tu * tu + top * (T - tu);
  let hx = 1, hy = 0; { const ah = r.ahP === runPid, s0 = ah ? Math.hypot(r.ahx, r.ahy) : Math.hypot(r.vx, r.vy); if (s0 > 1e-6) { hx = (ah ? r.ahx : r.vx) / s0; hy = (ah ? r.ahy : r.vy) / s0; } }
  let qx = r.x + hx * d, qy = r.y + hy * d, ex = hx, ey = hy;
  const P = r.path, rt = r.route, bi = rt ? rrIdx(r) : -1;
  if (rt && P && P.length && r.leg != null && r.leg < P.length && r.offRoute !== runPid && !(typeof PCR_WR_ST !== 'undefined' && PCR_WR_ST === r)) {
    let off = 0; if (r.leg > 0) { const ax = P[r.leg - 1][0], ay = P[r.leg - 1][1], bx = P[r.leg][0] - ax, by = P[r.leg][1] - ay, l2 = bx * bx + by * by;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((r.x - ax) * bx + (r.y - ay) * by) / l2)) : 0; off = Math.hypot(r.x - ax - bx * t, r.y - ay - by * t); }
    const w = Math.max(0, Math.min(1, off / (L.offYd * YD))), sharp = PCR_LEAD_ON === r || pcrPtEarly(r) || (!!qb && rz(qb, 'awr') >= L.sharpAwr);
    const stopAt = sharp || bi < 0 || r.leg > bi ? P.length : bi + 1;   // (a QB who is not sharp leads him along his stem only, not through the break)
    let cx = r.x, cy = r.y, left = d, i = r.leg, dx = hx, dy = hy;
    while (left > 0 && i < stopAt) { const sx = P[i][0] - cx, sy = P[i][1] - cy, sl = Math.hypot(sx, sy); if (sl > 1e-6) { dx = sx / sl; dy = sy / sl; } if (sl >= left) { cx += dx * left; cy += dy * left; left = 0; break; } cx = P[i][0]; cy = P[i][1]; left -= sl; i++; }
    if (left > 0) { cx += dx * left; cy += dy * left; }
    qx = cx + (qx - cx) * w; qy = cy + (qy - cy) * w; if (w < 0.5) { ex = dx; ey = dy; }
  }
  let nd = null, nb = Infinity;
  if (rt && rt.brk === 'stop' && (r.leg > Math.max(0, bi) || r.settling)) {   // (sitting down / coming back: at his body, a step toward the QB and off the nearest man)
    qx = r.x; qy = r.y; if (qb) { const bx = qb.x - r.x, by = qb.y - r.y, bl = Math.hypot(bx, by) || 1; qx += bx / bl * L.backYd * YD; qy += by / bl * L.backYd * YD; }
    for (let k = 0; k < dl.length + back7.length; k++) { const q = k < dl.length ? dl[k] : back7[k - dl.length], g = Math.hypot(q.x - r.x, q.y - r.y); if (g < nb) { nb = g; nd = q; } }
    if (nd && nb < L.awayRange * YD && nb > 1e-6) { const f = L.awayYd * YD * (1 - nb / (L.awayRange * YD)); qx += (r.x - nd.x) / nb * f; qy += (r.y - nd.y) / nb * f; }
  } else if (ex > L.deepCos) {   // (a vertical: far downfield, over the shoulder away from the nearest man)
    qx += ex * L.deepYd * YD; qy += ey * L.deepYd * YD;
    for (let k = 0; k < dl.length + back7.length; k++) { const q = k < dl.length ? dl[k] : back7[k - dl.length], g = Math.hypot(q.x - qx, q.y - qy); if (g < nb) { nb = g; nd = q; } }
    if (nd) qy += (nd.y > qy ? -1 : 1) * L.shoulderYd * YD;
  } else if (ey * (qy - MID) > 0) qy += (qy > MID ? 1 : -1) * L.outYd * YD;   // (out / corner: toward the sideline, away from the man trailing him)
  else {   // (slant / dig / cross: flat and in stride, stopped short of the next man in the lane)
    const lx = qx - r.x, ly = qy - r.y, ll = Math.hypot(lx, ly);
    if (ll > 1e-6) { const ux = lx / ll, uy = ly / ll; let cap = ll;
      for (let k = 0; k < dl.length + back7.length; k++) { const q = k < dl.length ? dl[k] : back7[k - dl.length], t = (q.x - r.x) * ux + (q.y - r.y) * uy;
        if (t > 0 && t < ll && Math.abs((q.x - r.x) * -uy + (q.y - r.y) * ux) < L.laneYd * YD) cap = Math.min(cap, Math.max(0, t - L.shortYd * YD)); }
      qx = r.x + ux * cap; qy = r.y + uy * cap; }
  }
  { const gx = qx - r.x, gy = qy - r.y, g = Math.hypot(gx, gy), mx = top * T; if (g > mx && g > 0) { qx = r.x + gx / g * mx; qy = r.y + gy / g * mx; } }   // (never past where his top speed gets him)
  AL2.x = Math.min(FIELD + ENDZONE - L.endYd * YL, qx); AL2.y = Math.max(Y_MIN + L.sideYd * YD, Math.min(Y_MAX - L.sideYd * YD, qy));
}
const LANE = { max: 4, weight: 0.3 };   // the computer's QB likes a clear throwing lane: yards of room to the nearest defender off the line (capped at max) x weight, added to the open-ness score
const AI_JAM_OFF = 2.2, AI_JAM_LEAD = 1.7;   // s after a jam that the QB still treats him as covered unless he has separation; how much further he leads such a man
const aiOneV = () => !!oo && !!ooRow().oneV;   // (a 1v1 drill / rep / combine event: one man to throw to, and the QB never takes off)
function aiTarget(force) {
  const st = tut && tutStep(), aimUd = (st && st.target === 'ud' && ud) || (!tut && GAMEMODE.forceInt && SIDE.ctl.off === 'cpu' && ud) || (oo && oo.target === 'ud' && SIDE.ctl.off === 'cpu' && ud) || (FT.play === 'd3' && SIDE.ctl.off === 'cpu' && (ud === sT || ud === sB) && ud), e = cpuEdge();   // (the test menu's INTERCEPTION RETURN also throws it right at your defender)
  // the decision sheet's throw: past the sticks on 3rd (and 2nd & 7+), short of the marker is a wasted throw, safe when ahead, depth when behind (x how closely he follows it)
  const sf = !tut && aiFollows() ? 1 : 0, sk = sf ? 0.6 + 0.9 * sheetFollow(ocSkill()) : 1, trail = game.red - game.blue, late = game.quarter >= 3;
  const needSticks = down >= 3 || (down === 2 && (lineToGain - los) / YL >= 7), short4 = !tut && down === 4;   // (4th down, any distance: get the first down, not yards: depth counts for little, being open and past the marker for more, a throw short of it hardly at all)
  const depthK = (sf && late ? (trail > 0 ? 2.2 : trail < 0 ? 0.5 : 1) : 1) * (short4 ? 0.2 : 1), safeK = (sf && late && trail < 0 ? 1.25 : 1) * (short4 ? 1.6 : 1);
  const qbK = Math.max(0.3, pcrOn() ? 1 : diffX('qbIQ'));   // (CAREER: your own QB gets no difficulty dial)   // (difficulty: CPU QB DECISIONS: a smarter CPU QB reads it with less noise and misreads less)
  const powK = Math.max(0.4, 1 + CPU_QB.powPer * rz(qb, 'pow')), accQ = Math.max(0.5, rm(qb, 'acc', 'accuracy')) * qbK;   // (a strong arm hunts deep, a weak one checks down; a sharper QB reads it with less noise)
  const stopClk = !tut && clockStopWanted(game.quarter, game.secs, trail);   // (the clock needs stopping: a throw toward the sideline is worth more)
  const runLane = !aimUd && !tut && qb.x < los + 3 * YD ? qbRunLane() : null;   // (clear grass ahead of the QB: he can run it past the line instead)
  let best = null, bestOpen = null;   // (bestOpen: the top-scoring receiver who is actually open; the depth bonus alone can make a covered deep man the "best", and the gates below then rejected the throw while others were wide open)
  const hp0 = tut ? 0 : pressure(), openMin = Math.max(0.7, DEF.open - 0.35 * e) * (1 - 0.5 * hp0);
  const sureR = pcrSureR();   // (Career: the catch lesson / a sure CALL FOR IT = he reads only your man)
  for (const r of catchers()) {
    if (r.isPasser || r.action || (AI_ONLY && r !== AI_ONLY) || (sureR && r !== sureR)) continue;   // (the new engine reads one man at a time)
    if (!aimUd && !tut && ((r.jammer && clock < (r.jamUntil || 0)) || r.jamFightOn || clock < (r.falterUntil || 0) || r.action === 'sit')) continue;   // (a man being jammed / hand-fighting at the line, or stumbling out of it, isn't a target yet)
    const offJam = !aimUd && !tut && r.jammer && clock - (r.jamUntil || 0) < AI_JAM_OFF;   // (just came off a jam: no throw unless he's got separation, and then it leads him further into the open)
    let T = Math.max(0.3, dist(qb, r) / BALL_SPEED), px = r.x + r.vx * T, py = r.y + r.vy * T;
    if (!aimUd && !tut) {   // (lead him by the ball's real flight time: the arc makes it take longer than distance / speed, and a moving man behind the line (a swing, a screen) was thrown behind)
      for (let k = 0; k < 3; k++) { const dd = Math.hypot(px - qb.x, py - qb.y); T = dd / (dd < 13 * YL ? bulletSpeed(dd) : BALL_SPEED) * PASS_ARC.time; px = r.x + r.vx * T * CPU_OFF.lead; py = Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, r.y + r.vy * T * CPU_OFF.lead));
        if (AI_LEAD2.k > 0) { aiLead2(r, T); px += (AL2.x - px) * AI_LEAD2.k; py += (AL2.y - py) * AI_LEAD2.k; } }    }   // (where he is going, AI_LEAD2)
    if (!aimUd && !tut && Math.hypot(r.vx, r.vy) > AI_LEAD.minSpd * YD) {   // (a receiver on the move is led into open space: a little further ahead, and away from the nearest defender, so he catches it in stride)
      const sp = Math.hypot(r.vx, r.vy), ux = r.vx / sp, uy = r.vy / sp;
      const k1 = 1 - AI_LEAD2.k;   // (the old in-stride nudge gives way to AI_LEAD2's spot)
      px += ux * AI_LEAD.ahead * (offJam ? AI_JAM_LEAD : 1) * YD * k1; py += uy * AI_LEAD.ahead * (offJam ? AI_JAM_LEAD : 1) * YD * k1;
      let nd = null, nb = Infinity;
      for (let k = 0; k < dl.length + back7.length; k++) { const d = k < dl.length ? dl[k] : back7[k - dl.length]; const q = Math.hypot(d.x - px, d.y - py); if (q < nb) { nb = q; nd = d; } }
      if (nd && nb < AI_LEAD.range * YD) {
        const dir = ((nd.x - px) * -uy + (nd.y - py) * ux) > 0 ? -1 : 1, amt = AI_LEAD.away * YD * (1 - nb / (AI_LEAD.range * YD));
        px += -uy * dir * amt * k1; py += ux * dir * amt * k1;
      }
      py = Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, py));
    }
    if (aimUd) {   // (the interception lesson: the throw leads him by the real flight time, so it is a good ball on the fade that only the defender can stop)
      for (let k = 0; k < 3; k++) { T = Math.hypot(px - qb.x, py - qb.y) / BALL_SPEED * PASS_ARC.time; px = r.x + r.vx * T; py = Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, r.y + r.vy * T)); }
    }   // (the interception lesson: the throw leads him a full step, a good ball on the fade that only the defender can stop)
    if (pdrSideOn()) py = pdrSideY(r.y);   // (a sideline drill: the ball always goes to the boundary, he has to get there and tap in)
    if (Math.hypot(px - qb.x, py - qb.y) > maxThrow(px - qb.x, py - qb.y) * 0.95) continue;
    if (!aimUd && !tut && (px < qb.x + 2 * YD || r.x < qb.x + 0.5 * YD)) continue;   // (and never to a man who is standing behind him: the lead on a moving receiver made a backwards throw look like a forward one)   // (never a pass backwards: he moves, throws it away or forces one downfield)
    const so = !!AI_ONLY && C2S.ok;   // (the computer QB's stale picture of defenders outside his eyes' cone)
    let sep = Infinity; for (let k = 0; k < dl.length + back7.length; k++) { const d = k < dl.length ? dl[k] : back7[k - dl.length]; const q = so ? Math.hypot(C2S.x[k] + C2S.vx[k] * T * 0.5 - px, C2S.y[k] + C2S.vy[k] * T * 0.5 - py) : Math.hypot(d.x + d.vx * T * 0.5 - px, d.y + d.vy * T * 0.5 - py); if (q < sep || q !== q) sep = q !== q || sep !== sep ? NaN : q; } sep /= YD;   // (no array per receiver; the same min)
    if (!aimUd && !tut) {   // (Disguise Artist: your DC's looks blur his read of who is open; III = now and then he sees open grass that isn't there)
      const dz = defTraitK(null, 'read') - 1; if (dz) sep *= 1 + dz * (Math.random() * 2 - 1);
      if (stT('Disguise Artist', 'def') >= 3 && yourDefLive() && sep < 1.5 && Math.random() < TRAIT_BY['Disguise Artist'].into) sep += 2;
    }
    if (offJam && sep < openMin) continue;
    if (pcrPtCold(r, sep, openMin)) continue;   // (a Career receiver his QB is COLD on: wide open only)
    // (still in his stem, before the break: only when he's wide open; a back / flat man near the line isn't held to it)
    if (!aimUd && !tut && r !== rb && r.route && r.path && r.path.length >= 2 && !(r.leg >= 1) && r.x - los > AI_STEM.minYd * YL && sep < openMin * AI_STEM.open * Math.max(0.6, 1 + AI_STEM.awr * rz(qb, 'awr')) && !pcrPtEarly(r) && !(force && aiOneV())) continue;   // (pcrPtEarly: a Career receiver his QB is WARM on is thrown before the break)
    // (a little extra look at the man or the zone you're covering: they test you)
    let zb = 0;
    if (ud && !aimUd && !tut) {
      if (ud.man === r) zb = pcrDbRep(DEF.userZone);   // (pcrDbRep: a Career defensive back's reputation)
      else if (ud.zone) { const rr = Math.max(2, ud.zone.r || 5) * YD, zx = los + (ud.zone.d || 0) * YL; if (((r.x - zx) / rr) ** 2 + ((r.y - ud.zone.y) / (rr * 0.6)) ** 2 <= 1.15) zb = pcrDbRep(DEF.userZone); }
      zb += pcrDbSide(ud, r);   // (a Career defensive back: they throw his way more)
    }
    // (a throwing lane between the defenders: the straight line to him, ignoring the man covering him, fewer tips and picks; lower priority than being open)
    let lane = LANE.max;
    if (!aimUd && !tut) {
      const lx = px - qb.x, ly = py - qb.y, ll = lx * lx + ly * ly || 1;
      for (let k = 0; k < dl.length + back7.length; k++) { const d = k < dl.length ? dl[k] : back7[k - dl.length];
        if (Math.hypot(d.x - px, d.y - py) < 1.6 * YD) continue;
        const u = Math.max(0, Math.min(1, ((d.x - qb.x) * lx + (d.y - qb.y) * ly) / ll));
        lane = Math.min(lane, Math.hypot(qb.x + lx * u - d.x, qb.y + ly * u - d.y) / YD);
      }
      if (Math.hypot(lx, ly) >= 13 * YL) lane = LANE.max;   // (a lob floats over the line: lanes only matter to bullets, which are the throws under 13 yd)
    }
    let crowd = 0; if (!(aimUd || tut)) for (let k = 0; k < dl.length + back7.length; k++) { const d = k < dl.length ? dl[k] : back7[k - dl.length]; if (Math.hypot(d.x - px, d.y - py) < 3.5 * YD) crowd++; }   // (triple coverage is a bad throw whoever the man is)
    // (on the move he'd rather not throw back across his body: that one only wins if it's clearly the better look)
    const qsp = Math.hypot(qb.vx, qb.vy);
    let across = 0;
    if (!aimUd && !tut && qsp > 0.25 * QB_SPEED) {
      const tdx = px - qb.x, tdy = py - qb.y, tdl = Math.hypot(tdx, tdy) || 1;
      across = Math.max(0, Math.min(1, (-(tdx * qb.vx + tdy * qb.vy) / (tdl * qsp) + 0.15) / 0.75)) * Math.min(1, qsp / QB_SPEED);
    }
    // (he'd rather not throw across the field: receivers on his own side of it come first, then those running the way he is moving)
    let side = 0;
    if (!aimUd && !tut) {
      const cross = Math.max(0, Math.min(1, (Math.abs(py - qb.y) - CROSS_FIELD.from * FW) / (CROSS_FIELD.span * FW)));
      side = -(AI_SIDE.cross + (runLane != null ? AI_SIDE.crossRun : 0)) * cross + ((py - MID) * (qb.y - MID) >= 0 ? AI_SIDE.same : -AI_SIDE.same);
      if (Math.abs(qb.vy) > 0.15 * QB_SPEED && Math.abs(r.vy) > 0.15 * WR_TOP) side += (qb.vy * r.vy > 0 ? 1 : -1) * AI_SIDE.dir;
    }
    const score = aimUd ? -dist(r, ud) : side + sep * safeK + zb - 2.4 * across - 0.9 * Math.max(0, crowd - 1) + Math.min(LANE.max, lane) * LANE.weight + (!tut && needSticks && px >= lineToGain ? (short4 ? 4 : down >= 3 ? 1.4 : 0.7) * sk : 0) + (!tut && needSticks && px < lineToGain - (short4 ? 0.5 : 4) * YL ? -(short4 ? 3.5 : 0.8) * sk : 0) + Math.min(AI_DEEP.cap, (px - los) / YL) * AI_DEEP.per * depthK * powK * wxAiDeep() * (AI_ONLY ? 0 : 1) - (!tut && (px - los) / YL < AI_DEEP.shortYd ? AI_DEEP.shortPen * wxAiShort() * Math.min(1, (AI_DEEP.shortYd - (px - los) / YL) / AI_DEEP.shortYd) : 0) + ((px - los) / YL >= AI_DEEP.at && !short4 ? AI_DEEP.bonus * powK * wxAiDeep() * (clock - (qb.escapedAt ?? -9) < ESCAPE.time ? ESCAPE.deep : 1) : 0) + (aimUd || tut || r === rb ? 0 : (rm(r, 'ctc', 'contested') - 1) * CPU_OFF.star) + (aimUd || tut || !xfLit(r) ? 0 : CPU_OFF.xfTarget) + (aimUd || tut ? 0 : aiDepthBias((px - los) / YL, sep, hp0)) + (stopClk && toSideline({ y: py }) < AI_CLOCK.oobYd * YD ? AI_CLOCK.oobBonus : 0) + Math.random() * Math.max(0.2, 1.2 - 0.2 * e) * (aimUd || tut ? 1 : CPU_QB.noise / accQ) + (aimUd || tut ? 0 : pcrTgtK(r));   // (pcrTgtK: a CAREER receiver who called for it) (a better offense reads it better; he likes his better wideouts and tight ends)
    const crossed = !aimUd && !tut && Math.abs(py - qb.y) > (CROSS_FIELD.from + 0.5 * CROSS_FIELD.span) * FW;
    if (!best || score > best.score) best = { px, py, sep, score, crowd, crossed, r };
    if (sep >= openMin && sep >= 0.9 * (1 - hp0) && crowd < 3 && (!bestOpen || score > bestOpen.score)) bestOpen = { px, py, sep, score, crowd, crossed, r };
  }
  if (bestOpen && !aimUd && !tut && !pcrPtForce(best)) best = bestOpen;   // (pcrPtForce: a HOT QB still throws the contested ball to his Career receiver)
  if (best && best.crossed && runLane != null && !force && !(clock > ai.throwAt + CPU_OFF.hold)) return null;   // (open grass in front of him: a cross-field throw isn't worth it, he runs it)
  if (aimUd && best) {   // (the interception lesson: he throws it right to your defender, where he'll be when it gets there)
    let px = ud.x, py = ud.y;
    for (let k = 0; k < 3; k++) { const T = Math.hypot(px - qb.x, py - qb.y) / BALL_SPEED * PASS_ARC.time; px = ud.x + ud.vx * T; py = Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, ud.y + ud.vy * T)); }
    return { ...best, px, py };
  }
  const hp = tut ? 0 : pressure();   // (pressure bends his decisions: he settles for less open throws, and misreads more)
  if (best && !aimUd && !tut && (best.sep < 0.9 * (1 - hp) || best.crowd >= 3 && hp < 0.4) && !(clock > ai.throwAt + CPU_OFF.hold) && !pcrPtForce(best)) return null;   // (nobody he'd trust: no throw into a crowd, he moves or throws it away)
  if (!best || (!force && !aimUd && best.sep < Math.max(1, DEF.open - 0.35 * e) * (1 - 0.5 * hp) && clock < ai.throwAt + CPU_OFF.soon)) return null;
  if (!tut && !aimUd && !force && hp < 0.5 && (best.px - los) / YL < AI_PAT.shortYd && best.sep < DEF.open + AI_PAT.shortSep && clock < ai.throwAt + AI_PAT.shortWait) return null;   // (a short throw that isn't clearly open: he waits for the play to develop instead of forcing a dump-off)
  // not perfect: now and then he misreads the defense and goes to someone else (a worse coordinator and a lesser QB do it more)
  if (AI_ONLY) return Math.random() < CPU2.misread * Math.max(0, 1 - qbK) ? null : best;   // (no random misread at PRO CPU QB DECISIONS and up; below it, a small one = he misses the man)
  if (!aimUd && !tut && !pcrCpuSure() && Math.random() < DEF.misread * CPU_QB.errUp * (1 + 1.5 * hp) * (1.3 - ocSkill()) / Math.pow(Math.max(0.5, rm(qb, 'acc', 'accuracy')), CPU_QB.misreadPow) / rm(qb, 'awr', A5.qb.ai) / (qbK * qbK)) {   // (a poor QB misreads far more than a good one)
    const lead = r => { const T = Math.max(0.3, dist(qb, r) / BALL_SPEED); return { px: r.x + r.vx * T, py: r.y + r.vy * T }; };
    const other = catchers().filter(r => { if (r.isPasser || r.action || dist(r, { x: best.px, y: best.py }) <= 3 * YD || r.x < qb.x + 0.5 * YD) return false;   // (a misread still goes forward: never to a man behind him)
      const q = lead(r); return q.px >= qb.x + 2 * YD && Math.hypot(q.px - qb.x, q.py - qb.y) <= maxThrow(q.px - qb.x, q.py - qb.y) * 0.95; })[Math.floor(Math.random() * 3)];
    if (other) return { ...lead(other), sep: best.sep * 0.5, score: 0 };
  }
  return best;
}
// CPU QB run vs a contested throw: sep (yd) / crowd = what counts as a contested best throw; a lane is clear when no defender is within
// width yd (+ widen per yd ahead) of it over its first len yd; base + per x SPEED rating step = the odds he takes it (at least min)
const AI_QBRUN = { sep: 2.6, crowd: 1, len: 7, width: 2.2, widen: 0.3, base: 0.8, per: 0.15, min: 0.5 };
// the clear lane in front of the QB (the sideways shift to it, 0 = straight up), or null when there's none
function qbRunLane() {
  for (const off of [0, -4, 4, -7, 7]) {
    const ly = qb.y + off * YD;
    if (ly < Y_MIN + 3 * YD || ly > Y_MAX - 3 * YD) continue;
    const blocked = defenders().some(d => {
      if (d.action === 'down') return false;
      const ax = d.x - qb.x;
      if (ax < -YD || ax > AI_QBRUN.len * YD + Math.abs(off) * YD) return false;
      const along = Math.max(0, Math.min(1, ax / (AI_QBRUN.len * YD))), cy = qb.y + off * YD * Math.min(1, along * 2);
      return Math.abs(d.y - cy) < (AI_QBRUN.width + AI_QBRUN.widen * Math.max(0, ax / YD)) * YD * (d.engaged ? 0.5 : 1);
    });
    if (!blocked) return off * YD;
  }
  return null;
}
// nobody open and a rusher on him: the ball goes out of bounds (near a sideline) or into the turf short of the closest receiver
function aiThrowTo(r) {   // the computer QB's pass: to a Career back it is HIS ball, whoever stands nearest the spot, and any block he had ends with the throw
  if (r && r === rb && pcrRbOn()) { THROW_TO = rb; rb.protect = false; rb.passBlock = false; rb.assign = null; }
  throwBall(); THROW_TO = null;
}
function aiThrowAway() {
  const sl = qb.y < MID ? -1 : 1, dsl = sl < 0 ? qb.y - Y_MIN : Y_MAX - qb.y;
  const near = catchers().filter(r => !r.isPasser && r.x > qb.x + 5 * YD).sort((a, b) => dist(a, qb) - dist(b, qb))[0];   // (a receiver downfield of him: the ball goes forward)
  let px, py;
  if (dsl < 22 * YD && (!near || Math.random() < 0.6)) { px = qb.x + 4 * YD; py = sl < 0 ? -8 * YD : FW + 8 * YD; }
  else if (near) { const d = dist(near, qb) || 1; px = Math.max(qb.x + 3 * YD, near.x - (near.x - qb.x) / d * 3.5 * YD); py = near.y - (near.y - qb.y) / d * 3.5 * YD; }
  else { px = qb.x + 6 * YD; py = sl < 0 ? -8 * YD : FW + 8 * YD; }   // (nobody downfield: out of bounds)
  bulletMode = true;
  aim = { sx: 0, sy: 0, cx: -MIRROR * (px - qb.x) / AIM_POWER, cy: -(py - qb.y) / AIM_POWER };   // (throwTarget flips x by MIRROR: the aim must too, or a drive going the other way throws backwards)
  throwBall();
}
// CPU QB feeling the rush: radius x (1 + per x awareness steps) within min..max; engaged linemen are only felt above feelEng unless winning
// (shed due within winT s: felt from winR yd, weighted winW). He slides away or steps up, whichever puts more room between him and them.
const AI_POCKET = { per: 0.18, min: 0.55, max: 1.5, feelEng: 0.85, winT: 0.6, winR: 6.5, winW: 1.6 };
// the computer's stiff arm (KeyQ) only while a defender on his feet is in stiff-arm reach (STIFF_RANGE) or will be within AI_STIFF.lead s at both men's speeds
const AI_STIFF = { lead: 0.35 };
function aiStiffNear(c) {
  if (!c) return false;
  const L = AI_STIFF.lead, cx = c.x + (c.vx || 0) * L, cy = c.y + (c.vy || 0) * L;
  for (let i = 0, n = dl.length + back7.length; i < n; i++) {   // (index loop: no array a step)
    const d = i < dl.length ? dl[i] : back7[i - dl.length];
    if (d && !grounded(d) && (dist(d, c) <= STIFF_RANGE || Math.hypot(d.x + (d.vx || 0) * L - cx, d.y + (d.vy || 0) * L - cy) <= STIFF_RANGE)) return true;
  }
  return false;
}
function aiPocket() {
  const keys = HELD.ai;   // (the computer's own held keys, folded into the real keys by heldSync)
  const hold = (tut && tutStep() && tutStep().hold) || (oo && oo.hold);   // (the tutorial's rush steps / practice PASS RUSH DUEL: no throwing early, whatever the pressure)
  const e = cpuEdge();
  let heat = pressure();
  if (!hold && !tut && aiCollapsing()) heat = Math.max(heat, AI_QB.collapseHeat);   // (a collapsing pocket counts as heavy pressure: he gets out / lets it go)
  // a rusher on him: he escapes it like you would (a juke, a spin or a stiff arm) and drifts away from it, stepping up when there's room
  qbRushFill();
  let rusher = null;
  if (!hold) { let rd = 1e9; for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (!r.engaged && !r.action) { const q = dist(r, qb); if (q < rd) { rd = q; rusher = r; } } } }
  if (ai.c2) cpu2Feet(heat);   // (the call sets his feet: a spot, his type, no dice)
  else if (ai.scr == null) {   // (decided once a play: a fast QB rolls out and throws on the run, an accurate one climbs the pocket)
    ai.scr = Math.random() < Math.max(0.05, Math.min(0.95, AI_DEEP.scr + (qb.spdMult - 1) * 3));
    ai.roll = !hold && Math.random() < Math.max(0.03, Math.min(0.8, CPU_QB.rollBase + CPU_QB.rollPer * rz(qb, 'spd')));
    ai.stepUp = Math.random() < Math.max(0.15, Math.min(0.95, CPU_QB.stepBase + CPU_QB.stepPer * rz(qb, 'acc')));
  }
  // good blocking and a pocket that has formed: he stays in it (no rollout, no tucking it) until it breaks down or somebody is on him
  const solid = !hold && !tut && heat < AI_PAT.solidHeat * Math.max(0.6, 1 + AI_PAT.solidAwr * diffAwrZ(qb, rz(qb, 'awr'))) && inPocket() > 0 && !aiCollapsing() && !(qb.escapedAt != null && clock - qb.escapedAt < ESCAPE.time);
  let pushed = QBP.mv === 'flush' || QBP.bestT < CPU_POCKET.cap * 0.5;   // (CPU2: the spot search says the rush is on him)
  if (!ai.c2) {   // the scripted plays (tutorial, 1v1, field tutorial, two-point tries): the old keys
  if (ai.roll && !solid && !hold && !tut && !qb.action && qb.x < los + YD && clock < ai.throwAt + 1.2 && toSideline(qb) > CPU_QB.rollTo * YD) keys[qb.y < MID ? 'KeyW' : 'KeyS'] = true;   // (rolling out toward the nearer sideline, not past the line)
  if (ai.flush == null) ai.flush = Math.random() < Math.max(0.1, Math.min(0.9, AI_PAT.flushBase + AI_PAT.flushPer * (rz(qb, 'spd') + rz(qb, 'agi'))));   // (a fast, shifty QB leaves the pocket under pressure)
  if (ai.flush && !hold && !tut && !qb.action && rusher && heat > AI_PAT.flushHeat * Math.max(0.5, 1 + AI_PAT.flushAwr * diffAwrZ(qb, rz(qb, 'awr'))) && qb.x < los + YD && toSideline(qb) > CPU_QB.rollTo * 0.5 * YD) { keys[rusher.y > qb.y ? 'KeyW' : 'KeyS'] = true; keys.KeyA = qb.x < los - 2 * YD; }   // (flushed out: away from the closest rusher, up toward the line, and he can still throw on the run)
  // the line repels him: every rusher near pushes him the other way (a blocked one only up close), and with a clean pocket he climbs it
  let rx = 0, ry = 0;   // (a lineman on the ground is still in the way: he steps around him)
  const awK = Math.max(AI_POCKET.min, Math.min(AI_POCKET.max, 1 + AI_POCKET.per * diffAwrZ(qb, rz(qb, 'awr'))));   // (awareness: how early and how far he feels the rush)
  if (!hold) for (let i = 0; i < QB_RUSH.length; i++) {
    const r = QB_RUSH[i], winning = r.engaged && r.shedAt < 50 && r.shedAt - clock < AI_POCKET.winT;   // (about to beat his block)
    if (r.engaged && !winning && awK < AI_POCKET.feelEng) continue;   // (a low-awareness QB only feels the free rushers and the ones breaking free)
    const dd = dist(r, qb) || 0.1, R = (winning ? AI_POCKET.winR : r.engaged ? 5.5 : 6.5) * YD * awK;   // (a lineman tied up with a blocker still gets a wide berth: he can shed or lunge)
    if (dd < R) { const w = (1 - dd / R) * (winning ? AI_POCKET.winW : 1); rx += (qb.x - r.x) / dd * w; ry += (qb.y - r.y) / dd * w; }
  }
  pushed = Math.hypot(rx, ry) > 0.08;
  if (pushed && !qb.action) {
    if (Math.abs(ry) > 0.05) keys[ry < 0 ? 'KeyW' : 'KeyS'] = true; else keys[qb.y > MID ? 'KeyW' : 'KeyS'] = true;
    // (backing up is risky: a bigger sack, and worse range / accuracy moving backward, so he bails sideways once he's 6 yd deep)
    if (rx > 0.15 && qb.x < los - 1.5 * YD) keys.KeyA = true; else if (rx < -0.15 && qb.x > los - 6 * YL) keys.KeyD = true;
  } else if (!hold && !qb.action && ai.stepUp && !ai.roll && qb.x < los - CPU_QB.stepStop && clock < ai.throwAt + 1 && !qbRushAhead(2 * YD, 8 * YD) && qbpClear()) keys.KeyA = true;   // (clean pocket: step up into it, never into the bodies: his own line and theirs stay 4.5 yd away, and he stops 5 yd behind the line)
  if (rusher && dist(rusher, qb) < 4.5 * YD && !qb.action) {
    if (dist(rusher, qb) < 1.8 * YD && clock >= (ai.moveAt || 0)) {
      ai.moveAt = clock + 1.1;
      const r = Math.random();
      if (r < 0.12) pocketAction('KeyR'); else if (r < 0.25) pocketAction(rusher.y > qb.y ? 'KeyW' : 'KeyS'); else if (r < 0.4) ai.stiffUntil = clock + 0.7;   // (mostly he just runs away from the blitzer, below: moves are the exception)
      else ai.flush = true;
    }
  }
  }
  if (clock < (ai.stiffUntil || 0) && !aiStiffNear(qb)) ai.stiffUntil = 0;   // (nobody on his feet within stiff-arm reach any more: the arm comes in)
  if (clock < (ai.stiffUntil || 0) || (qb.stiffLock && clock < qb.stiffLock.until)) keys.KeyQ = true;
  if (!hold && !tut && qb.x < los + YD && toSideline(qb) < 4 * YD) { const out = qb.y < MID ? 'KeyW' : 'KeyS', inn = qb.y < MID ? 'KeyS' : 'KeyW'; keys[out] = false; keys[inn] = true; }   // (behind the line he never runs out of bounds: that's a sack)
  // the line's getting close, even through a block: he gives ground (a little, not out of the pocket)
  if (!ai.c2 && !hold && !rusher && !qb.action && qb.x > los - DEF.maxDrop * YL && qbRushNear(YD, DEF.backAway * YD)) keys.KeyD = true;
  if (ai.c2 && qb.guard) return;   // (two hands on it, going down)
  if (clock < DEF.minHold) return;   // (the snap, the drop and a look: no pass leaves his hand in the first beat, whatever the pressure)
  { const q = pcrQbCue(heat); if (q === 'wait') return; if (q) { pcrQbFire(q); return; } }   // (a Career's computer QB: the rep's cue, your CALL FOR IT, his clock)
  const tq = pcrTutQb();
  if (ai.spike && !tut) { if (!qb.action) aiSpike(); return; }
  if (!tq && !ai.c2 && clock < ai.throwAt && (hold || heat < DEF.rushHeat + 0.04 * e)) {   // (a good offense's QB stands in longer... unless somebody is clearly open: then he lets it go as soon as he's read it)
    if (hold || clock < DEF.minHold + 0.25) return;
    const look = aiTarget(false), moving = Math.hypot(qb.vx, qb.vy) > 0.3 * QB_SPEED;
    if (!look || look.sep < (moving ? CPU_OFF.earlyRun : CPU_OFF.early) + ((look.px - los) / YL < AI_PAT.shortYd ? AI_PAT.shortSep : 0)) return;   // (on the move he throws sooner: an open man beats a scramble; a short one has to be wide open to beat the release time)
  }
  let blitzClose = false;   // (a free rusher closing: he takes what's there)
  if (!hold && !tut) for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (!r.engaged && !r.action && dist(r, qb) < 5.5 * YD && r.x >= qb.x - 2 * YD) { blitzClose = true; break; } }
  if (!tq && ai.c2 && qbpRush(heat)) { qb.ceX = CPU_EYE.x; qb.ceY = CPU_EYE.y; return; }   // (a poor QB moved by the rush looks at it: his reads wait)
  const toMe = pcrWrDrill() || (pdrDrill() && !!pdrDrill().toMe) || tq || (aiOneV() && pcrOn() && (!!PCB || !!pdrDrill()));   // (a Career combine / drill 1v1 (his one man to throw to): the QB never throws it away; a WR Career's drill / reps, a drill marked toMe (a back's ROUTE 1V1): the QB never runs, it always comes to you)
  const pick = tq ? aiTarget(true) : ai.c2 ? cpu2Pick(heat, blitzClose) : aiTarget(toMe || clock > ai.throwAt + CPU_OFF.hold || (!hold && (heat > 0.5 || (blitzClose && clock > ai.throwAt * 0.6))));   // (his reads, one at a time)
  if (ai.c2 && pick) cpu2Place(pick);   // (placement)
  if (ai.c2) { qb.ceX = CPU_EYE.on ? CPU_EYE.x : null; qb.ceY = CPU_EYE.y; }   // (his eyes for the head look, a plain synced / taped prop)
  ai.noOpen = !pick;   // (a scrambler only runs when nobody is open)   // (a rusher closing in: he lets it go sooner)
  const oneV = aiOneV(), scrOK = !oneV && (hold || tut || ai.runCommit || aiScrambleOK());   // (no suicidal scrambles: see AI_QB)
  // his best throw is into tight coverage but there's a clear lane in front of him: he tucks it and runs (a faster QB more often)
  if (!toMe && !oneV && !hold && !tut && !qb.action && qb.x < los + YD && (ai.laneRun || (pick && scrOK && !solid && (pick.sep < AI_QBRUN.sep || pick.crowd >= AI_QBRUN.crowd)))) {
    if (!ai.laneRun) {
      const lane = qbRunLane();
      if (lane !== null) {
        if (ai.laneRoll == null) ai.laneRoll = Math.random() < Math.max(AI_QBRUN.min, Math.min(0.95, AI_QBRUN.base + AI_QBRUN.per * rz(qb, 'spd')));
        if (ai.laneRoll) ai.laneRun = { dy: lane };
      }
    }
    if (ai.laneRun) {
      ai.runCommit = true; keys.KeyA = true; keys.KeyD = false;
      const ty = qb.y + ai.laneRun.dy;
      keys.KeyW = ty < qb.y - YD; keys.KeyS = ty > qb.y + YD;
      if (Math.abs(ty - qb.y) <= YD) ai.laneRun.dy = 0;
      return;
    }
  }
  // out on the edge on a rollout (or flushed there) with nobody really open (only a throw into coverage): a good QB may tuck it and take
  // the yards rather than force one. He turns upfield but keeps reading until he reaches the line: a man who comes open on the way
  // still gets the ball (throwing on the run); a covered one doesn't
  if (!toMe && !hold && !tut && !qb.action && scrOK && !solid && (ai.roll || ai.flush) && qb.x < los &&Math.abs(qb.y - MID) > ROLL_RUN.edge * YD && (!pick || pick.sep < ROLL_RUN.sep)) {
    if (ai.rollRun == null) ai.rollRun = Math.random() < Math.max(ROLL_RUN.min, Math.min(ROLL_RUN.max, ROLL_RUN.base + ROLL_RUN.per * (rz(qb, 'spd') + rz(qb, 'acc') + diffAwrZ(qb, rz(qb, 'awr'))) / 3));
    if (ai.rollRun && (ai.runCommit || clock > ai.throwAt + ROLL_RUN.wait || heat > 0.5)) {   // (pressure on him: he goes now)
      ai.runCommit = true; keys.KeyA = true; keys.KeyD = false;
      if (toSideline(qb) < ROLL_RUN.room * YD) { keys.KeyW = qb.y > MID; keys.KeyS = qb.y < MID; } else keys.KeyW = keys.KeyS = false;   // (straight upfield; near the sideline he bends back in)
      return;
    }
    if (ai.rollRun) return;   // (made up his mind to run if nothing opens: no forcing it into coverage in the meantime)
  }
  if (!pick) {   // nobody open and the rush is on him: throw it away rather than take the sack, or get out of there and run for it
    if (toMe) return;   // (a WR Career's drill / reps: no throw-away, no scramble: he keeps looking for you)
    if (ai.forceRoll == null) ai.forceRoll = Math.random() < AI_DEEP.force;   // (some plays he'd rather force one downfield than run)
    if (!hold && !tut && ai.forceRoll && (heat > AI_DEEP.forceHeat || clock > ai.throwAt + 1.2) && !qb.action) {
      const down = (min) => catchers().filter(r => !r.isPasser && !r.action && r.x > qb.x + min * YL && dist(r, qb) < maxThrow(r.x - qb.x, r.y - qb.y) * 0.95).sort((a, b) => (b.x - a.x) / YL * 0.3 + (b === rb ? 0 : rm(b, 'ctc', 'contested') * CPU_OFF.forceStar) + (xfLit(b) ? CPU_OFF.xfForce : 0) - (a === rb ? 0 : rm(a, 'ctc', 'contested') * CPU_OFF.forceStar) - (xfLit(a) ? CPU_OFF.xfForce : 0))[0];   // (deepest, but his best hands first when he forces it)
      const deep = down(AI_DEEP.forceMin) || down(3);   // (nobody deep: the deepest man he can reach, still downfield; he forces it rather than running or throwing it away)
      if (deep) {   // (a jump ball into coverage)
        const T = dist(qb, deep) / BALL_SPEED, dx = deep.x + deep.vx * T - qb.x, dy = deep.y + deep.vy * T - qb.y, a = Math.random() * Math.PI * 2, err = DEF.aimErr * 1.3 * Math.hypot(dx, dy) / Math.max(0.4, rm(qb, 'acc', 'accuracy'));
        bulletMode = false;
        aim = { sx: 0, sy: 0, cx: -MIRROR * (dx + Math.cos(a) * err) / AIM_POWER, cy: -(dy + Math.sin(a) * err) / AIM_POWER };
        aiThrowTo(deep); ball.forced = true; return;
      }
    }
    if (oneV && !hold && !qb.action && (heat > AI_QB.awayHeat || clock > ai.throwAt + CPU_OFF.hold)) { aiThrowAway(); return; }   // (his one man can't be thrown to: it goes away, never a scramble)
    if (ai.awayRoll == null) ai.awayRoll = down >= 4 ? false : down === 3 ? Math.random() < (togoNow() >= 7 ? 0.002 : 0.01) : Math.random() < 0.08;   // (throwing it away is a last resort, after forcing one downfield and scrambling: never on 4th down, very rarely on 3rd)
    if (!hold && !tut && ai.awayRoll && heat > Math.max(CPU_OFF.away, 0.8) && pushed && !qb.action) { aiThrowAway(); return; }
    // (nobody to throw to and not forcing it: he commits to the run, past the line, only some of the time; the rest he keeps looking from the pocket)
    if (ai.commitRoll == null) ai.commitRoll = Math.random() < Math.max(0.08, Math.min(1, CPU_OFF.commit * (CPU_OFF.scrBase + CPU_OFF.scrPer * (rz(qb, 'spd') + rz(qb, 'agi'))))) ;   // (a fast, shifty QB crosses the line; a slow, stiff one keeps looking from the pocket)
    if (!hold && !tut && !scrOK && !qb.action && down < 4 && heat > AI_QB.awayHeat) { aiThrowAway(); return; }   // (a scramble into pursuit is out: the ball goes away, not into a sack)
    if (!hold && ai.commitRoll && scrOK && (heat > 0.2|| clock > ai.throwAt + 0.6) && (clock > ai.throwAt + 0.2 || heat > 0.5)) {   // (heavy pressure: he takes off right away)
      ai.runCommit = true; keys.KeyA = true;
      let dlm = null, dd = 1e9;   // (he runs away from the closest lineman: up the side that is open)
      for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (!r.action && r.x > qb.x - 3 * YD) { const q = dist(r, qb); if (q < dd) { dd = q; dlm = r; } } }
      if (dlm && dd < 8 * YD) { keys.KeyW = dlm.y > qb.y; keys.KeyS = !keys.KeyW; }
    }
    return;
  }
  // a big throw: he climbs the pocket first (the step-up bonus is the same one you get), if there's room and nobody's on him
  if (!ai.c2 && !hold && heat < 0.45 && qbStopX() < los - 1.5 * YD && clock < ai.throwAt + 2.2 && !qb.action && (pick.px - qb.x > DEF.deepThrow * 0.75 * YL || Math.hypot(pick.px - qb.x, pick.py - qb.y) > 0.7 * maxThrow(pick.px - qb.x, pick.py - qb.y))) {   // (long in yards, or a good part of his range: the step-up buff matters)
    let near = false; for (let i = 0; i < QB_RUSH.length; i++) { const r = QB_RUSH[i]; if (!r.action && (dist(r, qb) < DEF.backAway * 0.7 * YD || (!r.engaged && r.x >= qb.x - 2 * YD && dist(r, qb) < 5 * YD))) { near = true; break; } }
    if (!near) { keys.KeyA = true; keys.KeyD = false; return; }   // (a big one: he steps up into the pocket first, but not with a free rusher about to get there: he'd take the sack)
  }
  if (ai.c2 && qbpClimb(pick, heat)) return;   // (CPU2: a big throw climbs to the front of a clean pocket first)
  if (ai.c2 && !qbpSet(heat)) { QBP.wait = true; return; }   // (CPU2: set, then throw: the plant before the release)
  const accK = rm(qb, 'acc', 'accuracy');   // (a QB's accuracy rating: a good arm is on the money, a poor one is off)
  const dx = pick.px - qb.x, dy = pick.py - qb.y, d = Math.hypot(dx, dy), a = Math.random() * Math.PI * 2, err = DEF.aimErr * Math.max(0.35, 1 - 0.1 * e) * (0.5 + Math.random()) * d / Math.max(0.4, accK) * CPU_OFF.aim * (tut ? 1 : CPU_QB.errUp * (1 + CPU_QB.heatErr * heat * (ai.c2 ? CPU_POCKET.setHeat + (1 - CPU_POCKET.setHeat) * qbpUnset() : 1) * moveAcc(qb) * ACC_PEN) * (1 + CPU_QB.runErr * Math.max(Math.min(1, Math.hypot(qb.vx, qb.vy) / (0.6 * QB_SPEED)), ai.c2 ? CPU_POCKET.unset * qbpUnset() : 0) * moveAcc(qb) * ACC_PEN)) * (tut && !(tutStep() || {}).target ? TUT_BAD_AIM : tut || GAMEMODE.forceInt ? 0 : 1) * (pick.px < los && !tut ? BEHIND_LOS.err * Math.max(0.4, accK) : 1) * (ai.c2 && ai.c2.hurry ? CPU2.hotErr : 1);   // (a hot / hurried throw is less accurate)   // (a target behind the line: the same near-perfect aim as yours, throwBall then applies BEHIND_LOS again)
  bulletMode = d < 13 * YL && !(ai.c2 && pick.r && pick.r.route && pick.r.route.screen);   // (a screen is lofted over the rush)   // (short, quick throws are bullets: aiTarget leads them at bullet speed under 13 yd, so a lob there landed late)
  if (pick.r && pcrWrAny() && pick.r.src === pcrMe()) { pcrQbFire(pick.r, pick.sep); return; }   // (his read is you: led by the ball's real flight, like a throw on your call)
  const ae = err * pcrQbMissK();   // (a Career's drills and college: his computer QB is far more accurate)
  aim = { sx: 0, sy: 0, cx: -MIRROR * (dx + Math.cos(a) * ae) / AIM_POWER, cy: -(dy + Math.sin(a) * ae) / AIM_POWER };
  aiThrowTo(pick.r); ball.forced = !tut && pick.sep < 1.5;   // (into coverage: a chance of a circus catch)
}
// the ball carrier: the line's hole before he's through it, then downfield away from the closest tackler, with a move when one closes in
// the computer runner's taste in break-tackle moves: weights for a defender at this angle (a preference, never an impossibility)
// AI_MOVE: base weights per move; spd / agi / str = how strongly those ratings pull (exponent-like, via rm); light / heavy = how much build tilts it
// (light, fast, agile = spins and jukes; big and strong = trucks and stiff arms); odds = x how often a move is tried at all, cd = s between tries
const AI_MOVE = { spin: 0.24, juke: 0.42, truck: 0.26, stiff: 0.26, spd: 0.35, agi: 0.45, str: 0.45, light: 0.9, heavy: 0.9, odds: 1.35, cd: 0.9,
  hurdleOdds: 0.45, oddsK: 1.25, diveK: 1.3, lowHurdle: 0.3, reroll: 0.25,   // reroll = s before a failed roll may roll again (the cooldown cd is spent only by a move that starts)
  sit: { jukeYd: [2, 4], juke: 2.4, trafficYd: 3, traffic: 1.8, angle: 1.4, overrun: 1.6, head: 1.8, big: 1.8, short: 2, arm: 1.5, armK: 2.2, side: 1.8 } };   // situation x weights: juke = a squared-up man jukeYd ahead; spin = traffic (another man within trafficYd) / contact at an angle / a man overrunning sideways; truck = head-on, the bigger / stronger man, short yardage / the goal line / the sticks; stiff arm = a chaser within arm yd from the side or behind, along a sideline   // hurdleW = the hurdle's weight while the tackler sits in the hurdle's window; hurdleOdds = chance a beat to try one when only the hurdle is in range; oddsK = more moves overall
// diveK = x jukes / spins against a tackler already diving / lunging at him (he's committed: make him miss); lowHurdle = the hurdle's weight against a low / diving / downed tackler in front (its only weight: never in traffic)
function aiMoveWeights(c, d) {
  const hl = Math.hypot(c.vx, c.vy) || 1, hx = c.vx / hl || 1, hy = c.vy / hl || 0, dx = d.x - c.x, dy = d.y - c.y;
  const fwd = dx * hx + dy * hy, lat = Math.abs(dx * hy - dy * hx), front = fwd > 0 && lat < fwd * 0.6, head = fwd > 0 && lat < fwd * 0.3, dd = Math.hypot(dx, dy);
  const M = AI_MOVE, X = M.sit, sp = rm(c, 'spd', M.spd), st = rm(c, 'str', M.str), ag = rm(c, agil(c), M.agi), agi = rm(c, agil(c), 'hurdle'), heavy = Math.max(0, wz(c)), light = Math.max(0, -wz(c));
  const quick = sp * ag * (1 + M.light * light) / (1 + M.heavy * heavy), power = st * (1 + M.heavy * heavy) / (1 + M.light * light);
  const w = { spin: M.spin * quick, juke: M.juke * quick, truck: M.truck * power, stiff: M.stiff * power, hurdle: 0 };
  if (front) { w.stiff *= 0.1; }
  else { w.stiff *= 3; w.spin *= 0.4; w.juke *= 0.4; w.truck *= 0.15; }
  let traffic = false;   // (another live tackler close by: no room to juke or go over, spin out of it)
  if (c.team === 'off') for (let i = 0, n = dl.length + back7.length; i < n && !traffic; i++) { const o = i < dl.length ? dl[i] : back7[i - dl.length]; if (o && o !== d && aiTkLive(o) && dist(o, c) < X.trafficYd * YD) traffic = true; }
  else for (let i = -2, n = ols.length + recs.length; i < n && !traffic; i++) { const o = i === -2 ? qb : i === -1 ? rb : i < ols.length ? ols[i] : recs[i - ols.length]; if (o && o !== d && aiTkLive(o) && dist(o, c) < X.trafficYd * YD) traffic = true; }   // (a pick / scoop return: the offense tackles)
  const sq = front && !aiTkGo(d) && dd >= X.jukeYd[0] * YD && dd <= X.jukeYd[1] * YD;   // (squared up in front with room)
  const over = Math.abs((d.vx || 0) * hy - (d.vy || 0) * hx) > Math.max(2 * YD, Math.abs((d.vx || 0) * hx + (d.vy || 0) * hy));   // (he's flying across the carrier's path)
  const big = (c.wt || 0) > (d.wt || 0) || rm(c, 'str', 1) > rm(d, 'str', 1), sticks = !kickoffPlay && state === 'run' && (lineToGain - c.x < 2 * YL || FIELD - c.x < 3 * YL);
  if (sq && !traffic) w.juke *= X.juke;
  if (traffic) { w.spin *= X.traffic; w.juke /= X.traffic; }
  if (!front && fwd > -dd * 0.3) w.spin *= X.angle;
  if (over) w.spin *= X.overrun;
  if (head) { w.truck *= X.head; if (big) w.truck *= X.big; if (sticks) w.truck *= X.short; }
  if (!front && dd < X.arm * YD) w.stiff *= X.armK;
  if (toSideline(c) < 3 * YD) w.stiff *= X.side;
  if (aiTkGo(d)) { w.spin *= M.diveK; w.juke *= M.diveK; }   // (committed at him: make him miss)
  if (front && !traffic && (lowTk(d) || d.action === 'dive' || grounded(d))) w.hurdle = M.lowHurdle * agi / (1 + 3 * heavy);   // (the hurdle: only over a man diving low or on the ground, never in traffic)
  if (lowTk(d)) w.stiff = 0;   // (no arm on a man at his knees: the stiff arm can't hold him off)
  return w;
}
// ONE move decision for every computer ball carrier (a runner on offense, a kick / punt / interception returner): a tackler that passes aiMoveGate
// (mIn = in reach of a move, hIn = in the hurdle's window) draws a try at most once per AI_MOVE.cd s (x CPU MOVE TRIES),
// with the odds of AI_MOVE / styleX('aiMoves'); the move by angle and build (aiMoveWeights). Returns 'spin' | 'juke' | 'truck' | 'stiff' | 'hurdle' or null
const AI_MV = { at: 0, pid: -1, hd: null, hp: -1 };   // (the try cooldown: one ball carrier at a time, keyed by the play; hd = the tackler the hurdle-only window already rolled for)
const aiMoveReady = () => AI_MV.pid !== runPid || clock >= AI_MV.at;
function aiMoveSpend(c) { AI_MV.pid = runPid; AI_MV.at = clock + AI_MOVE.cd / cpuDK(c, 'cpuMvTry'); }
function aiMovePick(c, ahead, mIn, hIn) {
  if (!mIn) { AI_MV.hd = ahead; AI_MV.hp = runPid; }   // (the hurdle-only window: one roll per tackler, the try in reach is still to come)
  if (Math.random() >= Math.max(0.2, Math.min(0.95, DEF.moveOdds * AI_MOVE.odds * styleX('aiMoves') * AI_MOVE.oddsK * (c === qb ? DEF.qbMoves : 1) * cpuDK(c, 'cpuMvTry'))) * (mIn ? 1 : AI_MOVE.hurdleOdds)) {
    if (mIn) aiMoveDone(c, false);   // (no move this beat: he may try again shortly, the cooldown stays unspent)
    return null;
  }
  // (everything the player can do: spin, juke, truck, stiff arm; his speed picks the jukes and spins, his strength the trucks and stiff arms)
  // (the move depends on where he's coming from: from the side a stiff arm; head-on a juke, spin or truck, and rarely a hurdle.
  //  Build and speed set the taste: a big back trucks and almost never hurdles, a light quick one jukes and spins; nothing is ruled out)
  const w = aiMoveWeights(c, ahead);
  if (!hIn && !aiTkGo(ahead)) w.hurdle = 0;   // (a hurdle only where it can clear him, or over a man already going low)
  if (!mIn) w.spin = w.juke = w.truck = w.stiff = 0;   // (out of reach of the rest: the hurdle or nothing)
  let r = Math.random() * (w.spin + w.juke + w.truck + w.stiff + w.hurdle);
  const m = (r -= w.spin) < 0 ? 'spin' : (r -= w.juke) < 0 ? 'juke' : (r -= w.truck) < 0 ? 'truck' : (r -= w.stiff) < 0 ? 'stiff' : w.hurdle > 0 ? 'hurdle' : null;
  return m;   // (the caller spends the cooldown only if the move starts: aiMoveDone)
}
// after a pick: a move that started spends the cooldown (aiMoveSpend), one that could not start may be tried again after the re-roll beat
function aiMoveDone(c, started) { if (started) aiMoveSpend(c); else { AI_MV.pid = runPid; AI_MV.at = clock + AI_MOVE.reroll; } }
// how fast man a and carrier c are coming together (yd/s x YD: both men's runs, so a tackler breaking down in the carrier's path still counts)
const aiClosing = (a, c, dd) => (((a.vx || 0) - (c.vx || 0)) * (c.x - a.x) + ((a.vy || 0) - (c.vy || 0)) * (c.y - a.y)) / dd;
// a tackler who can still make the play (on his feet, or mid-dive / lunge), and one already committed to the tackle (diving, lunging, clasping)
const aiTkLive = d => !!d && !d.engaged && !grounded(d) && d.action !== 'getup' && !(d.action === 'dive' && d.act && d.act.t >= d.act.dur);
const aiTkGo = d => !!d && (d.action === 'dive' || d.action === 'clasp' || (!!d.tackling && !d.resolved));
// ONE gate for every computer carrier: the nearest live tackler in either window, from any side (the chaser from behind = the stiff arm's man),
// tried if the two are closing or he is already committed at the carrier (a dive is the reason for a move, never a reason to skip one)
function aiMoveGate(c, t, dd) {
  if (campLive() || pcrTutLive() || pcrRemUp() || (ftOn() && (FT.vis || FT.play))) return 0;   // (a camp, a Career lesson or note, a field tutorial lesson: the carrier just runs)
  const mIn = dd < DEF.moveRange * YD, hIn = dd >= HURDLE.minGap * YD && dd <= HURDLE.maxGap * YD;
  if (!(mIn || hIn) || !aiMoveReady()) return 0;
  if (!mIn && AI_MV.hd === t && AI_MV.hp === runPid) return 0;
  return (aiTkGo(t) || aiClosing(t, c, dd) > 1.5 * YD) ? (mIn ? 1 : 2) : 0;   // (1 = in reach of every move, 2 = the hurdle's window only)
}
// the side a computer carrier goes round the man ahead (d = the nearest unengaged man in front, within 6 yd). He keeps dodging the same man until another is
// AI_DODGE.swap yd nearer, and keeps the side he picked for him: re-picked every step, a pursuer mirroring him or two men taking turns as the nearest
// flipped it back and forth (a zig-zag). Within AI_DODGE.edge yd of the sideline a side toward it turns to the field for good (the band's edge flipped it too)
const AI_DODGE = { pid: -1, m: null, s: 1, swap: 1, edge: 3 };
function aiDodgeSide(c, d) {
  const D = AI_DODGE, m = D.m;
  if (D.pid !== runPid) { D.pid = runPid; D.m = d; D.s = Math.sign(c.y - d.y) || 1; }
  else if (m !== d && !(m && !m.engaged && m.x > c.x - YD && dist(m, c) < Math.min(6 * YD, dist(d, c) + D.swap * YD))) { D.m = d; D.s = Math.sign(c.y - d.y) || 1; }
  const out = c.y < MID ? -1 : 1;   // (the way to the near sideline)
  if (D.s === out && toSideline(c) < D.edge * YD) D.s = -out;
  return D.s;
}
function aiRun(dt) {
  const c = runner, keys = HELD.ai;   // (the computer's own held keys)
  if (clock < ai.truckUntil) keys.KeyC = true;
  if (clock < (ai.stiffUntil || 0)) { if (aiStiffNear(c)) ai.stiffMet = true; else if (ai.stiffMet) ai.stiffUntil = 0; }   // (broken free / the man is gone: no arm out at nobody. Not before the arm ever reached him: a stiff arm picked a step early stays out for him)
  if (clock < (ai.stiffUntil || 0) || (c && c.stiffLock && clock < c.stiffLock.until)) keys.KeyQ = true;   // (and he keeps the arm out for the whole hold, like a player would: letting go early gave it the worse "early" odds every time)
  if (tut && c && !c.awaiting) c.speed = Math.min(c.speed || 0, DEF.tutRun * YD);   // (the tutorial's runner is catchable)
  if (!c || c.awaiting || c.action || c === passer) return;
  if (kickoffPlay && c.retWall != null && clock - runStart < KPRO.pt.retFollow) {   // a punt returner first heads for the called wall (yours just gets the blocks)
    keys.ArrowLeft = true; keys.KeyA = true; if (c.retWall < c.y - YD) keys.KeyW = true; else if (c.retWall > c.y + YD) keys.KeyS = true; return;
  }
  // steering and moves are two decisions: behind the line the steering is the play's (his play art, or the hands-off hole read), the moves are still his.
  // Past it he steers round men himself: the play art never takes him on through the defense (a player's first key drops it too)
  const nearLine = c.x < los + 2 * YL;
  if (nearLine) { if (c === qb && !isRunPlay && !tut && c.x >= los - YD) keys.KeyA = true; }   // (a scrambling QB keeps running through the line: no keys here let him coast and slow down)
  let ahead = null, ad = 1e9, thr = null, td = 1e9;   // (ahead = nearest unengaged man in front: the steering; thr = nearest live tackler from any side: the moves)
  for (let i = 0, n = dl.length + back7.length; i < n; i++) {
    const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (!d) continue;
    const q = dist(d, c);
    if (!d.engaged && d.x > c.x - YD && Math.abs(d.y - c.y) < 6 * YD && q < ad) { ad = q; ahead = d; }
    if (q < td && aiTkLive(d)) { td = q; thr = d; }
  }
  if (!nearLine) keys.ArrowLeft = true;
  let s = toSideline(c) < 3 * YD ? (c.y < MID ? 1 : -1) : 1;
  if (ahead && ad < 6 * YD) {
    s = aiDodgeSide(c, ahead);
    if (!nearLine) { if (s > 0) keys.KeyS = true; else keys.KeyW = true; }
  }
  if (clock < (ai.stiffUntil || 0) && thr && lowTk(thr)) { ai.stiffUntil = 0; AI_MV.at = clock; }   // (he went low under the arm before it landed: the stiff arm was never used, so its cooldown is given back)
  const g = !tut && thr ? aiMoveGate(c, thr, td || 1) : 0;   // (moves go on a man who's really there, never at air)
  if (g) {
    if (toSideline(c) >= 3 * YD) s = Math.sign(c.y - thr.y) || 1;   // (the juke goes away from the man he's beating)
    if (g === 1 && (c.x > FIELD - 2.5 * YL || (c === qb && down === 4 && c.x < lineToGain && c.x + 3.2 * YD >= lineToGain))) { aiMoveSpend(c); runAction('Tab'); }   // (the goal line, or the computer QB diving for the 4th-down marker)
    else {
      const mv = aiMovePick(c, thr, g === 1, g === 2 || td >= HURDLE.minGap * YD);
      if (mv === 'spin') runAction('KeyR'); else if (mv === 'juke') runAction(s > 0 ? 'KeyS' : 'KeyW'); else if (mv === 'truck') ai.truckUntil = clock + 0.6; else if (mv === 'stiff') { ai.stiffUntil = clock + 0.8; ai.stiffMet = false; } else if (mv === 'hurdle') runAction('KeyE');
      if (mv) aiMoveDone(c, mv === 'truck' || mv === 'stiff' || !!c.action);   // (a spin / juke / hurdle on cooldown never started)
    }
  }
  if (nearLine) return;
  // down late (or the end of the half) he takes it to the sideline to stop the clock, unless the end zone is right there
  const openLane = !defenders().some(d => !d.action && d.x > c.x - YD && d.x - c.x < 16 * YD && Math.abs(d.y - c.y) < 4.5 * YD);   // (nobody in front of him: an open path to the end zone beats the sideline, even with the clock running down)
  if (!tut && SIDE.ctl.off === 'cpu' && !openLane && c.x < FIELD - 8 * YL && clockStopWanted(game.quarter, game.secs, game.red - game.blue)) {
    const up = c.y < MID;
    keys.KeyW = up; keys.KeyS = !up;
    keys.KeyA = !ahead || dist(ahead, c) > 3 * YD || toSideline(c) > 6 * YD;
    return;
  }
  keys.KeyA = !tut && (!ahead || dist(ahead, c) > 5 * YD);
}

// --- your defender (wrappers: the AI skips the player you control) ---
const _zoneDefend = zoneDefend, _defendBall = defendBall, _chaseLoose = chaseLoose, _lineToBall = lineToBall, _pursue = pursue;
zoneDefend = (d, dt) => udCtl(d) && !d.action ? userDefMove(d, dt) : _zoneDefend(d, dt);
defendBall = (d, dt) => udCtl(d) && !d.action ? userDefMove(d, dt) : _defendBall(d, dt);
chaseLoose = (d, dt) => udCtl(d) && !d.action ? userDefMove(d, dt) : _chaseLoose(d, dt);
lineToBall = (d, dt) => udCtl(d) && !d.action ? userDefMove(d, dt) : _lineToBall(d, dt);
pursue = (d, c, dt) => udCtl(d) && !d.action && !(kickoffPlay && !defDir()) ? userDefMove(d, dt) : _pursue(d, c, dt);   // (kick coverage: no keys = your man runs his lane himself)

// DB_TURN.debug: each DB / LB's assignment, hip state and head target above his head
function drawDbDebug() {
  if (!['pre', 'drop', 'pocket', 'run', 'flight', 'loose'].includes(state) || (rec && rec.replaying)) return;
  const z = camZ();
  ctx.save(); ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  for (const d of back7) {
    const sx = W / 2 + MIRROR * (d.x - camX) * z, sy = viewCenterY() + (d.y - camY) * z - 60 * z;
    const t = `${d.role} ${d.man ? 'man#' + (d.man.num ?? '') : d.zone && d.zone.name ? d.zone.name : 'zone'} ${d.hips || '-'}${d.hipSide ? (d.hipSide > 0 ? '+' : '-') : ''} >${d.headTo || '-'}`;
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(sx - ctx.measureText(t).width / 2 - 3, sy - 13, ctx.measureText(t).width + 6, 14);
    ctx.fillStyle = d.hips === 'trail' ? '#ff6b6b' : d.hips === 'flipped' ? '#ffd94a' : d.hips === 'open' ? '#8fd3ff' : '#fff';
    ctx.fillText(t, sx, sy);
  }
  ctx.restore();
}

// the circle under the player you control, who he's covering / rushing, and the line to his man
// every player gets at most ONE control / carrier circle a frame, whichever part of the drawing code asks first (the overlay, the kick-return ring, the carrier's flashing ring, the online
// rings, the replay marker): ringFree(p) is true the first time a player is asked about
const ringSeen = new Set();
const ringFree = p => { if (!p || ringSeen.has(p)) return false; ringSeen.add(p); return true; };
// g = the GROUND pass (zone hatch / ellipses, the yellow rings under a man): draw() calls it before the players so they stand on it;
// the plain call (after the world) draws the rest on top: labels, MAN lines, blitz arrows, the CHOP ring, the hint strip
const OVL_DASH = { dash: 12, gap: 12, amp: 2.5, play: 15 };   // the overlay's pencil dashes in WORLD px (x the camera zoom, ~0.4 pre-snap = about 5 screen px: they hold still on the field as it pans / zooms); play = your defender's lines during the play
function drawDefOverlay(g) {
  if (rec && rec.replaying && SIDE.ctl.off === 'cpu') {   // in the replay: a yellow circle under the defender you were playing at that moment
    const me = defenders().find(p => p.isUd);
    if (g && me && ringFree(me)) {
      const z = camZ(), sx = W / 2 + MIRROR * (me.x - camX) * z, sy = viewCenterY() + (me.y - camY) * z + FOOT * z;
      ctx.save(); ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
      penRingHatch(sx, sy, 1.3 * YD * z, 0.55 * YD * z, '#ffd94a', 41);
      penEllipse(sx, sy, 1.3 * YD * z, 0.55 * YD * z, 41); ctx.stroke(); ctx.restore();
    }
    return;
  }
  if (!g && state === 'kick' && kick && kick.me && SIDE.ctl.def !== 'cpu' && !(rec && rec.replaying) && kproQteUp()) drawKickQte();   // (their kick: the block card over your free rusher)
  if (g && state === 'kick' && kick && kick.me && SIDE.ctl.def !== 'cpu' && !bannerUp() && !(rec && rec.replaying) && ringFree(kick.me)) {   // their kick: a yellow ring under the rusher you steer
    const z = camZ(), sx = W / 2 + MIRROR * (kick.me.x - camX) * z, sy = viewCenterY() + (kick.me.y - camY) * z + FOOT * z;
    ctx.save(); ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
    penRingHatch(sx, sy, 1.3 * YD * z, 0.55 * YD * z, '#ffd94a', 41);
    penEllipse(sx, sy, 1.3 * YD * z, 0.55 * YD * z, 41); ctx.stroke(); ctx.restore();
  }
  if (!ud || state === 'done' || state === 'sim' || state === 'kick' || state === 'kickoff' || bannerUp() || (rec && rec.replaying)) return;
  const z = camZ(), sp = p => [W / 2 + MIRROR * (p.x - camX) * z, viewCenterY() + (p.y - camY) * z];
  ctx.save();
  { const L = ud.stiffBy && ud.stiffBy.stiffLock;   // held off by a stiff arm: the CHOP window flashes as a white ring (X / tap him)
    if (!g && L && L.d === ud && !L.noTug) { const [x, y] = sp(ud), on = saChopWin(L, clock); ctx.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = on ? 4 : 2;
      penEllipse(x, y + FOOT * z, (on ? 1.15 : 0.9) * YD * z, (on ? 0.5 : 0.4) * YD * z, 43); ctx.stroke();
      if (on) { ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(TOUCH ? 'TAP' : 'X', x, y - 2.4 * YD * z); } } }
  if (state === 'pre') {   // the whole defense's job before the snap: zones as circles, man coverage as a line to his receiver
    ctx.lineWidth = 2; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // everybody going at the quarterback (the linemen and the blitzers): a red dashed line, the same as the man / zone lines, ending in an arrow
    if (!g) { const [qx, qy] = sp(qb);
      ctx.strokeStyle = ctx.fillStyle = '#ff3b30';
      for (const r of [...dl, ...back7.filter(b => b.blitz)]) {
        const [rx, ry] = sp(r), ry2 = ry + FOOT * z, qy2 = qy + FOOT * z, L = Math.hypot(qx - rx, qy2 - ry2) || 1, ux = (qx - rx) / L, uy = (qy2 - ry2) / L, ex = qx - ux * 58 * z, ey = qy2 - uy * 58 * z;   // (stops well short of the QB)
        ctx.beginPath(); penDashLine(rx, ry2, ex, ey, (r.num | 0) * 13 + 1, OVL_DASH.dash, OVL_DASH.gap, OVL_DASH.amp, z); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex + ux * 9, ey + uy * 9); ctx.lineTo(ex - uy * 6, ey + ux * 6); ctx.lineTo(ex + uy * 6, ey - ux * 6); ctx.closePath(); ctx.fill();
      } }
    for (const d of back7) {
      const [dx, dy] = sp(d), mine = d === ud;
      ctx.strokeStyle = mine ? '#ffd94a' : wxInkA(0.75); ctx.fillStyle = ctx.strokeStyle;
      if (d.blitz) continue;   // (drawn below with the line: everyone coming at the QB gets the same red arrow)
      if (d.man) {
        if (g) continue;
        const [mx, my] = sp(d.man);
        ctx.beginPath(); penDashLine(dx, dy + FOOT * z, mx, my + FOOT * z, (d.num | 0) * 13 + 5, OVL_DASH.dash, OVL_DASH.gap, OVL_DASH.amp, z); ctx.stroke();
        ctx.fillText('MAN', dx, dy - 40 * z);
      } else if (d.zone) {
        const zs = zoneShape(d), [zx, zy] = sp({ x: los + (d.zone.d || 0) * YL, y: zs.cy }), rr = zs.rx * z, rv = zs.ry * z;
        if (g) {
          if (plLod || liteOn()) { ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.ellipse(zx, zy, rr, rv, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
          else penRingHatch(zx, zy, rr, rv, ctx.strokeStyle, (d.num | 0) * 13 + 7, z);   // (the zone coloured in with a light, wide pencil hatch)
          penEllipse(zx, zy, rr, rv, (d.num | 0) * 13 + 7); ctx.stroke(); continue;
        }
        ctx.fillText(d.zone.deep ? 'DEEP' : 'ZONE', zx, zy - 8 * z);
        ctx.beginPath(); penDashLine(zx, zy, dx, dy + FOOT * z, (d.num | 0) * 13 + 9, OVL_DASH.dash, OVL_DASH.gap, OVL_DASH.amp, z); ctx.stroke();   // (the middle of his zone to the man who owns it)
      }
    }
  }
  ctx.restore();
  const [sx, sy] = sp(ud), fy = sy + FOOT * z;
  ctx.save();
  ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
  if (g && !(ud.hasBall && (state === 'picked' || state === 'run')) && ringFree(ud)) { penRingHatch(sx, fy, 1.3 * YD * z, 0.55 * YD * z, '#ffd94a', 41); penEllipse(sx, fy, 1.3 * YD * z, 0.55 * YD * z, 41); ctx.stroke(); }   // (the ball carrier already has the flashing ring: no second one under your returner)
  // during the play: a line from your defender to each assignment, no text. Man: his man. Zone: the receivers inside it (and the zone itself)
  ctx.lineWidth = 2; ctx.globalAlpha = 0.8; let lnS = 61;
  const line = (px, py) => { if (g) return; ctx.beginPath(); penDashLine(sx, fy, px, py, lnS += 7, OVL_DASH.play, OVL_DASH.play, OVL_DASH.amp, z); ctx.stroke(); };   // (pencil dashes, each line its own seed in a fixed order)
  if (state === 'flight' && tgt) { const [tx, ty] = sp(tgt); line(tx, ty + FOOT * z); }   // once it's thrown, his one job is the man it's thrown to...
  else if (state === 'run' && runner && runner.team === 'off' && runner.hasBall && !runner.awaiting) { const [tx, ty] = sp(runner); line(tx, ty + FOOT * z); }   // ...then whoever has the ball
  else if ((state === 'drop' || state === 'pocket') && !ud.blitz && !dl.includes(ud)) {
    if (ud.man) { const [mx, my] = sp(ud.man); line(mx, my + FOOT * z); }
    else if (ud.zone) {
      const zs = zoneShape(ud), [zx, zy] = sp({ x: los + (ud.zone.d || 0) * YL, y: zs.cy }), rr = zs.rx * z, rv = zs.ry * z;
      if (g) {
        if (plLod || liteOn()) { ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.ellipse(zx, zy, rr, rv, 0, 0, Math.PI * 2); ctx.fill(); }
        else penRingHatch(zx, zy, rr, rv, '#ffd94a', 47, z);
        ctx.globalAlpha = 0.8;
        penEllipse(zx, zy, rr, rv, 47); ctx.stroke();
      }
      line(zx, zy);
      for (const r of catchers()) {
        const [rx, ry] = sp(r);
        if (((rx - zx) / rr) ** 2 + ((ry - zy) / rv) ** 2 <= 1.15) line(rx, ry + FOOT * z);
      }
    }
  }
  ctx.restore();
}

// a pass coming from behind him past how far his neck turns: -1..1 = how far his shoulders / hips open toward it (sign = the side it is on, up = +y),
// 0 = his neck alone does it. Decided here in the step (looks only: drawn by lkbPose through the pose layer, taped as lkB). The man it is thrown to and a
// defender with his eyes on it, on his feet, while it is in the air
function lookBackK(p) {
  if (state !== 'flight' || !ball.inAir || p.action || p.hasBall || !(p === tgt || (p.team === 'def' && back7.includes(p))) || !watchingBall(p)) return 0;
  const dx = (ball.x - p.x) * (p.face || 1), dy = ball.y - p.y, a = Math.abs(Math.atan2(dy, dx));
  if (a <= NECK.max) return 0;
  return (dy < 0 ? -1 : 1) * Math.min(1, (a - NECK.max) / (Math.PI - NECK.max));
}

// --- main loop -------------------------------------------------------------------------

// two men locked up and side by side (less than SIDE_LOCK yd apart downfield): they face opposite ways (the offense downfield, the defense back at it) and reach across
// to each other (see the arms in drawPlayer); it's settled once when they lock up, so a small shove never flips either one
const SIDE_LOCK = 0.7;
// the defender you drive stands still under this ground speed (yd/s): pushing into the line, a sideline or easing to a stop, his legs no
// longer cycle slowly in place (that slow churn looked like him rocking back and forth)
const UD_STAND = 1.2;
const CATCH_CLIP = { range: 2.4 };   // yd: both the target and the defender this close to the ball in the air = their hitboxes pass through each other
const colMass = p => (p.wt || COLLIDE.wt) * (p.grp && p.at && p.at.str != null ? rm(p, 'str', 'block') ** COLLIDE.strPow : 1) * (p.action === 'down' ? COLLIDE.downMass : 1);
const colAir = p => (p.z || 0) > COLLIDE.jump * S;
const colBusy = p => p.action === 'down' || p.action === 'getup' || p.action === 'wrap' || p.action === 'dive' || p.action === 'sit';
const colPinned = p => p.action === 'dive' || p.action === 'hurdle' || p.action === 'hurdled' || p.action === 'wrap' || p.action === 'clasp';
const colLow = p => p.action === 'down' || p.action === 'getup' || p.action === 'sit' || p.action === 'reel' || p.helpTarget;
function colSkip(a, b) {
  if (colAir(a) || colAir(b) || a.tackling || b.tackling || a.stiffBy === b || b.stiffBy === a) return true;
  if (state === 'flight' && a.team !== b.team && (a === tgt || b === tgt) && ball && Math.hypot(a.x - ball.x, a.y - ball.y) < CATCH_CLIP.range * YD && Math.hypot(b.x - ball.x, b.y - ball.y) < CATCH_CLIP.range * YD) return true;   // (the point of catch: the receiver and the DB contesting it can overlap, no bumping each other off the spot)
  if (a.clipMate === b || b.clipMate === a) {   // a tackler and the man he took down clip through each other until they've walked apart
    if (colBusy(a) || colBusy(b)) return true;
    if (Math.hypot(a.x - b.x, a.y - b.y) >= COLLIDE.r * 2) { a.clipMate = b.clipMate = null; return false; }
    return 'clip';   // (both up again and still overlapping: a very slow drift apart, never a jump)
  }
  if (colPinned(a) || colPinned(b)) return true;   // (a tackler riding the runner down is pinned to him: pushing them apart every frame slid the pair across the turf)
  // (anyone on the turf / getting up / reeling: only a slow soft nudge, never the hard shove or the tunnel snap. A man arriving at the pile
  if (colLow(a) || colLow(b)) return 'soft';
  if (a.action === 'getup' || b.action === 'getup') return 'soft';
  if (((a === qb && b === rb) || (a === rb && b === qb)) && a.x < los && b.x < los && !kickoffPlay && state !== 'kickoff' && state !== 'punt') return true;   // (the one exception: the QB and the back clip through each other in the backfield)
  return a.team !== b.team && a.engaged && b.engaged;
}
// bodies are solid: overlapping men ease apart (heavier gives less), and a pair that passed through each other this frame is put back
let SEP_MS = new Float64Array(64), SEP_MH = new Uint8Array(64);   // (separatePlayers' scratch: masses this call + which are worked out)
function separatePlayers(dt) {
  const all = allPlayers();
  // (no body collisions at all once the play is dead: nobody gets pushed, slid or snapped after the whistle; they walk round each other, deadGive)
  if (state === 'pre' || state === 'done' || state === 'sim' || state === 'kick' || (kickoff && kickoff.forming) || (rec && rec.replaying)) { for (const p of all) p.cx = null; if ((state === 'done' || state === 'kick') && !(rec && rec.replaying)) for (const p of all) wallHold(p); return; }   // (no collisions, but the wall still holds: after the whistle and on a placekick)
  const R = COLLIDE.r * 2, k = Math.min(1, COLLIDE.ease * dt);
  let ms = SEP_MS, mh = SEP_MH; if (ms.length < all.length) ms = SEP_MS = new Float64Array(all.length * 2), mh = SEP_MH = new Uint8Array(all.length * 2); mh.fill(0);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    const sk = colSkip(a, b);
    if (sk === true) continue;
    const soft = sk === 'soft' || sk === 'clip';
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (!mh[i]) { ms[i] = colMass(a); mh[i] = 1; } if (!mh[j]) { ms[j] = colMass(b); mh[j] = 1; } let ma = ms[i], mb = ms[j];
    // (a blocker locked up on his man is never moved by a teammate: a back or receiver running past slides round him instead of
    //  shoving him off his block and dragging him along on the route)
    //  (the QB in his pocket is the exception: his locked-up blocker gives the ground, out toward his rusher, and the QB keeps his spot)
    if (a.team === b.team && !!a.engaged !== !!b.engaged) { const qp = (a === qb || b === qb) && runner !== qb && (state === 'drop' || state === 'pocket'); if (!!a.engaged !== qp) { ma = 1; mb = 0; } else { ma = 0; mb = 1; } }
    const cm = a.team === b.team && (a === runner || b === runner) && state === 'run' ? (a === runner ? a : b) : null;   // (the ball carrier against his own teammate)
    if (!soft && !cm && a.cx != null && b.cx != null && dx * (b.cx - a.cx) + dy * (b.cy - a.cy) < 0) {   // (flipped sides since last frame: did the paths cross inside the bodies?)
      const px = b.cx - a.cx, py = b.cy - a.cy, sx = dx - px, sy = dy - py, s2 = sx * sx + sy * sy;
      const t = s2 ? Math.max(0, Math.min(1, -(px * sx + py * sy) / s2)) : 0;
      if (Math.hypot(px + sx * t, py + sy * t) < R * COLLIDE.tunnel) {
        // (they went through each other: the lighter one just loses this frame's step, back to where he was last frame, still on his
        //  own side; the push below eases them apart
        //  kick / punt coverage, returns and piles, where men run head-on through each other)
        const m = ma >= mb ? b : a;
        if (Math.hypot(m.x - m.cx, m.y - m.cy) < COLLIDE.undoMax * YD) { m.x = m.cx; m.y = m.cy; }
        dx = b.x - a.x; dy = b.y - a.y; d = Math.hypot(dx, dy);
      }
    }
    if (d >= R) continue;
    if (d < 0.01) { dx = 0; dy = i % 2 ? 1 : -1; d = 1; }
    if (a.team === 'def' && b.team === 'def' && !ANN_S.pl.col) annCollide(a, b, dx, dy, d);   // (the announcers: two defenders running into each other; reads only)
    let push = (R - Math.hypot(b.x - a.x, b.y - a.y)) * (soft ? Math.min(1, COLLIDE.softEase * dt) : k) * (a.team === b.team ? COLLIDE.team : 1);
    push = Math.min(push, (sk === 'clip' ? COLLIDE.clipMax : soft ? COLLIDE.softMax : COLLIDE.hardMax) * YD * dt);
    const nx = dx / d, ny = dy / d;
    if (cm) { const o = cm === a ? b : a, mc = cm === a ? mb / (ma + mb) : ma / (ma + mb); if (mc > 0) { carrierSlip(cm, o, push * mc); if (mc >= 1) continue; push *= 1 - mc; if (cm === a) mb = 0; else ma = 0; } }   // (he slips past his own man sideways, never shoved back into him: the old undo + push bounced him off a blocker's back every frame)
    a.x -= nx * push * mb / (ma + mb); a.y -= ny * push * mb / (ma + mb);
    b.x += nx * push * ma / (ma + mb); b.y += ny * push * ma / (ma + mb);
    // two men running at each other slide round one another (opposite sides) instead of grinding head-on into each other
    if (!soft && !a.engaged && !b.engaged && Math.hypot(a.vx || 0, a.vy || 0) + Math.hypot(b.vx || 0, b.vy || 0) > COLLIDE.slideV * YD) {
      const tx = -ny, ty = nx, rel = ((a.vx || 0) - (b.vx || 0)) * tx + ((a.vy || 0) - (b.vy || 0)) * ty, sa = rel >= 0 ? (rel > 0.3 * YD ? 1 : -1) : -1;
      const side = Math.min((R - d) * Math.min(1, COLLIDE.ease * dt) * COLLIDE.slide, COLLIDE.hardMax * YD * dt) * (a.team === b.team ? COLLIDE.team : 1);
      a.x += tx * sa * side * mb / (ma + mb); a.y += ty * sa * side * mb / (ma + mb);
      b.x -= tx * sa * side * ma / (ma + mb); b.y -= ty * sa * side * ma / (ma + mb);
    }
  }
  qbRbGap(dt);
  for (const p of all) { clampField(p); p.cx = p.x; p.cy = p.y; }
}
// a ball carrier overlapping a teammate moves only across his own run, toward the side he is already on (kept in c.slipS while dead ahead, so it never flips frame to frame)
function carrierSlip(c, o, push) {
  SAFETY_N.slip++;
  const sp = Math.hypot(c.vx || 0, c.vy || 0), ux = sp > 0.5 * YD ? c.vx / sp : 1, uy = sp > 0.5 * YD ? c.vy / sp : 0, tx = -uy, ty = ux;
  let nx = c.x - o.x, ny = c.y - o.y; const nd = Math.hypot(nx, ny) || 1; nx /= nd; ny /= nd;
  const lat = nx * tx + ny * ty;
  if (Math.abs(lat) * nd > OWN_AVOID.lock * YD) c.slipS = Math.sign(lat); else if (!c.slipS) c.slipS = (c.y > MID ? -1 : 1) * (Math.sign(ty) || 1);   // (dead ahead with no side yet: toward the middle of the field)
  const back = nx * ux + ny * uy; if (back < 0) { nx -= back * ux; ny -= back * uy; }   // (never back against his own run)
  let m = Math.hypot(nx, ny); if (m < OWN_AVOID.slipMin) { nx = tx * c.slipS; ny = ty * c.slipS; m = 1; }
  c.x += nx / m * push; c.y += ny / m * push;
}
// the QB and the back keep a small gap (they clip through each other in the backfield, see colSkip): a soft sideways step apart, each a little,
// never during the mesh / pitch, never the QB while YOUR movement keys steer him, never the back off the man he is blocking or while he carries it
function qbRbGap(dt) {
  const G = QB_RB_GAP;
  if (!qb || !rb || rb.out || tut || (rec && rec.replaying) || !(state === 'drop' || state === 'pocket' || state === 'run' || state === 'flight')) return;
  if ((typeof meshOn === 'function' && meshOn()) || (ball && ball.pitch) || qb.action || rb.action || kickoffPlay) return;
  const dx = rb.x - qb.x, dy = rb.y - qb.y, d = Math.hypot(dx, dy);
  if (d >= G.gap * YD) return;
  const userKeys = SIDE.ctl.off !== 'cpu' && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => keys[k]);
  const qbMay = !userKeys, rbMay = !rb.engaged && !rb.lockedTo && rb !== runner && !rb.hasBall;
  const n = (qbMay ? 1 : 0) + (rbMay ? 1 : 0); if (!n) return;
  const sy = Math.abs(dy) > 0.05 * YD ? Math.sign(dy) : (rb.num || 1) % 2 ? 1 : -1, step = Math.min(G.gap * YD - d, G.speed * YD * dt) / n;
  if (qbMay) qb.y -= sy * step;
  if (rbMay) rb.y += sy * step;
}
function drawHitboxes() {
  ctx.save();
  ctx.lineWidth = 2;
  for (const p of allPlayers()) {
    ctx.strokeStyle = p.team === 'def' ? '#ff4d4d' : '#4dc3ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, COLLIDE.r, 0, Math.PI * 2); ctx.stroke();
    if (p.hasBall || p === runner) { ctx.strokeStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(p.x, p.y, CONTACT, 0, Math.PI * 2); ctx.stroke(); }
    else if (p.engaged) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(p.x, p.y, BLOCK_RANGE, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.restore();
}
function sideLock() {
  if (state === 'sim') return;
  const all = allPlayers();
  for (const p of all) {
    if (!p.engaged || p.action || p.stiffBy) { p.sideTo = null; continue; }
    const gap = q => Math.hypot(q.x - p.x, q.y - p.y);
    let o = p.sideTo && p.sideTo.engaged && !p.sideTo.action && gap(p.sideTo) < BLOCK_RANGE * 1.8 ? p.sideTo : null;
    if (!o) o = all.filter(q => q.team !== p.team && q.engaged && !q.action && gap(q) < BLOCK_RANGE * 1.6).sort((a, b) => gap(a) - gap(b))[0] || null;
    p.sideTo = o;
    if (o && Math.abs(o.x - p.x) < SIDE_LOCK * YD) p.face = p.team === 'def' ? -1 : 1;   // (offense +1 downfield, defense -1: facing each other)
  }
}
// two men locked up (a lineman or a receiver on a defender) stand square to each other, chests together, hands on each other
function faceOffPairs() {
  if (state === 'pre' || state === 'sim' || state === 'kick' || state === 'kickoff' || state === 'punt') return;
  for (const d of [...dl, ...back7]) {
    if (!d.engaged || d.action) continue;
    const near = (d.blockers && d.blockers.length ? d.blockers : ols.filter(o => o.assign === d)).filter(b => !b.action && dist(b, d) < 2.6 * YD).sort((a, b) => dist(a, d) - dist(b, d))[0];
    if (!near || Math.abs(near.x - d.x) < 0.6 * YD) continue;   // (side by side: keep facing as they are; flipping every frame as they drift past each other is what made them rock back and forth)
    if (clock < (d.faceHold || 0)) continue;
    const nf = d.x > near.x ? 1 : -1;
    if (near.face !== nf || d.face !== -nf) { near.face = nf; d.face = -nf; d.faceHold = clock + 0.35; }
  }
}
// a defender running alongside a receiver puts a hand on his hip: it helps him stay with the man and slows him a little.
// The receiver keeps swiping the hand away (and the defender keeps putting it back)
const HIP = { range: 1.7 * YD, slow: 0.06, swipe: 1.1, wait: 0.45, min: 5 * YD };   // swipe = chances a second to knock it off (x his agility edge); wait = s before the hand goes back on; min = he must be moving
function hipHands(dt) {
  const live = state === 'drop' || state === 'pocket' || state === 'flight';
  for (const d of back7) {
    if (!live || d.action || d.blitz || d.engaged) { d.hipOn = null; continue; }
    const r = d.hipOn || d.man || catchers().filter(c => !c.isPasser).sort((a, b) => dist(a, d) - dist(b, d))[0];
    if (!r || r.action || r.isPasser || !r.route || Math.hypot(r.vx || 0, r.vy || 0) < HIP.min) { d.hipOn = null; continue; }
    const near = dist(d, r) <= HIP.range, beside = d.x <= r.x + 0.6 * YD;   // (at his hip, not out in front of him)
    if (d.hipOn) {
      if (!near || !beside || clock - r.jamUntil < 0) { d.hipOn = null; continue; }
      r.slow = Math.max(r.slow || 0, HIP.slow);
      if (Math.random() < HIP.swipe * rm(r, 'agi', 'jamEvade') / rm(d, 'str', 'jam') * dt) { d.hipOn = null; d.hipWait = clock + HIP.wait; r.swipeT = clock; }   // (he swipes the hand away)
    } else if (near && beside && clock >= (d.hipWait || 0) && r.x > los) { d.hipOn = r; }
  }
}
// update()'s lists without new arrays each step. Each is a snapshot taken before its loop (as the old spreads were), in one of a few
// scratch arrays used round-robin, so a list in use is never refilled by the next one inside the same step; never kept past its loop.
const UPD_S = [[], [], [], []]; let UPD_I = 0;
function updList(a, b, c, x) { const L = UPD_S[UPD_I = (UPD_I + 1) & 3]; L.length = 0; if (a) for (let i = 0; i < a.length; i++) L.push(a[i]); if (b) for (let i = 0; i < b.length; i++) L.push(b[i]); if (c) for (let i = 0; i < c.length; i++) L.push(c[i]); if (x !== undefined) L.push(x); return L; }
function updQOT() { const L = UPD_S[UPD_I = (UPD_I + 1) & 3]; L.length = 0; L.push(qb); for (let i = 0; i < ols.length; i++) L.push(ols[i]); for (let i = 0; i < recs.length; i++) if (recs[i].teBlock) L.push(recs[i]); return L; }   // ([qb, ...ols, ...recs.filter(r => r.teBlock)])
function update(dt) {  if (dt <= 0 || FT.ask) return;   // (field tutorial: the defense card holds the game)
  ftTick(dt);
  if (CATCH_CALLS.length) catchCallTick();   // (a catch callout once the catch is secure)
  let ut = SETTINGS.perfHud ? PERF_NOW() : 0;   // (FRAME TIMES: u.* parts of the game step, perfDump(); 0 = off, every mark below is skipped)
  heldSync();   // (keys / dkeys = what every owner holds, at the top of every game step)
  if (PDR && pracDrillTick(dt)) return;
  if (ooClockOn()) pdrThrowClock();   // (the QUICK PLAY 1V1's sack clock)   // (a practice drill: the next rep / the session's end, on the game clock)
  // (no DIFF_FRAME bump per game step any more: the kept diffLvl row is reused while diffSig is unchanged; frame() still bumps it once a frame for sliders edited in place)
  if (wxDelayUp()) return;   // (the lightning delay card: everything waits)
  clock += dt; if (GRS.t >= 0 || GRS.note) grsTick(dt);   // (the Career grade corner's show clock; its note goes at the snap)
  if (ANN_S.cur) annTick(); else annLull();   // (the announcers' queue: real time; quiet = season talk)
  if (game && game.penQ) penTick();   // (a flag waiting for its accept / decline)
  if (revWait) revTick();   // (a booth review waiting for the click that ends the play)
  if (SL.on) slTick(dt);   // (sideline people: their clock; hides the chain crew for kicks)
  if (REF.force) flagForceTick();   // (TEST ONLY: a forced penalty happens on this play)
  penLookTick(dt);   // (the foul looks run out)
  flagRoute();   // (defensive holding on a route)
  showTick();   // (a showboating carrier: looks, finishes, when it ends)
  injKneelTick();   // (an injury timeout's kneel, then the clap: 07)
  wxTick(dt);
  tensionTick(dt);   // (the riser / big-kick heartbeat, 08)
  // each defender's real movement over the last frame, whatever code moved him (pursue picks its speed up from it)
  { const L = updList(back7 || [], dl || [], null); for (let i = 0; i < L.length; i++) { const d = L[i]; if (d.mpx != null) { d.mvx = (d.x - d.mpx) / dt; d.mvy = (d.y - d.mpy) / dt; } d.mpx = d.x; d.mpy = d.y; } }
  if (state !== 'kick' && !(typeof CO !== 'undefined' && CO)) for (const p of allPlayers()) if (p.armsUp && !(p.armsUpT > clock)) p.armsUp = false;   // (kick-block hands come down once the kick is over (blocked, scooped...): never taped up on a runner; armsUpT = a short hold, BATTED BACK)
  hipHands(dt);
  pcrMyCallTick();   // (CAREER: a 4th down / try that was his call, judged at its whistle)
  pcrCoachTO();   // (CAREER below the timeout milestone: the head coach's clock management)
  if (SIDE.ctl.off === 'cpu') { aiOffense(dt); defTick(dt); if (pcrDbOn()) pcrDbTick(dt); else fdbTick(); }   // (CAREER defensive back: his snap, his marks)
  else if ((SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu')) defTick(dt);
  else if (pcrQbOn()) pcrQbTick(dt);   // (CAREER: the coordinator's call, a run call's hand-off and back, the play after your throw)
  else if (pcrWrOn()) pcrWrTick(dt);   // (CAREER receiver: the computer QB's offense around you)
  else if (pcrWrDrill()) pcrWrDrillTick(dt);   // (a WR Career's drill: the computer QB throws to you)
  else if (pcrQbDrill()) pcrQbDrillTick(dt);   // (a QB Career's drill: the catch and run are the computer's)
  else if (pcrRbDrill()) pcrRbDrillTick(dt);   // (a Career back's drill: the LOOSE BALL meter)
  else if (ai) { ai = null; heldClear('ai'); }
  if (state === 'pre') qb.scrT = 0;   // (scrambling time this play, for qbTire)
  else if ((state === 'pocket' || (state === 'run' && runner === qb)) && Math.hypot(qb.vx, qb.vy) > QB_TIRE.speed * YD) qb.scrT = (qb.scrT || 0) + dt;
  updatePylons(dt);
  if (downPend) downTick();   // a tackled runner still going down: the play ends when his body hits the turf
  // the game clock runs in real time while the ball is live (not on tries), then 3 more seconds after
  // in-bounds plays (incompletions, out of bounds, turnovers and scores take none)
  if (game.untimed === 1 && (LIVE_STATES.has(state) || (state === 'kick' && kick && kick.phase === 'snap'))) game.untimed = 2;   // (the untimed down is under way: its whistle ends the period)
  if (LIVE_STATES.has(state) && patMode === null && !game.over && !game.pendingQuarter && !(kick && kick.kp && kick.kp.flag)) game.secs = Math.max(0, game.secs - dt);   // (a kick rusher offside is a dead ball: no time runs while the flag is shown)
  if (state === 'done' && game.runoff > 0) {
    const s = Math.min(dt * (game.fastRunoff ? game.fastRate : 1), game.runoff);
    game.runoff -= s;
    game.lastRunoff += s;
    game.secs = Math.max(0, game.secs - s);
    checkQuarterEnd();
  }
  if (game.fastRunoff && !(state === 'done' && game.runoff > 0)) {
    // the runoff spun down after a click: on to the next play (unless the quarter just ended: show that first)
    game.fastRunoff = false;
    if (!game.over && !game.pendingQuarter) proceed();
  }
  { const A = allPlayers(); for (let i = 0; i < A.length; i++) { const q = A[i]; if (q.rlk && q.rlt < q.rld) q.rlt += dt;   // (move looks' clocks)
      if (q.falterUntil > clock && !(q.stumU >= clock)) stumNote(q); else if (q.falterUntil > (q.stumU || 0)) q.stumU = q.falterUntil;   // (a new stumble's look, picked once)
      if (q.swimLeft > 0) q.swimLeft = Math.max(0, q.swimLeft - dt); if (q.spinFx > 0) q.spinFx = Math.max(0, q.spinFx - dt); if (q.bullFx > 0) q.bullFx = Math.max(0, q.bullFx - dt); } }   // (the swim's arm-over, the spin's squash, the bull's wiggle for EVERY man: a punt's rushers are recs / ols / qb, and those were never ticked down (stuck in the look, no arm pump))
  if (fgExit.length && state !== 'kick' && state !== 'pre' && state !== 'punt') { slSubFlush(); fgExit = []; }   // (anyone still walking off finishes as a sideline person: slSubFlush)   // (the swapped-out players' stand-ins only exist during a unit change: never left standing as duplicates once the next play is under way)
  if (state !== 'pre' && state !== 'done') recordSnap();
  // a simmed game ticks itself along
  // (fast while simming ahead)
  if (state === 'sim' && sim && (simGame || sim.quick || pcrSimGo()) && !halfHold && (sim.timer -= dt) <= 0) { simAdvance(); if (sim) sim.timer = simFast || pcrSimGo() ? SIM_FAST : sim.quick ? SIM_QUICK : SIM_AUTO; }   // (pcrSimGo: a Career's CONTINUE)
  if (ut) ut = perfMark('u.misc', ut);
  if (state === 'run') lineCheck();   // (a passer running: past the line = no throw)

  if (state === 'drop' || state === 'pocket') {
    updateQB(dt);
    if (state === 'drop' || state === 'pocket') {
      if (ut) ut = perfMark('u.off', ut);
      updateLine(dt);
      if (ut) ut = perfMark('u.line', ut);
      for (const r of catchers()) if (r !== runner) updateReceiver(r, dt);
      spaceReceivers(dt);
      if (ut) ut = perfMark('u.off', ut);
      for (const d of back7) if (!d.blitz) zoneDefend(d, dt);   // blitzers rush with the line
      if (ut) ut = perfMark('u.def.zone', ut);   // (u.def split by what ran, so a spike names it)
    } else if (state === 'run' && runner === qb) {
      // he just crossed the line this frame: everyone switches to the run right now (skipping a frame froze the line and the
      // blitzers for a beat and cost them their speed)
      updateLine(dt);
      { const L = updList(recs, rbL(), null); for (let i = 0; i < L.length; i++) { const p = L[i]; if (p !== runner && state === 'run') updateBlocker(p, dt, WR_BLOCK_SPEED); } }
      for (const d of back7) if (state === 'run') pursue(d, runner, dt);
    } else if (state === 'run') {
      for (const r of catchers()) if (r !== runner) updateReceiver(r, dt);
      for (const d of back7) if (!d.blitz) zoneDefend(d, dt);
    }
  } else if (state === 'run') {
    // (set up as a passer he moves like a QB in the pocket)
    // (and while the ball's being dragged back, or once he's set, he gathers and stands unless WASD moves him)
    const moveKeys = keys.KeyW || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight;
    const holding = runner === passer && (passerMode || aim) && !moveKeys;
    const top = holding ? 0.01 * YD : passerMode && runner === passer ? (runner === qb ? QB_RUN * qbTire(true) : QB_SPEED) : runner === qb ? QB_RUN * qbTire() : runner === rb ? RB_RUN : runner.topBase || WR_TOP;
    if (ut) ut = perfMark('u.misc', ut);
    updateCarrier(runner, top, dt);
    if (ut) ut = perfMark('u.off', ut);
    if (state === 'run') updateLine(dt);
    if (ut) ut = perfMark('u.line', ut);
    // a screen catcher can throw it on until he crosses the line (or goes down)
    if (passer && (runner !== passer || passer.x >= los || passer.action === 'down')) { passer = null; passerMode = false; aim = null; }
    // whoever has the ball (QB, RB, or a receiver after the catch), everyone else blocks for him
    // (they block by default; as soon as the screen catcher draws the ball back to set up, they go back into their routes)
    const settingUp = screenPasserView();
    if (ut) ut = perfMark('u.misc', ut);
    const RL = updList(recs, rbL(), null);
    for (let i = 0; i < RL.length; i++) { const p = RL[i];
      if (p === runner || state !== 'run') continue;
      if (kickoffPlay) kickoffBlock(p, dt, WR_BLOCK_SPEED);
      // (a QB scramble, a run or a caught ball: they block for him; only a screen catcher setting up to throw sends them back to routes)
      else if (settingUp && p.route && p.path && p.path.length && !p.teBlock && !p.isPasser) updateReceiver(p, dt);
      else updateBlocker(p, dt, WR_BLOCK_SPEED);
    }
    if (ut) ut = perfMark('u.off', ut);
    // the defense triggers on the screen; the few who stayed home keep playing their zones while he's set to throw
    for (const d of back7) if (state === 'run') { if (settingUp && d.screenStay) zoneDefend(d, dt); else pursue(d, runner, dt); }
    if (ut) ut = perfMark('u.def.pursue', ut);
    if (kickoffPlay && state === 'run' && runner !== qb) kickoffBlock(qb, dt, WR_BLOCK_SPEED);
    else if (runner !== qb) { const qpx = qb.x, qpy = qb.y; if (pcrQbSteer(qb, dt)) { clampField(qb); setVelocity(qb, qpx, qpy, dt); qb.moving = true; } else if (isRunPlay && !kickoffPlay && !qb.action && !(tut && (tutStep() || {}).still) && clock < RUN_DROP.time && !ball.pitch && !meshOn()) runDrop(dt); else if (ball.pitch && isRunPlay && !qb.action) { qb.pvx = qb.pvy = 0; setVelocity(qb, qb.x, qb.y, dt); qb.face = pitchFace(); exchLook(runner !== qb ? runner : null, dt, !!runner && revBack(runner) && !(ball.pitch.out || clock >= ball.pitch.at - PITCH.wind)); }   /* (the toss: turned to the back, his back showing on a reverse pivot until it goes; meshOn: a handoff's footwork starts at the snap, meshQB) */ else if (passCaught() && !qb.action) updateBlocker(qb, dt, QB_SPEED); else if (!meshQB(dt) && !rbpQB(dt)) idleQB(qb, dt); }   // (a caught pass: the QB goes downfield to block too)
  } else if (state === 'flight') {
    scr2Tick();   // (the screen line lets go while the ball is in the air, not at the catch)
    { const L = updQOT(); for (let i = 0; i < L.length; i++) { const p = L[i]; if (scr2Man(p) && !p.action) scr2Slip(p, dt); else if (p.action || p.coast || p.hitBy) idleQB(p, dt); else afterThrow(p, dt, p === qb ? QB_SPEED : OL_RUN); } }   // (no freezing once it's thrown: they keep working / follow the ball like they do once it's caught)
    if (ut) ut = perfMark('u.off', ut);
    for (const d of dl) d.dropZone ? defendBall(d, dt) : lineToBall(d, dt);
    if (ut) ut = perfMark('u.def.dl', ut);
    if (!rb.out && !catchers().includes(rb)) idleQB(rb, dt);
    for (const r of catchers()) updateReceiver(r, dt);
    if (ut) ut = perfMark('u.off', ut);
    // (no route spacing once it's thrown: everyone who can get to it goes for it)
    for (const d of back7) defendBall(d, dt);
    if (ut) ut = perfMark('u.def.ball', ut);
    updateFlight(dt);
    if (ut) ut = perfMark('u.ball', ut);
  } else if (state === 'loose') {
    { const L = updQOT(); for (let i = 0; i < L.length; i++) { const p = L[i]; if (p.action || p.coast || p.hitBy) idleQB(p, dt); else afterThrow(p, dt, p === qb ? QB_SPEED : OL_RUN); } }
    for (const d of dl) lineToBall(d, dt);
    if (!rb.out && !catchers().includes(rb)) idleQB(rb, dt);
    for (const r of catchers()) updateReceiver(r, dt);
    for (const d of back7) chaseLoose(d, dt);
  } else if (state === 'fumble') {
    updateFumble(dt);
  } else if (state === 'picked') {
    // the return: he heads for the other end zone; the offense turns into tacklers
    const picker = [...back7, ...dl].find(d => d.hasBall);
    // his teammates turn into blockers for him (who's on whom is re-claimed every frame)
    for (const p of [qb, rb, ...ols, ...recs]) p.pickBlocker = null;
    for (const p of allPlayers()) if (p.team === 'def' && p !== picker) returnBlock(p, picker, dt);
    updateReturner(picker, dt);
    for (const p of [qb, ...rbL(), ...ols, ...recs]) if (state === 'picked') chaseReturner(p, picker, dt);
  } else if (state === 'kickoff') {
    updateKickoff(dt);
  } else if (state === 'punt') {
    updatePunt(dt);
  } else if (state === 'kick') {
    if ((SIDE.ctl.off === 'cpu' || (simSTOn() && !kick.kickoff)) && !kick.punt) aiKick();   // (SIM SPECIAL TEAMS: your own field goal / extra point works its own meters too)
    updateKick(dt);
  } else if (state === 'done') {
    for (const p of allPlayers()) { const px = p.x, py = p.y; settle(p, dt); deadGive(p, px, py, dt); }
    if (ut) ut = perfMark('u.settle', ut);
    celebTick(dt);   // (celebrations: looks only, see 07-drawing)
    if (ut) ut = perfMark('u.celeb', ut);
  } else {
    for (const p of allPlayers()) idle(p, dt);
  }

  if (state === 'pre') {
    if (ut) ut = perfMark('u.play', ut);
    stepFormation(dt);
    if (ut) ut = perfMark('u.pre.jog', ut);   // (the formation jog)
    blitzWalk(dt);   // (disguised blitzers creep up late: the read)
    qbCallTick(dt);   // (the QB calls the blitz before the snap)
    protPre(dt);   // (the line reads the front, the center points)
    if (!fmBusy()) {
      if (runQ) { const q = runQ; runQ = 0; if (performance.now() - q < RUN_QUEUE * 1000 && !fourthPending && !paused && patMode !== 'choose' && !(rec && rec.replaying)) handoff(); }   // (the hand-off clicked during the jog: everyone is set now)
    }
  }
  if (ut) ut = perfMark('u.play', ut);   // (whatever the state branch did that no mark above took)
  separatePlayers(dt);
  if (ut) ut = perfMark('u.sep', ut);
  faceOffPairs();
  sideLock();
  for (const p of allPlayers()) postBump(p);   // (the goal posts' pads are solid for everyone, however he was moved this frame)
  if (ut) ut = perfMark('u.sep', ut);
  if (SL.on) slCollide(dt);   // (sideline people are solid too: after celebrations / coasts have moved everyone; slides out, never back in bounds)
  if (ut) ut = perfMark('u.slc', ut);
  updateBall(dt);
  if (state !== 'flight') ball.nose = null;  // the spiral look is only for a pass in the air
  if (state === 'loose') updateLoose(dt);
  if (ut) ut = perfMark('u.ball', ut);

  const holder = allPlayers().find(p => p.hasBall) ||
    (!ball.inAir && !ball.loose && !ball.pitch && !ball.bob && (state !== 'done' || runner === qb || (sackPlay && qb.action === 'down')) ? qb : null);   // (nobody has it: the QB, before the snap / in the pocket / a handoff's wait / a scramble / sacked, tucked. Never during a bobble: bobPlace has it over the receiver's gloves)
  ball.tucked = false;
  ball.snapNose = null;
  const snapOn = snapBall();   // (the snap: in the center's hand, then on its way back; also during a pitch play's wait, when nobody is the holder yet)
  if (wxSnapWas && !snapOn && shotgun && (state === 'drop' || state === 'pocket')) wxBobbleNote(qb, true);   // (thunderstorm: a wet shotgun snap now and then)
  wxSnapWas = snapOn;
  exchPose();   // (handoff / pitch / play-action looks for this frame)
  if (holder && state !== 'kick' && state !== 'kickoff' && state !== 'punt') {
    const a = holder.action;
    ball.rot = 0;
    const cp = holder.catchPull;
    if (cp) {   // lunging the last bit to the ball he just caught
      const e = smooth01(Math.min(1, Math.max(0, (clock - cp.t) / CATCH_PULL.dur))), st = e - cp.e;
      cp.e = e; holder.x += cp.dx * st; holder.y += cp.dy * st; clampField(holder);
      if (e >= 1 || clock < cp.t) holder.catchPull = null;
    }
    // a runner tucks it away: drawn tight to his body, mostly hidden by his arm
    // going down in a tackle he keeps it tucked too (looks only; the ball still counts as his)
    const goingDown = a === 'down' && holder.act && holder.act.fall;
    // (a juke or spin keeps it tucked: the ball stays in his arm through the move)
    const moving = a === 'juke' || a === 'spin' || a === 'hurdle' || (a === 'kneel' && !holder.holding);   // (a touchback kneel keeps it tucked too)
    const ht = holder.headTop, he = ht ? clock - ht.t : 9;
    // the snap: the ball sits in the center's hands until the snap, then flies back to the QB (a short flip under center, a hop in the gun)
    // (snapBall: one hand on it, lifted back with a quarter turn under center, a low spiral in the gun / pistol; SNAP_LOOK)
    if (holder === qb && snapOn) {
    } else if (holder === qb && exchHold()) {   // (a handoff on its way: held out to the back in both hands)
    } else if (holder.hasBall && kickHands(holder)) {   // (a kick just fielded: in the basket, then down to the tuck, where his hands are)
      const H = kickHands(holder); holder.cradle = false; bodyBall(holder, H.f, H.y);
    } else if (holder.hasBall && !a && clock < (holder.wrapUntil || 0)) {
      // just handed off: both arms over it at his belly for two steps; the ball comes across from the QB's hands first (catchFrom, below), then it's under his arms
      if (!holder.catchFrom) ball.tucked = true;
      tuckAt(holder);   // (from the QB's hands to the tuck: catchFrom's glide below)
    } else if (holder.ripFrom && holder.ripFrom.pid === runPid && holder.hasBall && clock - holder.ripFrom.t < MOSS_RIP.hold + MOSS_RIP.dur && clock >= holder.ripFrom.t && (!a || a === 'jump')) {
      // Moss rip-away: in the DB's hands (a tug of war), then yanked out and into the receiver's chest
      const rf = holder.ripFrom, d = rf.d, e = clock - rf.t;
      const sx = d.x + figX(d, 9 * S) * (d.face || 1), sz = (d.z || 0) + figZ(d, 22 * S), ex = holder.x + figX(holder, 12 * S) * holder.face, ez = holder.z + figZ(holder, 9 * S);
      if (e < MOSS_RIP.hold) { ball.x = sx + Math.sin(e * 70) * 1.5 * S; ball.y = d.y; ball.z = sz; }
      else {
        const k = smooth01((e - MOSS_RIP.hold) / MOSS_RIP.dur);
        ball.x = sx + (ex - sx) * k; ball.y = d.y + (holder.y - d.y) * k; ball.z = sz + (ez - sz) * k + Math.sin(Math.PI * k) * 3 * S;
        if (!rf.reeled) { rf.reeled = true; if (!d.action || d.action === 'jump') startReel(d, 'stiffShove', holder, 1, 0, true); }   // (he's left grabbing air)
      }
    } else if (ht && holder.hasBall && he < HEAD_TOP.dur + HEAD_TOP.hold && (!a || a === 'jump')) {
      // head top: caught up over the defender's helmet, then pulled down and in to his chest
      const k = smooth01(Math.min(1, Math.max(0, he - HEAD_TOP.hold) / HEAD_TOP.dur));
      const sx = holder.x + ht.ox, sy = holder.y + ht.oy, sz = holder.z + figZ(holder, HEAD_TOP.high);
      const ex = holder.x + figX(holder, 12 * S) * holder.face, ez = holder.z + figZ(holder, 9 * S);
      ball.x = sx + (ex - sx) * k; ball.y = sy + (holder.y - sy) * k; ball.z = sz + (ez - sz) * k + Math.sin(Math.PI * k) * 4 * S;
    } else if (holder.hasBall && holder.catchFx && holder.catchFx.style === 'helmetPin' && clock >= holder.catchFx.t && clock - holder.catchFx.t < HELMET_PIN.hold && (!a || a === 'jump')) {
      // helmet catch: pinned against his helmet with one hand
      ball.tucked = false; ball.x = holder.x + figX(holder, HELMET_PIN.x) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, HELMET_PIN.z);
    } else if (holder.hasBall && holder.catchFx && JUGGLE_BY[holder.catchFx.style] && clock >= holder.catchFx.t && clock - holder.catchFx.t < JUGGLE_BY[holder.catchFx.style].dur && (!a || a === 'jump' || a === 'swat')) {
      // a juggled pick (looks only): bobbled twice over his head, then pulled down into his hands; the catch bobble (BOBBLE) on the same path
      const J = JUGGLE_BY[holder.catchFx.style], e = clock - holder.catchFx.t, b = Math.abs(Math.sin(e * Math.PI / J.bob)), dn = smooth01((e - J.down) / (J.dur - J.down));
      ball.tucked = false; ball.x = holder.x + figX(holder, (J.x0 + J.xd * dn + (J.ax ? J.ax * Math.sin(Math.PI * dn) : 0)) * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, (J.z0 + J.h * b * (1 - dn) + J.zd * dn) * S); ball.rot = e * 9;
    } else if (holder.hasBall && holder.ctPid === runPid && (!a || a === 'toedrag' || (a === 'toetap' && !(holder.act && holder.act.flat))) && (a || catchTuckK(holder) < 1)) {
      // just caught, on his feet or in his footwork: out in front in both hands, pulled to the chest and tucked on the one catch clock (catchTuckK)
      const k = catchTuckK(holder);
      if (k >= 1) { ball.tucked = true; holder.cradle = false; tuckAt(holder); }
      else { ball.x = holder.x + figX(holder, (12 - 8 * k) * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, (9 - 2 * k) * S); }
    } else if (holder.guard && holder.hasBall && !a) {
      // protecting it (G): tucked away inside both arms, tight against his chest (drawn under the arms, not out front)
      ball.tucked = true;
      tuckAt(holder);
    } else if (a === 'slide' && holder.hasBall) {
      // sliding: pulled in tight to his chest with both arms, rising from the carry into the lean back
      const k = smooth01(holder.act.t / (holder.act.dur * DIVE_EASE));
      ball.x = holder.x + figX(holder, 3 * (1 - k) * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, (7 - 3 * k) * S);
    } else if ((a === 'slide' && holder === qb) || (holder.guard && holder.hasBall && !a)) {
      // the QB sliding / a carrier protecting it (G) wraps both arms around it: the ball sits at his chest between the hands
      ball.tucked = false;
      ball.x = holder.x + figX(holder, 4 * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, (a ? 5 : 7) * S);
    } else if (a === 'toetap' && holder.hasBall && holder.act && holder.act.flat) {
      // the laid-out toe tap (TOE_FINE.flat): the ball stays out in his reaching hand, which swings forward and down with his body as it tips about his toes
      // (the same hand spot drawPlayer draws the arm to: toeHandW; brought in to his chest only after the second foot is down)
      if (holder.catchFrom && !holder.act.h0) { toeHandFrom(holder, holder.catchFrom); holder.catchFrom = null; }   // (the hand itself carries the ball from the catch spot: no second glide)
      const h = toeHandW(holder); ball.x = h.x; ball.y = holder.y; ball.z = Math.max(0, h.z);
    } else if (holder.hasBall && ((holder.oneHanded && (a === 'jump' || a === 'dive')) || (a === 'dive' && (holder.diveCaught || holder.jumpCaught || (holder.act && holder.act.pt != null))) || (a === 'jump' && holder.jumpCaught))) {
      // a catch / pick in the air (or a leap that came down off his feet, or a dive that has landed): the ball comes in from full reach to the chest
      const k = a === 'dive' && !holder.diveCaught && !holder.oneHanded ? 1 : catchTuckK(holder);   // (landed with it / came down off his feet: already in his arms, never out at the fingertips)
      if (k >= 1) {   // pulled all the way in: tucked under the arm (drawn with the arm over it)
        ball.tucked = true; holder.cradle = false;
        tuckAt(holder);
      } else if (a === 'dive') {   // laid out: the ball starts at the outstretched fingertips (as on a two-handed dive) and is drawn in along the dive, not up by a standing player's head
        const h = diveHands(holder, figReach(holder, (22 - 17 * k) * S));
        ball.x = h.x; ball.y = h.y; ball.z = holder.z + figX(holder, (2 + 3 * k) * S);
      } else {   // (the game's spot, which the tackle spot reads: it is drawn in his hands by dpBringIn)
        ball.x = holder.x + figX(holder, (10 - 6 * k) * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, (18 - 11 * k) * S);
      }
    } else if (holder.reachGoal && goingDown) {
      // going down stretching the ball out ahead of him toward the goal line
      const k = smooth01(Math.min(1, holder.act.t / 0.2));
      ball.x = holder.x + figX(holder, (4 + 12 * k) * S); ball.y = holder.y; ball.z = holder.z + figZ(holder, (9 + 5 * k) * S);
    } else if (holder.hasBall && (!a || a === 'getup' || goingDown || moving) && (holder !== qb || (lineOver && runner === qb)) || (holder === qb && runner === qb && (!a || moving || goingDown)) || (holder === qb && holder.hasBall && (a === 'spin' || a === 'juke')) || (holder === qb && sackPlay && a === 'down')) {   // (a sacked QB pulls it in and tucks it as he goes down)
      ball.tucked = true;
      holder.cradle = false;   // (tucked away: never the two-hand chest hold drawn over a hidden ball)
      tuckAt(holder);
    } else if (a === 'dive' || a === 'down' || a === 'slide') {
      // laid out: the ball sits out at his fingertips on a dive
      // (on a dive: where his hands are DRAWN - a dive up / down the screen is laid flat toward his facing - so the ball is in them, not floating beside him)
      // (a diving catch: once it's in his hands he pulls it in to his chest during the dive (DIVE_TUCK), and keeps it there on the turf)
      const tk = holder.hasBall && holder.diveCaught ? catchTuckK(holder) : 0;
      if (a === 'dive') { const h = diveHands(holder, figReach(holder, (28 - DIVE_TUCK.in * tk) * S)); ball.x = h.x; ball.y = h.y; ball.z = holder.z + figX(holder, (2 + 2 * tk) * S); }
      else { const ang = a === 'slide' ? 0 : holder.act.angle, reach = figReach(holder, (14 - (holder.hasBall && holder.diveCaught ? 9 * tk : 0)) * S);
        ball.x = holder.x + Math.cos(ang) * reach; ball.y = holder.y + Math.sin(ang) * reach; ball.z = holder.z; }
    } else if (a === 'throw' && holder.act && holder.act.D) {
      // the delivery: the ball rides the throwing hand from his chest, past his ear and over the top (throwPathAt)
      const H = throwPathAt(holder, Math.min(1, holder.act.t / (holder.act.dur || 1)));
      ball.x = H.x; ball.y = H.y; ball.z = H.z;
    } else if (holder === qb && qbStiffing()) {   // (the pocket stiff arm: held out and back, where it's drawn: QB_STIFF)
      const Q = QB_STIFF, s = (holder.stiffSide < 0 ? 1 : -1) * Q.s;   // (s: toward the camera side of him +; the ball in the arm away from the rusher)
      ball.x = holder.x + figX(holder, (Q.f + ANAT.view.skewArm * s) * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, -(Q.y + ANAT.view.elev * s) * S);
    } else if (holder.cradle && !a) {   // (aiming is the set: both hands on it at the chest)
      // about to throw: at the chest in both hands. The QB (and a passer set to throw) holds it at QB_HOLD, where the delivery starts from (bodyWorld)
      if (holder === qb || holder.ready) { const H = bodyWorld(holder, QB_HOLD.f, QB_HOLD.y, 0, holder.face, 0); ball.x = H.x; ball.y = H.y; ball.z = H.z; }
      else { ball.x = holder.x + figX(holder, 4 * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, 7 * S); }
    } else if (a === 'toedrag') {
      ball.x = holder.x + figX(holder, 16 * S) * holder.face; ball.y = holder.y; ball.z = figZ(holder, 9 * S);
    } else {
      // no hold of its own: up in his hands on a leap, else in the tuck (where the drawing paints a ball no look places)
      const armsUp = a === 'jump' || a === 'swat' || (a === 'toetap' && holder.act && holder.act.was === 'jump');   // (the toe tap's footwork never raises the arms: only a leap's do)
      if (armsUp) { ball.x = holder.x + figX(holder, 6 * S) * holder.face; ball.y = holder.y; ball.z = holder.z + figZ(holder, 24 * S); }
      else tuckAt(holder);
    }
    // a catch or a pick: the ball travels the last bit into his hands (it never jumps from where it was in the air to his chest)
    const cf = holder.catchFrom;
    if (cf) {
      const k = (clock - cf.t) / (cf.d || CATCH_GLIDE);
      if (k >= 1 || clock < cf.t) holder.catchFrom = null;
      else { const e = k * k * (3 - 2 * k), o = catchFromAt(holder, cf); ball.x = o.x + (ball.x - o.x) * e; ball.y = o.y + (ball.y - o.y) * e; ball.z = o.z + (ball.z - o.z) * e; }
    }
  }

  if (runner && state === 'run') {
    ballFar = Math.max(ballFar, ballX(runner));
    // forward progress: held up by a defender with no gain for FORWARD_PROGRESS.time s, the whistle blows and he's spotted there
    let fp = runner.fpT;
    if (!fp || clock < fp.last || clock - fp.last > 0.3) fp = runner.fpT = { t: 0, at: ballFar };   // (fresh each carry)
    fp.last = clock;
    const grab = [...back7, ...dl].find(o => o.action !== 'down' && !(o.action && clock < (o.recoverUntil || 0)) && !(o.action === 'dive' && o.resolved) && dist(o, runner) <= FORWARD_PROGRESS.grip * YD);   // (a man sprawled on the turf after a miss can't hold him up)
    if (grab && ballFar - fp.at < FORWARD_PROGRESS.gain * YL) fp.t += dt; else { fp.t = 0; fp.at = ballFar; }
    if (fp.t >= FORWARD_PROGRESS.time && !runner.action && state === 'run' && !crossedGoal(runner)) { popup(runner, 'FORWARD PROGRESS', '#ffffff'); fp.t = 0; return tackleCarrier(runner, grab); }
    if (crossedGoal(runner)) touchdown();
    else if (!pendDown(runner) && (!feetInBounds(runner) || (runner.hasBall !== false && !ballInBounds(runner)))) {   // (a foot or the ball on the paint: out, spotted where it touched; a tackled man going down is ruled by downTick)
      popup(runner, 'OUT OF BOUNDS', '#ffffff');
      if (Math.min(runner.x, ballX(runner)) < 0) endPlay('Out of bounds in his own end zone', Math.min(0, runner.x, markX(runner)));   // (a safety: stepping out anywhere along the end zone's stretch of the line; a kickoff caught in the end zone is a touchback)
      else endPlay(`Out of bounds, ${yardsFrom(markX(runner))} yds`, markX(runner));
    }
  }
  // the QB still behind the line with the ball (dropping back, in the pocket, rolling out): the sideline counts for him too
  if ((state === 'drop' || state === 'pocket') && holder === qb && !snapOn && !pendDown(qb) && (!feetInBounds(qb) || !ballInBounds(qb))) {
    aim = null;
    popup(qb, 'OUT OF BOUNDS', '#ffffff');
    if (Math.min(qb.x, ballX(qb)) < 0) endPlay('Out of bounds in his own end zone', Math.min(0, qb.x, markX(qb)));
    else endPlay(`Out of bounds, ${yardsFrom(markX(qb))} yds`, markX(qb));
  }

  // stride rate follows how fast he's actually moving (a sprint cycles quicker than a jog)
  // (and the stride gets longer with speed: p.stride 0..1 scales the leg swing, so the feet keep up with the ground)
  // (the ball carrier's legs always follow his speed: running, juking or spinning at any pace, never frozen under him)
  if (runner && (state === 'run' || state === 'done') && (!runner.action || runner.action === 'juke' || runner.action === 'spin') && !runner.awaiting &&
      Math.hypot(runner.vx, runner.vy) > 0.8 * YD) runner.moving = true;
  // (the feet always follow the ground speed: the cycle rate and the leg swing both scale with how fast he's really moving, no floor
  // or pace override, so a slowed carrier shuffles and a stopped one stands; the swing is smoothed so it never pops between frames)
  // (the legs follow how far he has really covered: measured from where he stood last frame, never from a velocity some route or move code left behind, so a
  //  receiver sprinting down the field cycles as fast as his ground speed says; a light smoothing only takes the frame-to-frame jitter out)
  // forward progress: the furthest the ball got in the carrier's hands before the tackle; if he backs up on his own the mark follows him
  if (runner && runner.hasBall && state === 'run' && !runner.action) {
    const bx = ballX(runner);
    if (runner.fwdRun !== runStart || clock - (runner.fwdAt ?? -9) > 0.25 || bx > runner.fwdX || runner.vx < -2 * YD) runner.fwdX = bx;
    runner.fwdRun = runStart; runner.fwdAt = clock;
  }
  if (dt > 0) for (const p of allPlayers()) {
    p.lkB = lookBackK(p);
    const g = p.sx == null ? 0 : Math.hypot(p.x - p.sx, p.y - p.sy) / dt;
    p.sx = p.x; p.sy = p.y;
    p.gs = p.gs == null || g > STRIDE.teleport ? (g > STRIDE.teleport ? 0 : g) : p.gs + (g - p.gs) * Math.min(1, dt * STRIDE.gsmooth);
    if (!p.moving && p.gs > STRIDE.start * YD && !p.action && !p.engaged && !p.kickSwing && !p.hasBall) p.moving = true;
    if (p.engaged && !p.action && !p.hasBall && LIVE_STATES.has(state)) p.moving = true;   // (blocking / being blocked: the feet churn)   // (covering ground: he is running, whatever flag the movement code forgot)
  }
  // the defender you drive, once the play is dead (and before the snap): his legs only cycle while he really covers ground, whatever flags,
  // held keys, leftover velocity or half-finished move say (no running in place after the whistle)
  // (and while you steer him in a live play, a DB / backer is never in the locked-up hand-fight pose: flipping between that pose and his run
  // every frame, e.g. moving right at the snap next to a receiver, was the rocking back and forth)
  if (ud && (SIDE.ctl.off === 'cpu' || (SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu')) && LIVE_STATES.has(state) && !dl.includes(ud) && !ud.blitz && defDir()) { ud.engaged = false; ud.sideTo = null; }
  if (ud && (SIDE.ctl.off === 'cpu' || (SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu')) && !LIVE_STATES.has(state) && !ud.celWalk) {   // (walking out to open space to celebrate: his legs run)
    const still = (ud.gs || 0) < (state === 'pre' ? 0.6 : 1.2) * YD && !['dive', 'jump', 'down', 'getup', 'spin', 'hurdle'].includes(ud.action);
    // (pre-snap with a key held: he keeps his speed, so he can really move)
    if (still && !(state === 'pre' && defDir()) && !(state === 'done' && ud.hasBall)) {   // (your returner with the ball: he coasts and eases up like any carrier, settle)
      ud.moving = false; ud.stride = null; ud.svx = ud.svy = 0; if (state !== 'pre') { ud.vx = ud.vy = 0; if (ud.action && !ud.act) ud.action = null; } }
  }
  for (const p of allPlayers()) if (p.moving) {
    const v = p.gs || 0;   // (his ground speed, measured: a stale velocity left behind when nobody moves him any more (the whistle, a held pose) must never keep his legs going)
    // locked up on paper but covering real ground: he's running free, so the legs run (no rocking in the hand-fight pose) and the arms pump
    // (...unless the lock is real this frame: a run block is driven, so the pair covers ground together. Wiping the flag here made every run blocker who was
    //  moving his man look like a man jogging beside him: no hands on, no drive)
    if (p.engaged && v > STRIDE.freeRun * YD && !p.stiffBy && !p.action && !lockReal(p)) p.engaged = false;
    const churn = !!p.stiffBy;   // held off by a stiff arm: feet still driving, churning to get to the ball carrier
    if (p.engaged && !churn && !p.action && v < 0.8 * YD) {   // (locked up and going nowhere: the hands stay on, the feet keep chopping in place)
      if (clock < LOCK_FEET.settle) { p.stride = null; continue; }   // (right off the snap: set feet, no running in place)
      p.run += dt * LOCK_FEET.rate; p.stride = p.stride == null ? LOCK_FEET.amp : p.stride + (LOCK_FEET.amp - p.stride) * Math.min(1, dt * STRIDE.smooth);
      continue;
    }
    if (state === 'done' && !p.action && v < CELEB_SPREAD.stopAt * YD) { p.moving = false; p.vx = p.vy = 0; p.engaged = false; p.stride = null; continue; }   // (the play is over: nobody keeps running in place; the same stop line as settle's drift walk, so the two never disagree)
    if (!churn && !p.engaged && !p.action && v < (p === ud && SIDE.ctl.def !== 'cpu' ? UD_STAND : p.stride == null ? STRIDE.go : STRIDE.stop) * YD) { p.moving = false; p.stride = null; continue; }   // (flagged moving but going nowhere: he stands, no frozen half-stride rocking in place. Standing (no stride): he starts again only past go)
    p.run += dt * (churn ? 22 : p.engaged ? 6 : Math.min(STRIDE.max, STRIDE.rate * v / YD));
    const amp = churn ? 0.9 : p.engaged ? 0.6 : Math.max(STRIDE.ampMin, Math.min(1, v / STRIDE.full));
    p.stride = p.stride == null ? amp : p.stride + (amp - p.stride) * Math.min(1, dt * STRIDE.smooth);
  }

  // a free rusher closing on the QB shakes the screen: get rid of it
  let threat = 0;
  if (state === 'drop' || state === 'pocket') {
    for (const r of [...dl, ...back7.filter(d => d.blitz)]) {
      if (r.engaged || r.action) continue;
      threat = Math.max(threat, 1 - dist(r, qb) / (SHAKE_RANGE * YD));   // (the shake starts earlier: a rusher this far off already shakes the screen)
    }
  }
  shakeKick *= Math.exp(-6 * dt);
  shake = Math.max(Math.max(0, threat) * 7, shakeKick);
  awrTick();
  for (const im of impacts) im.t += dt;
  impacts = impacts.filter(im => im.t < 0.45);
  for (const p of popups) p.t += dt;
  popups = popups.filter(p => p.t < POPUP_LIFE);
  if (yardsTag && (yardsTag.t += dt) > YARDS_TAG_LIFE) yardsTag = null;
  if (tut) tutFrame();
  if (ut) ut = perfMark('u.rest', ut);
  { const pt = SETTINGS.perfHud ? PERF_NOW() : 0; camBackPre(); updateCamera(dt); camBackPost(dt); if (pt) perfMark('cam', pt); }   // (FRAME TIMES: the camera's own cost)
  recordFrame(dt);
}

const GOAL_ZOOM = 1.3;   // extra camera zoom near the goal line, in the end zone and on two-point tries
// ball-carrier camera: defenders within carrierRange stay in frame; never zooms out past carrierMin (koMin on kickoffs)
const CAM = { touch: 0.55,   // phone / tablet: camera pan and zoom speed x this (slower, smoother)
  preSide: 5, preSideB: 0.8,   // pre-snap (scrimmage only): yards past the top / bottom sideline kept in the shot (during the play: 13 / 1.5)
  rollRecs: 3,passMargin: 5 * YD, carrierRange: 9 * YD, carrierMin: 0.62, koRange: 14 * YD, koAhead: 12 * YL, koMin: 0.58,
              koPan: 3, koZoom: 2.5, koSettle: 1.2, puntPunter: 0.9, puntKeep: 30 * YD, puntPan: 6, puntZoom: 5,
              pan: 4, zoomEase: 3,   // default follow speeds (1/s) for the pan / zoom ease
              pocketZoom: 1.06, pocketLead: 4 * YD,   // dropback / pocket: x tighter than the pre-snap fit, yards kept ahead of the QB downfield
              flightZoom: 0.94,   // pass in the air: x zoom (< 1 = out a touch so ball, target and receiver all fit)
              leadT: 0.45, leadMax: 8 * YD, leadEase: 3,   // carrier / QB lead: seconds of velocity looked ahead, its cap, how fast it turns on a cut (1/s)
              runZoom: 1.05,   // a run / receiver run: x zoom in
              hitZoom: 0.06, hitTime: 0.45, sackZoom: 0.1,   // hit / sack: extra zoom-in at the impact (fades over hitTime s)
              smooth: 2, settle: 5,   // the pan / zoom spring: stiffness x the follow speeds above; how fast a held camera's leftover drift dies (1/s)
              deadBall: 1.8, catchUp: 1.5,   // after the whistle: seconds the camera keeps panning onto a dead ball (incompletion) / onto the man holding it; the zoom never changes then
              sprintZoom: 0.97,   // x zoom while the carrier sprints
              looseZoom: 0.92,
              tdZoom: 0.1, tdHold: 2.5, tdEase: 1.5,   // touchdown: extra zoom-in on the scorer, seconds held before pulling back, slow ease (1/s)
              fgEase: 2.5, maxPan: 40 * YD,
              preEase: 1.5, preTime: 0.9, zoomMax: 0.9,
  // the lead (where the shot looks ahead of the carrier) reads his velocity smoothed over leadT s, and holds its point until the lead moves more than leadDead yd
  plan: { leadT: 0.25, leadDead: 1.2 },
              v2: true,   // the camera rework (CAM2 below): subject + safe zone, out-only passing view, tight runs, timed blends
              debug: false,   // dev overlay (camDebugDraw): safe zone, must-fit box, target vs real centre, wanted vs real zoom. No setting / button
              bowlMax: 2.2,
              // screen px kept clear under the top bar / above the bottom (touch: the button band) / at the sides; world px of sprite above / below a man's feet; px inside the stands' rim
              preFit: { top: 26, bot: 16, botTouch: 44, side: 34, head: 56, feet: 22, rim: 40 } };   // the stadium-edge limit never zooms in more than x this past the shot's own zoom (the old 20 x 1.04 steps)   // after a play: the pre-snap pan / zoom ease (1/s) for the first preTime s of 'pre'; zoom speed cap (x zoom per s)   // field goal: steady, slow pan / zoom (1/s)   // loose ball / fumble / pick: x zoom (< 1 = out to show the chase)
// whose shot is it: online each device frames ITS player. The defender you steer pulls the shot only on the defending player's device, a throw drag only
// on the passer's (SIDE.user === SIDE.off); offline (one screen) as before
const camMine = () => !!(SIDE.ctl.def !== 'cpu' && ud && (!ONL.on || SIDE.user !== SIDE.off));
const camAimMine = () => SIDE.ctl.off !== 'cpu' && (!ONL.on || SIDE.user === SIDE.off);
let camPre = { pid: -1 };   // the computer offense's pre-snap shot, set once a play (its audibles / shifts never move the camera)
const camS = { vx: 0, vy: 0, vz: 0, x: null, y: null, z: null, st: null, pre: 99 };   // (st / pre: last state seen, seconds into this 'pre')   // the camera spring's velocity, and where it last put the camera
// one step of a critically damped spring toward `to` (w = stiffness, 1/s); exact for any frame time, speed capped at `cap`
function camSpring(cur, to, v, w, dt, cap) {
  const e = Math.exp(-w * dt), d = cur - to, t = (v + w * d) * dt;
  let nx = to + (d + t) * e, nv = (v - w * t) * e;
  if (Math.abs(nv) > cap) { nv = Math.sign(nv) * cap; nx = cur + nv * dt; }
  return [nx, nv];
}
// a held shot: whatever speed the camera still had dies away instead of stopping dead
function camCoast(dt) {
  if (camS.x !== camX || camS.y !== camY || camS.z !== zoom) { camS.vx = camS.vy = camS.vz = 0; camS.x = camX; camS.y = camY; camS.z = zoom; return; }
  const k = Math.exp(-CAM.settle * dt);
  camX += camS.vx * dt; camY += camS.vy * dt; zoom += camS.vz * dt; camS.vx *= k; camS.vy *= k; camS.vz *= k;
}
let camVX = 0, camVY = 0, camLeadTX = 0, camLeadTY = 0;   // (the smoothed lead: CAM.plan)
let camLeadX = 0, camLeadY = 0;   // eased look-ahead on whoever the camera follows (CAM.lead*)   // koPan / koZoom = how quickly the camera follows a kickoff or punt (1/s; the rest is 4 / 3), koSettle = seconds into the return it stays that slow, puntPunter = seconds the punter stays in the shot, puntKeep = ball distance from the punter
function updateCamera(dt) {
  // the pre-snap zoom eases back to the default once the ball's snapped
  if (!(rec && rec.replaying)) {
    if (state !== 'pre' && state !== 'done') userZoomT = 1;   // (the whistle keeps a zoom picked between plays)
    userZoom = Math.abs(userZoom - userZoomT) < 0.002 ? userZoomT : userZoom + (userZoomT - userZoom) * Math.min(1, dt * ZOOM_EASE);
  }
  if (state === 'sim') { camS.vx = camS.vy = camS.vz = 0; return; }
  const dn = state === 'done', nowMs = performance.now();
  camScan(dn);   // (one pass over allPlayers(): celebration lead, scorer, ball holder, the defender carrying it)
  const celHero = CSC.cel;   // (a celebration: its lead man, with everyone in it, is the shot)
  const scorer = celHero || CSC.scorer;   // (only the man the play ended with: a stale coast on anyone else is never followed)   // (the scorer's end-zone coast, { v }: NOT the release drift a QB / blocker keeps after a throw, { vx, vy }; that one sent the touchdown zoom to the QB after a pick or an incompletion)
  // at the whistle the camera stays with the BALL: the man holding it (a pick's returner, a tackled carrier), or the ball itself after an incompletion; never
  // back to `runner` when he no longer has it (still the QB if he scrambled before he threw)
  const held = dn ? CSC.held : null, passDead = dn && ball.incDone === doneAt;
  const rn = !dn ? runner : held || (passDead ? null : runner);
  const pickCam = state === 'picked' || (dn && !!held && held.team === 'def');
  const lostBall = dn && !scorer && passDead && !held && nowMs - doneAt < CAM.deadBall * 1000;   // (an incompletion: the camera stays on the ball while it bounces)
  if (dn && !scorer && !lostBall && !(rn && nowMs - doneAt < CAM.catchUp * 1000)) return camCoast(dt);   // hold the final frame
  // look-ahead: the follow point leads the carrier / QB in his direction of travel, easing round on a cut instead of snapping
  const leadWho = state === 'run' && runner && !kickoffPlay ? runner : (state === 'drop' || state === 'pocket') ? qb : (CAM.v2 && pickCam && !dn && CSC.defHold) || null;   // (v2: a pick / scoop return leads its carrier too)
  let ltx = 0, lty = 0;
  const PL = !(rec && rec.replaying) ? CAM.plan : null;
  if (PL && leadWho) { const k = 1 - Math.exp(-dt / PL.leadT); camVX += (leadWho.vx - camVX) * k; camVY += (leadWho.vy - camVY) * k; }   // (velocity smoothed over leadT)
  if (leadWho) { ltx = (PL ? camVX : leadWho.vx) * CAM.leadT; lty = (PL ? camVY : leadWho.vy) * CAM.leadT; const m = Math.hypot(ltx, lty); if (m > CAM.leadMax) { ltx *= CAM.leadMax / m; lty *= CAM.leadMax / m; } }
  else camVX = camVY = 0;
  if (PL) { if (Math.hypot(ltx - camLeadTX, lty - camLeadTY) > PL.leadDead * YD || !leadWho) { camLeadTX = ltx; camLeadTY = lty; } ltx = camLeadTX; lty = camLeadTY; }   // (small changes ignored)
  const lk = 1 - Math.exp(-dt * CAM.leadEase);
  camLeadX += (ltx - camLeadX) * lk; camLeadY += (lty - camLeadY) * lk;
  const ro = rollingOut();   // (once a frame)
  if (CAM.v2 && cam2Shot(dt, dn, rn, pickCam)) return;   // (v2: the pocket / pass in the air / run / return shots have their own framing; everything else below, through the v2 smoothing)
  let pts, wide = false;
  if (lostBall) pts = [ball];
  else if (state === 'kickoff') pts = [rb, ball, ...(kickoff && kickoff.kicker && dist(ball, kickoff.kicker) < (kickoff.punt ? CAM.puntKeep : 16 * YD) ? [kickoff.kicker] : [])];   // (the kicker stays in the shot until the ball is well on its way)
  else if (kickoffPlay && state === 'run' && runner) {
    // the return: in on the returner, with a little room ahead to read his blockers and the coverage
    const near = allPlayers().filter(p => p !== runner && dist(p, runner) < CAM.koRange && p.x > runner.x - 3 * YD);
    pts = [runner, { x: runner.x + CAM.koAhead, y: runner.y }, ...near];
    wide = false;  }
  else if (state === 'kick' && kick && kick.punt) { pts = [rb, { x: los + 3 * YL, y: MID }, kick.ret]; wide = true; }   // the punter, the line in front of him and the returner downfield, the whole width
  else if (state === 'punt' && puntPlay) { pts = [ball, puntPlay.ret, ...puntPlay.gunners, ...(puntPlay.from && puntPlay.t < CAM.puntPunter ? [puntPlay.from] : [])]; wide = true; }   // (the punter stays in the shot as the ball leaves his foot)   // the ball, the returner and the gunners coming
  else if (state === 'kick' && kick && kick.kickoff) pts = [rb, ball, ...(kick.flight ? [{ x: kick.flight.tx, y: kick.flight.ty }] : [{ x: kick.tee + 14 * YL, y: MID }])];   // (the kicker, the ball and where it is going)
  else if (state === 'kick') pts = [rb, { x: POST_X + 2 * YL, y: MID }];   // from the kicker all the way to the posts
  else if (celHero) pts = allPlayers().filter(p => p.cel && p.cel.id === celHero.cel.id);
  else if (scorer) pts = [scorer, { x: scorer.x + 4 * YD, y: scorer.y }];
  else if (ro) {
    // rolling out: pan with him, keeping the (at least) three receivers nearest him clearly in the shot
    // (the whole field stays in the shot: no zooming in on the QB mid-play)
    const near = catchers().filter(r => r !== qb).sort((a, b) => dist(a, qb) - dist(b, qb)).slice(0, CAM.rollRecs);
    pts = [qb, ...near, { x: qb.x + 4 * YD, y: qb.y }, { x: los + 15 * YD, y: MID }];
    wide = true;
  } else if (state === 'pre' || state === 'drop' || state === 'pocket' || screenPasserView()) {   // (a screen catcher set up to throw gets the QB's view)
    pts = [...allPlayers(), { x: los + 15 * YD, y: MID }];
    if (state === 'drop' || state === 'pocket') pts.push({ x: qb.x + CAM.pocketLead + camLeadX, y: qb.y + camLeadY });
    wide = true;
  } else if (state === 'flight') pts = [ball, { x: ball.tx, y: ball.ty }, tgt];   // rides along with the ball, tightening as it comes down
  else if (state === 'loose') pts = [ball, tgt];
  else if (state === 'fumble') pts = [ball, ...allPlayers().filter(p => dist(p, ball) < 10 * YD)];
  else if (pickCam && ball.scoopReturn) {   // a fumble scooped and run back: follow the carrier like a run (the old target is long gone)
    const c = CSC.defHold || ball;
    pts = [c, { x: c.x - 6 * YD, y: c.y }, ...allPlayers().filter(p => p.team === 'off' && dist(p, c) < CAM.carrierRange)];
  }
  else if (pickCam) {   // an interception return (and its whistle): followed like a ball carrier (him, room ahead, the men near him)
    const c = CSC.defHold || ball;
    pts = [c, { x: c.x - 6 * YD, y: c.y }, ...allPlayers().filter(p => p !== c && dist(p, c) < CAM.carrierRange)];
  }
  else pts = rn ? [rn, { x: rn.x + 6 * YD + camLeadX, y: rn.y + camLeadY }, ...[...back7, ...dl].filter(d => dist(d, rn) < CAM.carrierRange)] : [ball];
  // in close: two-point tries, snaps inside the 12 and anyone carrying it near or into the end zone
  const goalZoom = !kickoffPlay && state !== 'kick' && state !== 'kickoff' &&
    (patMode === 'two' || (los > FIELD - 12 * YL && !scorer) || (rn && rn.x > FIELD - 6 * YL));
  if (goalZoom && !(state === 'pre' || state === 'drop' || state === 'pocket' || state === 'flight')) wide = false;   // (in the red zone the passing view stays wide: every receiver is in the shot)
  if (state === 'kickoff' && kick && kick.userKo && kick.kickoff && ['wait', 'target', 'power', 'aim'].includes(kick.phase)) pts.push({ x: -ENDZONE - YD, y: MID }, kick.target || { x: 0, y: MID });   // (your kick: the field out to the back of the end zone stays in the shot, so you can aim it out)
  if (state === 'kickoff' && kick && kick.userKo && kick.punt && kick.tLos != null && ['wait', 'target', 'power', 'aim'].includes(kick.phase))   // (your punt: the reticle, and as far out as THIS punter can reach, stay in the shot: a stronger leg zooms the camera out further)
    pts.push(kick.target || { x: kick.tLos - PUNT.min * YL, y: MID }, { x: kick.tLos - (PUNT.min + PUNT.span * Math.min(1, kick.pow || 1)) * YL, y: MID });
  if ((state === 'kickoff' || kickoffPlay || state === 'picked') && typeof kcuOn === 'function' && kcuOn() && kcu) pts.push(kcu);   // (a kickoff / punt / pick return: the man you steer is always in the shot, zooming out for him once the return is on)
  pts = pts.filter(Boolean);   // (no target yet when the QB fumbles before throwing; no ball carrier found)
  if (!pts.length) pts = [ball];
  // on defense your player and his assignment (his man, the middle of his zone, then the ball / ball carrier) are always in the shot
  const mine = camMine() && ['pre', 'drop', 'pocket', 'flight', 'run', 'loose'].includes(state) && !kickoffPlay;
  if (mine) {
    if (pcrDbLock()) { pts.length = 0; pts.push(ball); }   // (a Career defensive back: framed on him, his man and the ball, not the offense's lead)
    pts.push(ud);
    if (state === 'pre' || state === 'drop' || state === 'pocket') { if (ud.man) pts.push(ud.man); else if (ud.zone) pts.push({ x: los + (ud.zone.d || 0) * YL, y: ud.zone.y }); }
    else if (state === 'flight') { if (tgt) pts.push(tgt); pts.push(ball); }
    else if (runner) pts.push(runner);
  }
  if (pickCam && !ball.scoopReturn && !pts.includes(ball)) pts.push(ball);
  // in the red zone, while he's about to throw, the furthest receiver downfield always stays in the shot
  // (the back of the end zone never has to be; a catcher crossing the 20 doesn't change the framing)
  if (!kickoffPlay && !scorer && los > FIELD - 20 * YL && (state === 'pre' || state === 'drop' || state === 'pocket')) {
    const far = catchers().reduce((a, b) => (b.x > a.x ? b : a), qb);
    pts.push({ x: far.x, y: far.y });
  }
  // the computer's offense before the snap: the shot is set once and held. Its audibles, shifts and substitutions (and your defense jogging to its new look) never
  // move the camera; only the defender you steer still pulls it
  const lockPre = state === 'pre' && SIDE.ctl.off === 'cpu' && !tut && !kickoffPlay;
  if (lockPre) {
    if (camPre.pid !== runPid) { const deep = catchers().reduce((a, b) => (b.x > a.x ? b : a), qb); camPre = { pid: runPid, pts: pts.map(q => ({ x: q.x, y: q.y })), deep: { x: deep.x, y: deep.y }, qb: { x: qb.x, y: qb.y } }; }
    pts = mine ? [...camPre.pts, ud] : camPre.pts;
  }
  let x0 = Infinity, x1 = -Infinity, py0 = Infinity, py1 = -Infinity;   // (min / max as numbers: no point arrays)
  for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < py0) py0 = q.y; if (q.y > py1) py1 = q.y; }
  const preTight = wide && state === 'pre' && !kickoffPlay && !ro;   // (a scrimmage snap: in a little closer, just a sliver of sideline)
  const y0 = wide ? -(preTight ? CAM.preSide : 13) * YD : py0, y1 = wide ? FW + (preTight ? CAM.preSideB : 1.5) * YD : py1;
  const VH = H - viewTop() - FIELD_BOT;
  let wantZ = Math.max(0.15, Math.min(1, W / (x1 - x0 + 10 * YD), VH / (y1 - y0 + (wide ? 0 : 8 * YD))));
  // in tight on whoever has the ball (a kickoff in the air too, once it's coming down to the returner)
  const carrying = (state === 'run' && !screenPasserView()) || pickCam || (state === 'kickoff' && dist(ball, rb) < 25 * YD);
  if (carrying && !mine) wantZ = Math.max(wantZ, kickoffPlay || state === 'kickoff' ? CAM.koMin : CAM.carrierMin);   // (an interception return keeps the ball in frame instead of zooming in on the carrier)
  if (runner && runner.sprint && state === 'run') wantZ *= CAM.sprintZoom;   // pull back a touch to sell the burst
  if ((goalZoom || scorer) && !mine) wantZ = Math.min(1.35, wantZ * GOAL_ZOOM);
  const tdHeld = !!scorer && (nowMs - doneAt) / 1000 < CAM.tdHold;   // (hold on the scorer, then pull back)
  if (tdHeld && !mine) wantZ = Math.min(1.4, wantZ * (1 + CAM.tdZoom));
  // per-state zoom nudges (CAM): tighter in the pocket, out a touch for a pass in the air, in on a run, out for a loose ball / pick
  if (state === 'drop' || state === 'pocket') wantZ *= CAM.pocketZoom;
  else if (state === 'flight') wantZ *= CAM.flightZoom;
  else if (state === 'run' && !kickoffPlay && !mine) wantZ *= CAM.runZoom;
  else if (state === 'loose' || state === 'fumble' || pickCam) wantZ *= CAM.looseZoom;
  // a hit / sack: a brief zoom toward the impact that fades out (a sack = the QB's own impact, in a bit more)
  if (!kickoffPlay && !mine && impacts.length) {
    const im = impacts[impacts.length - 1], f = Math.max(0, 1 - im.t / CAM.hitTime);
    const sack = state !== 'run' && state !== 'picked' && dist(im, qb) < 4 * YD;
    wantZ *= 1 + (sack ? CAM.sackZoom : CAM.hitZoom) * f;
    wantZ = Math.min(wantZ, 1.35);
  }
  // a QB scrambling in close: never zoom in so far that he's out of the shot
  if (goalZoom && (state === 'drop' || state === 'pocket')) {
    const m = 3 * YD, cxp = (x0 + x1) / 2, cyp = (y0 + y1) / 2;
    wantZ = Math.min(wantZ, W / 2 / (Math.abs(qb.x - cxp) + m), VH / 2 / (Math.abs(qb.y - cyp) + m));
  }
  if (CAMPR && campLive() && state === 'pre') CAMPR.z0 = zoom;   // (a camp rep: the shot it starts from)
  if (dn && !scorer) wantZ = CAMPR && campLive() && CAMPR.z0 ? CAMPR.z0 : zoom;   // (the play is dead: the zoom stays where it was; a camp eases back out to the rep's opening shot)   // (the play is dead: the camera only finishes its pan onto the ball, the zoom stays where it was)
  const tutWide = !!(tut && SIDE.off === 'opp' && !kickoffPlay);   // (the defense lessons: always sideline to sideline)
  if (tutWide) wantZ = Math.min(wantZ, VH / (FW + 2 * YD));
  if (SETTINGS.camZoom === false && !tutWide) wantZ = tutZoomFloor();   // (settings: camera zoom OFF = one fixed zoom, the whole field's width, the camera only pans)
  {   // (never zoom out so far that the dark void outside the stadium's oval shows: one continuous limit for the target centre, and for where the camera is now while it pans there.
    const ez = userZoom * passPull * (TOUCH ? TOUCH_ZOOM : 1), tcx = (x0 + x1) / 2, tcy = tutWide || (state === 'pre' && wide && !(rec && rec.replaying)) ? MID : (y0 + y1) / 2;
    wantZ = Math.max(wantZ, Math.min(wantZ * CAM.bowlMax, Math.max(camBowlZ(tcx, tcy), camBowlZ(camX, camY)) / ez));
  }
  // pre-snap on offense (CAM.preFit): every eligible receiver fully on screen with room to tap him (clear of the top bar / touch band), centred on the formation,
  // never wider than the widest view (tutZoomFloor)
  // and the goal-line zoom x TOUCH_ZOOM cut the outside receivers: here the 16:9 part may run on into the stands up to the rim (the PAD strips may show past it)
  let preFit = null;
  const PF = CAM.preFit;
  if (state === 'pre' && wide && !kickoffPlay && SIDE.ctl.off !== 'cpu' && !tut && !lockPre && SETTINGS.camZoom !== false && !(rec && rec.replaying)) {   // (no '!mine' here: with a live human defender (online / local two-player) 'mine' is true on every human offense and blocked the fit)
    const ek = userZoom * (TOUCH ? TOUCH_ZOOM : 1), vc = viewCenterY(), fm = catchers();
    let fx0 = qb.x, fx1 = qb.x, fy0 = qb.y, fy1 = qb.y;
    for (let i = 0; i < fm.length; i++) { const p = fm[i]; if (p.x < fx0) fx0 = p.x; if (p.x > fx1) fx1 = p.x; if (p.y < fy0) fy0 = p.y; if (p.y > fy1) fy1 = p.y; }
    const top = viewTop() + PF.top, bot = H - FIELD_BOT - (TOUCH ? PF.botTouch : PF.bot), hx = W / 2 + PAD - PF.side;
    const zt = Math.min(wantZ * ek, (vc - top) / Math.max(1, MID - fy0 + PF.head), (bot - vc) / Math.max(1, fy1 - MID + PF.feet), hx / Math.max(1, (fx1 - fx0) / 2 + PF.feet));
    wantZ = Math.max(zt / ek, tutZoomFloor());
    const Z = wantZ * ek, G = bowlGeo(), h16 = W / 2 / Z, lo = G.X0 - G.D + PF.rim + h16, hi = G.X1 + G.D - PF.rim - h16;
    let fcx = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, (fx0 + fx1) / 2));
    for (let i = 0; i < 40 && camBowlZ(fcx, MID, true) > Z; i++) fcx += (fcx > FIELD / 2 ? -1 : 1) * YL;   // (a rounded corner in the 16:9 part: slide back toward the field, never zoom in)
    preFit = fcx;
  }
  const halfW = W / 2 / wantZ, halfH = VH / 2 / wantZ;
  const clampTo = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
  let cx = preFit != null ? preFit : clampTo((x0 + x1) / 2, -ENDZONE - 4 * YD + halfW, FIELD + ENDZONE + 4 * YD - halfW);
  // (before the snap the view is panned down to the middle of the field, so both sidelines show the same amount; the zoom is the same as before)
  let cy = clampTo(tutWide || (state === 'pre' && wide && !(rec && rec.replaying)) ? MID : (y0 + y1) / 2, -CROWD.depth * 0.9 + halfH, FW + CROWD.depth * 0.9 - halfH);
  if (state === 'pre' && !kickoffPlay) { const KB = camKeepBox(mine ? (pcrDbOn() ? ud : null) : pcrCamMan()); if (KB) { const Zt = wantZ * userZoom * (TOUCH ? TOUCH_ZOOM : 1), lim = 1 - 2 * CAM2.edge; cx += camBoxIn(cx, KB[0], KB[2], W / 2 / Zt * lim); cy += camBoxIn(cy, KB[1], KB[3], VH / 2 / Zt * lim); } }   // (the same keeper before the snap: his box inside the view)
  const slowKO = state === 'kickoff' || (state === 'kick' && kick && kick.kickoff) || (kickoffPlay && state === 'run' && clock - runStart < CAM.koSettle);
  const puntCam = state === 'punt' || (state === 'kick' && kick && kick.punt);
  const tc = TOUCH ? CAM.touch : 1;   // (phones: slower, smoother follow; frame-rate independent)
  if (state === 'pre') camS.pre = camS.st === 'pre' ? camS.pre + dt : (camS.st && camS.st !== 'sim' ? 0 : 99); else camS.pre = 99;   // (just reset after a live play: ease out slowly)
  camS.st = state;
  const slowOther = scorer ? CAM.tdEase : (state === 'kick' && kick && !kick.punt && !kick.kickoff) ? CAM.fgEase : camS.pre < CAM.preTime ? CAM.preEase : 0;   // (touchdown hold / field goal: a slow, steady ease)
  // the pan and the zoom ride a critically damped spring (they were a plain ease toward the target: whenever the target switched, at the snap, the throw, the catch,
  // a turnover, the whistle, the camera lurched off at full speed that very frame). The spring keeps its speed, so every switch is eased into as well as out of.
  const wp = CAM.smooth * tc * (slowKO ? CAM.koPan : puntCam ? CAM.puntPan : slowOther || CAM.pan), wz = CAM.smooth * tc * (slowKO ? CAM.koZoom : puntCam ? CAM.puntZoom : slowOther || CAM.zoomEase);
  if (camS.x !== camX || camS.y !== camY || camS.z !== zoom) camS.vx = camS.vy = camS.vz = 0;   // (a replay / a new game placed the camera itself: from rest)
  const capV = CAM.maxPan * tc;   // (a long trip, e.g. from the extra point out to midfield, pans at a steady speed instead of one lunge)
  passPull = 1; return cam2Apply(dt, cx, cy, wantZ, wp, wz, capV, dn ? 'dead' : scorer ? 'td' : state, preFit != null ? { fitShot: true } : null);
}
let passPull = 1;   // < 1 while passing: the extra pull-back on top of the camera's own zoom
// the widest TOTAL zoom whose view (viewInBowl's rectangle) stays inside the stands' rim at this centre: closed form, so it moves smoothly with the centre
function camBowlZ(cxp, cyp, noPad) {   // (noPad: the 16:9 part only, the PAD strips may show past the rim: CAM.preFit)
  const G = bowlGeo(), m = 10, xl = G.X0 - G.D + m, xr = G.X1 + G.D - m, yt = G.Y0 - G.D + m, yb = G.Y1 + G.D - m, r = Math.max(1, G.R - m);
  const A = W / 2 + (noPad ? 0 : PAD), B = (H - viewTop() - FIELD_BOT) / 2;   // (view half-size = A / z + 48 by B / z + 24)
  const a = 48 - (Math.min(cxp - xl, xr - cxp) - r), b = 24 - (Math.min(cyp - yt, yb - cyp) - r);   // (u = A s + a, v = B s + b with s = 1 / z: the corner's overhang past the corner circle's centre)
  const s1 = (r - a) / A, s2 = (r - b) / B;   // largest s with max(0, u)^2 + max(0, v)^2 <= r^2
  let s;
  if (B * s1 + b <= 0) s = s1; else if (A * s2 + a <= 0) s = s2;
  else { const qa = A * A + B * B, qb = 2 * (A * a + B * b), qc = a * a + b * b - r * r, d = qb * qb - 4 * qa * qc; s = d < 0 ? 0 : (-qb + Math.sqrt(d)) / (2 * qa); }
  return s > 1e-4 ? 1 / s : 1e4;
}
// one pass over allPlayers() a frame for what the camera needs (allPlayers() is a shared array: never sorted / spliced here)
const CSC = { cel: null, scorer: null, held: null, defHold: null };
function camScan(dn) {
  CSC.cel = CSC.scorer = CSC.held = CSC.defHold = null;
  if (dn) { const L = allPlayers(); for (let i = 0; i < L.length; i++) { const p = L[i];
    if (!CSC.cel && p.cel && p.cel.i === 0 && !p.cel.rx) CSC.cel = p;
    if (!CSC.scorer && p.coast && p.coast.v != null && (p.hasBall || p === runner || p === tgt)) CSC.scorer = p;
    if (!CSC.held && p.hasBall) CSC.held = p; } }
  for (let i = 0; i < back7.length && !CSC.defHold; i++) if (back7[i].hasBall) CSC.defHold = back7[i];
  for (let i = 0; i < dl.length && !CSC.defHold; i++) if (dl[i].hasBall) CSC.defHold = dl[i];
}

// --- camera v2 (CAM.v2): one subject per shot + a safe zone, out-only passing view, tight runs, timed blends, one zoom rule
// Along-field distances in YL, movement / screen distances in YD; zooms here are TOTAL (zoom x userZoom x TOUCH_ZOOM) unless named otherwise
const CAM2 = {
  safe: { pass: [0.25, 0.25], run: [0.1, 0.14] },   // safe zone half-size, share of the half-view (x along the field, y across): the centre only moves once the subject leaves it
  soft: 0.1, softRate: 12,   // soft band past the safe zone (share of the half-view; the pull grows from 0 to softRate 1/s across it, a hard edge past it)
  passAhead: 0.3,   // pocket: the QB's anchor sits this share of the half-view behind centre (more of the screen downfield of him)
  passMaxZ: 1.15,   // pocket: never tighter than this
  passCeilK: 1,   // pocket: never wider than tutZoomFloor() x this (x TOUCH_ZOOM on phones). Measured: today's pocket view is tutZoomFloor() x 1.06 (CAM.pocketZoom) and passPull only widened it for receivers ~40 yd out
  fadeFar: 35 * YL,   // a dead-ball shot farther than fadeFar from the camera: cut ON it at once, the old picture fading away over it (HLREEL.cross s; no full-field pan)
  qbKeep: 3 * YD,   // a receiver brought in at the ceiling never pushes the QB closer than this to the screen edge
  edge: 0.12,   // your defender / kick-return cover man stays this share of the screen inside each edge
  keep: { share: 0.3, w: 0.9, head: 2.6, foot: 0.7 },   // the keeper (your defender, the Career DB / WR): share = how far the shot's centre leans toward him, w / head / foot = yd of his body box around his feet (his zone's whole ellipse joins it)
  tieEdge: 0.04,   // after the spring: the subject (and your defender) are pulled back inside this share of the screen if the pan lags
  run: { yd: 17, min: 13, max: 30, ahead: 4 * YD,   // run: field yards visible (along the field, 1 YL = 56.5 px: today's run view is ~21.6 yd), its floor / ceiling, room kept ahead of the carrier
         defFar: 12 * YD, defNear: 6 * YD, defPad: 2 * YD, defMax: 3,   // defenders ask for room: weight 0 at defFar, full at defNear; padding round each; all together widen by at most defMax yd
         spdYd: 1.5, spdRef: 9 * YD, spdEase: 2,   // + up to spdYd yd at spdRef speed (his real speed, eased at spdEase 1/s)
         goalYd: 3, hitYd: 1.5, sackZoom: 0.1,   // goal line: yd tighter; a hit: yd tighter (fades over CAM.hitTime); a sack in the pocket: x zoom in
         pickYd: 3, koYd: 26, koDefMax: 9 },   // pick / scoop return: + yd; kick returns: base yd (koRange / koAhead / koMin kept), defender cap
  touchYd: 1,   // phones: yards visible x this (the yards targets are for the TOTAL zoom, TOUCH_ZOOM included; < 1 = tighter)
  flight: { early: 0.25, margin: 3 * YD },   // pass in the air: the centre reaches the landing spot this many s before the ball; margin round ball / target
  blend: { drop: 0.3, flight: 0.2, run: 0.6, turn: 0.5, other: 0.35 },   // target cross-fade (s) between shots: snap -> pocket, throw, catch -> run, turnover, anything else
  band: 0.04,   // zoom dead band: the zoom target moves only once the wanted zoom is this share away (never lags a fit shot zooming OUT)
  dragPan: 0.5,   // pan speed x this while you drag a throw
};
const C2 = { sk: null, kind: null, cx: null, cy: null, tx: null, ty: null, zt: null, rat: Infinity, pid: -1, spd: 0, fb: null, fx0: 0, fy0: 0, fz0: 1, bx: 0, by: 0, bz: 1, bt: 0, bT: 0, dbg: null };
const CB = { x0: 0, x1: 0, y0: 0, y1: 0 };   // must-fit bounds (numbers, no point lists)
const sstep = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const cbReset = () => { CB.x0 = CB.y0 = Infinity; CB.x1 = CB.y1 = -Infinity; };
const cbAdd = (x, y) => { if (x < CB.x0) CB.x0 = x; if (x > CB.x1) CB.x1 = x; if (y < CB.y0) CB.y0 = y; if (y > CB.y1) CB.y1 = y; };
const cbFitZ = (cx, cy, m, VH) => Math.min(W / 2 / (Math.max(cx - CB.x0, CB.x1 - cx, 0) + m), VH / 2 / (Math.max(cy - CB.y0, CB.y1 - cy, 0) + m));
// the safe-zone follow: c only moves once anchor a is more than s away; across the soft band the pull grows smoothly, past it c is dragged along
function cam2Follow(c, a, s, soft, dt) {
  const off = a - c, e = Math.abs(off) - s;
  if (e <= 0) return c;
  let n = c + Math.sign(off) * e * (1 - Math.exp(-dt * CAM2.softRate * Math.min(1, e / soft)));
  if (Math.abs(a - n) > s + soft) n = a - Math.sign(off) * (s + soft);
  return n;
}
// the keeper's box (world, into CAM_KB): his body from the feet to the helmet, the man a Career receiver's spot leads (pcrCamMan's who), and your
// defender's zone as its whole ellipse (rx = r yd, ry = 0.6 r, as the CPU QB reads it); null = no keeper
const CAM_KB = [0, 0, 0, 0];
function camKeepBox(k) {
  if (!k) return null;
  const K = CAM2.keep, B = CAM_KB, w = K.w * YD;
  B[0] = k.x - w; B[2] = k.x + w; B[1] = k.y - K.head * YD; B[3] = k.y + K.foot * YD;
  const o = k.who; if (o) { B[0] = Math.min(B[0], o.x - w); B[2] = Math.max(B[2], o.x + w); B[1] = Math.min(B[1], o.y - K.head * YD); B[3] = Math.max(B[3], o.y + K.foot * YD); }
  const z = k === ud && !k.man ? k.zone : null;
  if (z) { const rx = Math.max(2, z.r || 5) * YD, ry = rx * 0.6, zx = los + (z.d || 0) * YL; B[0] = Math.min(B[0], zx - rx); B[2] = Math.max(B[2], zx + rx); B[1] = Math.min(B[1], z.y - ry); B[3] = Math.max(B[3], z.y + ry); }
  return B;
}
const camZoneAdd = z => { const rx = Math.max(2, z.r || 5) * YD, ry = rx * 0.6, zx = los + (z.d || 0) * YL; cbAdd(zx - rx, z.y - ry); cbAdd(zx + rx, z.y + ry); };   // (the zone's ellipse joins a fit as its edges)
// shift that brings [lo, hi] inside centre c +- half (a box wider than the view: centred on it)
const camBoxIn = (c, lo, hi, half) => hi - lo > 2 * half ? (lo + hi) / 2 - c : lo < c - half ? lo - (c - half) : hi > c + half ? hi - (c + half) : 0;
// the widest total zoom that still holds box B inside the edge margin, centred at (cx, cy)
const camKeepZ = (B, cx, cy, VH) => { const lim = 1 - 2 * CAM2.edge; return Math.min(W / 2 * lim / Math.max(1, Math.abs(B[0] - cx), Math.abs(B[2] - cx)), VH / 2 * lim / Math.max(1, Math.abs(B[1] - cy), Math.abs(B[3] - cy))); };
// shift that keeps p within lim of centre c (0 if it already is)
const cam2Keep = (c, p, lim) => { const o = p - c; return o > lim ? o - lim : o < -lim ? o + lim : 0; };
// shift that brings the bounds [lo, hi] (+ margin m) inside centre c +- half, while `k` stays at least q inside the edge
function cam2BringIn(c, lo, hi, half, m, k, q) {
  let s = 0;
  if (hi + m > c + half && lo - m >= c - half) s = hi + m - (c + half);
  else if (lo - m < c - half && hi + m <= c + half) s = lo - m - (c - half);
  return Math.min(k - c + half - q, Math.max(k - c - half + q, s));
}
const cam2Ceil = () => tutZoomFloor() * CAM2.passCeilK * (TOUCH ? TOUCH_ZOOM : 1);   // (the widest passing view, total zoom)
const cam2YdZ = yd => W / (yd * YL * (TOUCH ? CAM2.touchYd : 1));   // (yards of field visible -> total zoom)
function cam2BlendT(a, b) {
  const B = CAM2.blend;
  if (!a || b === 'pre' || b === 'dead' || a === b) return 0;   // (the whistle / the next snap keep their own easing: CAM.catchUp, CAM.preEase)
  if (b === 'pick' || b === 'fumble' || b === 'loose') return B.turn;
  if (b === 'pass' && a === 'pre') return B.drop;
  if (b === 'flight') return B.flight;
  if (b === 'run' && a === 'flight') return B.run;
  return B.other;
}
// v2 framing for the live pocket, the pass in the air, runs and returns; false = not one of these (the old framing runs, then cam2Apply)
function cam2Shot(dt, dn, rn, pickCam) {
  if (dn || (tut && SIDE.off === 'opp' && !kickoffPlay) || (rec && rec.replaying)) return false;
  let kind = null, c = null;
  if (!kickoffPlay && (state === 'drop' || state === 'pocket' || (state === 'run' && screenPasserView()))) kind = 'pass';
  else if (!kickoffPlay && state === 'flight') kind = 'flight';
  else if (pickCam) { c = CSC.defHold; kind = c ? 'pick' : null; }
  else if (state === 'run' && rn) { c = rn; kind = kickoffPlay ? 'ko' : 'run'; }
  if (!kind) return false;
  const C = C2, VH = H - viewTop() - FIELD_BOT, ek = userZoom * (TOUCH ? TOUCH_ZOOM : 1), R = CAM2.run;
  const mine = camMine() && !kickoffPlay, kcuIn = (kickoffPlay || state === 'picked') && typeof kcuOn === 'function' && kcuOn() && kcu;
  const keeper = mine ? (pcrDbOn() ? ud : null) : kcuIn ? kcu : pcrCamMan(), KB = camKeepBox(keeper);   // (the Career DB's own man / zone, or a Career receiver's spot: always comfortably in frame (his box: camKeepBox); franchise defense and other positions keep no keeper, the ball and its carrier are always in the fit)
  if (C.pid !== runPid) { C.pid = runPid; C.rat = Infinity; }   // (a new play: the out-only passing ratchet starts again)
  const fresh = C.zt == null || camS.x !== camX || camS.y !== camY || camS.z !== zoom;
  if (C.sk !== kind || fresh) { C.sk = kind; C.cx = fresh || C.tx == null ? camX : C.tx; C.cy = fresh || C.ty == null ? camY : C.ty; }   // (a new shot follows on from where the last one aimed)
  const Zp = (fresh ? zoom : C.zt) * ek, hw0 = W / 2 / Zp, hh0 = VH / 2 / Zp;
  let Z, sx = 0, sy = 0, keepA = null, keepB = null, fit = null, safe = null;
  if (kind === 'pass') {
    const P = thrower(), sf = CAM2.safe.pass, m = CAM.passMargin;
    C.cx = cam2Follow(C.cx, P.x + CAM2.passAhead * hw0, sf[0] * hw0, CAM2.soft * hw0, dt);
    C.cy = cam2Follow(C.cy, P.y, sf[1] * hh0, CAM2.soft * hh0, dt);
    safe = [C.cx - CAM2.passAhead * hw0, C.cy, sf[0] * hw0, sf[1] * hh0];
    // must fit: the passer, every eligible receiver, and the reticle while you aim
    cbReset(); cbAdd(P.x, P.y);
    const cs = catchers();
    for (let i = 0; i < cs.length; i++) { const r = cs[i]; cbAdd(r.x, r.y); }
    if (aim && camAimMine()) { const t = throwTarget(); cbAdd(t.x, t.y); }
    if (mine) { if (ud.man) cbAdd(ud.man.x, ud.man.y); else if (ud.zone) camZoneAdd(ud.zone); }
    Z = Math.min(CAM2.passMaxZ, cbFitZ(C.cx, C.cy, m, VH));
    if (KB) Z = Math.min(Z, camKeepZ(KB, C.cx, C.cy, VH));
    Z = Math.min(Z, C.rat); C.rat = Z;   // (out only during the dropback: nothing shifts under a throw drag)
    Z = Math.max(Z, cam2Ceil(), camBowlZ(C.cx, C.cy));
    if (SETTINGS.camZoom === false) Z = tutZoomFloor() * ek;
    // a receiver still off screen at the ceiling: shift just enough to bring him in, the QB staying inside (he wins)
    const hw = W / 2 / Z, hh = VH / 2 / Z;
    sx = cam2BringIn(C.cx, CB.x0, CB.x1, hw, m, P.x, CAM2.qbKeep); sy = cam2BringIn(C.cy, CB.y0, CB.y1, hh, m, P.y, CAM2.qbKeep);
    // the sack punch (a short zoom-in, never stored in the ratchet)
    if (impacts.length && !mine) { const im = impacts[impacts.length - 1], f = Math.max(0, 1 - im.t / CAM.hitTime); if (dist(im, qb) < 4 * YD) Z *= 1 + R.sackZoom * f; }
    keepA = P; fit = [CB.x0, CB.y0, CB.x1, CB.y1];
  } else if (kind === 'flight') {
    if (C.fb !== ball) { C.fb = ball; C.fx0 = C.cx; C.fy0 = C.cy; C.fz0 = Zp; }   // (each throw: glide from where the pocket shot aimed)
    const T = ball.T > 0 ? ball.T : 0.5, p = Math.max(0, Math.min(1, ball.p || 0)), e = sstep(p * T / Math.max(0.05, T - CAM2.flight.early));
    C.cx = C.fx0 + (ball.tx - C.fx0) * e; C.cy = C.fy0 + (ball.ty - C.fy0) * e;
    const Zr = cam2YdZ(R.yd);
    Z = C.fz0 * Math.pow(Zr / C.fz0, sstep(p));   // (pocket zoom -> run zoom as the ball comes down)
    cbReset(); cbAdd(ball.x, ball.y - (ball.z || 0)); cbAdd(ball.x, ball.y); if (tgt) cbAdd(tgt.x, tgt.y);
    Z = Math.min(Z, cbFitZ(C.cx, C.cy, CAM2.flight.margin, VH));   // (out only if the ball or the target would leave the screen)
    if (KB) Z = Math.min(Z, Math.max(cam2Ceil(), camKeepZ(KB, C.cx, C.cy, VH)));
    Z = Math.max(Z, cam2Ceil(), camBowlZ(C.cx, C.cy));
    if (SETTINGS.camZoom === false) Z = tutZoomFloor() * ek;
    const hw = W / 2 / Z, hh = VH / 2 / Z;
    sx = cam2BringIn(C.cx, CB.x0, CB.x1, hw, CAM2.flight.margin, ball.x, CAM2.qbKeep); sy = cam2BringIn(C.cy, CB.y0, CB.y1, hh, CAM2.flight.margin, ball.y - (ball.z || 0), CAM2.qbKeep);
    keepA = ball; keepB = tgt; fit = [CB.x0, CB.y0, CB.x1, CB.y1];
  } else {   // run / pick or scoop return / kick return: tight on the carrier, room ahead
    const dir = kind === 'pick' ? -1 : 1, ko = kind === 'ko', sf = CAM2.safe.run;
    const ax = c.x + dir * (ko ? CAM.koAhead / 2 : R.ahead) + (ko ? 0 : camLeadX), ay = c.y + (ko ? 0 : camLeadY);
    C.cx = cam2Follow(C.cx, ax, sf[0] * hw0, CAM2.soft * hw0, dt);
    C.cy = cam2Follow(C.cy, ay, sf[1] * hh0, CAM2.soft * hh0, dt);
    safe = [C.cx, C.cy, sf[0] * hw0, sf[1] * hh0];
    const base = ko ? R.koYd : kind === 'pick' ? R.yd + R.pickYd : R.yd, far = ko ? CAM.koRange : R.defFar, near = ko ? CAM.koRange / 2 : R.defNear;
    let extra = 0;
    const L = allPlayers();
    for (let i = 0; i < L.length; i++) {   // (defenders fade in: no hard in / out range, so nobody pops the zoom)
      const p = L[i]; if (p === c || p.team === c.team) continue;
      const d = Math.hypot(p.x - c.x, p.y - c.y); if (d >= far) continue;
      let w = sstep((far - d) / (far - near)); if (ko) w *= sstep((p.x - (c.x - 3 * YD)) / (2 * YD));
      if (w <= 0) continue;
      const need = Math.max(2 * (Math.abs(p.x - C.cx) + R.defPad), 2 * (Math.abs(p.y - C.cy) + R.defPad) * W / VH) / YL;
      extra = Math.max(extra, w * Math.max(0, need - base));
    }
    extra = Math.min(extra, ko ? R.koDefMax : R.defMax);
    C.spd += (Math.hypot(c.vx || 0, c.vy || 0) - C.spd) * (1 - Math.exp(-dt * R.spdEase));
    extra += R.spdYd * Math.min(1, C.spd / R.spdRef);   // (his real speed: no more pumping with the sprint key)
    if (kind === 'run' && !mine && (patMode === 'two' || los > FIELD - 12 * YL || c.x > FIELD - 6 * YL)) extra -= R.goalYd;
    if (!ko && !mine && impacts.length) { const im = impacts[impacts.length - 1]; extra -= R.hitYd * Math.max(0, 1 - im.t / CAM.hitTime); }
    const maxYd = ko ? W / (CAM.koMin * YL) : R.max;
    Z = cam2YdZ(Math.max(R.min, Math.min(maxYd, base + extra)));
    if (KB) Z = Math.min(Z, Math.max(cam2YdZ(maxYd), camKeepZ(KB, C.cx, C.cy, VH)));
    if (SETTINGS.camZoom === false) Z = tutZoomFloor() * ek;
    Z = Math.max(Z, camBowlZ(C.cx, C.cy));
    keepA = c;
  }
  // the keeper: zoomed out for above (up to the ceilings), then, after every zoom clamp, the centre leans CAM2.keep.share toward him and a last shift brings
  // his whole box inside the view's edge margin (the view already starts under the top bar: viewTop). He wins over the QB / ball when both can't fit
  if (KB) {
    const lim = 1 - 2 * CAM2.edge, sh = CAM2.keep.share;
    sx += sh * ((KB[0] + KB[2]) / 2 - (C.cx + sx)); sy += sh * ((KB[1] + KB[3]) / 2 - (C.cy + sy));
    sx += camBoxIn(C.cx + sx, KB[0], KB[2], W / 2 / Z * lim); sy += camBoxIn(C.cy + sy, KB[1], KB[3], VH / 2 / Z * lim);
  }
  camS.pre = 99; camS.st = state;
  const tc = TOUCH ? CAM.touch : 1, slowKO = kickoffPlay && state === 'run' && clock - runStart < CAM.koSettle;
  cam2Apply(dt, C.cx + sx, C.cy + sy, Z / ek, CAM.smooth * tc * (slowKO ? CAM.koPan : CAM.pan), CAM.smooth * tc * (slowKO ? CAM.koZoom : CAM.zoomEase), CAM.maxPan * tc, kind,
    { a: keepA, b: keepB, k: KB, fit, safe, fitShot: kind === 'pass' || kind === 'flight' });
  return true;
}
// the v2 smoothing for every live shot: timed target blend between shots, zoom dead band, the spring, then pan tied to zoom (the subject never leaves the frame)
let camJump = false;   // one-shot: the next camera update starts ON its shot (no pan): the try after a touchdown (proceed's patNext), whatever the replay / TD hold left the camera on
const CAM_FADE = { on: false, t0: 0, pid: -1 };   // the far-shot cross-fade: the last picture (screenSnap) over the new shot since t0 (performance.now())
const CAM_DEAD_KINDS = { dead: 1, td: 1, sim: 1, pre: 1, done: 1 };   // shot kinds with a dead ball: a change into or out of one may fade
function camFadeStart() { CAM_FADE.on = screenSnap(); CAM_FADE.t0 = performance.now(); }   // (call it while the canvas still holds the old shot's picture)
function camFadeDraw() {   // paint only: the old picture fading away over the field (the HUD stays on top)
  const F = CAM_FADE; if (!F.on || (rec && rec.replaying) || reelOn()) return;
  const k = (performance.now() - F.t0) / (HLREEL.cross * 1000);
  if (k >= 1 || !REEL_SNAP) { F.on = false; reelSnapDone(); return; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - smooth01(k); ctx.drawImage(REEL_SNAP, 0, 0, canvas.width, canvas.height); ctx.restore();
}
function cam2Apply(dt, cx, cy, want, wp, wz, capV, kind, info) {
  if (camJump) { camJump = false; if (ONL.on && ONL.host) ONL.cjN = (ONL.cjN || 0) + 1; if (isFinite(cx) && isFinite(cy)) { if (dfxLive()) camFadeStart(); camX = cx; camY = cy; } if (want > 0 && isFinite(want)) zoom = want; camS.x = null; }
  if (!(zoom > 0 && isFinite(zoom))) { zoom = want > 0 && isFinite(want) ? want : 0.5; camS.z = null; }   // (never stuck on a broken zoom)
  if (!isFinite(camX) || !isFinite(camY)) { camX = isFinite(cx) ? cx : 0; camY = isFinite(cy) ? cy : MID; camS.x = null; }
  const C = C2;
  let fresh = C.zt == null || camS.x !== camX || camS.y !== camY || camS.z !== zoom;
  passPull = 1;
  const F = CAM_FADE, newPlay = F.pid !== runPid; F.pid = runPid;
  if (dfxLive() && (fresh || newPlay || kind === 'dead' || (kind !== C.kind && (CAM_DEAD_KINDS[kind] || CAM_DEAD_KINDS[C.kind]))) && Math.hypot(cx - camX, cy - camY) > CAM2.fadeFar) {   // (only a shot that JUMPS while the ball is dead or a new line-up is placed (runPid): a live follow shot never fades; never bumps ONL.cjN: each device fades on its own)
    camFadeStart(); camX = cx; camY = cy; if (want > 0 && isFinite(want)) zoom = want; fresh = true;
  }
  if (!info) C.sk = null;
  if (fresh) { C.kind = kind; C.bT = 0; C.zt = want; C.tx = cx; C.ty = cy; camS.vx = camS.vy = camS.vz = 0; }   // (a replay / a new game placed the camera itself: from rest)
  if (kind !== C.kind) { const T = cam2BlendT(C.kind, kind); C.kind = kind; if (T > 0) { C.bx = C.tx; C.by = C.ty; C.bz = C.zt; C.bt = 0; C.bT = T; } else C.bT = 0; }
  let tx = cx, ty = cy, tz = want;
  if (C.bT > 0) {   // cross-fade the TARGET from the old shot to the new one (the spring then follows it)
    C.bt += dt; const e = sstep(C.bt / C.bT);
    tx = C.bx + (cx - C.bx) * e; ty = C.by + (cy - C.by) * e; tz = C.bz > 0 && want > 0 ? C.bz * Math.pow(want / C.bz, e) : want;
    if (C.bt >= C.bT) C.bT = 0;
  }
  if (kind === 'dead' || SETTINGS.camZoom === false || C.bT > 0) C.zt = tz;
  else { const b = 1 + CAM2.band; if (tz > C.zt * b) C.zt = tz / b; else if (tz < C.zt / b) C.zt = tz * b; if (info && info.fitShot && C.zt > tz) C.zt = tz; }   // (dead band: a small change in the must-fit set never makes the view breathe)
  C.tx = tx; C.ty = ty;
  const wpE = aim && camAimMine() && kind === 'pass' ? wp * CAM2.dragPan : wp;   // (a throw drag: the pan slows, the zoom is out-only)
  const x0 = camX, y0 = camY;
  [camX, camS.vx] = camSpring(camX, tx, camS.vx, wpE, dt, capV);
  [camY, camS.vy] = camSpring(camY, ty, camS.vy, wpE, dt, capV);
  [zoom, camS.vz] = camSpring(zoom, C.zt, camS.vz, wz, dt, zoom > 0.2 && isFinite(zoom) ? CAM.zoomMax * zoom * (TOUCH ? CAM.touch : 1) : Infinity);
  if (info) {   // pan tied to zoom: the subject (and your defender) can never leave the frame while the zoom is still easing
    const Zn = camZ(), lx = W / 2 / Zn * (1 - 2 * CAM2.tieEdge), ly = (H - viewTop() - FIELD_BOT) / 2 / Zn * (1 - 2 * CAM2.tieEdge);
    if (info.b) { camX += cam2Keep(camX, info.b.x, lx); camY += cam2Keep(camY, info.b.y, ly); }
    if (info.a) { camX += cam2Keep(camX, info.a.x, lx); camY += cam2Keep(camY, info.a.y, ly); }
    if (info.k) { camX += camBoxIn(camX, info.k[0], info.k[2], lx); camY += camBoxIn(camY, info.k[1], info.k[3], ly); }   // (the keeper's box last: he wins over the subject)
    const kc = capV * dt; camX = Math.max(x0 - kc, Math.min(x0 + kc, camX)); camY = Math.max(y0 - kc, Math.min(y0 + kc, camY));   // (the spring and the keeps together at no more than the pan's top speed: a shot that starts with its subject or your man off the tie (a pick off a loose ball, a hurry-up snap while the camera still eases back from the last whistle) brings him in, never jumps)
  }
  camS.x = camX; camS.y = camY; camS.z = zoom;
  if (CAM.debug) C.dbg = { kind, tx, ty, want: tz, zt: C.zt, fit: info && info.fit, safe: info && info.safe, k: info && info.k };
}
// CAM.debug: screen-space overlay (drawn at the end of draw())
function camDebugDraw() {
  const D = C2.dbg; if (!D) return;
  const z = camZ(), vc = viewCenterY(), ek = userZoom * (TOUCH ? TOUCH_ZOOM : 1), X = x => W / 2 + MIRROR * (x - camX) * z, Y = y => vc + (y - camY) * z;
  const box = (x0, y0, x1, y1, col, dash) => { ctx.strokeStyle = col; ctx.setLineDash(dash || []); const a = X(x0), b = X(x1); ctx.strokeRect(Math.min(a, b), Y(y0), Math.abs(b - a), Y(y1) - Y(y0)); };
  ctx.save(); ctx.lineWidth = 2;
  if (D.safe) box(D.safe[0] - D.safe[2], D.safe[1] - D.safe[3], D.safe[0] + D.safe[2], D.safe[1] + D.safe[3], '#3cff6a', [8, 6]);
  if (D.fit) box(D.fit[0], D.fit[1], D.fit[2], D.fit[3], '#ffa53c');
  if (D.k) { const e = CAM2.edge, VH = H - viewTop() - FIELD_BOT; ctx.strokeStyle = '#ff5ad2'; ctx.setLineDash([4, 4]); ctx.strokeRect(W * e, viewTop() + VH * e, W * (1 - 2 * e), VH * (1 - 2 * e)); }
  ctx.setLineDash([]);
  const cross = (x, y, col) => { ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 10); ctx.stroke(); };
  cross(X(D.tx), Y(D.ty), '#3cd2ff'); cross(W / 2, vc, '#ffffff');
  ctx.fillStyle = '#000a'; ctx.fillRect(10, TOP_BAR + 8, 330, 24);
  ctx.fillStyle = '#fff'; ctx.font = '16px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${D.kind}  want ${(D.want * ek).toFixed(3)}  real ${z.toFixed(3)}`, 16, TOP_BAR + 20);
  ctx.restore();
}
// the QB is up near the line and heading for it, a runner by his rating: the defense reads run before he crosses
function qbLooksRun() {
  return state === 'pocket' && !isRunPlay && !tut && !passer && qb.vx > SCRAMBLE_D.lookV * YD && qb.x > los - SCRAMBLE_D.look * YL && immobileQB(qb) < 0.6;
}
// the QB has left the pocket sideways (outside his tackles) and isn't a runner yet
function rollingOut() {
  if (state !== 'pocket' || passer || !ols.length) return false;
  const ys = ols.map(o => o.y);
  return qb.y < Math.min(...ys) - POCKET.width || qb.y > Math.max(...ys) + POCKET.width;
}
// the tutorial never pulls back past its pre-snap view (the whole field width)
const tutZoomFloor = () => (H - viewTop() - FIELD_BOT) / (FW + 14.5 * YD);
// The field is drawn mirrored in x (+x is screen left): MIRROR = -1 when the offense is the home team (it drives left), +1 when
// it's the road team (drives right). Set every frame in draw; keys and the mouse follow it (see aliasKey, screenToWorld, throwTarget).
let MIRROR = -1;
const DRIVE_DIRS = { both: 'both', left: 'left', right: 'right' };   // SETTINGS.driveDir: both = the home team starts driving left, switching after the 1st and 3rd quarters, the road team the other way
let fixedMirror = null;   // the last drawn direction of a fixed DRIVE setting
function mirrorFor() {
  const d = SETTINGS.driveDir || 'left';
  if (rec && rec.replaying && rec.kits) return rec.kits.mirror;   // (a replay keeps the play's own direction)
  if (tut) return (d === 'right' ? 1 : -1) * (SIDE.off === 'opp' ? -1 : 1);   // (the tutorial follows the DRIVE setting, BOTH = left; the practice squad's drives go the opposite way)
  if (!MATCH) return -1;
  // a fixed direction is YOUR drive's: the other team (their ball) drives the opposite way
  if (d === 'left' || d === 'right') {
    if (state === 'sim' && fixedMirror != null) return fixedMirror;   // (the sim box keeps the field as it was: sim's side flip no longer shows for a frame)
    // (online: each player's DRIVE setting is for HIS drive. Each screen can be
    // mirrored its own way, the host translates the guest's taps / keys into its own frame, see onlFlip)
    const cpuDef2 = !!(twoP && !twoP.ai && !twoP.def && !ONL.on);   // (two players taking turns against CPU DEFENSE: whoever has the ball drives the DRIVE way, so the field flips at each change of possession)
    const mineFlip = cpuDef2 ? false : SIDE.off !== (SIDE.user || 'you');
    return fixedMirror = (d === 'left' ? -1 : 1) * (mineFlip ? -1 : 1);
  }
  const m = homeOff() ? -1 : 1;
  return game.quarter === 2 || game.quarter === 3 ? -m : m;
}
const TOUCH_ZOOM = 1.2;   // phones: the game is zoomed in a bit more
const camZ = () => tut ? Math.max(tutZoomFloor(), zoom * userZoom * passPull * (TOUCH ? TOUCH_ZOOM : 1)) : zoom * userZoom * passPull * (TOUCH ? TOUCH_ZOOM : 1) * (1 + celebPunch());   // (celebPunch: the punch-in at a celebration's peak)

