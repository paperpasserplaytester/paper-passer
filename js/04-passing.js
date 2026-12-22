// --- passing ----------------------------------------------------------------------

// Who's throwing: the QB, or a screen catcher still behind the line (he can throw it on, much worse at it).
// He runs it like any ball carrier until he drags the ball back: then he's set up as a QB (passerMode) with the
// QB's controls and view, and the others run their routes; dragging back again tucks it and runs.
let passer = null, passerMode = false;
const thrower = () => passer || qb;
// any part of him past the line: his leading edge (QB_EDGE scaled to his drawn body) is downfield of the line of scrimmage
const pastLine = p => !!p && p.x + figX(p, QB_EDGE) > los;
let lineOver = false;   // (the thrower crossed this play: committed to the run, stepping back never gives the throw back; cleared in reset)
// once a step (06 update, every live state): the QB in the pocket crossing = a QB run; a passer already running crossing = no throw any more
function lineCheck() {
  if (lineOver) return;
  const tp = thrower();
  if (!tp || !pastLine(tp)) return;
  if (tp === qb && state === 'pocket') { state = 'run'; runner = qb; runStart = clock; qb.speed = Math.hypot(qb.vx, qb.vy); msg = 'QB run!  -  ' + RUN_HELP.replace('dive', 'slide'); }
  else if (!(state === 'run' && runner === tp && (tp.hasBall || tp === qb))) return;
  if (tp === qb) qb.hasBall = true;   // (past the line the QB is a ball carrier like any other: holder, tuck, moves and the tape all read hasBall)
  lineOver = true; aim = null; throwQueued = false; throwQueuedAim = null;
}
const qbPastLine = () => thrower() === qb && (lineOver || pastLine(qb));   // (14d: past the line of scrimmage the QB is a runner: no aim, no throw, touch and mouse alike)
const canPasserThrow = () => state === 'run' && passer && runner === passer && !passer.action && !lineOver && !pastLine(passer);
// the camera pulls out to the QB's view as soon as he drags the ball back to set up (and stays out while he's set)
// (the same moment the others leave their blocks and go back into their routes)
const screenPasserView = () => state === 'run' && passer && runner === passer && (passerMode || (aim && -MIRROR * (aim.cx - aim.sx) < -20));

// Handedness: a QB scrambling toward his throwing side (a righty rolling right, which is toward y = 0, the top sideline) throws more accurately
// (error x 1 - acc) and a little further (range x 1 + range); scrambling away from it is the same amount worse. Scaled by his sideways speed.
const HANDED = { acc: 0.22, range: 0.06 };
const handLat = (p, vy) => Math.max(-1, Math.min(1, (vy == null ? p.vy || 0 : vy) * (p.lefty ? 1 : -1) / QB_SPEED));
// Max distance depends on the throw: full arm straight downfield, less going sideways
// across the body, and less again on the run (especially throwing against his momentum).
function maxThrow(dx, dy) {
  const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const arm = pcbCpuQb() ? ARM_RANGE.max : 1 + RATE_K.armRange * rz(thrower(), 'pow');   // (throw power rating: a big arm goes much further; a weak one is cushioned; a receiver's combine drill: the full arm)
  let m = ftRangeK() * MAX_THROW * (0.6 + 0.4 * Math.max(0, ux)) * (arm >= 1 ? Math.min(arm, ARM_RANGE.max) : Math.max(ARM_RANGE.min, 1 - (1 - arm) * ARM_RANGE.low));
  m *= cpuDK(thrower(), 'cpuArm');   // (CPU QB ARM: the computer's QB only; ARM_RANGE caps above)
  if (xfOn(thrower(), 'armCannon')) m += XFX.armCannon * YL;
  // uses his eased velocity (qb.rvx/rvy), so the range shrinks gradually as he gets moving rather than snapping
  const vx = qb.rvx || 0, vy = qb.rvy || 0, spd = Math.hypot(vx, vy);
  if (state === 'pocket' && spd > 0.01) {
    m *= 1 + HANDED.range * handLat(qb, vy);   // (rolling toward his throwing arm gives him a little more range, away from it a little less)
    const run = Math.min(1, Math.abs(vy) / QB_SPEED + Math.max(0, -vx) / QB_SPEED);
    m *= 1 - Math.min(ARM_RANGE.scrCap, ARM_RANGE.scr * run * (1 + SCRAMBLE_QB.range * immobileQB(qb)));
    const across = Math.max(0, Math.min(1, (-(ux * vx + uy * vy) / spd - 0.2) / 0.5));   // throwing back across his body
    m *= 1 - ARM_RANGE.across * across * Math.min(1, spd / QB_SPEED);
    m *= 1 - BACKPEDAL.range * Math.min(1, Math.max(0, -vx) / QB_SPEED);   // (throwing while going backwards: no base to drive from)
  }
  if (passer) m *= SCREEN.range;   // a receiver's arm
  return QB_RANGE * m * (1 + STEP_UP * stepUp()) * (1 - PRESSURE_THROW.range * pressure()) * (1 + POCKET.range * inPocket());   // can't step into it with a rusher in his face
}

// 0..1: how settled he is in the pocket (between his tackles, behind the line, feet set). Scrambling out loses it.
function inPocket() {
  if (state !== 'pocket' || !ols.length) return 0;
  const ys = ols.map(o => o.y), lo = Math.min(...ys) - POCKET.width, hi = Math.max(...ys) + POCKET.width;
  if (qb.y < lo || qb.y > hi || qb.x > los || qb.x < los - POCKET.depth) return 0;
  return 1 - POCKET.moving * Math.min(1, Math.hypot(qb.vx, qb.vy) / QB_SPEED);
}

// 0..1: how hard he's stepping up into the throw (moving downfield in the pocket)
function stepUp() {
  return state === 'pocket' ? Math.sqrt(Math.min(1, Math.max(0, qb.rvx || 0) / QB_SPEED)) : 0;   // (sqrt: even a small step up counts for most of the buff) (eased velocity: the reticle grows smoothly, not in one jump)
}

// 0..1: how close a free rusher (not tied up by a blocker) is to the QB
function pressure() {
  let p = 0;
  for (const r of [...dl, ...back7.filter(d => d.blitz)]) {
    if (r.engaged || r.action) continue;
    const hk = Math.max(0.6, Math.min(1.5, rm(r, 'prs', A5.dl.hurry) / rm(thrower(), 'awr', A5.qb.hurry)));   // (pass rush makes the hurry, QB awareness takes the sting out of it)
    p = Math.max(p, Math.min(1, (1 - dist(r, thrower()) / (3 * YD)) * hk));
  }
  if (passer) for (const d of back7) if (!d.action) p = Math.max(p, 1 - dist(d, passer) / (3 * YD));   // the whole defense is coming at him
  return p;
}

function throwTarget() {
  let dx = -MIRROR * (aim.cx - aim.sx) * AIM_POWER, dy = (aim.sy - aim.cy) * AIM_POWER;
  const d = Math.hypot(dx, dy), cap = maxThrow(dx, dy);
  if (d > cap) { dx *= cap / d; dy *= cap / d; }
  const P = thrower();
  return { x: P.x + dx, y: P.y + dy, dist: Math.min(d, cap) };
}

const PASS_ARC = { time: 1.18 };   // every pass hangs x as long as its straight-line flight at its ball speed
// the delivery's one path, for the drawn hand and the game ball alike: one smooth arc from the chest hold where the hand was when it began (h0 = [f, y, s],
// the drawn hold; QB_HOLD without one) back and up through the cocked spot by his ear (moving, never stopped there), over the top and into the release
// (THROW_HAND). k = the share of the delivery gone; THROW_ARM.load = the share spent going back. Body frame [f, y, s], a scratch: read it at once
const THROW_B = [0, 0, 0];
const thrBend = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * b + u * u * c;
const thrHerm = (a, ma, b, mb, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b + (u3 - u2) * mb; };
function throwSpot(k, h0) {
  const A = THROW_ARM, C = A.cock, H = QB_HOLD, R = THROW_HAND, L = A.load, V = A.cockV, E = A.relV, a = A.carry;
  if (k < L) {
    const x = k / L, u = thrHerm(0, 1.5, 1, a * L / (1 - L), x);   // (time on the path: quick off the chest, still moving at the cock, the same speed the drive starts with)
    const h = h0 ? h0[0] : H.f, y = h0 ? h0[1] : H.y, s = h0 ? h0[2] : H.s;
    THROW_B[0] = thrHerm(h, C[0] - h, C[0], V[0], u); THROW_B[1] = thrHerm(y, C[1] - y, C[1], V[1], u); THROW_B[2] = thrHerm(s, C[2] - s, C[2], V[2], u);
  } else {
    const x = Math.min(1, (k - L) / (1 - L)), u = a * x + (1 - a) * x * x * x;   // (speeding up into the release)
    THROW_B[0] = thrHerm(C[0], V[0], R.f, E[0], u); THROW_B[1] = thrHerm(C[1], V[1], R.y, E[1], u); THROW_B[2] = thrHerm(C[2], V[2], R.s, E[2], u);
  }
  return THROW_B;
}
// a body-frame spot [f, y, s] (sprite units, his side view: f toward his facing, y down, s out to the camera side) in the world (x, y, z: a scratch, read it
// at once), on the same scales and lean his sprite is drawn with (figK across, figT up from the sprite origin, rotated by lean): the step's held and thrown
// ball, which the drawing paints in his hand. s only shifts it as the side view draws depth; the world never knows which arm is near the camera (MIRROR is per screen)
const BODY_AT = { x: 0, y: 0, z: 0 };
function bodyWorld(P, f, y, s, face, lean) {
  const V = ANAT.view, x0 = f + V.skewArm * s, y0 = y + V.elev * s, c = Math.cos(lean), sn = Math.sin(lean);
  BODY_AT.x = P.x + figX(P, (x0 * c - y0 * sn) * S) * face;
  BODY_AT.y = P.y;
  BODY_AT.z = (P.z || 0) + Math.max(0, figZ(P, -(x0 * sn + y0 * c) * S, figT(P)));
  return BODY_AT;
}
// the held ball's world spot in the step: a body-frame point through bodyWorld, the same spot the drawing paints his hands on (s 0: which arm is near the
// camera is the drawing's depth only). tuckAt = the carry (TUCK3, or its guard spot while he protects it): ball crossing the goal line and tackle spots read it
function bodyBall(h, f, y) { const B = bodyWorld(h, f, y, 0, h.face || 1, 0); ball.x = B.x; ball.y = B.y; ball.z = B.z; }
function tuckAt(h) { const G = h.guard ? TUCK3.guard : TUCK3; bodyBall(h, G.f, G.y); }
// the set throw's one clock for his legs and hips, 0..1 over the delivery (first half: the step at the target, hips open) and the follow-through (the back foot comes through)
function throwK(p) {
  const k = p.act ? Math.min(1, p.act.t / (p.act.dur || 0.3)) : 1; return p.act && p.act.D ? 0.5 * k : 0.5 + 0.5 * k;
}
// his body's lean through a throw (rad, his top toward the target): eased in over the load from standing tall, base + swing at the release, the same for every
// delivery (throwLeanAt: k = the share of the delivery gone); a computer QB who falls away (act.un, set at the release) eases back over unT of the follow-through
const THROW_LEAN = { base: 0.15, swing: 0.12, unT: 0.4 };
const throwLeanAt = k => (THROW_LEAN.base + THROW_LEAN.swing * Math.sin(Math.PI * 0.5 * k)) * smooth01(k / THROW_ARM.load);
function throwLean(P) {
  const a = P.act; if (!a) return 0;
  if (a.D) return throwLeanAt(Math.min(1, a.t / (a.dur || 0.3)));
  const L = THROW_LEAN, un = a.un ? Math.min(1, a.un) * smooth01(a.t / ((a.dur || 0.4) * L.unT)) : 0;
  return L.base + L.swing * Math.sin(Math.PI * throwK(P)) - (L.base + QB_LOOK.unset.lean) * un;
}
// the side he throws to: latched in the step when the delivery starts (act.face) and kept through the follow-through
const throwFace = P => (P.action === 'throw' && P.act && P.act.face) || P.face || 1;
function throwPathAt(P, k) {
  const B = throwSpot(k);
  return bodyWorld(P, B[0], B[1], 0, throwFace(P), throwLeanAt(k));
}
const throwHandAt = P => throwPathAt(P, 1);   // where the ball leaves his throwing hand
// the delivery's length (s): quicker with Quick Release, a touch longer with a rusher bearing down
const deliverT = (P, heat) => THROW_DELIVER.base * (abilOn(P, 'quickRelease') ? ABIL_FX.quickRelease : 1) + THROW_DELIVER.heat * heat;

// the QB turns to face a throw aimed behind him: past `back` yd behind (along the field) he faces back, under `back - hyst` he faces downfield again
const THROW_FACE = { back: 1.0, hyst: 0.5 };
function throwFaceFor(p, tx) {
  const dx = (tx - p.x) / YL;
  return dx < -THROW_FACE.back ? -1 : dx > -THROW_FACE.back + THROW_FACE.hyst ? 1 : (p.face || 1);
}
let throwQueuedAim = null;
let throwQueued = false;   // a throw released before the snap reached the QB: it goes the moment he has the ball (the snap always takes SNAP_FLY)
// a man who stops carrying (throws, is picked off, fumbles) drops his stiff arm: drawPlayer drew one as long as p.stiff stayed set
function stiffClear(p) {
  if (!p) return;
  if (p.stiffLock) { const d = p.stiffLock.d; if (d) { d.stiffBy = null; d.engaged = false; d.reach = false; } p.stiffLock = null; }
  p.stiff = p.stiffTgt = null; p.stiffSet = false;
}
function stiffClearOff() { for (const p of allPlayers()) if (p.team === 'off' && (p.stiff || p.stiffLock)) stiffClear(p); }
let THROW_TO = null;   // (the man the throw is meant for, when that isn't just whoever is nearest the spot: aiThrowTo)
function throwBall() {
  if (oo && oo.cfg && oo.cfg.kind === 'rb' && (pdrDrill() || {}).play !== 'pass') return;   // (1v1 RB vs LB: no passing, unless the drill is a back's pass drill)
  if (state === 'drop' && snapFly && clock < snapFly.dur && thrower() === qb && aim) { throwQueued = true; throwQueuedAim = aim; return; }   // (never an instant snap: the ball isn't in his hands yet)
  throwQueued = false;
  if (qbPastLine()) { aim = null; throwQueuedAim = null; return; }   // (a release once he is past the line throws nothing; his next step makes him the runner (updateQB))
  const t = throwTarget(), bullet = bulletMode, P = thrower(), trick = P !== qb;
  aim = null; ball.forced = false;   // (the computer's QB sets this after a forced throw)
  stiffClear(P);
  if (t.dist < 3 * YD || P.action) return;
  perfTime('throw hl', hsEv, null, ['throw', P]);   // (the release: a long completion's highlight starts here)
  perfTime('throw ann', annThrow, null, [P, t]);   // (the announcers: a deep ball is held until it comes down)
  if (tut) tut.bullet = bulletMode;
  if (trick) {
    if (t.x < P.x - 0.5 * YD) return;   // (a screen catcher just keeps running)
    // a receiver throwing: on the move, rushed, and not a passer: it sprays
    const spd = Math.hypot(P.vx, P.vy), err = (SCREEN.error + Math.min(1, spd / RB_RUN) * MOVING_ERROR + pressure() * 0.08) * t.dist * Math.random(), a = Math.random() * Math.PI * 2;
    t.x += Math.cos(a) * err; t.y += Math.sin(a) * err;
  } else if (qb.x - t.x > TUCK_BACK && qb.x - t.x > Math.abs(t.y - qb.y)) {
    // dragged well backwards (more back than sideways): he pulls it down and takes off
    state = 'run';
    runner = qb;
    runStart = clock;
    qb.speed = Math.hypot(qb.vx, qb.vy);
    msg = 'QB tucks it!  -  ' + RUN_HELP.replace('dive', 'slide');
    return;
  } else if (oo && oo.bare) { msg = 'Nobody out there. Tuck it or run.'; return; }   // (a Career QB's scramble rep: nobody to throw to, a forward release throws nothing)
  thrownPlay = { depth: Math.max(0, (t.x - los) / YL) };   // (for your tendencies)
  playPass = { q: P.src, ay: thrownPlay.depth };   // (for the player stats)
  throwHeat = pressure();   // (a throwaway under pressure gets a SMART THROWAWAY callout)
  const aimX = t.x, aimY = t.y;   // (where he meant it: the intended receiver is picked from this, not from where a miss lands)
  const scramble = state === 'pocket' ? Math.min(1, Math.hypot(qb.vx, qb.vy) / QB_SPEED) : 0;
  // throwing on the run or with a rusher bearing down sprays the ball
  const dots = xfOn(P, 'laserMode') ? 0 : 1, onRun = abilOn(P, 'offPlatform') ? ABIL_FX.offPlatform : 1;   // (Laser Mode: every throw on the money; Off-Platform: no loss on the run / across his body)
  const heatK = abilOn(P, 'iceVeins') ? 0 : abilOn(P, 'pocketFeel') ? ABIL_FX.pocketFeel : 1;   // (Ice Veins: pressure never hurts him late; Pocket Feel: a little less)
  const heat = trick ? 0 : pressure() * heatK * pcrPerkK(P, 'qbTouch'), hitNow = !trick && !!rusherOnQb();
  playPass.heat = heat; if (hitNow) playPass.hit = rusherOnQb();   // (stats: pressured / hit as he threw)
  const clean = !hitNow && heat <= 0;   // (a clean throw: the reticle's height and length, any miss is to the side)
  // (throw accuracy rating: scales the spray; a below-average arm is a little off even set in the pocket)
  const cpuQb = SIDE.ctl.off === 'cpu' || pcrCpuQb() || pcbCpuQb();   // (the computer's QB: their offense, or your own team's QB in a receiver's / back's Career game or combine drill: never the player's throw help)
  const shaky = trick ? 0 : Math.max(0, (pcrCpuQb() ? PCR.wr.qbZ : 0) - rz(P, 'acc')) * ACCURACY_FLOOR, abK = trick ? 1 : abilThrowK(P) * pcrChemK(P) * (PDR && PDR.wrAcc ? PRAC_DRILL.qbAcc : 1);   // (Sharpened Pencil / Extra Credit / Bell Ringer; a CAREER QB's REPS with this receiver)
  // deep balls: a weak arm has to muscle it out there and sprays it; a cannon stays on target (throw power rating)
  const deepK = trick ? 0 : Math.max(0, (t.dist - DEEP_ARM.from * YD) / (MAX_THROW - DEEP_ARM.from * YD));
  const deepErr = deepK * DEEP_ARM.err * Math.max(DEEP_ARM.min, 1 - DEEP_ARM.k * rz(P, 'pow')) * pcrPerkK(P, 'qbDeep');
  // throwing back across his body on the move (rolling one way, throwing the other)
  const qs = Math.hypot(qb.vx, qb.vy), tdx = t.x - P.x, tdy = t.y - P.y, tdl = Math.hypot(tdx, tdy) || 1;
  const across = trick || qs < 0.25 * QB_SPEED ? 0 : Math.max(0, Math.min(1, (-(tdx * qb.vx + tdy * qb.vy) / (tdl * qs) + 0.15) / 0.75)) * Math.min(1, qs / QB_SPEED);
  const backing = trick || state !== 'pocket' ? 0 : Math.min(1, Math.max(0, -(qb.rvx ?? qb.vx ?? 0)) / QB_SPEED);
  const crossField = trick ? 0 : Math.max(0, Math.min(1, (Math.abs(tdy) - CROSS_FIELD.from * FW) / (CROSS_FIELD.span * FW)));
  const slop = SIDE.ctl.off === 'cpu' && !trick ? Math.max(0, 1 / diffX('cpuAcc') - 1) * DIFF_HOOK.slop * t.dist : 0;   // (CPU QB ACCURACY under PRO: even a clean throw of theirs strays)
  let miss = 0;   // (how far the spray moved this throw off its aim, world units: the Career QB's grade reads it)
  if (!(tut && tutStep() && tutStep().target) && !pcrTutPass() && (scramble > 0.1 || heat > 0 || hitNow || shaky || deepErr > 0 || across > 0 || backing > 0.05 || crossField > 0 || slop > 0)) {
    // (under pressure the miss is less predictable: sometimes near-perfect, sometimes way off)
    const wild = hitNow || heat > 0.5 ? Math.random() ** 0.6 * 1.5 : 0.35 + 0.65 * Math.random();
    const tpK = cpuQb ? 1 : diffX('thrPress'), tpE = Math.min(1, tpK);   // (THROW UNDER PRESSURE: x the pressure term; below PRO it also damps every other miss term, so PRO and above are untouched)
    let err = (((scramble * MOVING_ERROR + across * CROSS_BODY * onRun + backing * BACKPEDAL.err * shortK(t.dist) + crossField * CROSS_FIELD.err) * (trick ? 1 : moveAcc(P)) * (1 + SCRAMBLE_QB.err * (trick ? 0 : immobileQB(qb))) * onRun * tpE + (heat * PRESSURE_THROW.err * shortK(t.dist) + (hitNow ? PRESSURE_THROW.hitErr : 0)) * tpK) * (1 - POCKET.accuracy * inPocket()) * ACC_PEN / rm(P, 'acc', 'accuracy') + shaky * tpE + deepErr * tpE) * t.dist * distK(t.dist) * wild * dots * (trick ? 1 : 1 - HANDED.acc * handLat(qb)) * (trick ? 1 : 1 - STEP_ACC * stepUp()) * (trick || (tut && SIDE.off === 'opp') || cpuQb ? 1 : accHelp(P)) * (trick ? 1 : pulseErr(P) * scrambleAwr(aimX, aimY)), a = Math.random() * Math.PI * 2;
    if (aimX < los) err *= BEHIND_LOS.err * Math.max(0.4, rm(P, 'acc', 'accuracy'));   // (a screen / swing behind the line: very accurate, and the rating (divided out above) doesn't change it)
    err *= abK; err /= SIDE.ctl.off === 'cpu' ? diffX('cpuAcc') : cpuQb ? 1 : diffX('thrWin'); if (!cpuQb) err *= ftAccK(); err += slop; if (cpuQb) err *= pcrQbMissK();   // (field tutorial: drive 1 help)   // (CPU QB ACCURACY / THROW ACCURACY WINDOW)
    err = Math.min(err, MISS_CAP * YL);
    miss = err;
    const ux = tdx / tdl, uy = tdy / tdl, x0 = t.x, y0 = t.y;
    const missAt = ang => {
      // (the miss is mostly short of where he was aiming: along the throw it falls short ACC_SHORT of the time)
      const along = clean ? 0 : Math.abs(Math.cos(ang)) * err * (Math.random() < ACC_SHORT ? -1 : 1), side = Math.sin(ang) * err;
      const mx = x0 + ux * along - uy * side, my = y0 + uy * along + ux * side;
      // (a miss never turns the ball around: it stays within ~60 degrees of where he aimed and never lands behind him)
      const vx = mx - P.x, vy = my - P.y, fwd = Math.max(0.35 * tdl, vx * ux + vy * uy), latK = hitNow ? 0.55 : 1.7, lat = Math.max(-latK * fwd, Math.min(latK * fwd, -vx * uy + vy * ux));   // (hit as he throws: it still goes to the same general area)
      const mx2 = P.x + ux * fwd - uy * lat;   // (a sideways throw's miss could swing back behind the passer: a ball aimed forward of him never lands behind him)
      return { x: aimX >= P.x ? Math.max(mx2, P.x + 0.5 * YD) : mx2, y: P.y + uy * fwd + ux * lat };
    };
    // a miss is a miss: it never drops into the hands of a receiver he wasn't throwing to (re-rolled away from them; the least-bad roll if all are close)
    const T0 = tdl / BALL_SPEED * PASS_ARC.time, proj = r => ({ x: r.x + (r.vx || 0) * T0 * 0.7, y: r.y + (r.vy || 0) * T0 * 0.7 });
    const pool = catchers().filter(r => !r.isPasser && r !== P), aimed = pool.reduce((b, r) => Math.hypot(proj(r).x - x0, proj(r).y - y0) < Math.hypot(proj(b).x - x0, proj(b).y - y0) ? r : b, pool[0]);
    const others = pool.filter(r => r !== aimed).map(proj), gap = m => others.reduce((g, o) => Math.min(g, Math.hypot(o.x - m.x, o.y - m.y)), Infinity);
    let best = missAt(a), bg = gap(best);
    for (let i = 0; i < (SIDE.ctl.off === 'cpu' ? MISS_AVOID.tries : Math.round(MISS_AVOID.tries * diffX('astThrow'))) && bg < MISS_AVOID.range * YD; i++) { const m = missAt(Math.random() * Math.PI * 2), g = gap(m); if (g > bg) { best = m; bg = g; } }
    t.x = best.x; t.y = best.y;
  }
  const D = { P, t, miss, bullet, trick, aimX, aimY, heat, hitNow, hitNew: false, grounded: false, crossField, to: THROW_TO };
  THROW_TO = null;
  hitShortRoll(D);
  // the delivery: everything aimed is decided now, the ball leaves deliverT s later from his hand (the QB's real throws; the scripted
  // tutorial / cold open / camp reps throw at once). deliverTick launches it; a rusher who gets there first makes it the hit-as-he-throws
  if (!trick && P === qb && oxLive()) {
    P.action = 'throw'; P.act = { t: 0, dur: deliverT(P, heat), D, cvx: P.vx || 0, cvy: P.vy || 0, face: throwFaceFor(P, aimX) };
    qb.cradle = false;
    return;
  }
  launchPass(D);
}
// hit as he lets it go: it comes up short, and now and then he just drives it into the ground in front of him
function hitShortRoll(D) {
  const P = D.P, t = D.t;
  if (!D.hitNow || D.aimX < los) return;   // (a quick throw behind the line still gets there)
  const k = Math.random() < PRESSURE_THROW.ground ? (D.grounded = true, 0.08 + Math.random() * 0.12) : 1 - PRESSURE_THROW.hitShort * Math.random();
  t.x = P.x + (t.x - P.x) * k; t.y = P.y + (t.y - P.y) * k;
}
// the delivery's clock (the QB's 'throw' act while a.D is set): he carries some of his momentum through it, and the ball leaves at its end, or at once
// when a rusher gets to him first (holdForThrow: a.D.hitNew), as a hit-as-he-throws duck
function deliverTick(p, a, dt) {
  a.t += dt;
  if (state !== 'drop' && state !== 'pocket') { p.action = null; p.act = null; return; }
  if (state === 'pocket') { const k = THROW_DELIVER.carry; p.x += a.cvx * k * dt; p.y += a.cvy * k * dt; clampField(p); }
  if (!a.D.hitNew && a.t < a.dur) return;
  const D = a.D;
  if (D.hitNew && !D.hitNow) { D.hitNow = true; hitShortRoll(D); }
  launchPass(D);
}
const passSpd = (P, d, bullet) => (bullet ? bulletSpeed(d) : BALL_SPEED) * (1 + STEP_UP * stepUp()) * (pcbCpuQb() ? ARM_RANGE.speedMax : Math.min(ARM_RANGE.speedMax, rm(P, 'pow', 'armPower'))) * gameSpd();   // (a clean set throw's real ball speed over d px: what a lead has to be worked out from, 17 pcrLead)
function launchPass(D) {
  const { P, t, bullet, trick, aimX, aimY, hitNow, grounded, crossField } = D, heat = D.heat;
  P.face = trick ? Math.sign(t.x - P.x) || P.face : throwFaceFor(P, aimX);   // (the QB faces where he meant to throw: downfield, or back for a pass aimed behind him; judged from the aim, not a miss)
  perfTime('throw sfx', throwSfx, null, [bullet]);   // (a spike line on the release names the sound if it is the cost)
  const tl = Math.hypot(t.x - P.x, t.y - P.y) || 1;
  for (const d of back7) { d.diveRolled = false; d.divePick = false; d.userJump = null; }
  for (const d of dl) {
    d.engagedAtThrow = d.engaged; d.batRolled = false; d.leapBat = false; d.tipArms = false; d.tipK = 0; d.userJump = null;
    d.freezeUntil = clock + DL_BALL.freeze;   // (lineToBall: stops dead, then goes for the ball)
    // a lineman who's come free in the throwing lane very rarely leaps to get a hand up (never on a deep lob)
    if (d.engaged || d.action) continue;
    const u = ((d.x - P.x) * (t.x - P.x) + (d.y - P.y) * (t.y - P.y)) / tl;
    const perp = Math.abs((d.x - P.x) * (t.y - P.y) - (d.y - P.y) * (t.x - P.x)) / tl;
    const odds = (bullet ? DL_LEAP.bullet : tl > DL_LEAP.deep * YL ? 0 : DL_LEAP.lob) * (SIDE.ctl.off === 'cpu' ? DL_LEAP.userDef : 1);   // (when you're on defense, the computer's linemen tip fewer of the other side's passes... yours)
    if (u > 0 && u < DL_LEAP.lane * YD && perp < 1.6 * YD && Math.random() < odds) {
      d.action = 'jump'; d.act = { t: 0, dur: JUMP_TIME, h: 14 * S }; d.leapBat = true;
    }
  }
  const windK = grounded ? 1 : wxThrow(P, t, bullet);   // (wind: carries the ball along / across, faster with it, slower into it)
  const dist = Math.hypot(t.x - P.x, t.y - P.y), speed = (bullet ? bulletSpeed(dist) : BALL_SPEED) * windK * (1 + STEP_UP * stepUp()) * (trick ? SCREEN.speed : 1) * (pcbCpuQb() ? ARM_RANGE.speedMax : Math.min(ARM_RANGE.speedMax, rm(P, 'pow', 'armPower'))) * gameSpd()   // (a cannon's ceiling is capped; GAME SPEED slider = ball speed; a receiver's combine drill: the full arm)
              * (1 - PRESSURE_THROW.power * heat - (hitNow ? PRESSURE_THROW.hitPower : 0));
  const H = throwHandAt(P), duck = hitNow ? 1 : heat > 0.5 ? (heat - 0.5) * PRESSURE_THROW.duck * 2 : 0;   // (a wounded duck: it dies short and hangs)
  if (duck > 0 && !grounded) { const k = 1 - PASS_AIR.duckShort * duck; t.x = H.x + (t.x - H.x) * k; t.y = H.y + (t.y - H.y) * k; }
  ball = {
    x: H.x, y: H.y, z: H.z, inAir: true, loose: false, live: false, age: 0, bullet, rot: 0, spin: 0, duck, miss: D.miss,
    fx: H.x, fy: H.y, tx: t.x, ty: t.y,
    p: 0, T: dist / speed * (grounded ? 1 : PASS_ARC.time) * (1 + CROSS_FIELD.time * crossField) * (1 + PASS_AIR.duckT * duck), h: 0, z0: H.z, zE: 0, drag: 0,
  };
  passArc(ball, grounded);
  dcThrowNote(aimX);
  if (trick) {
    // the screen catcher lets it go: he's a passer now, not the ball carrier
    P.hasBall = false; runner = null; passer = null; passerMode = false; P.isPasser = true;
  }
  tgt = D.to || catchers().filter(r => !r.isPasser).reduce((best, r) => {
    const d = Math.hypot(r.x + r.vx * ball.T * 0.7 - aimX, r.y + r.vy * ball.T * 0.7 - aimY);
    return d < best.d ? { r, d } : best;
  }, { r: recs[0], d: Infinity }).r;
  tgt.catchMode = null;
  pstThrow();
  for (const r of catchers()) { r.jumpPress = null; r.divePress = null; r.jumpQ = 0; r.toe = null; r.toeQ = null; }
  // eyes up once it's in the air: on the ball if the receiver is near him, else on the receiver
  for (const d of back7) { d.eyes = Math.hypot(d.x - tgt.x, d.y - tgt.y) < DB_SKILL.look * YD * Math.min(1.5, dbSkill(d)) ? 'ball' : 'receiver';
    if (d.eyes === 'ball' && d.man && d.headTo !== 'ball' && Math.random() > Math.min(1, (d.hips === 'trail' ? DB_TURN.locateTrail : DB_TURN.locate) * covOf(d))) d.eyes = 'receiver';   // (a man DB who hasn't turned his head finds the ball late: no ball-eyes bonus on PBU / picks)
    d.tipArms = false; d.tipK = 0; }   // (a ball hawk turns for it from further off)
  const unK = P === qb && qbpOn() ? qbpUnset() : 0;   // (the computer QB's feet at the release: unset = he falls away, looks only)
  state = 'flight';
  qb.cradle = false; qb.ready = false;
  for (const q of [P, ...ols, ...(catchers().includes(rb) ? [] : [rb]), ...recs.filter(r => r.teBlock)]) { const sp = Math.hypot(q.vx || 0, q.vy || 0); q.coast = sp > QB_COAST.min * YD ? { vx: q.vx, vy: q.vy, t: 0 } : null; }   // (the QB and the blockers keep their momentum after the release: no freezing)
  const thF = throwFace(P);           // (the delivery's latched side carries on into the follow-through)
  P.action = 'throw';                 // follow-through: throwing arm out in front
  P.act = { t: 0, dur: 0.4 * (abilOn(P, 'quickRelease') ? ABIL_FX.quickRelease : 1), face: thF };
  if (unK > QB_LOOK.unset.min) P.act.un = unK;
  // a bullet on the move is sometimes slung sidearm: lower release, the arm whipped round flat
  const slingSp = Math.hypot(P.vx || 0, P.vy || 0) / YD;
  if (bullet && !grounded && Math.random() < (slingSp >= SIDEARM.run ? SIDEARM.moving : SIDEARM.still)) P.act.side = true;   // (a sidearm sling: its own follow-through, the ball leaves the same hand spot)
  else if (dl.some(d => d.leapBat && d.action === 'jump' && Math.hypot(d.x - P.x, d.y - P.y) < THROW_LOOK.laneYd * YD)) P.act.lane = true;   // (`dist` is this function's own throw length here, a number)   // a lineman up with his hands in the lane (DL_LEAP, above): the arm drops, slung flat round him (looks only)
  else if (handLat(P) < -THROW_LOOK.cross) P.act.cross = true;   // on the move toward his off-hand side: thrown across his body (looks only)
  ball.z = ball.z0;   // (the arc's own start (updateFlight at p = 0): a paint before the first flight step shows it at his hand, never on the turf)
  msg = (trick ? 'TRICK PLAY!  ' : '') + (bullet ? 'Bullet!  ' : '') + `To ${who(tgt)}  -  W jump  S dive  A run catch  D one hand`;
  ball.wob = false;   // (looks only: a throw hit as it leaves wobbles, hitAsHeThrows)
  if (!trick) hitAsHeThrows();
}

function dirFrom(up, dn, left, right) {
  let x = 0, y = 0;
  if (left) x += 1;
  if (right) x -= 1;
  if (up) y -= 1;
  if (dn) y += 1;
  const d = Math.hypot(x, y);
  return d ? { x: x / d, y: y / d } : null;
}
const arrowDir = () => dirFrom(keys.ArrowUp, keys.ArrowDown, keys.ArrowLeft, keys.ArrowRight);
// the QB in the pocket hasn't got a sprint: A moves him forward (toward the line) like the left arrow; the computer's CPU2 QB walks to his launch spot
// (qbpDir: direction + pace k) unless a scramble rule's keys have taken over
const pocketDir = () => qbpOn() && !qbpKeys() ? qbpDir() : dirFrom(keys.KeyW || keys.ArrowUp, keys.KeyS || keys.ArrowDown,
                                keys.KeyA || keys.ArrowLeft, keys.KeyD || keys.ArrowRight);

// out the moment any part of a shoe (stride included) touches the inner edge of the white boundary paint
const OOB_FOOT = 7 * S;
const feetInBounds = p => p.y >= Y_MIN + OOB_FOOT && p.y <= Y_MAX - OOB_FOOT && p.x <= FIELD + ENDZONE - OOB_FOOT && p.x >= -ENDZONE + OOB_FOOT;
const ballLandsOut = () => ball.y + 12 * S < 0 || ball.y + 12 * S > FW || ball.x > FIELD + ENDZONE;   // (where it really comes down: passAt carries it on past the spot)
const yardsFrom = x => Math.round((x - los) / YL);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toSideline = p => Math.min(p.y - Y_MIN, Y_MAX - p.y);
const catchRadius = w => CATCH_RADIUS * (toSideline(w) < SIDELINE_ZONE ? SIDELINE_REACH : 1) * reachK(w) * (abilOn(w, 'bigTarget') ? ABIL_FX.bigTarget : 1)
  * (ball && !ball.bullet && abilOn(thrower(), 'moonball') && Math.hypot((ball.tx || 0) - (ball.fx || 0), (ball.ty || 0) - (ball.fy || 0)) >= ABIL_FX.moonball.yd * YL ? ABIL_FX.moonball.r : 1)
  * (ball && !ball.bullet && xfOn(thrower(), 'paperAirplane') ? ABIL_FX.paperAirplane : 1);   // (Big Target; Moonball: a long lob gives him more room)

// Ends the play and works out the next down. kind: 'td' or 'turnover' start a new drive.
let firstDownBig = false;    // that first down was an important one (the crowd cheers when he signals it)
let firstDownCall = false;  // first down just made (the crowd, the banner, the celebration roll)
let patMode = null;   // after a touchdown: 'choose' (kick it or go for two), then 'kick' or 'two' for the try itself
let patNext = false;  // a touchdown was just scored: the extra point decision comes next (never in a Career key drive: the touchdown ends it, pcrColTick)
// a click may only skip a finished play once the carrier is on the turf and CLICK_DELAY ms have passed
let doneAt = 0;
const CLICK_DELAY = 1000;
const DEF_CLICK_DELAY = 1300;   // on defense (you on their drive) the next play can't be called up for this long (ms)
const playSettled = () => performance.now() - doneAt >= (SIDE.ctl.off === 'cpu' && !tut ? DEF_CLICK_DELAY : CLICK_DELAY) &&
  !allPlayers().some(p => p.hasBall && p.action === 'down' && p.act && p.act.fall && p.act.t < (p.act.slide || 0.4));   // (a celebration never holds the next play up: any key or tap skips it, celebSkip)
const SNAP_FLY = { gun: 0.42, center: 0.2, pistol: 0.42 };   // seconds the snap takes to reach the QB (the computer's QB waits for it); pistol = the gun's time for now (a real 4-yd snap is nearer 0.3)
// the snap's look (scrimmage plays; punts and field goals keep their own). x = yd the ball sits ahead of the center's spot before the snap, z = sprite units above the turf;
// uc / gun = where the QB takes it, sprite units from his hips [ahead, up] (under center: between his hands under the center's seat; gun / pistol: between belt and chest);
// arc = the gun snap's rise (sprite units), spin = its spiral (rad/s); ucLet / gunLet = share of the flight the center's hand stays on the ball (then it comes up to block);
// close = share of the flight after which the QB's hands close on it; bring = s he takes to bring it up to his chest
const SNAP_LOOK = { vary: { chest: 3, low: 0.12, lowZ: -2.5, high: 0.1, highZ: 7, rate: 0.5 },   // vary = the gun snap's height vs gun[1]: chest units up mostly, `low` share at lowZ, `high` share at highZ
  x: 0.45, z: 2.2, uc: [9.75, -0.25], gun: [7.75, 3.25], arc: 3, spin: 30, ucLet: 0.8, gunLet: 0.3, close: 0.45, bring: 0.22, headUp: 0.5 };   // headUp = share of his lean the center's head undoes
// this snap's height, rolled once at the snap from a hash (no random number): in the gun mostly at the chest, now and then low (he scoops it) or high
// (hands up by his helmet); under center it is always in his hands (0)
function snapHeight() {
  if (!shotgun || (oo && oo.cfg)) return 0;
  const S2 = SNAP_LOOK.vary, cen = olAt(2), h = tlH(runPid, (cen && cen.num) | 0, 71), k = cen ? 1 / rm(cen, 'blk', S2.rate) : 1;   // (a better center: fewer off-target snaps)
  return h < S2.low * k ? S2.lowZ : h > 1 - S2.high * k ? S2.highZ : S2.chest;
}
// the ball in the center's hand / on its way back to the QB. Sets ball x / y / z / rot (+ snapNose for the gun's spiral) and the two men's hand timers; false = no snap going on
function snapBall() {
  const cen = olAt(2);
  if (qb) { qb.snapIn = null; if (state === 'run') qb.snapK = 0; }   // (a run play: updateQB isn't there to clear it)
  if (cen) cen.snapArm = null;
  if (!cen || !qb || qb.hasBall || kickoffPlay || tut || (oo && oo.cfg)) return false;   // (the tutorial / 1v1: the QB starts with the ball, as in every cast with no center)
  const live = !!snapFly && (state === 'drop' || state === 'pocket' || state === 'run');
  if (live && clock >= snapFly.dur) { if (clock - snapFly.dur < SNAP_LOOK.bring) qb.snapIn = clock - snapFly.dur; return false; }
  if (state !== 'pre' && !live) return false;
  snapPath(cen, qb, state === 'pre' ? null : clock / snapFly.dur, shotgun);
  return true;
}
// the ball's spot k (0-1) of the way from the center `cen` to the QB `q` (k = null: still in the center's hand, on the turf)
function snapPath(cen, q, k, gun) {
  const gx = cen.x + figX(cen, SNAP_LOOK.x * YD), gz = SNAP_LOOK.z * S - FOOT;   // (on the turf under his hand)
  if (k == null) { ball.x = gx; ball.y = cen.y; ball.z = gz; ball.rot = 0; cen.snapArm = 0; return; }
  const T = gun ? SNAP_LOOK.gun : SNAP_LOOK.uc, tx = q.x + figX(q, T[0] * S) * q.face, tz = q.z + figZ(q, (T[1] + ((snapFly && snapFly.hz) || 0)) * S);
  ball.x = gx + (tx - gx) * k; ball.y = cen.y + (q.y - cen.y) * k;
  ball.z = gz + (tz - gz) * k + (gun ? Math.sin(Math.PI * k) * SNAP_LOOK.arc * S : 0);
  if (gun) { ball.snapNose = Math.atan2(-(tz - gz) - Math.PI * SNAP_LOOK.arc * S * Math.cos(Math.PI * k), tx - gx); ball.spiral = clock * SNAP_LOOK.spin; ball.rot = 0; }   // (a low spiral back through his legs)
  else ball.rot = k * Math.PI / 2;   // (under center: lifted back with a quarter turn)
  cen.snapArm = k; q.snapK = Math.max(0.001, k);
}
let snapFly = null;      // { dur, hz } while the ball is on its way from the center (hz = sprite units above / below the QB's catch spot)
let playWho = '';        //"Caught by X (from Y)" / "X ran the ball" for the line under the scoreboard
let stopClock = false;   // set by incomplete(): no runoff after this play
// a kick play worth a replay on BIG PLAYS: a block, a turnover / muff / onside recovery, a return touchdown, a long return, a long or clutch field goal (ST_BIG)
function stBigPlay(text, next, kind, clutch, ret) {
  if (kind === 'td' || kind === 'turnover' || /BLOCK|FUMBLE|MUFF|ONSIDE|RETURN TD/i.test(text)) return true;
  if (kind === 'fg') return !!clutch || (patMode !== 'kick' && kickDistance() >= ST_BIG.fgYd);
  if (ret && rb && rb.retFromPid === runPid && rb.retFrom != null && Number.isFinite(next) && next > 0) return (next - rb.retFrom) / YL >= ST_BIG.ret;
  return false;
}
function endPlay(text, next, kind) {
  perfNote('endPlay');   // (FRAME TIMES spike tag)
  ocBustNote();   // (a concept run wrong gets its "?")
  if (!game.penPick && typeof cpu2Note === 'function') cpu2Note(next != null ? next - los : 0);   // (the computer's game plan remembers)
  const pick = game.penPick, pq = pick && game.penQ;   // (the second pass, after the flag's accept / decline: penTick)
  if (pq) state = pq.st;
  playEndedAt = performance.now();
  const clutch = kind === 'fg' && bigKick();   // (a late kick that ties or wins it: asked before the points go up; the kicker's celebration)
  const wasKickoff = kickoffPlay || puntRet || puntRetPlay;   // (kick and punt returns aren't rushes)
  const hadFlag = !pq && !tut && (!!flagPen || !!rbpPen);   // (a flag already on the turf: it must be explained, penWaved if it comes to nothing)
  let pen = !wasKickoff && (rbpPenalty(kind, next) || flagPenalty(kind, next) || kproPenalty());
  if (hadFlag && !pen) { flagPen = null; rbpPen = null; try { penWaved(); } catch (e) {} text += "  -  flag picked up"; }   // (the top bar says it too)   // (run-block holding: the play comes back, replay the down; pass-pro holding / pass interference / roughing (flagPenalty); a kick rusher offside: 5 yards, kick it again)
  if (pen && !pen.dead && !pq && penAsk(text, next, kind, pen)) return;   // (parked on game.penQ until the fouled side chooses)
  if (pracLive()) pracDrillRep(text, next, kind);   // (a practice drill: the rep's score; its next rep comes from the step, 12's practice drills)
  if (pq) { pen = pick === 'accept' ? pq.pen : null; game.penDeclined = pick !== 'accept'; game.penPick = null; game.penQ = null; if (!pen) text += '  -  flag declined'; }
  if (pen) { text = pen.text; next = los; kind = ''; if (pen.dead || !pq) try { let ln = ''; try { ln = penResLine(penOut({ pen }), penMine()); } catch (e) {} penBanner(pen, null, ln); } catch (e) {} }   // (a dead-ball flag says what and on whom too; + what it means now, and a live foul settled without a choice gets one too)   // (a dead-ball flag says what and on whom too)
  else celebWhistle(text, kind);   // (celebrations: a blocked kick, a pick, a recovery, a sack)
  if (pen && pen.fouled === 'off' && game.secs <= 0 && patMode === null && !game.over) game.untimed = 1;   // (a foul on the defense as time runs out: the offense gets one untimed down; a foul on the offense ends the period)
  if (!pen && !kind && /SACKED/.test(text) && state !== 'done') sackCall();   // (whatever path ended it: the banner is up at the whistle)
  for (const p of allPlayers()) if (!p.hasBall) { p.tipArms = false; p.tipK = 0; p.reach = false; p.overShoulder = false; }   // (the pass is dead: nobody keeps his hands up for a catch / tip that didn't happen)
  kickoffPlay = false;
  // BROKEN UP is only called once the pass is dead: incomplete, or picked (never on a ball that was tipped, and might still be caught)
  if (ball.pbu && !ball.tipped && (/incomplete/i.test(text) || /INTERCEPT/i.test(text))) popup(ball.pbu.p, 'BROKEN UP', ball.pbu.col);
  if (ball.pbu) ball.pbu = null;
  if (!wasKickoff && state !== 'done' && !(pen && pen.dead)) tendPlay(text, next, kind);   // (your tendencies)
  if (!wasKickoff && patMode === null && !tut && kind !== 'fg' && kind !== 'fgmiss' && kind !== 'punt' && state !== 'done') { wearPlay(); xfLive(text, next, kind); moraleDecayPlay(); }
  else if (!tut && (kind === 'fg' || kind === 'fgmiss' || wasKickoff || kind === 'punt')) xfKickEnd(text, kind);   // (kicker / punter star factor counts)   // (hidden stamina + X-Factors; morale drifts back toward 50)
  // special teams (kicks, punts, returns) count toward neither the stats nor the weekly goals
  if (!tut && !(rec && rec.replaying)) {   // special teams / defense weekly goals
    if (wasKickoff && rb && rb.retFromPid === runPid && rb.retFrom != null && SIDE.ctl.off !== 'cpu' && !/TOUCHBACK/i.test(text)) {   // your kick / punt return (a touchback is not return yardage)
      goalEvent('retyd', Math.max(0, Math.round(((kind === 'td' ? FIELD : Number.isFinite(next) ? next : rb.retFrom) - rb.retFrom) / YL)));
      if (kind === 'td') goalEvent('sttd');
    }
    if (kind === 'fg' && patMode === null && SIDE.ctl.off !== 'cpu') { goalEvent('fg'); goalEvent('fglong', Math.round(kickDistance())); }
    if (kind === 'turnover' && SIDE.ctl.off === 'cpu') {   // you took it away from them
      const pick = !ball.scoopReturn && /INTERCEPT|PICK SIX/i.test(text), fum = !pick && (ball.scoopReturn || /FUMBLE/i.test(text));
      goalEvent('dto'); if (pick) goalEvent('dint'); if (fum) goalEvent('dfum');
      if (/PICK SIX|SCOOP AND SCORE/.test(text)) goalEvent('dtd');
      if (/PICK SIX/.test(text)) achEvent('pick6');
    }
    achPlayEnd();   // (achievements: biggest deficit / the half's deficit)
  }
  const kickPlay = wasKickoff || patMode === 'kick' || kind === 'fg' || kind === 'fgmiss' || kind === 'punt';   // (special teams: their own big-play rule, stBigPlay)
  if (rec && kickPlay && stBigPlay(text, next, kind, clutch, wasKickoff)) rec.big = true;
  if (wasKickoff && rb) rb.retFromPid = null;
  if (rec && (kind === 'td' || /TOUCHDOWN|PICK SIX|PUNT RETURN TD/.test(text))) rec.td = rec.big = true;   // (for the replays setting)
  if (rec && !kickPlay && (kind || /INTERCEPT|FUMBLE|TURNOVER|PICK SIX/i.test(text))) rec.big = true;   // (turnovers are big plays)
  // consecutive runs (the line tires, the defense keys on it); a pass, a kick or a new drive resets it
  runStreak = !wasKickoff && isRunPlay && patMode === null && !tut ? runStreak + 1 : 0;   // (not in the tutorial)
  if (!wasKickoff && patMode === null && !tut) passStreak = isRunPlay ? 0 : passStreak + 1;
  // QB runs (scrambles past the line or tucking it): the defense keys on him; other plays cool it off one step at a time
  const qbRan = !wasKickoff && !isRunPlay && patMode === null && !tut && runner === qb && qb.x > los;
  qbRunStreak = qbRan ? Math.min(QB_RUN_STREAK.max, qbRunStreak + 1) : Math.max(0, qbRunStreak - QB_RUN_STREAK.cool);
  if (!game.revRedo) pstSpecial(text, next, kind);
  if (!wasKickoff && !(pen && pen.dead) && !game.revRedo) { pstPlay(text, next, kind); if (patMode === null) simFormNote(SIDE.off, kind === 'turnover' || !Number.isFinite(next) ? 0 : (next - los) / YL, kind === 'turnover' ? 1 : 0, 1, 0); }   // (the game so far, for simmed drives)   // (a dead-ball flag is no play; a touchdown given after review is not counted twice)
  else playPass = null;
  recLive();   // (records that fell this play)
  hsScoreRec(text, next, kind);   // (the halftime reel: how good a highlight was it)
  annPlayEnd(text, next, kind, wasKickoff, pen);   // (the announcers: the result, or a crazy play's call)
  try { crowdPlayEnd(text, next, kind, wasKickoff, pen); } catch (e) {}   // (the crowd logic: momentum, restless, carry, its reactions)
  // the play's yardage floats up over whoever had it (+7 YDS / -3 YDS); nothing on incompletions or turnovers
  const gainer = runner || (playCatcher && playCatcher.hasBall ? playCatcher : null) || (/SACKED/.test(text) ? qb : null) ||
    (['drop', 'pocket', 'run'].includes(state) && !ball.inAir && !ball.loose && kind !== 'punt' && kind !== 'turnover' ? qb : null);   // (a scrambling QB carries the ball without hasBall)
  playWho = '';   // (who ran it / who caught it: shown under the scoreboard, names hidden or not)
  if (!wasKickoff && gainer && kind !== 'fg' && kind !== 'fgmiss' && !/incomplete/i.test(text)) {
    const nm = p => p.name || ('#' + (p.num || '?'));
    playWho = gainer === playCatcher ? `Caught by ${nm(gainer)}${qb && qb !== gainer ? ' (from ' + nm(qb) + ')' : ''}` : gainer === qb && /SACK/i.test(text) ? `${nm(gainer)} was sacked` : gainer === qb ? `${nm(gainer)} ran it` : `${nm(gainer)} ran the ball`;
  }
  if (!wasKickoff && patMode === null && gainer && kind !== 'turnover' && kind !== 'fg' && kind !== 'fgmiss' && !/incomplete/i.test(text) && !pcrTutLive()) {   // (a Career tutorial rep is a drill: its whistles spot the ball at the line, no yardage to show)
    const yds = Math.round(((kind === 'td' ? FIELD : next) - los) / YL);
    yardsTag = { p: gainer, text: `${yds > 0 ? '+' : ''}${yds} YDS`, color: yds > 0 ? '#ffffff' : yds < 0 ? '#ff6b6b' : '#dddddd', t: 0 };   // (its own tag, above any callout)
  }
  state = 'done'; doneAt = performance.now();
  if (/incomplete/i.test(text) && !pen) ball.incDone = doneAt;   // (any incompletion: the camera stays on the ball, updateCamera)
  aim = null;
  firstDownCall = false;
  // a kickoff return: he's down, and that's where you start (1st and 10). Brought out of the end zone and
  // then taken down back in it: a safety (handled below). Never out of it: a touchback.
  const kickSafety = wasKickoff && !kind && next <= 0 && !kickCaughtEZ;   // (caught outside the end zone and dead in it: a safety)
  if (wasKickoff && !kind && !/PICK SIX/.test(text) && patMode === null && !kickSafety) {
    const at = next <= 0 ? kickTB() * YL : Math.max(YL, Math.min(FIELD - YL, next));
    if (next <= 0) text = 'Down in the end zone: TOUCHBACK';
    nextLos = at; nextDown = 1; nextLtg = Math.min(FIELD, at + 10 * YL);
    msg = `${text}  -  click`;
    pendingSim = null;
    game.lastRunoff = game.runoff = game.runoffTotal = 0;
    checkQuarterEnd();   // a return that ends with zeros on the clock ends the quarter / half / game
    try { refEnd({ relay: true, spot: at, tb: /TOUCHBACK/i.test(text), fair: /fair catch/i.test(text), oob: /out of bounds|pushed out|stepped out/i.test(text), period: game.secs <= 0 || !!game.over, far: /TOUCHBACK/i.test(text) }); } catch (e) {}   // (the officials spot it; touchback / fair catch / out of bounds signals)
    sndLater(whistle, 150);
    if (tut && twoP && twoP.koOnly) { tutEvent('kickoff'); tut.koUnflip = true; msg = 'Click for the next play'; }   // (the kickoff lesson: its live return is the end, then the sides go back; the click's tutNext moves on, so the "play defense?" card comes up once it is your ball again)
    return;
  }
  // the conversion try: one play (or one kick) and it's over, then the other team's drive
  if (patMode === 'kick' || patMode === 'two') {
    const made = patMode === 'kick' ? kind === 'fg' : kind === 'td';
    const pts = made ? (patMode === 'kick' ? 1 : 2) : 0;
    game.pts[SIDE.off] += pts;
    msg = patMode === 'kick' ? (made ? 'EXTRA POINT IS GOOD  -  1 point  -  click' : 'The extra point is no good  -  click')
                             : (made ? 'TWO-POINT CONVERSION IS GOOD  -  2 points  -  click' : 'The two-point try fails  -  click');
    if (kind === 'turnover') msg = `${text}  -  click`;
    if (!made && /^Blocked kick|BLOCKED/.test(text)) { msg = `The extra point is BLOCKED  -  click`; if (kind !== 'turnover') showBanner('BLOCKED!'); }
    else if (!made && patMode === 'kick' && kind !== 'turnover') showBanner('MISSED!');   // (red = your kick, green = theirs, white two-player: showBanner's own side colors)
    if (made && patMode === 'kick') { showBanner("IT'S GOOD!", '#7dff8a', '#0a3a14', who(rb) || 'Extra point'); celebAsk(clutch ? 'bigKick' : 'pat', rb); }
    try { refEnd({ made: made && patMode === 'kick', miss: !made && patMode === 'kick' && kind !== 'turnover' && !/BLOCK/i.test(text), td: made && patMode === 'two' }); } catch (e) {}   // (officials' signals)
    patMode = null;
    if (game.ot && game.quarter >= 5 && !game.over) { game.ot.done[SIDE.off] = true; game.ot.score = game.blue + game.red; otCheck(SIDE.off); }   // (overtime: your possession's over)
    checkQuarterEnd();   // (a touchdown on the last play: now the clock's run out)
    newDrive();
    pendingSim = game.over ? null : { how: 'kickoff' };
    game.lastRunoff = game.runoff = game.runoffTotal = 0;
    if (made) crowdCheer(0.7);
    sndLater(whistle, 150);
    return;
  }
  let note = '';
  next = refBadSpot(next, kind, pen);   // (the officials' spot; the true one is kept on game.truth, the stats above already used it)
  if (pen) { nextLos = pen.spot; nextDown = pen.first ? 1 : down; nextLtg = pen.first ? Math.min(FIELD, pen.spot + 10 * YL) : lineToGain; }
  else if (kind) newDrive();
  else if (next <= 0) { note = `SAFETY  -  2 points for ${teamName('RED')}, you kick off to them`; game.pts[SIDE.def] += 2; if (season && SIDE.def === 'you') achEvent('dsafe'); newDrive(); showBanner('SAFETY!'); celebAsk('safety', celebFlags.tk ? celebFlags.tk.p : [...dl, ...back7].sort((a, b) => dist(a, ball) - dist(b, ball))[0]); }
  else if ((next + BALL_TIP >= lineToGain || (ballFar + BALL_TIP >= lineToGain && ballFar > los && next > los)) && next > los) {   // (any part of the ball past the marker, even if it was spotted short of it)
    note = 'FIRST DOWN';
    firstDownCall = true;
    if (!tut) showBanner('FIRST DOWN!', '#ffd94a', '#3a2a00');   // (yellow yours; showBanner turns it red for theirs when you play defense)
    nextLos = next; nextDown = 1; nextLtg = Math.min(FIELD, next + 10 * YL);
  } else if (down >= 4) { note = 'Turnover on downs'; newDrive(); showBanner(/^Blocked kick/.test(text) ? 'BLOCKED!' : 'TURNOVER ON DOWNS'); }
  else { nextLos = next; nextDown = down + 1; nextLtg = lineToGain; }
  msg = `${text}${note && !(note === 'Turnover on downs' && /^Blocked kick/.test(text)) ? '  -  ' + note : ''}  -  click`;   // (a blocked kick reads BLOCKED, not turnover on downs)
  // six; the point after comes next (with zeros on the clock only if it can still decide the game)
  // (a touchdown always gets its try, even with 0:00 on the clock; except in overtime when it ends the game)
  if (kind === 'td') { game.pts[SIDE.off] += 6; patNext = !game.over && !ooSb() && !pcrKeyGo() && !(game.quarter >= 5 && game.ot && game.ot.done[SIDE.def] && game.blue > game.red); }
  if (kind === 'fg') { game.pts[SIDE.off] += 3; crowdCheer(0.9); showBanner("IT'S GOOD!", '#7dff8a', '#0a3a14', who(rb) || 'Field goal'); celebAsk(clutch ? 'bigKick' : 'fg', rb); }
  else if (kind === 'fgmiss') { crowdCheer(0.6, SIDE.def, true); if (!/block/i.test(text)) showBanner('MISSED!'); if (!/block/i.test(text)) celebAsk('fgMiss', [...dl, ...back7].sort((a, b) => dist(a, rb) - dist(b, rb))[0]); }
  // a defensive stop on 3rd or 4th down gets the crowd going
  else if (!kind && !(pen && pen.dead) && next > 0 && next < lineToGain && down >= 3) crowdCheer(down === 4 ? 0.85 : 0.6, SIDE.def);
  // the clock keeps running after a tackle in bounds; incompletions and out of bounds stop it
  // the ball changed hands (or a score): red's drive gets simulated before the next play
  pendingSim = null;
  if (!game.over && !/PICK SIX|PUNT RETURN TD/.test(text)) {
    const blueYdNow = los / YL;
    if (kind === 'td' || kind === 'fg') pendingSim = { how: 'kickoff' };   // (after a touchdown the try comes first)
    else if (kind === 'punt') pendingSim = { startYd: Math.max(1, Math.min(99, 100 - next / YL)) };   // (next = where they take over)
    else if (kind === 'fgmiss') pendingSim = { startYd: Math.max(20, Math.min(80, 100 - blueYdNow)) };   // (they take over at the spot of the kick, or the 20 if it was inside the 20)
    else if (kind === 'turnover') { const holder = allPlayers().find(p => p.hasBall && p.team === 'def'), tx = holder ? holder.x : ball.x; pendingSim = { startYd: Math.max(1, Math.min(99, Number.isFinite(tx) ? 100 - tx / YL : 100 - blueYdNow)) }; }   // (exactly where the ball was when he went down, not rounded)
    else if (note === 'Turnover on downs') pendingSim = { startYd: Math.max(5, Math.min(95, 100 - next / YL)) };
    else if (note.startsWith('SAFETY')) pendingSim = { how: 'kickoff', safety: true };   // (you kick off to them, from further back)
  }
  // overtime: your drive's over (a touchdown's waits for the try); that may decide it
  if ((pendingSim || /PICK SIX|SCOOP AND SCORE|PUNT RETURN TD/.test(text)) && !patNext) { otDriveOver('BLUE'); if (game.over) pendingSim = null; }
  game.lastRunoff = 0;
  // the clock keeps running for 3 seconds after the whistle, except on incompletions, out of bounds,
  // changes of possession, scores and flags (a foul before the snap = no play, no time off; one during a play stops the clock at the whistle)
  const stopped = kind || stopClock || !!pen || !!pq || note === 'Turnover on downs' || note.startsWith('SAFETY') ||
                  /out of bounds|incomplete|sideline catch|pushed out/i.test(text);
  if (/out of bounds|pushed out|stepped out/i.test(text)) showTopCallout('OUT OF BOUNDS');
  stopClock = false;
  game.runoff = game.runoffTotal = stopped ? 0 : runoffSecs(isRunPlay) * (/takes a knee/.test(text) ? KNEEL_CLOCK : 1) * styleX('runoff');
  checkQuarterEnd();
  sndLater(whistle, 150);
  // the crowd reacts to what just happened: big gains and first downs that matter
  const gain = next > 0 && kind !== 'punt' ? yardsFrom(next) : 0;   // (a punt's distance is not a gain)
  if (!kickPlay && !tut && patMode === null) dcPlayNote(gain, firstDownCall);   // (the DCs' tendency notes)
  // (the crowd only gets loud for first downs that matter: 2nd or 3rd and long, any 4th down,
  // or a gain of 20+ yards)
  const togo = Math.round((lineToGain - los) / YL);
  firstDownBig = firstDownCall && (down === 4 || (down >= 2 && togo >= 7) || gain > BIG_PLAY);
  if (rec && ((firstDownBig && down !== 4) || gain > BIG_PLAY * styleX('reel'))) rec.big = true;   // (a 4th-down conversion gets the crowd, not a replay of its own; playstyle: ARCADE replays shorter gains, SIM only the long ones)
  if (gain >= POST.hugeYds && !tut && patMode === null && kind !== 'fg' && kind !== 'fgmiss' && (!game.big || gain > game.big.gain) && SIDE.off === 'you') { const hp = isRunPlay ? runner : playCatcher; if (hp && hp.team === 'off') game.big = { gain, who: (hp.name || (hp.src && hp.src.name) || ''), run: !!isRunPlay, td: kind === 'td' }; }   // (your longest play of the game: a Post story)
  if (kind === 'turnover') crowdCheer(0.9, SIDE.def);
  else if (firstDownBig) crowdCheer(down === 4 || gain > BIG_PLAY ? 0.85 : 0.7);
  if (kind === 'td' || kind === 'turnover') playHype = 0;
  else if (kind !== 'punt') crowdPayoff(gain, gain >= CROWD_OK_GAIN || firstDownCall);   // (a gain of 4+ never disappoints the crowd)
  if (!kind && !pen && !note.startsWith('SAFETY')) celebPlayEnd({ gain: (next - los) / YL, first: firstDownCall, inc: /incomplete/i.test(text), downs: note === 'Turnover on downs' });   // (the small celebrations, both sides: see celebrations)
  try {   // (signals, and the ball spotted and relayed to the hash on a plain down / a flag)
    const inc = /incomplete/i.test(text) && !pen, sfty = note.startsWith('SAFETY'), tdx = kind === 'td' || /TOUCHDOWN|PICK SIX|SCOOP AND SCORE|RETURN TD/.test(text);
    const oob = /out of bounds|pushed out|stepped out|sideline catch/i.test(text), sell = !pen && Math.abs(ball.y - MID) > FW * REF.crew.sideK && (/sideline catch|toe/i.test(text) || (inc && Math.min(Math.abs(ball.y - Y_MIN), Math.abs(ball.y - Y_MAX)) < REF.crew.sellYd * YD));
    refEnd({ td: tdx, safety: sfty, made: kind === 'fg', miss: kind === 'fgmiss' && !/block/i.test(text), pen, penQ: !!(pen && pen.q), inc, first: firstDownCall, turn: kind === 'turnover' || note === 'Turnover on downs',
      oob, sell, fum: kind === 'turnover' && /FUMBLE|RECOVER/i.test(text), downs: note === 'Turnover on downs', fair: /fair catch/i.test(text), tb: /TOUCHBACK/i.test(text), declined: !!game.penDeclined, period: game.secs <= 0 || !!game.over,
      far: inc && Math.abs(ball.x - los) > REF.crew.relay.far * YL, relay: (!kind && !sfty && note !== 'Turnover on downs') || !!pen, spot: pen ? pen.spot : inc ? los : next });
    game.penDeclined = false;
  } catch (e) {}
  try { refReviewAfter(); } catch (e) { console.warn(e); }   // (booth review / an open ruling to challenge)
  if (oo && !oo.drive) { nextLos = oo.los || 25 * YL; nextDown = 1; nextLtg = nextLos + 10 * YL; if (SIDE.ctl.off !== 'cpu') pendingSim = null; }   // (1v1 test: every rep starts from the same spot, the ball never advances)
  if (oo && oo.cfg) celebOoEnd(text, kind, (next - los) / YL);   // (a 1v1 rep: its winner celebrates)
  if (tut) { if (kind === 'fg') tutEvent('fg'); else if (kind === 'punt') tutEvent('punt', 'kickoff'); else if (twoP && twoP.koOnly) tutEvent('kickoff');   // (the real kickoff: its live return ends the lesson, then the sides go back)
    if (twoP && twoP.koOnly) tut.koUnflip = true;   // (flipped back at the next reset: flipping now would swap every player's kit mid-play)
    tutAfterPlay(); }
}
function touchdown() {
  perfNote('touchdown');   // (FRAME TIMES spike tag)
  try { game.tdClose = refTdClose(); } catch (e) { game.tdClose = false; }   // (only a genuinely close score may be looked at)
  try { if (refTdShort()) return; } catch (e) { console.warn(e); }   // (rarely ruled down just short; the review / a challenge can give it back)
  try { showTd(); } catch (e) {}   // (showing off into the end zone: a bigger celebration)
  const twoPt = patMode === 'two';   // (endPlay clears patMode)
  const tdYds = Math.max(1, Math.round((FIELD - los) / YL));   // how long the touchdown was
  const qbCarry = ['drop', 'pocket', 'run'].includes(state) && !ball.inAir && !ball.loose;   // (a scrambling QB never has hasBall set)
  const passTd = !twoPt && !isRunPlay && !kickoffPlay && !puntRet && !puntRetPlay && !qbCarry;   // (thrown for it: the QB celebrates too)
  endPlay('TOUCHDOWN!', 0, 'td');
  // the scorer keeps running through the end zone, pulls up before the end line, then celebrates (see celebrations)
  const scorer = allPlayers().find(p => p.hasBall && p.team === 'off') || (qbCarry ? runner || qb : null);
  // under the banner: who scored (named players only: a nameless backup gets no line)
  showBanner(twoPt ? 'SCORED!' : 'TOUCHDOWN!', '#ffd94a', '#4a3500', scorer ? who(scorer) + (twoPt ? '' : `  -  ${tdYds} YD${tdYds === 1 ? '' : 'S'}`) : null);
  if (!crowdTdRide(SIDE.off)) { if (crowdTd(SIDE.off)) sndLater(() => crowdCheer(1, SIDE.off, false, true, true), CROWD_REACT.under); else crowdCheer(1, SIDE.off, false, true, true); }   // (the home crowd's roar starts on the line, the cheer under it just after; a touchdown the play already rode to: crowdTdRide)   // (the home crowd's roar starts on the line, the cheer under it just after)
  if (!homeOff()) oohSfx(0.6);   // (a road touchdown: the home crowd's let-down)
  if (pcrOn()) pcrTdNote(scorer, passTd, twoPt);   // (CAREER stickers of a score: before its celebration is picked)
  if (scorer) {
    moraleEvent(scorer, 'td');
    scorer.coast = { v: Math.max(Math.hypot(scorer.vx, scorer.vy), 4 * YD) };
    scorer.stiff = null; scorer.truck = scorer.sprint = false;
    celebAsk(twoPt ? 'two' : 'td', scorer);   // (see celebrations: he pulls up, then it plays by itself)
    if (passTd && qb && scorer !== qb && tgt === scorer && qb.team === scorer.team) celebAsk('tdPass', qb, { tgt: scorer });
  }
}

// The scorer coasts through the end zone: still steerable, no moves, slowing to a stop before the end line.
const lyingDown = p => p.action === 'down' || p.action === 'dive' || p.action === 'slide';
const doneLying = p => lyingDown(p) && (!(p.act && p.act.dur) || p.act.t >= p.act.dur);   // (the dive / fall is over: he's flat on the turf)
const COAST_IN = { yd: 3, fwd: 0.8 };   // a scorer's coast: no braking until he is yd into the end zone, his heading at least fwd straight in until then
function coastIn(p, dt) {
  if (p.action) return updateAction(p, dt);
  // (dir -1: a defender who returned one to your end zone, coasting the other way, not steerable)
  const c = p.coast, dir = c.dir || 1;
  const end = dir > 0 ? FIELD + ENDZONE - 1.5 * YD : -ENDZONE + 1.5 * YD, rem = (end - p.x) * dir;
  const px = p.x, py = p.y;
  if (p.cel) c.v = 0;   // (celebrating: he has stopped)
  if (c.v > 0) {
    const shy = (dir > 0 ? p.x - FIELD : -p.x) < COAST_IN.yd * YL;   // (not yet COAST_IN.yd into the end zone: he runs on into it, never pulls up on the goal line)
    c.v = rem <= 0 ? 0 : shy ? c.v : Math.max(0, c.v - Math.max(CELEB.brake * YD, c.v * c.v / (2 * rem)) * dt);   // (then he pulls up within a few steps, and always before the end line)
    const d = dir < 0 ? null : pocketDir();   // (A counts as a direction here, like the other keys)
    let dx = d ? d.x : dir, dy = d ? d.y : 0;
    if (shy && dx * dir < COAST_IN.fwd) { dx = COAST_IN.fwd * dir; dy = Math.sign(dy) * Math.sqrt(1 - COAST_IN.fwd * COAST_IN.fwd); }   // (a held sideways / back key only bends his line until he is in)
    p.x = dir > 0 ? Math.min(end, p.x + dx * c.v * dt) : Math.max(end, p.x + dx * c.v * dt);
    p.y = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, p.y + dy * c.v * dt));
  }
  setVelocity(p, px, py, dt);
  p.moving = c.v > YD;
}

const HELP_UP = { pat: 0.55, odds: 0.25, mate: 0.35, mateRange: 5, range: 6, walk: 0.9, pull: 0.45, max: 3, stuck: 3 };   // mate = odds (a hash, no random number) the nearest teammate on his feet within mateRange yd jogs over and hauls a downed man up   // stuck = s after the whistle a man still pinned on the turf (act.pin never let go) is freed to get up   // after a tackle, odds a nearby opponent (the first one up) helps the carrier up; range yd; seconds to walk over / to pull; give-up time
// after the whistle a man down waits base + hit x (how hard he went down, 0 slip .. 1 big hit) + spread x (his own hash: two men rarely rise together) s,
// and his rise lasts 1 + len x hit as long. Two men down within pile yd of each other start up at least gap s apart; a tackler waits gap + gapSpread x
// (his hash) s after the man he rode down starts up
const GETUP_WAIT = { base: 0.9, hit: 1.3, spread: 1.6, len: 0.7, gap: 0.45, gapSpread: 0.6, pile: 2 };
function guHitK(p) { const a = p.act; if (!a) return 0.3; if (a.fallTime) return Math.max(0, Math.min(1, (TACKLE_FALL.slow - a.fallTime) / (TACKLE_FALL.slow - TACKLE_FALL.fast))); return a.target || a.tk || a.tkL ? 0.6 : 0.3; }
function guWait(p) { return GETUP_WAIT.base + GETUP_WAIT.hit * guHitK(p) + GETUP_WAIT.spread * tlH(runPid, p.num | 0, 31); }
// After the whistle nobody stops dead: they coast and settle.
const AFTER_WHISTLE = { cap: 10, decay: 1.5, ud: 2.6 };
// the end zone is just more field: chasers who were on the scorer keep running him down through it (full speed, momentum kept) for t s, pulling up once they're on him
const TD_FINISH = { t: 0.9, range: 9, stop: 1.1, k: 1 };   // cap = fastest yd/s carried past the whistle; decay / ud = 1/s slow-down (lower = keeps his momentum longer)
// the man he rode down (a wrap or a pinned dive) has started up: the tackler stays where he lies until upAt, never rising with him
// (wrap = called every step, he goes through 'down' first, keeping a tackle look's act; a pinned dive's get-up comes from the dive recovery, held by recoverUntil)
function riseWith(p, tg, wrap) {
  if (lyingDown(tg) || (tg.action && tg.action !== 'getup')) return false;
  p.vx = p.vy = 0;
  if (p.upAt == null) { p.upAt = clock + GETUP_WAIT.gap + GETUP_WAIT.gapSpread * tlH(runPid, p.num | 0, 33); p.recoverUntil = Math.max(p.recoverUntil || 0, p.upAt); }
  if (!wrap || clock < p.upAt) return false;
  if (wrap) { p.action = 'down'; if (!p.act.tk) p.act = { t: 0, angle: 0 }; }
  getUp(p); return true;
}
// a man just given his wait: whoever lies beside him is due within gap s of him, so he waits until gap s after that one
function pileApart(p) {
  const ap = allPlayers(), gap = GETUP_WAIT.gap;
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < ap.length; i++) {
      const q = ap[i];
      if (q === p || q.upAfter == null || q.upAfter >= 99 || !lyingDown(q) || dist(q, p) > GETUP_WAIT.pile * YD) continue;
      const due = q.upAfter - (q.lieT || 0);
      if (Math.abs(p.upAfter - p.lieT - due) < gap - 1e-4) { p.upAfter = p.lieT + due + gap; again = true; }
    }
  }
}
function settle(p, dt) {
  if (p.coast) return coastIn(p, dt);
  if (p.action) {
    if (doneLying(p) && p.act && p.act.pin && !lyingHeld(p) && (p.pinT = (p.pinPid === runPid ? p.pinT : 0) + dt, p.pinPid = runPid, p.pinT) > HELP_UP.stuck) { p.act.pin = false; p.pinT = 0; }   // (a pin nothing let go of: he gets up like everyone else)
    if (doneLying(p) && !(p.act && p.act.pin) && !lyingHeld(p)) {   // (the play's over: whoever is still on the turf picks himself up after a beat)
      if (p.helpRoll !== runPid) {   // sometimes the first man up, a tackler, walks over and pulls the one still on the ground to his feet
        p.helpRoll = runPid;
        if ((p.hasBall || p === runner) && Math.random() < HELP_UP.odds) {
          const q = allPlayers().filter(o => o.team !== p.team && !o.action && !o.coast && !o.cel && !o.helpTarget && dist(o, p) < HELP_UP.range * YD).sort((a, b) => dist(a, p) - dist(b, p))[0];
          if (q) { q.helpTarget = p; q.helpT = 0; p.helper = q; p.upAfter = 99; }
        }
        if (!p.helper && tlH(runPid, p.num | 0, 41) < HELP_UP.mate) {   // (a teammate: jogs over, plants, a hand down, one pull)
          let q = null, best = HELP_UP.mateRange * YD; const ap = allPlayers();
          for (let i = 0; i < ap.length; i++) { const o = ap[i]; if (o === p || o.team !== p.team || o.action || o.coast || o.cel || o.helpTarget || o.celWalk || o.fetchBall) continue; const d = dist(o, p); if (d < best) { best = d; q = o; } }
          if (q) { q.helpTarget = p; q.helpT = 0; p.helper = q; p.upAfter = 99; Math.random(); }   // (the wait roll he no longer needs is still drawn: the same random sequence after it)
        }
      }
      p.lieT = (p.lieT || 0) + dt;
      if (p.helper && (p.helper.helpTarget !== p || p.lieT > HELP_UP.max + 0.5)) { p.pullBy = p.helper.helpTarget !== p && p.helper.helpT > HELP_UP.walk ? p.helper : null; if (p.helper.helpTarget === p) { p.helper.helpTarget = null; p.helper.reach = false; } p.helper = null; p.upAfter = p.pullBy ? 0 : 0.2; }   // (hauled up: he rises on the pull, the pulledUp look)   // (his helper gave up / got there, or never could (taken by a celebration / a coast / an action): up now)
      if (p.upAfter == null) { Math.random(); p.upAfter = guWait(p); pileApart(p); }   // (the old roll's call stays where it was: the same random sequence for everything after it)
      if (p.lieT > p.upAfter && clock >= (p.upAt || 0)) { p.lieT = 0; p.upAfter = null; getUp(p); }
    } else p.lieT = 0;
    updateAction(p, dt);
    return;
  }
  if (p.cel && celebLive.length) { p.reach = p.engaged = false; return; }   // (celebrating: celebTick places him; a coast on top of his run made his measured speed flip every step)
  if (p.celWalk) return celebWalkStep(p, dt);   // (jogging out of the crowd to celebrate in the open: 07-drawing)
  if (p.fetchBall) return fetchStep(p, dt);   // (bringing a far dead ball to an official: 07-drawing officials)
  if (p.helpTarget) {   // walking over to pull the man on the ground up: a hand out, a tug, then both are on their feet
    const t = p.helpTarget, px = p.x, py = p.y, gx = t.x - 0.9 * YD * (t.face || 1), gy = t.y + 0.6 * YD;
    if (!doneLying(t) || t.action === 'getup' || p.helpT > HELP_UP.max) { p.helpTarget = null; p.reach = false; }
    else if (dist(p, { x: gx, y: gy }) > 0.35 * YD && p.helpT < HELP_UP.walk) { p.helpT += dt; moveToward(p, gx, gy, 5 * YD * dt); p.face = Math.sign(t.x - p.x) || p.face; setVelocity(p, px, py, dt); }
    else {
      p.helpT += dt; p.vx = p.vy = 0; p.moving = false; p.reach = true; p.face = Math.sign(t.x - p.x) || p.face;
      if (p.helpT > HELP_UP.walk + HELP_UP.pull) { if (t.team === p.team) { p.patOn = t; p.patT = clock; } p.helpTarget = null; p.reach = false; }   // (the tug: he's up, a teammate pats his helmet as they turn away, and they part)
    }
    return;
  }
  if (!p.engaged && p !== ud && p.top && typeof doneAt === 'number' && performance.now() - doneAt < TD_FINISH.t * 1000) {
    const sc = allPlayers().find(o => o.coast && o.team !== p.team);
    if (sc && dist(p, sc) < TD_FINISH.range * YD && dist(p, sc) > TD_FINISH.stop * YD && Math.hypot(p.vx, p.vy) > 2 * YD) {
      const px = p.x, py = p.y;
      if (p.svx == null) { p.svx = p.vx; p.svy = p.vy; }
      steer(p, sc.x + (sc.vx || 0) * 0.25, sc.y + (sc.vy || 0) * 0.25, p.top * TD_FINISH.k, p.accel || 20 * YD, dt);
      clampField(p); setVelocity(p, px, py, dt);
      return;
    }
  }
  if (p.engaged) p.vx = p.vy = 0;   // still tied up when the whistle blew: the block just lets go, he is not flung out of it
  const coast = Math.hypot(p.vx, p.vy), cap = AFTER_WHISTLE.cap * YD;   // (cap = fastest he's still moving at the whistle; the decay below = how fast he stops, per s)
  if (coast > cap) { p.vx *= cap / coast; p.vy *= cap / coast; }
  const f = Math.exp(-(p === ud && SIDE.ctl.off === 'cpu' && !p.hasBall ? AFTER_WHISTLE.ud : AFTER_WHISTLE.decay) * dt);   // (your returner carrying it eases up like any ball carrier)   // (momentum carries him on and he eases up; the defender you were steering pulls up a bit sooner)
  p.vx *= f; p.vy *= f;
  if (p.svx) { p.svx *= f; p.svy *= f; }
  oobBrakeV(p, dt);   // (past a line he pulls up on the green, never sails into the ruler)
  p.x += p.vx * dt; p.y += p.vy * dt;
  wallHold(p);
  const spr = celebSpread(p, dt);   // (men not celebrating drift apart, out of the cast's space: 07-drawing)
  p.moving = Math.hypot(p.vx, p.vy) > 0.8 * YD || spr > (p.moving ? CELEB_SPREAD.stopAt : CELEB_SPREAD.moveAt);   // (walks from moveAt, stands under stopAt: a drift hovering at one line flicked his legs on and off)
  p.reach = p.engaged = false;
}

// after the whistle nobody is pushed: a man on his feet and on his own steers round whoever is in his way (the step he just took, from px / py, is bent
// round them, shorter if he is boxed in), and one left standing inside another walks clear. A celebration's cast and a man on the turf hold their ground
function deadGive(p, px, py, dt) {
  if (p.cel || p.action || p.coast || p.hasBall) return;
  const A = allPlayers(), R = COLLIDE.r * DEAD_GIVE.r;
  for (let i = 0; i < A.length; i++) {
    const o = A[i]; if (o === p || o === p.helpTarget) continue;
    let nx = px - o.x, ny = py - o.y; const d = Math.hypot(nx, ny);
    if (d >= R) continue;
    if (d > 0.01) { nx /= d; ny /= d; } else { nx = 0; ny = (p.num | 0) % 2 ? 1 : -1; }
    let dx = p.x - px, dy = p.y - py; const into = -(dx * nx + dy * ny);
    if (into > 0) {   // (heading into him: that part of the step goes round him instead, on the side he is already heading)
      const side = dy * nx - dx * ny > 0 ? 1 : dy * nx - dx * ny < 0 ? -1 : (p.num | 0) % 2 ? 1 : -1, len = Math.hypot(dx, dy);
      dx += nx * into - ny * side * into; dy += ny * into + nx * side * into;
      const l = Math.hypot(dx, dy); if (l > len) { dx *= len / l; dy *= len / l; }
      p.x = px + dx; p.y = py + dy;
    }
    const fixed = o.cel || o.action || o.coast || o.hasBall;
    if (d < COLLIDE.r * 2 && (fixed || A.indexOf(p) > i) && dx * nx + dy * ny < DEAD_GIVE.walk * YD * dt * 0.5) { const w = DEAD_GIVE.walk * YD * dt; p.x += nx * w; p.y += ny * w; p.moving = true; }   // (standing inside him: he walks out, the other stays)
  }
  clampField(p);
}

// The pass falls incomplete; the ball keeps some momentum and bounces.
function incomplete(text) {
  stopClock = true;
  if (ball.inAir) {
    // (it carries on from its arc at the speed it was falling, so it drops and bounces like any other loose ball hitting the turf)
    const A = passAt(ball, ball.p);
    ball.vx = (ball.tx - ball.fx) / ball.T * A.gk * PASS_AIR.dead;
    ball.vy = (ball.ty - ball.fy) / ball.T * A.gk * PASS_AIR.dead;
    ball.vz = A.vz;
  } else if (!ball.loose) {
    ball.vx = (Math.random() - 0.5) * YD; ball.vy = (Math.random() - 0.5) * YD; ball.vz = 40 * S;
  }
  ballTumble((Math.random() - 0.5) * 1.6, 4 + Math.random() * 8, BOUNCE.spiral);
  ball.inAir = ball.live = false;
  ball.loose = true;
  endPlay(text, los);
}

// --- the catch decision (pose rework 4.1): the old tryCatch, split. catchDecide rolls the same odds with the same Math.random calls in the same order and
// returns the outcome in CDEC (no side effects); catchApply plays it. updateFlight decides about CATCH_DECIDE.at s before the ball arrives, on everyone's
// spot as it will be then (catchEarly), steers the defender who wins it onto the ball's path so his hand meets it first (catchWin), and the receiver's own
// catch check reads that outcome (tryCatch). A ball nobody decided early (a late pass, a tipped one) is decided when it arrives, as before.
const CDEC = { pid: -1, b: null, tgt: null, res: '', who: null, kind: '', onHim: 0, nearest: 0, one: false, crazy: false, fight: false, sure: false, sw: null, ax: 0, ay: 0 };   // (pid / b = the play and the throw it was decided for; ax / ay = the spot on the ball's path the winner goes to)
function catchDecide(kind) {
  const D = CDEC; D.res = ''; D.who = null; D.kind = kind; D.crazy = false; D.fight = false; D.sw = null; D.sure = false;
  const secure = tgt.catchMode === 'secure';
  if (secure && kind === 'normal') kind = 'secure';
  const mm = moraleMulP(tgt);   // (morale: his hands, a bit more in traffic)
  let prob = Math.min(0.99, CATCH_PROB[kind] * (tgt.catchMult || 1) * mm);   // slots and wideouts have the better hands
  const defs = [...back7, ...dl].filter(d => !d.action || d.action === 'jump');
  const nearest = Math.min(...defs.map(d => dist(d, tgt)));
  const onHim = defs.filter(d => dist(d, tgt) <= CONTEST_RANGE).length;
  const oneHanded = kind === 'one' || kind === 'jumpOne' || kind === 'diveOne';
  if (tutCatch()) { D.res = 'catch'; D.onHim = onHim; D.nearest = nearest; D.one = oneHanded; return D; }   // (a Career PRACTICE teaches the key: his hands never fail him)
  // a defender draped on him at the catch can get a hand in and break it up (eyes on the ball: likelier;
  // doubled: likelier still; a secured catch is harder to rip at)
  const deepB = (ball.tx - los) / YL >= XFX.eraser.yd;   // (Center Fielder: contests deep balls from further; Eraser: every deep ball into his half)
  const cover = defs.filter(d => dist(d, tgt) <= CONTEST_RANGE * 1.2 * (deepB && abilOn(d, 'centerFielder') ? ABIL_FX.centerFielder : 1)).sort((a, b) => dist(a, tgt) - dist(b, tgt))[0];
  const eraser = deepB && back7.find(d => !d.action && xfOn(d, 'eraser') && Math.sign(d.y - MID || 1) === Math.sign(ball.ty - MID || 1) && dist(d, tgt) <= XFX.eraser.reach * YD);
  if (eraser) { D.res = 'pbu'; D.who = eraser; return D; }
  const jq0 = (kind === 'jump' || kind === 'jumpOne') ? (tgt.jumpQ || 0) : 0;   // (well-timed leap: above the DB's hands)
  // (ratings: the DB's hands against the receiver's catching in traffic)
  const traffic = cover ? rv(tgt, 'ctc', cover, 'ctc', 'contested') : 1;
  const AB = abilCatchFx(tgt, cover, onHim, kind); D.onHim = onHim;   // (abilities: hands, clutch, mismatches, Lockdown)
  if (AB.lock) { D.res = Math.random() < XFX.lockdown.pick * pickK() ? 'pick' : 'pbu'; D.who = cover; return D; }
  if (cover && !AB.noPbu && Math.random() < PBU.contest * diffX('pbu', cover) * covOf(cover) / zoneAwr(cover) * (cover.eyes === 'ball' ? 1.3 : 1) * (onHim >= 2 ? 1.4 : 1) * (secure ? 0.75 : 1) * (1 - JUMP_TIMING.pbu * jq0) * AB.pbu * bpMul(cover, 1) / traffic) {
    D.res = 'pbu'; D.who = cover; return D;   // (breakUp's loose ball calls it: TIPPED)
  }
  const air = (ball.tx - ball.fx) / YL;
  if (air > 10) prob *= Math.max(0.85, 1 - (air - 10) * 0.006);
  // tougher along the sideline and in traffic, unless he plays it as a possession catch;
  // smothered or doubled, drops go way up
  if (toSideline(tgt) < SIDELINE_ZONE && !secure) prob *= 0.93;
  if (onHim >= 2) prob *= contEase((secure ? CONTESTED_DOUBLE.secure : CONTESTED_DOUBLE.normal) * Math.pow(CONTESTED_DOUBLE.extra, onHim - 2));
  else if (onHim === 1) prob *= contEase(secure ? CONTESTED_SECURE : CONTESTED);
  if (onHim) prob *= mm * HC_HANDS_CONTESTED() * defTraitK(null, 'cov') * pcrPtFight(tgt);   // (pcrPtFight: a QB Career's receiver who trusts him fights for it) (your DC's Bend Don't Break / Third Down Specialist, contested balls only)
  if (onHim && (tgt === rb || tgt.pos === 'RB')) prob *= RB_CONTESTED;
  if (onHim) prob = Math.min(0.99, prob * traffic * AB.cont);
  if (onHim && ball.forced && Math.random() < CPU_OFF.crazy * Math.max(0.5, rm(tgt, 'ctc', 'contested'))) { prob = Math.max(prob, 0.9); D.crazy = true; }   // (a throw the computer's QB forced into coverage: now and then the receiver makes a circus catch)
  // bullets come in hot: harder off-target, and hard to snag with one hand
  // accuracy: how far the throw's spot was from where he is
  const off = Math.min(1, Math.hypot(tgt.x - ball.tx, tgt.y - ball.ty) / CATCH_RADIUS);
  if (ball.bullet) {
    prob *= off > BULLET_CATCH.offFrom ? 1 - BULLET_CATCH.off * (off - BULLET_CATCH.offFrom) / (1 - BULLET_CATCH.offFrom) : 1;
    if (oneHanded) prob *= BULLET_CATCH.one;
  }
  // wide open with a catchable ball: he almost never drops it
  if (nearest > OPEN_RANGE && !oneHanded && !(ball.bullet && off > BULLET_CATCH.wild)) prob = Math.max(prob, 1 - (1 - OPEN_CATCH) * Math.pow(1 / mm, MORALE.catchOpen));   // (the rare open drop: morale moves it a lot, it's a tiny number)
  // one-handers: nearly automatic when nobody's around, riskier with a defender draped on him
  if (oneHanded && nearest > OPEN_RANGE && !(ball.bullet && off > BULLET_CATCH.wild)) prob = Math.max(prob, 0.99);
  // a perfectly timed leap high-points it over the coverage: surer hands, contested or not
  const jq = (kind === 'jump' || kind === 'jumpOne') ? (tgt.jumpQ || 0) : 0;
  if (jq) prob = Math.min(0.99, prob * (1 + JUMP_TIMING.catch * jq));
  if (oneHanded && onHim >= 1) prob *= 0.8;
  if (oneHanded) prob *= 1 - ONE_HAND_DROP.base - (onHim >= 1 ? ONE_HAND_DROP.cover : 0);
  if (tgt.runCatch && nearest <= OPEN_RANGE) prob *= RUN_CATCH.prob;   // running before he's secured it, in traffic
  const fightOne = tgt.fightOne;
  D.fight = fightOne;
  if (fightOne) prob *= HANDFIGHT.catch;   // one arm tied up by the DB
  if (ball.duck) prob *= 1 - DUCK_DROP * Math.min(1, ball.duck);   // a wobbler from a hit QB is hard to haul in, even when open
  if (!oneHanded && !fightOne && !onHim) prob = 1 - (1 - prob) * TWO_HAND_DROP;   // a ball that hits both hands is almost never dropped (one-handers keep their odds)
  prob = 1 - (1 - prob) * (1 + WXF.drop * wxP()) * wxXK('drop') * (oneHanded || onHim >= 1 ? wxXK('dropHard') : 1);   // (a wet / snowy ball is slicker; thunderstorm / blizzard: much more, most when contested or one-handed)
  { const k = diffX(SIDE.ctl.off === 'cpu' ? 'cpuCatch' : 'youCatch'); prob = (1 - (1 - prob) / k) * (k < 1 ? 1 - (1 - k) * DIFF_HOOK.drop : 1); }   // (difficulty: PLAYER CATCHING, or CPU CATCHING when the CPU has the ball; under 1 even an open ball can be dropped)
  prob = Math.max(AB.sure, Math.min(0.995, prob + AB.add));   // (abilities: Soft Hands / Clutch Gene / Chemistry / Shutdown; Vise Grip / Moss Mode floors)
  D.nearest = nearest; D.one = oneHanded;
  if (Math.random() < prob) { D.res = 'catch'; return D; }
  if (fightOne) {   // lost it out of the one hand, or the DB he's fighting slapped it out
    D.sw = Math.random() < HANDFIGHT.swat ? back7.find(d => d.fightOn === tgt) || null : null; D.res = 'fight'; return D;
  }
  // fought for and lost: the DB on him often rips it away himself, else he knocks it down
  if (cover && dist(cover, tgt) <= CONTEST_RANGE) {
    D.res = Math.random() < CONTEST_PICK * (cover.eyes === 'ball' ? 1.3 : 1) * (1 - JUMP_TIMING.pbu * jq) * rm(cover, 'ctc', 'ball') * (1 + DUCK_PICK * (ball.duck || 0)) * pickK() * bpMul(cover, 0) ? 'pick' : 'pbu'; D.who = cover; return D;
  }
  D.res = Math.random() < 0.6 ? 'dropLow' : 'dropHigh'; return D;
}
const CD_SURE = { sure: true };
function catchApply(D, text, kind) {
  xfCont = D.onHim; tgt.fightOne = false; D.pid = -1;
  if (D.crazy) popup(tgt, 'CRAZY CATCH', '#ffd94a');
  if (D.res === 'catch') return bobRoll(text, kind, D.onHim, D.one, D.nearest) || catchBall(text, kind);
  if (D.res === 'pick') return intercept(D.who);
  if (D.res === 'pbu') return breakUp(D.who, D.sure ? CD_SURE : undefined);
  ball.z = Math.max(ball.z, 8 * S);
  if (D.res === 'fight') {   // (no callout either way)
    if (D.sw) { D.sw.action = 'swat'; D.sw.act = { t: 0, dur: 0.3 }; popLoose(tgt, 'Knocked away', 50 * S, 3 * YD); }
    else popLoose(tgt, 'Pass falls', 30 * S, 1.5 * YD);
    return;
  }
  xfDrop = true;
  if (D.res === 'dropLow') { popLoose(tgt, 'Dropped!', 0, 1 * YD); ball.vz = -60 * S; }
  else popLoose(tgt, 'Dropped!', 70 * S, 2 * YD);
}
// an early breakup / pick whose defender's hand is not at the ball: it can never be played from where he stands (the ball would jump to him)
const cdecFar = D => (D.res === 'pick' || D.res === 'pbu') && !!D.who && Math.hypot(D.who.x - ball.x, D.who.y - ball.y) > CATCH_DECIDE.hand * YD;
// the receiver's catch check: an outcome decided early for this throw is played, else it is decided now (an early breakup / pick whose defender
// is not at the ball lapses: the receiver got there first)
function tryCatch(text, kind) {
  const early = CDEC.pid === runPid && CDEC.res && CDEC.b === ball && CDEC.tgt === tgt;
  if (early && cdecFar(CDEC)) CDEC.res = '';
  const D = early && CDEC.res ? CDEC : catchDecide(kind);
  return catchApply(D, text, kind);
}

// A defender arriving at full speed as the ball gets there can lay him out on the spot.
// Hit hard enough, the ball comes out: a knockout, which is an incompletion (not a fumble).
// More likely when he's exposed on a leaping or one-handed grab.
// difficulty (CONTESTED CATCHES): your catcher with a man on him. contEase = a contested multiplier pulled toward 1
const contK = () => SIDE.ctl.off === 'cpu' ? 1 : diffX('youCont');
const contEase = m => Math.max(0.05, 1 - (1 - m) / contK());
function catchHit(kind) {
  // first: a DB right on him can smack it out of his hands as it arrives (likelier if he went up for it)
  // T pressed as it arrives, from close enough: your defender lays the hit stick on the receiver (a sure shot, the ball comes out)
  const userHit = ud && SIDE.ctl.def !== 'cpu' && ud.hitReq && clock - ud.hitReq < DEF.hit.window && !ud.action && (ud.reqLag ? lagDist(ud, tgt, ud.reqLag) : dist(ud, tgt)) <= DEF.hit.range * YD ? ud : null;   // (lagDist: an online guest's press, judged on the picture he saw too)
  if (userHit) ud.hitReq = 0;
  const smacker = userHit ? null : back7.filter(x => (!x.action || x.action === 'jump') && dist(x, tgt) <= 1.3 * YD)
                       .sort((a, b) => dist(a, tgt) - dist(b, tgt))[0];
  const jq = (kind === 'jump' || kind === 'jumpOne') ? (tgt.jumpQ || 0) : 0;   // timed it right: secured it at the top
  const pushed = smacker && pushedOff(smacker);   // shoved off his man: he can only punch at it
  if (smacker && pushed && !smacker.action) { smacker.action = 'swat'; smacker.act = { t: 0, dur: 0.3, punch: true }; punchLookPick(smacker, tgt, 'swat'); }
  const vise = xfOn(tgt, 'viseGrip'), enf = d0 => abilOn(d0, 'enforcer') ? ABIL_FX.enforcer : xfOn(d0, 'bigHitter') ? XFX.bigHitter : 1;   // (Vise Grip: nothing jars it loose; Enforcer / Big Hitter: more smacks)
  if (smacker && !vise && Math.random() < enf(smacker) * (pushed ? SMACK.pushed : smacker.action === 'jump' || smacker.jumped ? SMACK.jumped : SMACK.chance) * diffX('pbu', smacker) * (1 - JUMP_TIMING.pbu * jq) / rv(tgt, 'ctc', smacker, 'ctc', 'contested') / contK()) {
    tgt.hasBall = false; playCatcher = null;   // (never caught: no reception)
    if (!pushed) { smacker.action = 'swat'; smacker.act = { t: 0, dur: 0.3 }; }
    ball.x = tgt.x; ball.y = tgt.y; ball.z = Math.max(ball.z, 10 * S);
    popLoose(smacker, 'Smacked out!', 70 * S, 2.5 * YD);
    ball.pbu = { p: tgt, col: '#ff6b6b' };   // (called at the whistle, if it stays incomplete)
    return true;
  }
  // a DB trailing on his hip punches through his arms as the ball arrives: knocked out, incomplete
  const puncher = userHit ? null : back7.filter(x => (x.role === 'CB' || x.role === 'S') && !x.action && dist(x, tgt) <= PUNCH.range * YD &&
                                    dist(x, tgt) > 0.3 * YD)
                       .sort((a, b) => dist(a, tgt) - dist(b, tgt))[0];
  if (puncher && !vise && Math.random() < PUNCH.chance * diffX('punch', puncher) * defTraitK(puncher, "punch") * (1 - JUMP_TIMING.pbu * jq) * (tgt.catchStyle === 'overBasket' ? PUNCH.basket : 1) *
                                 rm(puncher, 'ctc', 'ball') / rv(tgt, 'ctc', puncher, 'ctc', 'contested') / contK()) {
    tgt.hasBall = false; playCatcher = null;   // (never caught: no reception)
    puncher.action = 'swat'; puncher.act = { t: 0, dur: 0.3, punch: true }; punchLookPick(puncher, tgt, 'swat');
    puncher.face = Math.sign(tgt.x - puncher.x) || puncher.face;
    impacts.push({ x: tgt.x, y: tgt.y - 10 * S, t: 0 });
    shakeKick = 8;
    ball.x = tgt.x; ball.y = tgt.y; ball.z = Math.max(ball.z, 12 * S); ball.inAir = false; ball.loose = true;
    ballTumble(Math.random() - 0.5, BOUNCE.hitSpin, BOUNCE.spiral * Math.random());
    const a = Math.atan2(tgt.y - puncher.y, tgt.x - puncher.x);   // knocked on through, away from the punch
    ball.vx = Math.cos(a) * 2 * YD + tgt.vx * 0.4; ball.vy = Math.sin(a) * 2 * YD + tgt.vy * 0.4; ball.vz = 50 * S;
    popup(puncher, 'PUNCHED OUT', '#ff6b6b');   // (boxing glove on the hand that punched it)
    punchSfx(tgt);   // (the fist meets the ball)
    incomplete('Punched out  -  incomplete');
    return true;
  }
  // the hit stick: only a man who committed to the MAN (dbCommitTick), on his feet (no leap / swat / dive: a DB who went for the ball can only bump into him),
  // with his speed aimed AT the receiver over CATCH_HIT.aimTop of his top
  const d = userHit || back7.filter(x => !udCtl(x) && !x.action && !(x.z > 0) && !dbOnBall(x) && dist(x, tgt) <= 2 * YD && hitAim(x, tgt) > CATCH_HIT.aimTop * x.top)
                 .sort((a, b) => dist(a, tgt) - dist(b, tgt))[0];
  // the faster he's coming AT him (and the more steam he's built up), the likelier the shot and the knockout
  const power = d ? Math.max(userHit ? 1 : 0, Math.min(1.3, hitAim(d, tgt) / d.top * (1 + 0.2 * (d.mom || 0)))) : 0;
  const speedMult = 0.4 + 1.0 * power;
  // along the sideline he's a sitting duck: shots come more often and land harder
  const nearSide = toSideline(tgt) < CATCH_HIT.sideRange;
  // running straight at each other (the defender closing on the catch, the receiver coming back to the ball): a bigger shot
  const headOn = !!d && ((tgt.x - d.x) * (d.svx || 0) + (tgt.y - d.y) * (d.svy || 0) > 0) && ((d.x - tgt.x) * tgt.vx + (d.y - tgt.y) * tgt.vy > 0) ? HEAD_ON : null;
  if (!d || (!userHit && Math.random() >= (d.role === 'LB' ? CATCH_HIT.lb : CATCH_HIT.chance) * pcrPerkK(tgt, 'wrHands') * pcrPerkK(tgt, 'rbHands') * Math.min(1.5, speedMult * 1.1) * (nearSide ? CATCH_HIT.side : 1) * (headOn ? headOn.hit : 1)
                             * (kind === 'one' || kind === 'jumpOne' || kind === 'diveOne' ? CATCH_HIT.oneHand : 1)   // (a one-hander is easy to jar loose)
                             * rm(d, 'str', 'bigHit') * rm(d, 'tck', 'bigHit') / rm(tgt, 'str', 'powerResist') * diffX('hit', d) * (xfOn(d, 'bigHitter') ? XFX.bigHitter : abilOn(d, 'enforcer') ? ABIL_FX.enforcer : 1))) return false;
  const risky = (kind === 'jump' || kind === 'jumpOne' || kind === 'one' || kind === 'diveOne') && jq < 0.6;
  const aimT = tackleAim(d, tgt, diveEta(d, tgt.x, tgt.y));
  startDive(d, aimT.x, aimT.y, 0.2, LUNGE_DIST * 1.3);
  d.hitStick = true; d.hsPid = runPid; d.tackling = false; d.recoverUntil = clock + 1;
  // one hand on it, a big hit all but guarantees the ball comes out
  const oneHand = kind === 'one' || kind === 'jumpOne' || kind === 'diveOne';
  const koChance = oneHand ? CATCH_HIT.oneKo : Math.min(CATCH_HIT.koMax, CATCH_HIT.knockout * Math.sqrt(diffX('hit')) * diffX('pbu') * speedMult * (risky ? CATCH_HIT.risky : 1) * (nearSide ? CATCH_HIT.sideKo : 1) * (headOn ? headOn.ko : 1))
                   * (dist(d, tgt) <= CATCH_HIT.closeRange ? CATCH_HIT.closeKo : 1)   // (a DB right on him can't wind up: fewer knockouts, more punch-outs instead)
                   * (tgt.catchStyle === 'overBasket' ? OVER_BASKET.ko : 1)    // ball already secured against his body
                   * (1 - JUMP_TIMING.ko * jq)                                 // ...or secured at the top of a well-timed leap
                   / rm(tgt, 'ctc', 'contested')                                // (sure hands hang on through the shot)
                   * (xfOn(tgt, 'viseGrip') ? 0 : 1);                          // (Vise Grip: no knockouts)
  // by the sideline the hit can drive him out before he gets his feet down: no catch either way
  // (no dice: hit from the infield side that close to the line, he's driven over it)
  const outOfBounds = toSideline(tgt) < CATCH_HIT.oobRange && Math.sign(tgt.y - d.y) === Math.sign(tgt.y - MID);
  if (outOfBounds || userHit || Math.random() < koChance) {
    xfEvent(d.src, 'bigHit');
    let hx = tgt.x - d.act.fx, hy = tgt.y - d.act.fy, hl = Math.hypot(hx, hy) || 1;
    let push = 5 * YD;
    if (outOfBounds) {   // launched sideways over the line
      hy = tgt.y < MID ? -1 : 1; hx = Math.sign(hx) * 0.4; hl = Math.hypot(hx, hy);
      push = (toSideline(tgt) + 2.5 * YD) / 0.2;
    }
    const vx0 = tgt.vx || 0, vy0 = tgt.vy || 0;
    tgt.action = 'down';
    tgt.act = { t: 0, fall: true, back: hx / hl * tgt.face < 0, hx, hy, launch: true,
                vx: hx / hl * push, vy: hy / hl * push, angle: Math.atan2(hy, hx) };
    impacts.push({ x: tgt.x, y: tgt.y - 10 * S, t: 0 });
    shakeKick = 16;
    knockoutSfx(tgt);   // (a knockout take + the crack on top)
    popup(tgt, outOfBounds ? 'KNOCKED OUT OF BOUNDS' : 'KNOCKOUT', '#ff6b6b');
    jarLoose(tgt, hx, hy, vx0, vy0, outOfBounds ? 'BOOM!  Knocked out of bounds  -  incomplete' : 'BOOM!  Knocked it loose  -  incomplete');
  } else {
    state = 'run';
    runner = tgt;
    tgt.catchPin = { t: clock, pid: runPid };   // (HELD through the hit: the catch stands, the ball stays pinned to his chest as he goes down)
    tackleCarrier(tgt, d);   // drilled right where he caught it
  }
  return true;
}
// the part of a defender's run-up aimed AT the man (world units / s)
function hitAim(d, c) {
  const dx = c.x - d.x, dy = c.y - d.y, l = Math.hypot(dx, dy) || 1;
  return ((d.svx ?? d.vx ?? 0) * dx + (d.svy ?? d.vy ?? 0) * dy) / l;
}
// committed to the ball on this play's throw (dbCommitTick)
const dbOnBall = d => d.dbcPid === runPid && d.dbCommit === 'ball';
// the catch is not his yet (the tuck clock still running on a catch made this play)
const catchUnsecured = c => c === playCatcher && c.ctPid === runPid && c.ctT != null && catchTuckK(c) < 1;
// JARRED LOOSE before he secured it: incomplete, the ball leaves his hands the way the hit drove (hx, hy), carrying some of his own speed (vx0, vy0)
function jarLoose(c, hx, hy, vx0, vy0, text) {
  const hl = Math.hypot(hx, hy) || 1, C = CATCH_SECURE;
  c.hasBall = false; c.catchPin = null;
  if (playCatcher === c) playCatcher = null;   // (an incompletion: no reception, no yards, no completion for the QB)
  ball.x = c.x; ball.y = c.y; ball.z = Math.max(ball.z || 0, (c.z || 0) + figZ(c, 10 * S));
  ball.inAir = false; ball.loose = true;
  ball.vx = hx / hl * C.v * YD + vx0 * C.keep; ball.vy = hy / hl * C.v * YD + vy0 * C.keep; ball.vz = C.up * S;
  incomplete(text);
}

// where a receiver in the air comes down (on the ground: where he is)
// close enough to a sideline or the back line of the end zone to need his feet down (toe tap / toe drag)
// a sideline catch still in the air only queues the footwork (p.toeQ = tap or drag): it starts where his feet come down (updateAction's landing)
const toeAt = (p, tap) => { if (p.action === 'jump' && p.z > 2) p.toeQ = tap; else toeDown(p, tap); };
const edgeClose = p => toSideline(p) <= SIDELINE_ZONE || FIELD + ENDZONE - p.x <= SIDELINE_ZONE;
// the full toe tap (act.fine on a 'toetap'; looks only, so far only the cold open's first catch asks for it). Shares of the action's length: tap1 / tap2 = each
// foot coming down, off = he steps on out of bounds; hop / step = how high he hangs / the stumble's little hops (sprite units); carry = share of his
// downfield speed kept (vMax yd/s at most); out = yd/s he drifts over the line after the second foot
// then he topples on over the line: fall = the fall that follows (s to the turf, yd/s he is carried out, s it slides)
// flat (act.flat, the cold open's first catch): he is laid out almost level over the sideline while his toes come down in: lean = rad his body tips to,
// from / by = the shares of the action it tips over, foot = sprite units from his middle to his feet (they stay planted), fallAt = share of the fall he starts at
const TOE_FINE = { dur: 0.95, tap1: 0.3, tap2: 0.46, off: 0.62, hop: 12, step: 0, carry: 0.55, vMax: 6, out: 2.6, fall: { time: 0.42, out: 2.4, slide: 0.55 },
  flat: { lean: 1.18, from: 0.04, by: 0.4, foot: 14, fallAt: 0.9, hand: [15, -21], chest: [3, -8], bring: 0.25, reachIn: 0.25 } };   // (reachIn = share of the action the hand takes from the catch spot out to `hand`)   // (hand = his reaching ball hand in his own sprite frame (full reach up off the near shoulder), chest = where it is brought in to over bring s once the second foot is down: toeHandSpr / toeHandW in 07, the arm and the ball both read it)
// a toe tap / drag with his real momentum (TOE_MOVE): his velocity at the catch carries on, slowed by the turf; the length follows his speed; how it ends
// (toeEnd: 'stay' = stays up and jogs out, 'stumble' = a few hops out, 'fall' / 'roll' / 'slide' = down out of bounds; toeEndT = when that started) follows his
// speed, balance (agility), a hit (a defender on him) and how far over the line his momentum takes him. Decided here, in the step: plain props for the looks
function toeDown(p, tap) {
  const was = p.action || null, T = TOE_MOVE, M = tap ? T.tap : T.drag;   // (the catch he made keeps its own arms / body pose: only the footwork is the toe tap / drag)
  const vx = p.vx || 0, vy = p.vy || 0, sp = Math.hypot(vx, vy) / YD, side = toSideline(p) <= SIDELINE_ZONE, out = side ? (p.y < MID ? -1 : 1) : 0;
  p.action = tap ? 'toetap' : 'toedrag';
  // (a toe drag slides him on across the sideline: out = which way that is; at the back line he just slides on forward)
  const fr = tap ? T.fric : T.dragFric, over = Math.max(0, side ? vy * out / fr - toSideline(p) : vx / fr - (FIELD + ENDZONE - p.x)) / YD;
  const hit = back7.some(d => !d.action && d !== p && d.team !== p.team && dist(d, p) < T.hitYd * YD) || (p.team === 'def' && catchers().some(r => !r.action && dist(r, p) < T.hitYd * YD));
  const score = sp / T.fast + (hit ? T.hit : 0) - T.agi * rz(p, 'agi') + over / T.over + (tap ? 0 : T.dragK);
  const end = score < T.stay ? 'stay' : score < T.stumble ? 'stumble' : hit ? 'roll' : tap ? 'fall' : 'slide';
  p.act = { t: 0, dur: Math.max(M.min, Math.min(M.max, M.base + M.per * sp)), out, was, mvx: vx, mvy: vy, end };
  p.toeEnd = end; p.toeEndT = null;
  popup(p, tap ? 'TOE TAP' : 'TOE DRAG', '#7dff8a');
}
// the plain toe tap / drag's step (TOE_MOVE): momentum decays with the turf's friction, a tap is a short hop, then the end he was given (toeDown)
function toeStep(p, a, dt) {
  const T = TOE_MOVE, tap = p.action === 'toetap', f = Math.exp(-(tap ? T.fric : T.dragFric) * dt);
  a.t += dt; a.mvx *= f; a.mvy *= f;
  p.x += a.mvx * dt; p.y += a.mvy * dt;
  if (a.t < a.dur) { p.z = tap ? airZ(a.t, airFit(T.hop * S, a.dur)) : 0; return; }
  if (p.toeEndT == null) p.toeEndT = clock;
  const e = a.end, u = (a.t - a.dur) / T.stumbleT;
  if (e === 'stumble' && u < 1) { p.z = T.stepH * S * Math.abs(Math.sin(Math.PI * T.hops * u)) * (1 - u); return; }   // (a couple of hops to catch his balance)
  p.z = 0;
  if (e === 'stay' || e === 'stumble') { p.action = null; p.vx = p.svx = a.mvx; p.vy = p.svy = a.mvy; p.speed = Math.hypot(a.mvx, a.mvy); return; }   // (he runs on out at what is left of his speed)
  // down out of bounds (TOE_FINE's fall): a fall on over the line, a roll when he was hit, a slide on his hip off a drag
  const F = TOE_FINE.fall, o = a.out || 0, fx = Math.sign(a.mvx) || p.face;
  p.face = fx; p.action = 'down';
  p.act = { t: 0, fall: true, back: false, side: 0, fallTime: F.time, twist: e === 'roll' ? T.rollTwist : 0, out: true, vx: a.mvx, vy: a.mvy + o * (e === 'slide' ? 0 : F.out * YD * 0.5), slide: e === 'slide' ? T.hipSlide : F.slide, angle: Math.atan2(a.mvy || o, a.mvx || fx), toe: e };
}
const landingSpot = p =>p.action === 'jump' && p.act ? { x: p.x + p.vx * Math.max(0, p.act.dur - p.act.t), y: p.y + p.vy * Math.max(0, p.act.dur - p.act.t) } : p;
// the catcher's hands go to the ball: standing / leaping, he lunges the last bit to where it is
function catchReach(p) {
  p.catchPull = null;
  if (p.action && p.action !== 'jump') return;
  const hx = p.x + 12 * S * p.face, gx = ball.x - hx, gy = ball.y - p.y, g = Math.hypot(gx, gy);
  if (g <= CATCH_PULL.hand * YD) return;
  const pull = Math.min(g - CATCH_PULL.hand * YD, CATCH_PULL.max * YD);
  p.catchPull = { dx: gx / g * pull, dy: gy / g * pull, t: clock, e: 0 };
  // (a leap squares up to it: he keeps that facing in the air. On his feet he never turns: his next step runs on with it (updateCarrier / the route) and
  // setVelocity turned him straight back, so the held ball, drawn by the game's facing, jumped to his other side for that one step)
  if (Math.abs(gx) > 0.3 * YD && p.action === 'jump') p.face = Math.sign(gx);
}
// --- bobbles
// rolled inside the catch: the ball is in his hands but not his (ball.bob, p.bob) until bobTick secures it; catchBall (yards, stats, crowd, celebrations) waits for control
function bobRoll(text, kind, onHim, one, nearest) {   // true = a bobble started (catchBall runs at control)
  if (!oxLive() || !tgt || tgt.team !== 'off') return false;
  const B = BOBBLE, Z = B.size, ctc = rm(tgt, 'ctc', 'catch'), open = nearest > OPEN_RANGE, dive = tgt.action === 'dive' || /dive/i.test(kind), wet = typeof wxP === 'function' ? wxP() : 0;
  const hit = !!onHim && back7.some(d => d.tackling && dist(d, tgt) <= CONTACT);
  const odds = B.p * Math.pow(1 / Math.max(0.5, ctc), B.ctcK) * (open ? B.open : 1) * (onHim ? B.cont : 1) * (one ? B.one : 1) * (dive ? B.dive : 1) * (1 + (B.wet - 1) * wet) * wxXK('drop');
  if (Math.random() >= odds) return false;
  const size = Math.max(0, Math.min(1, Z.base + Z.spread * (Math.random() * 2 - 1) + (onHim ? Z.cont : 0) + (hit ? Z.hit : 0) + (one ? Z.one : 0) + (dive ? Z.dive : 0) + Z.wet * wet - (open ? Z.open : 0) - Z.ctc * (ctc - 1)));
  const dur = B.dur[0] + (B.dur[1] - B.dur[0]) * size;
  ball.bob = { p: tgt, t: 0, dur, size, text, kind, hit: false, ripT: false, rip: false, rxD: undefined, rxT: 0, n: 1 + (size >= B.pops[0]) + (size >= B.pops[1]), k: 0, air: false, vx: 0, vy: 0, vz: 0, v0: Math.hypot(tgt.vx || 0, tgt.vy || 0) };
  tgt.bob = { t: clock, dur, size };
  tgt.catchFx = { style: size < 0.35 ? 'bobClutch' : size < 0.7 ? 'bobble' : 'bobJuggle', t: clock, dur, size };
  ball.inAir = false; ball.live = true; ball.loose = false; catchReach(tgt);
  const B0 = ball.bob, H = bobHand(B0, 0); ball.x = H.x; ball.y = H.y; ball.z = H.z; bobPop(B0, H);
  return true;
}
// his gloves during a bobble (world): at BRING's spot (out in front, at his facemask in a leap), out at a dive's hands / down at the turf laid out; dn = pulled in as it is secured
const BOB_H = { x: 0, y: 0, z: 0, lay: false };
function bobHand(B, dn) {
  const p = B.p, P = BOBBLE.pop;
  BOB_H.lay = (p.action === 'dive' || p.action === 'down' || p.action === 'slide') && !!p.act;
  if (BOB_H.lay) {
    if (p.action === 'dive') { const h = diveHands(p, figReach(p, P.reach * S)); BOB_H.x = h.x; BOB_H.y = h.y; }
    else { BOB_H.x = p.x + Math.cos(p.act.angle || 0) * figReach(p, 14 * S); BOB_H.y = p.y + Math.sin(p.act.angle || 0) * figReach(p, 14 * S); }
    BOB_H.z = (p.z || 0) + figZ(p, P.zDive * S); return BOB_H;
  }
  const R = p.action !== 'jump' ? BRING.low : p.catchBand === 'waist' || p.catchBand === 'low' ? BRING.belly : BRING.two;   // (the body point the drawn hands reach to)
  BOB_H.x = p.x + figX(p, (R[0] - 2 * dn) * S) * p.face; BOB_H.y = p.y; BOB_H.z = (p.z || 0) + figZ(p, -(R[1] + 3 * dn) * S);
  return BOB_H;
}
// a pop off his gloves: straight up to its height under gravity, carried along so it comes down where his hands will be when it lands
function bobPop(B, H) {
  const p = B.p, P = BOBBLE.pop, g = AIR.g, h = figZ(p, (P.h + P.hK * B.size) * S) * (H.lay ? P.diveK : 1) * Math.pow(P.decay, B.k);
  const vz = Math.sqrt(2 * g * Math.max(S, h)), T = 2 * vz / g;
  B.n--; B.k++; B.air = true; B.vz = vz;
  B.vx = (p.vx || 0) + (H.x - ball.x) / T; B.vy = (p.vy || 0) + (H.y - ball.y) / T;
}
// a bobble's ball, every step: in the air it flies on its own (momentum + gravity); back down to his gloves it pops again while pops are left
// (only early in the bobble), else it is in his hands and pulled in. ball.x / y / z are taped and sent online: replays and the guest see the same pops
function bobPlace(B, dt) {
  const P = BOBBLE.pop, e = Math.min(1, B.t / B.dur), dn = smooth01((e - P.up) / (1 - P.up)), H = bobHand(B, dn);
  ball.tucked = false; ball.rot = B.t * 9;
  if (B.air) {
    ball.x += B.vx * dt; ball.y += B.vy * dt; B.vz -= AIR.g * dt; ball.z += B.vz * dt;
    if (B.vz > 0 || ball.z > H.z) return;
    if (B.n > 0 && e < P.up) { ball.z = H.z; bobPop(B, H); return; }
    B.air = false;
  }
  ball.x = H.x; ball.y = H.y; ball.z = H.z;
}
function bobEnd(B) { ball.bob = null; B.p.bob = null; }
function bobLost(B, text, by) {   // it gets away: off his hands and onto the turf (away from the man who knocked it, else ahead of him), and he stumbles after it
  const p = B.p, F = BOBBLE.fall; bobEnd(B); p.catchFx = null; p.reach = false;
  incomplete(text);
  const a = by ? Math.atan2(p.y - by.y, p.x - by.x) + (Math.random() - 0.5) * 0.9 : (p.face > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.6, v = (F.v[0] + (F.v[1] - F.v[0]) * Math.random()) * YD;
  ball.vx = (p.vx || 0) * 0.5 + Math.cos(a) * v; ball.vy = (p.vy || 0) * 0.5 + Math.sin(a) * v; ball.vz = F.up * S;
  p.slow = Math.max(p.slow || 0, F.slow); p.falterK = 1;
  if (Math.abs(ball.vx) > 0.5 * YD) p.face = Math.sign(ball.vx);
}
function bobReact(B) {   // the nearest defender in reach reads the bobble and plays it by where he is: ball side = a swat at it, behind / the side = a punch at it
  const p = B.p, R = BOBBLE.react;
  if (B.rxD === undefined) {   // (who: picked once, the moment someone is close enough)
    let best = null, bd = R.yd * YD;
    for (let i = 0; i < back7.length; i++) { const d = back7[i], dd = dist(d, p); if (dd < bd && !lyingDown(d) && !d.action) { bd = dd; best = d; } }
    if (!best) return false;
    B.rxD = best; B.rxT = B.t + R.t[1] - (R.t[1] - R.t[0]) * Math.max(0, Math.min(1, rm(best, 'awr', 'awareness') - 0.5));
  }
  const d = B.rxD; if (!d || B.t < B.rxT) return false;
  B.rxD = null;   // (one try a bobble)
  if (dist(d, p) > R.yd * 1.3 * YD || lyingDown(d) || d.action) return false;
  const front = (d.x - p.x) * p.face > -0.3 * YD;   // (the ball is held out in front of him)
  d.action = 'swat'; d.act = { t: 0, dur: 0.3, punch: !front }; d.eyes = 'ball'; d.face = Math.sign(p.x - d.x) || d.face;
  if (!front) punchLookPick(d, p, 'swat');
  const odds = (front ? R.swat : R.punch) * rm(d, 'cov', 'cover') / Math.max(0.5, rm(p, 'ctc', 'catch'));
  if (Math.random() < odds) { popup(p, front ? 'SWATTED LOOSE' : 'PUNCHED LOOSE', '#ff6b6b'); bobLost(B, front ? 'Swatted loose!' : 'Punched loose!', d); return true; }
  B.dur = Math.min(B.dur, B.t + R.clutch);   // (he fights it in: clutched to his chest now)
  return false;
}
function bobSecure(B) { bobEnd(B); B.p.bobOk = runPid; B.p.bobSec = clock + BOBBLE.secWin; catchBall(B.text, B.kind); }
function bobTick(dt) {   // every step of a bobble (updateFlight): a hit jars it loose, the rare rip, then the drop roll at the end
  const B = ball.bob, p = B.p, Z = BOBBLE; B.t += dt; bobPlace(B, dt);
  const e = B.t / B.dur;
  if (!B.hit) for (let i = 0; i < back7.length + dl.length; i++) {
    const d = i < back7.length ? back7[i] : dl[i - back7.length], dd = dist(d, p);
    if (dd > Z.hitYd * YD || lyingDown(d) || d.action === 'getup') continue;
    if (!d.tackling && ((d.vx || 0) * (p.x - d.x) + (d.vy || 0) * (p.y - d.y)) / Math.max(1, dd) < Z.hitV * YD) continue;
    B.hit = true;
    if (e >= Z.lateAt && Math.random() < Z.liveK) { bobSecure(B); if (state === 'run' && runner === p && p.hasBall) fumble(p, true); return; }
    popup(p, 'JARRED LOOSE', '#ff6b6b'); return bobLost(B, 'Jarred loose!', d);
  }
  if (!B.ripT && B.size >= Z.ripSize && e >= Z.ripAt[0] && e <= Z.ripAt[1] && B.air && B.vz <= 0) {   // (once, at the top of a pop)
    B.ripT = true;
    for (let i = 0; i < back7.length; i++) {
      const d = back7[i];
      if (dist(d, p) > Z.ripYd * YD || lyingDown(d) || d.action || (d.x - p.x) * p.face <= 0) continue;
      if (Math.random() >= Z.rip * rm(d, 'cov', 'cover') * rm(d, 'ctc', 'catch') / (rm(p, 'ctc', 'catch') * rm(p, 'str', 0.09))) break;
      B.rip = true; const h = pickHands(d); ball.x = h.x; ball.y = h.y; ball.z = Math.min(ball.z, PICK_HANDS.stand); d.eyes = 'ball'; d.highTipT = -9;
      intercept(d, true); bobEnd(B);
      if (state === 'flight') { p.catchFx = null; return incomplete('Ripped loose!'); }
      d.catchFx = { style: 'pickRip', t: clock }; p.catchFx = { style: 'ripped', t: clock }; p.falterK = 1; p.slow = Math.max(p.slow || 0, 0.6);
      return;
    }
  }
  if (!B.hit && bobReact(B)) return;
  if (B.t < B.dur || B.air) return;   // (a pop still in the air comes down first)
  if (Math.random() < Z.drop * Math.pow(B.size, Z.dropPow) / Math.max(0.5, rm(p, 'ctc', 'catch'))) return bobLost(B, 'Bobbled!', null);
  bobSecure(B);
}
function catchBall(text, kind = 'normal') {
  catchReach(tgt);
  hsEv('catch', tgt);   // (the ball is in his hands: where a highlight's throw ends)
  // out of bounds is never luck: any part of a foot on or past the inner edge of the line, now or where he lands, is out
  // (a diving toe tap: toes in as he catches it, then he slides out: his feet now are what count)
  const toeDive = tgt.action === 'dive' && !!tgt.act && !!tgt.act.toeDive && feetInBounds(tgt);
  if (toeDive) tgt.act.tc = tgt.act.t;
  if ((!feetInBounds(tgt) || (!toeDive && !feetInBounds(landingSpot(tgt)))) && !awrFeetIn(tgt)) {
    // he still makes the catch (the catch animation, toe tap / drag attempt and all), it just doesn't count: incomplete, no gain, clock stopped
    catchSfx();
    tgt.diveCaught = tgt.action === 'dive' ? clock : 0; tgt.jumpCaught = tgt.action === 'jump' ? clock : 0;   // (a diving / leaping catch: tucked in during / after it)
  tgt.oneHanded = /one/i.test(kind); tgt.ctT = clock; tgt.ctPid = runPid;
    catchAnim(kind, tgt.catchMode === 'secure');
    tgt.catchMode = null;
    tgt.claspUntil = clock + CLASP_TIME;
    catchFromSet(tgt);
    if (tgt.action !== 'dive' && edgeClose(tgt)) toeAt(tgt, tgt.toe ? tgt.toe === 'tap' : tgt.action === 'jump');   // (the tap only out of a real leap: on his feet = the drag)
    tgt.hasBall = true; ball.inAir = ball.loose = ball.live = false;   // (in his hands, not bouncing away: stats only count playCatcher, never set here)
    popup(tgt, 'OUT OF BOUNDS', '#ff6b6b');
    stopClock = true;
    return endPlay('Caught out of bounds  -  incomplete', los);
  }
  if (tut) tutEvent('pass', tut.bullet ? 'bullet' : null, /^jump/.test(tgt.catchMode || '') ? 'jumpcatch' : null,
                    (tgt.catchMode === 'secure' || tgt.catchMode === 'diveOne') && (tgt.action === 'dive' || /dive/i.test(kind)) ? 'divecatch' : null,   // (he has to actually lay out and make the catch)
                    tgt.runCatch && !tgt.action ? 'runcatch' : null);
  const secure = tgt.catchMode === 'secure';
  playCatcher = tgt;   // (stat tracking job ROOT CAUSE: set here, before the end-zone and sideline returns below; it was set after them, so a touchdown catch or a toe-tap catch gave no catch, yards or TD to the receiver or the QB)
  if (ball.tipped) hsEv('tipcatch', tgt);   // (tipped, then caught anyway: a halftime reel moment; no callout of its own)
  pstCatch();
  if (ooSb() && ooRow().m) game.pts[SIDE.off]++;   // (the QUICK PLAY 1V1's board: offense +1 for every catch)
  // the catch's call, sound, crowd and morale: only for a ball he keeps, so after catchHit where it runs (a knockout is an incompletion: none of them)
  const cheer = () => {
    annCatch(tgt);   // (the announcers: caught; tipped then caught = a crazy play)
    if ((ball.tx - ball.fx) / YL > MORALE.deepYd) moraleEvent(tgt, 'deep');
    catchSfx(tgt, tgt.catchStyle === 'body');   // (every catch: in the end zone and at the sideline too)
    if (xfOn(tgt, 'showAndTell')) crowdPop(ABIL_FX.showAndTell.crowd, SIDE.off);   // (Show and Tell: a louder crowd)
    crowdReact(true, (ball.tx - ball.fx) / YL);   // (the crowd that was rising with the ball erupts as it's caught)
  };
  tgt.diveCaught = tgt.action === 'dive' ? clock : 0; tgt.jumpCaught = tgt.action === 'jump' ? clock : 0;   // (a diving / leaping catch: tucked in during / after it)
  tgt.oneHanded = /one/i.test(kind); tgt.ctT = clock; tgt.ctPid = runPid;   // (pulled in with one hand: drawn in bringIn)
  tgt.catchMode = null;
  tgt.claspUntil = clock + CLASP_TIME;   // hands clamped on it out front for a beat before he tucks it
  catchFromSet(tgt);   // (the ball glides into his hands from where it was)
  const spec = catchAnim(kind, secure), specText = CATCH_TEXT[spec];   // the catch animation (spectacular ones are called out)
  const specIco = spec === 'longPylon' ? false : catchIco(kind, spec);   // (the pylon flight gets no callout over his head)
  if (tut && (/one/i.test(kind) || /one/i.test(spec || ''))) tutEvent('onehand');   // (a spectacular one-hander is still a one-handed catch)
  if (specText || /one/i.test(kind) || tgt.action === 'dive' || back7.some(d => dist(d, tgt) <= CELEB.contestYd * YD)) celebNote('catch', tgt);   // (a good catch: called out, one-handed, diving or contested)
  if (ballX(tgt) >= FIELD) {
    cheer();
    popup(tgt, specText || 'CAUGHT', '#ff9f1c', undefined, !specText, false, specIco);
    tgt.hasBall = true; ball.inAir = ball.loose = ball.live = false;
    // a catch for the score at the side or back of the end zone: he gets his feet down first
    if (tgt.action !== 'dive' && edgeClose(tgt)) toeAt(tgt, tgt.toe ? tgt.toe === 'tap' : !secure && tgt.action === 'jump');
    return touchdown();
  }
  if (tgt.action !== 'dive' && toSideline(tgt) <= SIDELINE_ZONE) {
    // sideline catch: he gets both feet down (he was in bounds where he caught it and where he lands: checked above)
    const tap = tgt.toe ? tgt.toe === 'tap' : !secure && tgt.action === 'jump';   // (the hop only when he landed out of a real leap: a ball caught on his feet is a drag, the ball pulled to his chest)
    toeAt(tgt, tap);
    cheer();
    catchCall(tgt, specText || 'CAUGHT', '#ff9f1c', undefined, !specText, false, specIco);
    tgt.hasBall = true;
    ball.inAir = ball.loose = ball.live = false;
    return endPlay(`${tap ? 'Toe-tap' : 'Toe-drag'} sideline catch, ${yardsFrom(tgt.x)} yds`, tgt.x);
  }
  tgt.hasBall = true; tgt.coast = null;   // (a leftover drift froze his facing: he ran upfield facing his own end zone)
  playCatcher = tgt;
  xfAir = Math.max(0, (ball.tx - ball.fx) / YL);   // air yards: from where the QB stood to where it's caught (end zone included)
  ball.inAir = ball.loose = ball.live = false;
  // head top: both went up for it and the receiver came down with it over the defender (shown instead of CAUGHT)
  const topped = tgt.action === 'jump' && back7.find(d => (d.action === 'jump' || d.jumped) && dist(d, tgt) <= 2 * YD);
  const ripD = tgt.ripNext; tgt.ripNext = null;
  if (ripD) {
    // ripped away: the ball sits in the DB's hands a beat, then the receiver tears it out and pulls it to his chest
    tgt.ripFrom = { t: clock, d: ripD, pid: runPid };
    tgt.face = Math.sign(ripD.x - tgt.x) || tgt.face;
    tgt.catchFx = { style: 'mossRip', t: clock };
    tgt.claspUntil = clock + MOSS_RIP.hold + MOSS_RIP.dur + 0.2;
    tgt.catchFrom = null; tgt.cgT = null;   // (no glide: the rip's own path carries the ball, and his hands hold it from the first frame)
    catchCall(tgt, 'RIPPED AWAY!', '#ff9f1c');
    if (rec && !rec.replaying) rec.big = true;
    if (!ripD.action || ripD.action === 'jump') { ripD.ripLoss = clock; }
  }
  else if (topped) {
    // (MOSSED only once it's a sure catch: called after catchHit below, so a ball smacked / punched out never says it)
    // the ball's taken right over the defender's helmet (between the two of them, toward him), then brought in
    const ox = (Math.sign(topped.x - tgt.x) || tgt.face) * HEAD_TOP.reach;
    tgt.face = Math.sign(ox);   // squared up to the man he's going over
    tgt.headTop = { t: clock, ox, oy: (topped.y - tgt.y) * 0.5, one: kind === 'one' || kind === 'jumpOne' || kind === 'diveOne' };   // (one: a one-handed head top)
    tgt.claspUntil = clock + HEAD_TOP.hold + HEAD_TOP.dur + 0.25;   // still out in both hands a moment after
  }
  else if (specText) catchCall(tgt, specText, '#ff9f1c', undefined, false, false, specIco);
  else if (kind === 'one' || kind === 'jumpOne' || kind === 'diveOne') catchCall(tgt, 'ONE-HANDED GRAB', '#ffd94a', undefined, false, false, specIco);
  else catchCall(tgt, 'CAUGHT', '#7dff8a', undefined, false, false, specIco);
  if (tgt.action !== 'dive') { const hit = catchHit(kind); if (tgt.hasBall) cheer(); if (hit) return; }
  else cheer();
  if (topped && !ripD) popup(tgt, 'MOSSED', '#ffd94a');
  if (tgt.action === 'dive') {
    // laid out for it: he's on the turf, but the play isn't dead until a defender gets a hand on him; untouched, he gets up and keeps running
    if ([...back7, ...dl].some(d => d.action !== 'down' && dist(d, tgt) <= DIVE_CATCH.touch * YD)) return endPlay(`${text} ${yardsFrom(markX(tgt))} yds`, markX(tgt));
    state = 'run'; runner = tgt; runStart = -Infinity; passer = null; passerMode = false;
    for (const d of back7) d.screenStay = false;
    tgt.diveCatch = { land: null, text };
    msg = text + '  -  ' + RUN_HELP;
    return;
  }
  state = 'run';
  runner = tgt;
  runStart = -Infinity;
  // only the QB throws: a screen catcher just runs it, with everyone else blocking for him
  passer = null;
  for (const d of back7) d.screenStay = false;
  passerMode = false;
  tgt.speed = Math.max(tgt.speed, WR_TOP * 0.6);
  tgt.catchAt = clock;   // (CATCH_REACCEL: he gets back up to full speed quickly)
  tgt.catchTurn = tgt.face < 0 ? -1 : 0;   // (caught facing back to the QB: he plants and turns downfield before he runs, CATCH_TURN)
  if (tgt.catchTurn) tgt.speed = Math.min(tgt.speed, CATCH_TURN.plant * YD);
  // over the shoulder: cradled in tight he keeps running through it; hands up high he has to gather himself
  if (tgt.catchStyle === 'overBasket') tgt.speed = Math.max(tgt.speed, effTop(tgt, tgt.topBase || WR_TOP) * OVER_BASKET.keep);
  else if (tgt.catchStyle === 'over') tgt.speed *= OVER_BASKET.handsUpKeep;
  if (tgt.runCatch) tgt.speed = Math.max(tgt.speed, effTop(tgt, tgt.topBase || WR_TOP) * RUN_CATCH.keep);   // never broke stride
  // a well-timed leap: he comes down in stride and fresh, and the defenders who went up with him land a beat late
  const jq = (kind === 'jump' || kind === 'jumpOne') ? (tgt.jumpQ || 0) : 0;
  if (kind === 'jump' || kind === 'jumpOne') tgt.jumpLandT = clock;   // just came down: off balance (AFTER_JUMP)
  if (jq >= JUMP_REWARD.min) {
    const k = (jq - JUMP_REWARD.min) / (1 - JUMP_REWARD.min);
    tgt.speed = Math.max(tgt.speed, effTop(tgt, tgt.topBase || WR_TOP) * (JUMP_REWARD.keep + (1 - JUMP_REWARD.keep) * k));
    tgt.slow = 0;
    tgt.stam = Math.min(1, tgt.stam + JUMP_REWARD.stam * k);
    for (const d of back7) if ((d.action === 'jump' || d.jumped) && dist(d, tgt) <= 3 * YD) d.frozenUntil = clock + JUMP_REWARD.freeze * (0.5 + k);
  }
  msg = text + '  -  ' + RUN_HELP;
}

// DB ball skills: x on his chance to pick it / get a hand in / lay out for it. Catching rating (per step above average) and
// a lit star factor raise it; look = yd from the target inside which he turns his head for the ball at the throw
const DB_LEAP = { ball: 0.55, eyesBall: 0.9, low: 0.7, one: 0.75 };   // eyesBall = the same chance for a DB whose eyes ARE on the ball (in reach and looking: he nearly always goes up); CPU DBs leap more: chance a DB with his eyes on the ball goes up anyway, x the height gate (lower balls get a leap too), chance he jumps for a fingertip / one-hand reach
const DB_SKILL = { ctc: 0.18, xf: 0.3, look: 8.5, pbu: 0.8, dive: 1.2 };   // (pbu / dive = how much of the skill counts toward breakups / diving picks)
const dbSkill = d => Math.max(0.7, 1 + DB_SKILL.ctc * rz(d, 'ctc') + (xfLit(d) ? DB_SKILL.xf : 0));
// a one-handed catch made in the air: 0..1 how far he has pulled the ball in from full reach to his chest (act time since the catch)
// ONE catch-to-tuck clock from the first touch (catchBall / intercept: ctT): hands on it, pulled to the chest, tucked, never restarted by a landing,
// a toe tap or a toe drag (the footwork only moves his feet). A one-hander takes CATCH_TUCK.one x as long. No catch this play = already tucked (1)
// a catch / pick callout waits until the catch is secure (the tuck done, or the play over after the clasp) and he still has the ball; a ball jarred loose first never shows it.
// The touchdown / out-of-bounds / sideline catches end the play, so their callouts fire at once (popup)
const CATCH_CALLS = [];
function catchCall(p, ...args) { p.callPend = args; p.callPid = runPid; if (!CATCH_CALLS.includes(p)) CATCH_CALLS.push(p); }
function catchCallTick() {
  for (let i = CATCH_CALLS.length - 1; i >= 0; i--) {
    const p = CATCH_CALLS[i], a = p.callPend;
    if (!a || p.callPid !== runPid || !p.hasBall) { p.callPend = null; CATCH_CALLS.splice(i, 1); continue; }
    if (catchTuckK(p) >= 1 || (state === 'done' && clock >= (p.claspUntil || 0))) { p.callPend = null; CATCH_CALLS.splice(i, 1); popup(p, ...a); }
  }
}
function catchTuckK(p, c = clock) {
  if (p.ctT == null || (p.ctPid !== runPid && !(rec && rec.replaying))) return 1;   // (a taped man: his catch clock is on the tape's own clock)
  return smooth01((c - p.ctT - CATCH_TUCK.wait) / (CATCH_TUCK.dur * (p.oneHanded ? CATCH_TUCK.one : 1)));
}
// a catch / pick / handoff / fielded kick: the ball glides from where it was into his hands (updateBall) over d s, longer for a ball further off (CATCH_GLIDE_V);
// cgT / ctG / cgPid = when and how long (taped), read by glideOn: while it runs the world ball is drawn flying in and his hands hold none (ballOwner)
function catchFromSet(p) {
  const d = Math.hypot(ball.x - p.x, ball.y - p.y, ball.z - (p.z || 0) - figZ(p, 10 * S)) / YD;
  p.catchFrom = { x: ball.x, y: ball.y, z: ball.z, dx: ball.x - p.x, dy: ball.y - p.y, dz: ball.z - (p.z || 0), face: p.face || 1, t: clock, d: Math.min(CATCH_GLIDE_MAX, Math.max(CATCH_GLIDE, d / CATCH_GLIDE_V)) };
  p.cgT = clock; p.ctG = p.catchFrom.d; p.cgPid = runPid;
  p.ctBand = p.catchBand || null;   // (the band it was caught in: where the bring-in starts, bringFrom)
}
// the body point a two-handed catch is pulled in from: a waist / shin ball is trapped at the stomach, never brought down from over his head
const bringFrom = p => p.oneHanded ? BRING.one : p.ctBand === 'waist' || p.ctBand === 'low' ? BRING.belly : BRING.two;
// where the glide starts from NOW: the touch spot in his body frame, so his run carries it and a turn mirrors it (never left behind him)
const CF_AT = { x: 0, y: 0, z: 0 };
function catchFromAt(p, cf) {
  CF_AT.x = p.x + cf.dx * ((p.face || 1) * cf.face > 0 ? 1 : -1); CF_AT.y = p.y + cf.dy; CF_AT.z = (p.z || 0) + cf.dz; return CF_AT;
}
// is the catch glide on him running (live, or on the tape's clock in a replay)?
function glideOn(p) {
  if (!p || p.cgT == null) return false;
  const rp = !!(rec && rec.replaying), now = rp ? rec.rt : clock;
  return (rp || p.cgPid === runPid) && now >= p.cgT && now - p.cgT < (p.ctG || 0);
}
function popLoose(by, text, up, spread) {
  if (tut && by && by === ud && SIDE.ctl.off === 'cpu' && /Tipped|Batted|pick/.test(text) && state === 'flight') {   // (tutorial: your defender's hands on it = a pick, never a tip; carried into his hands like any won pick)
    const j = by.userJump;
    if (j && !j.lost && ball.p < 1 && (by.action === 'jump' || by.action === 'dive')) { if (!j.won) j.won = { perf: false, v: 0 }; j.done = false; by.diveTip = false; return; }
    return intercept(by, by.action === 'dive');
  }
  // it comes off him by the play: the pass's own ground speed (a loose ball's) turned by the touch, plus the caller's spread
  let vx = ball.vx || 0, vy = ball.vy || 0;
  if (ball.inAir) { const A = passAt(ball, ball.p); vx = (ball.tx - ball.fx) / ball.T * A.gk; vy = (ball.ty - ball.fy) / ball.T * A.gk; }
  const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp;
  const off = /^(Tipped|Got a fingertip)/.test(text) ? LOOSE_OFF.tip : /^(Dropped|Bobbled|Pass falls)/.test(text) ? LOOSE_OFF.drop : LOOSE_OFF.knock;
  const q = Math.random() * 2 - 1, s = (spread || 0) * (0.4 + Math.random() * 0.6), r = Math.random();   // (q: a little scatter across its line, never a random direction)
  ball.inAir = false;
  ball.loose = ball.live = true;
  if (by && dl.includes(by)) {   // a lineman's bat: back toward the QB (a spike barely carries)
    const P = thrower(), bx = P.x - ball.x, by2 = P.y - ball.y, bl = Math.hypot(bx, by2) || 1, v = s + (up > 0 ? sp * LOOSE_OFF.bat.back : 0);
    ball.vx = bx / bl * v - by2 / bl * q * s * LOOSE_OFF.scatter; ball.vy = by2 / bl * v + bx / bl * q * s * LOOSE_OFF.scatter;   // (up and back off his hands)
  } else {
    // a drop goes on forward off his hands, short of the pass's speed; a hand on one side of its path sends it on, off the other way (the spread
    // pushes it out that side)
    const side = by && ux * (by.y - ball.y) - uy * (by.x - ball.x) > 0 ? -1 : 1, drop = off === LOOSE_OFF.drop;
    const ang = drop ? (r - 0.5) * 2 * off.max : side * (off.min + r * (off.max - off.min)), c = Math.cos(ang), sn = Math.sin(ang);
    const hx = ux * c - uy * sn, hy = ux * sn + uy * c, fw = sp * off.keep + (drop ? s : 0), sd = drop ? q * s * LOOSE_OFF.scatter : side * s * (1 + q * LOOSE_OFF.scatter);
    ball.vx = hx * fw - hy * sd; ball.vy = hy * fw + hx * sd;
  }
  ball.vz = up * (0.7 + Math.random() * 0.3);
  ballTumble((Math.random() - 0.5) * 1.2, (Math.random() < BOUNCE.hitBack ? -1 : 1) * (5 + Math.random() * 10), BOUNCE.spiral * Math.random());
  ball.z = Math.max(ball.z, 6 * S);
  ball.tried = new Set([by]);
  ball.text = text;
  ball.spiked = false;
  const label = { 'Dropped!': 'DROPPED', 'Tipped!': 'TIPPED', 'Batted down!': 'TIPPED', 'Dropped the pick!': 'DROPPED' }[text];
  pstBreak(text, by);
  if (label === 'TIPPED') ball.tipped = true;   // (a tip is its own callout: no BROKEN UP on top of it)
  if (label === 'TIPPED' && !tut) for (const d of back7) if (d !== by && d.role === 'S' && abilOn(d, 'lostAndFound') && dist(d, ball) < ABIL_FX.lostAndFound.yd * YD && ball.z < PICK_HANDS.stand) { if (label && by) popup(by, label, '#ffb36b'); return intercept(d); }   // (Lost and Found: a tip near him is a pick try)
  if (label && by && !(label === 'TIPPED' && ball.pbu)) popup(by, label, '#ffb36b');
  // a big breakup (a deep ball, or one the crowd was already up for) is the defense's good play: boos at home, cheers on the road
  if (/^(Broken up|Tipped|Batted down)/.test(text) && by && by.team === 'def' && ((ball.tx - ball.fx) / YL >= ANTICIPATE.deep * 0.65 || playHype >= CROWD_IMPACT.hype))
    crowdCheer(0.5 + 0.4 * Math.min(1, playHype), SIDE.def, false, true);
  if (by && by.team === 'def' && label !== 'DROPPED' && (label || /^(Broken up|Knocked loose|Smacked out|Got a fingertip)/.test(text))) celebNote('pbu', by);   // (every clean break-up by a defender)
  if (text === 'Dropped!' || text === 'Dropped the pick!' || text === 'Bobbled!') handSfx();
  if ((text === 'Dropped!' || text === 'Dropped the pick!') && by && (!by.action || by.action === 'jump')) by.catchFx = { style: 'bobble', t: clock, dur: BOBBLE.dropLook, size: BOBBLE.dropSize };   // (the ball off his hands: the arms chase it, a bobble that gets away)
  if (text === 'Dropped!' && by && by.team === 'off') moraleEvent(by, 'drop');
  if (label === 'TIPPED') handSfx();   // (the ball off a defender's hands)
  if (tgt) { tgt.svx = tgt.vx; tgt.svy = tgt.vy; }
  state = 'loose';
  msg = text;
}

// a DB's first job is his own man: with the ball thrown to someone else and his man still right there, he stays
// on him rather than leaving his feet for the ball (unless it's practically in his hands)
const guardsOther = d => {
  const m = d.man || d.coverOn;
  return !!m && m !== tgt && !m.action && dist(d, m) < 4 * YD && dist(d, ball) > PICK_RANGE * 1.2;
};

// A defender with his back to the ball and his eyes on the receiver: the receiver and the throw
// are on opposite sides of him, so he can't see it coming to get his hands on it.
function facingReceiver(d) {
  if (!tgt) return false;
  return (tgt.x - d.x) * (ball.fx - d.x) + (tgt.y - d.y) * (ball.fy - d.y) < 0;
}

// A defender can only come down with an interception if he's turned to the play: eyes on the ball, facing the
// QB, or the ball's coming at his front. With his back to it (running with his man) he can't pick it.
function facingPlay(d) {
  const bvx = ball.inAir ? ball.tx - ball.fx : ball.vx || 0;
  return d.eyes === 'ball' || d.face === Math.sign(qb.x - d.x) || bvx * d.face < 0;
}

// turned toward the ball right now (his front faces where it is)
const facesBall = d => Math.sign(ball.x - d.x) === d.face;

// on the turf (knocked down, or sprawled after a missed tackle): no tackles, tips, bat-downs or picks until he's back up
const grounded = d => !!d && (d.action === 'down' || !!d.downMiss);
function batDown(d) {
  if (grounded(d)) return;
  popLoose(d, 'Batted down!', 0, BAT_SPIKE.spread);
  ball.vz = BAT_SPIKE.vz;
  ball.spiked = true;
}
// a DB getting to the ball for a breakup / tip: a low or far-off ball he lays out for, else he swats at it standing
const DB_DIVE = { turfZ: 10 * S, lowZ: 24 * S, far: 0.55, chance: 0.75, dur: 0.45, lunge: 1.4 * YD };
// A tip only counts if a hand visually gets to the ball: dbTouch is the distance from his shoulder (a jump lifts it) to the ball against his
// arm's length (HAND.reach, with a step / lean); a one-hander stretches farther (oneExtra); a trailing DB's stab is longer still (trail).
// A diving tip lands when his fingertips reach the ball (see the dive loop in updateFlight).
const HAND = { shoulder: 10.5 * S, reach: 20 * S, oneExtra: 1.2, trail: 25 * S, fingertip: 10 * S };
const dbTouch = (d, one, reach = HAND.reach) => Math.hypot(dist(d, ball), ball.z - (d.z || 0) - HAND.shoulder) <= reach * reachK(d) * (one ? HAND.oneExtra : 1);
// a good DB trailing his man can stab one hand in between the ball and the receiver's hands: chance x skill, once per play
const TRAIL_TIP = { chance: 0.2, range: 1.9 * YD, behind: 0.3 * YD, ball: 3 * YD };
function pbuMotion(d, opts) {   // returns 'dive' (the tip lands at his fingertips) or 'swat'
  const dd = dist(d, ball);
  if (ball.z < DB_DIVE.lowZ || (dd > DEFLECT_RANGE * DB_DIVE.far && Math.random() < DB_DIVE.chance)) {
    startDive(d, ball.x, ball.y, DB_DIVE.dur, Math.max(Math.min(dd, DIVE_CAP.lunge * YD), DB_DIVE.lunge));
    d.act.dur = Math.min(d.act.dur, 0.9);   // (the ball-dive stretch can make it crawl)
    d.recoverUntil = clock + d.act.dur + 0.3;
    d.diveTip = true; d.act.tipOne = !!(opts && opts.one) || Math.random() < 0.5;   // (a diving tip is often one-handed: a single arm stretched out)
    return 'dive';
  }
  d.action = 'swat'; d.act = Object.assign({ t: 0, dur: 0.35, tip: true }, opts);
  tipStyle(d, opts);
  return 'swat';
}
// how a standing tip looks (TIP_ST, looks only): a trailing DB rakes through from behind; linemen get their hands up / chop at it;
// linebackers and DBs lunge, backhand it, chop down on it, stretch up for it, or the plain two-hand / one-hand swat
const TIP_PICK = { rake: 0.65, over: 0.45, osChop: 0.55, dl: ['high', 'stretch', 'chop', 'stretch', 'tipJump', 'tipJump'], lb: ['high', 'stretch', 'lunge', 'chop', 'one', 'tipDrop', 'tipDrop'],
                   db: ['high', 'lunge', 'backhand', 'chop', 'stretch', 'one', 'lunge', 'pbuHands'], dbOne: ['one', 'lunge', 'backhand', 'lunge'] };   // (tipJump, tipDrop, pbuHands; over = share of the rakes from behind that are pbuOver; an engaged lineman = tipSwat)
function tipStyle(d, opts) {
  const one = !!(opts && opts.one), trailing = !!tgt && dist(d, tgt) < 1.8 * YD && dist(d, qb) < dist(tgt, qb) - 0.3 * YD;
  let st = (opts && opts.trail) || (trailing && Math.random() < TIP_PICK.rake) ? 'rake'
         : pickOf(dl.includes(d) ? TIP_PICK.dl : d.role === 'LB' ? TIP_PICK.lb : one ? TIP_PICK.dbOne : TIP_PICK.db);
  if (!!tgt && tgt.overShoulder && !dl.includes(d) && d.role !== 'LB' && !one && !(opts && opts.trail) && Math.random() < TIP_PICK.osChop) st = 'chop';   // (over the shoulder catch: the DB chops down on his hands more often)
  if (st === 'rake' && Math.random() < TIP_PICK.over) st = 'pbuOver';   // (both hands over his shoulder instead)
  if (d.bpP === runPid && dfxLive() && !dl.includes(d) && d.role !== 'LB' && !one) {   // (BALL_PHASE: the look follows where he was: trailing rakes the hands, over the top reaches over, undercutting lunges; no new rolls)
    if (d.bpK === 'trail' && st !== 'rake' && st !== 'pbuOver') st = 'pbuHands';
    else if (d.bpK === 'top' && st === 'rake') st = 'pbuOver';
    else if (d.bpK === 'under' && (st === 'rake' || st === 'pbuOver')) st = 'lunge';
  }
  if (!one && !dl.includes(d) && d.role !== 'LB' && (st === 'lunge' || st === 'chop' || st === 'backhand') && tlH(runPid, d.num, 81) < MOVE_LOOK.jump2.swat) {   // (the swat carries through, his man's gloves close on air a beat late; a hash, no new rolls)
    st = 'swatFollow'; if (tgt && tgt !== d && !tgt.hasBall) tgt.catchFx = { style: 'emptyClose', t: clock + 0.12 };
  }
  if (dl.includes(d) && d.engaged) st = 'tipSwat';   // (still locked on his blocker: one arm breaks free)
  if (MOVE_LOOK.force.tip && TIP_ST[MOVE_LOOK.force.tip]) st = MOVE_LOOK.force.tip;   // (the MOVES test)
  if (one && st !== 'one' && !(TIP_ST[st] && (TIP_ST[st].one || TIP_ST[st].oneOk))) st = 'one';   // (a one-handed stab stays one-handed)
  if (TIP_ST[st]) { d.act.tipSt = st; if (TIP_ST[st].one) d.act.one = true; }   // (act.one here is the look only: the reach was settled by opts)
  else if (st === 'one') d.act.one = true;
}
const JUMP_SKILL = { flat: 0.08, per: 0.25 };   // your defender's jump: pick odds + flat + per x (his catching rating - 1), taken out of the tips
function applyTip(d) {
  if (grounded(d)) return;
  if (d.team === 'def' && (state === 'flight' || state === 'loose') && (!facingPlay(d) || (d.eyes !== 'ball' && d.headTo !== 'ball' && !d.tipArms)) && !(d.userJump && udCtl(d))) return;   // (turned away from the ball and the QB, or not looking at the ball: he can't get a hand on it)
  if (Math.random() < (ball.bullet ? 0.5 : BAT_DOWN)) batDown(d);
  else { popLoose(d, 'Tipped!', 100 * S, 3.5 * YD); knockAway(d); }
}
// a deflection sends the ball away from the receiver and down toward the turf
function knockAway(d) {
  if (!tgt) return;
  const a = Math.atan2(ball.y - tgt.y, ball.x - tgt.x) + (Math.random() - 0.5) * 0.8, s = Math.hypot(ball.vx, ball.vy) || 2 * YD;
  ball.vx = Math.cos(a) * s; ball.vy = Math.sin(a) * s;
  ball.vz = Math.min(ball.vz, 30 * S);
}
const TIP_ODDS = { placed: 0.45, facing: 0.1 };   // x the odds a computer defender's hand gets on a pass: one placed where the receiver is closer to it than he is; one he's facing the receiver for (back to the ball)
function breakUp(d, opts) {
  if (ball.bob) return;   // (a bobble: bobTick decides the hits)
  if (grounded(d)) return;
  if (back7.includes(d) && (!opts || opts.sure) && state === 'flight' && Math.random() < (xfOn(d, 'magnetHands') ? XFX.magnetConv : abilOn(d, 'ballhawk') ? ABIL_FX.ballhawkConv : 0) * pickK()) return intercept(d);   // (Magnet Hands / Ballhawk: a breakup becomes a pick try)
  xfEvent(d.src, 'pbu');
  if (!(udCtl(d) && d.userJump) && tgt && (state === 'flight' || state === 'loose') && !(opts && opts.sure)) {   // (sure = an early catch decision already rolled this on the spots of the catch: catchEarly)
    const placed = dist(tgt, ball) < dist(d, ball);
    if (Math.random() > (placed ? TIP_ODDS.placed : 1) * (facingReceiver(d) ? TIP_ODDS.facing : 1)) return;
  }
  if (!(opts && opts.one) && !udCtl(d) && Math.hypot(d.x - ball.x, d.y - ball.y) > PICK_RANGE * 0.85) opts = { ...(opts || {}), one: true };   // (a ball at the edge of his reach: a one-handed stab at it; your own inputs aren't overridden)
  if (pbuMotion(d, opts) === 'dive') return;   // lands when his fingertips get there
  if (!dbTouch(d, !!(opts && opts.one))) return;   // a swat at air: no hand on it
  applyTip(d);
}

// The intended receiver fights for it: close enough when the defender is about to pick it, he either lays a
// big hit on him that jars it loose (coming in fast) or gets a hand in and knocks it away. Odds fall off with distance.
const PICK_FIGHT = { range: 2.2, hit: 0.35, swat: 0.4, speed: 0.6 };
function contestPick(d) {
  const r = tgt;
  if (!r || d.team !== 'def' || !(state === 'flight' || state === 'loose') || (r.action && r.action !== 'jump')) return false;
  const dd = dist(r, d), near = 1 - dd / (PICK_FIGHT.range * YD);
  if (near <= 0) return false;
  const rs = Math.hypot(r.vx, r.vy), closing = (d.x - r.x) * r.vx + (d.y - r.y) * r.vy > 0;
  if (rs > PICK_FIGHT.speed * WR_TOP && closing && Math.random() < PICK_FIGHT.hit * near) {
    // BOOM: he lowers the shoulder into the defender as it arrives; the ball pops loose and the DB goes down
    r.hitStick = true; startDive(r, d.x, d.y, 0.18, 1.6 * YD);
    const hx = d.x - r.x, hy = d.y - r.y, hl = Math.hypot(hx, hy) || 1;
    d.action = 'down';
    d.act = { t: 0, fall: true, back: hx * d.face < 0, hx, hy, launch: true, vx: hx / hl * 5 * YD, vy: hy / hl * 5 * YD, slide: 0.5, angle: Math.atan2(hy, hx) };
    fallLookPick(d);
    tackleSfx(true); impacts.push({ x: d.x, y: d.y - 10 * S, t: 0 }); shakeKick = 14;
    popLoose(d, 'Knocked loose!', 140 * S, 3 * YD);
    popup(d, 'BOOM!', '#ff6b6b', undefined, true);
    return true;
  }
  if (Math.random() < PICK_FIGHT.swat * near) {
    // gets a hand in between the defender's and knocks it away
    r.action = 'swat'; r.act = { t: 0, dur: 0.35 }; r.face = Math.sign(d.x - r.x) || r.face;
    popLoose(r, 'Broken up!', 60 * S, 1.5 * YD);
    ball.vz = -100 * S;
    ball.pbu = { p: r, col: '#7dff8a' };
    return true;
  }
  return false;
}
// a pick in the end zone you're attacking: he kneels for a touchback at the yard (their own) unless fewer than maxNear+1 of
// your players are within openRange of him, and then only returnChance of the time (he thinks he can beat 25 yards)
const INT_TB = { yard: 25, openRange: 9 * YD, maxNear: 1, returnChance: 0.5 };
const BLIND_PICK = { near: 0.55, chance: 0.7 };   // a leaping defender who never saw it: a ball within near x PICK_HANDS.reach of him (both hands) is still picked this often
const PICK_HANDS = { stand: 36 * S, air: 22 * S, reach: 1.6, dive: 1.3 };   // (dive = yd from a diver's drawn hands (pickHands) to the ball: further off, a diving pick is refused)
// the highest a defender's hands get: standing (arms up) / above his feet at the top of a leap; a ball above that can't be picked; reach = yd (along the ground) his hands get to: further off it isn't a pick
const RET_DIR_KEYS = ['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'];
function intercept(d, diving = false) {
  if (ball.bob && !ball.bob.rip) return;   // (a bobble in his hands: only the rip takes it, bobTick)
  if (ball.pitch || state === 'run' || state === 'fumble') return;   // (a pitch, handoff or run is never picked off)
  if (grounded(d) || (d.recoverUntil > clock && !diving && (d.action === 'dive' || d.action === 'getup'))) return;   // (a defender whose tackle was missed is on the turf until he's back up)
  if (d.engaged && dl.includes(d)) return;   // a lineman tied up with a block can't pick it off
  // he has to get his hands up to it: a ball over his reach (standing, or at the top of his leap) sails on, never "magnets" into his hands
  if (!diving && (ball.inAir || state === 'flight') && ball.z > ((d.z || 0) > 2 * S ? (d.z || 0) + PICK_HANDS.air : PICK_HANDS.stand) + (d === ud && d.userJump ? DEF.pick.high : 0)) return;   // (your own leap: DEF.pick.high more)
  if (!diving && d.action !== 'dive' && (ball.inAir || state === 'flight') && ball.z < CATCH_LOW * S) return;   // (at his ankles on his feet: no pick, it goes to the turf)
  // eyes on his man (not the ball) or turned away from the throw: he never sees it coming, so he can't pick it.
  // Right on the receiver at the catch he can still play through his hands and knock it away; otherwise it goes by.
  const blind = d.team === 'def' && (state === 'flight' || state === 'loose') && (d.eyes === 'receiver' || !facingPlay(d)) && !(d.userJump && udCtl(d))
    && !(d.action === 'jump' && Math.hypot(ball.x - d.x, ball.y - d.y) <= PICK_HANDS.reach * YD * BLIND_PICK.near && Math.random() < BLIND_PICK.chance);   // (a ball that lands right in both hands of a leaping man is a pick even if he never saw it: skill, not just looks)
  if (blind) { if (tgt && dist(d, tgt) < 1.5 * YD && (ball.inAir || ball.loose)) breakUp(d); return; }
  if (!(udCtl(d) && d.userJump && (d.userJump.q >= DEF.jump.perfect || d.userJump.sure || tut)) && contestPick(d)) return;   // the receiver made a play on it: no pick (unless you timed the jump perfectly)
  // a pick only counts once the ball is in his hands: out past his reach it isn't his; already being hit by the offense before it gets there = broken up
  if (!diving && (ball.inAir || state === 'flight') && Math.hypot(ball.x - d.x, ball.y - d.y) > PICK_HANDS.reach * YD) return;
  if (diving) { const h = pickHands(d); if (Math.hypot(ball.x - h.x, ball.y - h.y) > PICK_HANDS.dive * YD) return; }   // (a diving pick too: only where his outstretched hands are)
  if ((ball.inAir || state === 'flight') && [qb, ...rbL(), ...recs].some(o => o && o.tackling && !o.resolved && dist(o, d) <= CONTACT)) return breakUp(d);
  if (clock - (d.highTipT ?? -9) < 0.4) return;   // (just tipped it at the top of his leap: it's gone off his fingertips)
  // a ball at the very top of his leap: often only his fingertips get there (a tip), or he snags it with one hand
  const handTop = (d.z || 0) > 2 * S ? (d.z || 0) + PICK_HANDS.air : PICK_HANDS.stand;
  const highK = !diving && d.action === 'jump' && (ball.inAir || state === 'flight') ? Math.max(0, Math.min(1, (ball.z / handTop - HIGH_PICK.at) / (1 - HIGH_PICK.at))) : 0;
  if (highK > 0 && !tut && !(udCtl(d) && d.userJump && d.userJump.q >= DEF.jump.perfect) && Math.random() < HIGH_PICK.tip * highK) {
    d.highTipT = clock;
    if (d.act) d.act.one = Math.random() < 0.6;   // (one arm stretched up for it, or both)
    if (Math.random() < (ball.bullet ? 0.5 : BAT_DOWN)) batDown(d); else { popLoose(d, 'Tipped!', 100 * S, 3.5 * YD); knockAway(d); }
    return;
  }
  if (patMode === null && (!feetInBounds(d) || !feetInBounds(landingSpot(d))) && !awrFeetIn(d)) {   // (the receivers' own feet-in test, catchBall: caught out of bounds = incomplete, no turnover / pick stat / pick celebration; the sideline official sells it via refEnd's inc + sell)
    catchSfx(); catchFromSet(d);
    if (d.action !== 'dive' && edgeClose(d)) toeDown(d, d.action === 'jump');
    ball.inAir = ball.loose = ball.live = false; ball.x = d.x; ball.y = d.y;
    popup(d, 'OUT OF BOUNDS', '#7dff8a'); stopClock = true;
    return endPlay('Caught out of bounds by the defense  -  incomplete', los);
  }
  if (d.team === 'def' && xfOn(thrower(), 'whiteOut')) { xfEvent(thrower().src, 'int'); return popLoose(d, 'Dropped the pick!', 0); }   // (White-Out: his next would-be pick is dropped, then the star goes off)
  d.pickSafe =clock + CATCH_GLIDE + 0.03; d.pickSafePid = runPid;   // (nobody can tackle him until the ball has reached his hands)
  d.hasBall = true; d.ctT = clock; d.ctPid = runPid;   // (the catch-to-tuck clock starts at the pick too)
  catchFromSet(d);   // (and into a defender's hands on a pick)
  if (tut && udCtl(d)) tutEvent('dpick');
  // the catch look (catchAnim, as for a receiver: base poses, iconic one-handers / over the top of his man): a leaping pick stays a leap,
  // a standing one is a quick grab (swat + pick), a diving one finishes the dive, then he gets up and runs
  const leap = !diving && d.action === 'jump';
  const one = diving ? !!(d.act && d.act.tipOne) : Math.random() < ONE_HAND_PICK * (leap ? PICK_LOOK.jumpOne : 1) + HIGH_PICK.one * highK;   // the rare one-handed pick (more often at the top of a leap)
  d.oneHanded = one && (leap || diving); d.diveCaught = diving ? clock : 0; d.jumpCaught = leap ? clock : 0;   // (a pick in the air is tucked in like a catch)
  if (!diving && !leap) { d.action = 'swat'; d.act = one ? { t: 0, dur: 0.5, one: true, pick: true } : { t: 0, dur: 0.3, pick: true }; }
  const pst = catchAnim(one ? (diving ? 'diveOne' : leap ? 'jumpOne' : 'one') : diving ? 'dive' : 'normal', false, d, catchers());
  // every pick: a shield where the ball was picked (green yours, red theirs, white two-player; diving / one-handed / spectacular = iconic)
  catchCall(d, one ? 'ONE-HANDED PICK' : CATCH_TEXT[pst] ? PICK_LOOK.spec : diving ? 'DIVING PICK' : 'PICKED', '#ff6b6b', undefined, !one && !CATCH_TEXT[pst] && !diving, false,
        { k: 'shield', c: 'side', rank: one || diving || CATCH_TEXT[pst] ? ICON.rank.iconic : 0 });   // (always the side's color; the spectacular ones add the sparkle)
  ball.inAir = ball.loose = ball.live = false;
  state = 'picked'; stiffClearOff();   // (no offense man keeps a stiff arm up into the return)
  d.laneA = 0; d.retKeys0 = RET_DIR_KEYS.map(k => dkeys[k] ? 1 : 0).join('');   // (a pick return starts upfield toward the goal; the direction keys already held when he caught it (chasing the ball) don't steer him until you press something new)
  for (const p of allPlayers()) if (!p.hasBall) { p.reach = false; p.tipArms = false; p.tipK = 0; p.overShoulder = false; p.catchMode = null; p.noReachUntil = clock + HANDS_DOWN; }   // (the pass is dead: the beaten receiver's hands come down, not frozen up through the return)
  if (SIDE.ctl.def !== 'cpu' && !tut && d.team === 'def') { pickUd(d); if (udFlight) udFlight.manual = true; }
  else if (SIDE.ctl.off !== 'cpu' && !tut && d.team === 'def') kcuPick(d);   // (your pass got picked: you steer the man nearest the returner to chase him down; E / O / Q switches)   // (on defense, or the defending player in two-player: you take over the man who picked it)
  catchSfx(); oohSfx(0.7);
  pickTimer = 1.6;
  msg = `INTERCEPTED by ${who(d)}!`;
  pstInt(d); playPick = { d, x: d.x }; xfPicker = d; ball.picked = true;   // (ball.picked: the Career grade's drop-into-a-pick)
  for (const p of allPlayers()) { p.pickHeldUntil = p.pickBlockReady = 0; p.pickBlocker = null; }
  moraleEvent(qb, 'pick');
  showBanner('INTERCEPTION!');
  if (rec) rec.big = rec.int = true;   // (rec.int: an interception is replayed whenever replays are on)
  pickThrown = true;   // (counts as an incompletion for the star factors)
  crowdCheer(0.9, d.team === 'def' ? SIDE.def : SIDE.off, false, true, true);   // (the defender's pick: the defense's crowd)
  // overtime: a pick on your possession ends it the moment it's thrown when they've already had the ball and lead
  if (patMode === null && game.ot && game.quarter >= 5 && !game.over && d.team === 'def') {
    game.ot.done[SIDE.off] = game.ot.started[SIDE.off] = true; game.ot.score = game.blue + game.red;
    otCheck(SIDE.def);
    if (game.over) endPlay(`INTERCEPTED by ${who(d)}!  Game over`, 0, 'turnover');   // no return: the game's decided
  }
  // a diving pick: he's down where he lands (no tackle, no return)
  // (only in the end zone or on the sideline: anywhere else he lands, gets up and returns it, like a standing pick)
  if (patMode === null && !game.over && state === 'picked' && d.team === 'def' && diving && !udCtl(d) && (d.x >= FIELD || edgeClose(d))) {   // (your own diving pick: he gets up and you return it)
    const ez = d.x >= FIELD;
    endPlay(`INTERCEPTED by ${who(d)} (diving)${ez ? '  -  TOUCHBACK' : ''}`, 0, 'turnover');
    pendingSim = { startYd: ez ? INT_TB.yard : Math.max(2, Math.min(98, (FIELD - d.x) / YL)) };
    return;
  }
  // picked off at the sideline or the back of the end zone: he drags / taps his toes and the play is dead right there
  if (patMode === null && !game.over && state === 'picked' && d.team === 'def' && !diving && d.action !== 'dive' && !tut && edgeClose(d) && feetInBounds(d)) {
    const tap = d.action === 'jump' || ball.z > 16 * S, ez = d.x >= FIELD;
    toeDown(d, tap);
    endPlay(`INTERCEPTED by ${who(d)}  (${tap ? 'toe-tap' : 'toe-drag'})${ez ? '  -  TOUCHBACK' : ''}`, 0, 'turnover');
    pendingSim = { startYd: ez ? INT_TB.yard : Math.max(2, Math.min(98, (FIELD - d.x) / YL)) };
    return;
  }
  // picked off in his own end zone: he kneels for a touchback at the 25 unless the field's open enough to bring it out past that
  if (patMode === null && !game.over && state === 'picked' && d.team === 'def' && d.x >= FIELD && !tut) {
    const near = [qb, ...rbL(), ...ols, ...recs].filter(p => p.action !== 'down' && dist(p, d) < INT_TB.openRange).length;
    if (d.action === 'dive' && (near > INT_TB.maxNear || Math.random() > INT_TB.returnChance)) {   // (on his feet he can always bring it out; only a diving pick kneels)
      d.action = 'kneel'; d.act = { t: 0 }; d.svx = d.svy = d.vx = d.vy = 0;   // takes a knee
      popup(d, 'TOUCHBACK', '#7fe3ff');
      endPlay(`INTERCEPTED by ${who(d)} in the end zone  -  TOUCHBACK`, 0, 'turnover');
      if (pendingSim) pendingSim = { startYd: INT_TB.yard };
    }
  }
}

// Where the ball is along the field: held out in front on a dive, a little ahead of him otherwise.
// A touchdown counts the moment this crosses the goal line, whatever the player's feet are doing.
// The spot is where the ball got furthest, not where the carrier ended up (forward progress).
let ballFar = -Infinity;
let kickCaughtEZ = false;   // a kickoff was caught in the end zone (only then can it be a touchback)
// (a ball dead behind his own goal line is spotted there, so it's a safety, not credited with the farthest it got to)
// (spotted where the ball is when he's downed; if it got past the first-down marker at any point that run, endPlay still gives the first down)
const markX = c => ballX(c) < 0 ? ballX(c) : Math.min(FIELD, ballX(c));
// he's scored if he (or the ball, now or at any point this run) got over the goal line, feet in bounds
const FORWARD_PROGRESS = { time: 1.1, gain: 0.5, grip: 1.1 };   // held by a defender (within grip yds) for time s gaining under gain yds: ruled down
const BALL_TIP =0.3 * YL;   // half the ball's length: its front tip counts for the goal line and the first-down marker
const ballOnPylon = c => c.hasBall !== false && pylons.some(p => p.x === FIELD && Math.abs(ballX(c) + BALL_TIP - p.x) < PYLON.hit * 1.3 && Math.abs(c.y - p.y) < PYLON.hit * 1.3);   // (the ball touching a front pylon is always a touchdown)
const crossedGoal = c => c.team === 'off' && (ballOnPylon(c) || Math.max(ballFar + BALL_TIP, ballX(c) + BALL_TIP) >= FIELD &&
                         (feetInBounds(c) || (c.action === 'dive' && c.act && c.act.pylon)));   // (a pylon dive launched in bounds: the ball broke the plane)

// --- pylons: a pylon dive, a player or the ball running into one knocks it over ---
// hit = how close (px) knocks it, ballZ = a ball lower than this hits it, fall = how fast it tips (1/s), slide = px it skids
// dive: Tab within range YD of a front pylon (and within depth of the goal line) launches a pylon dive at it:
// lunge long, dur s in the air, h = how high he flies
const PYLON = { hit: 0.6 * YD, ballZ: 40 * S, fall: 5, slide: 0.6 * YD,
                dive: { range: 4 * YD, depth: 4 * YL, lunge: 3.8 * YD, dur: 0.55, h: 16 * S } };
let pylons = [-ENDZONE, 0, FIELD, FIELD + ENDZONE].flatMap(x => [0, FW].map(y => ({ x, y, a: 0, down: false, dir: 1, sideways: true, ox: 0, oy: 0 })));
function resetPylons() { for (const p of pylons) Object.assign(p, { a: 0, down: false, ox: 0, oy: 0 }); }
function knockPylon(p, vx, vy) {
  if (p.down) return;
  p.down = true; p.sideways = Math.abs(vx) >= Math.abs(vy); p.dir = Math.sign(p.sideways ? vx : vy) || 1;
  const sp = Math.hypot(vx, vy) || 1;
  p.ox = vx / sp * PYLON.slide; p.oy = vy / sp * PYLON.slide;
  sndRec('thud', 0.35, { fade: 80, tag: 'py' });   // a foam thunk (the thud recording, quiet)
}
function updatePylons(dt) {
  if (state === 'pre' || (rec && rec.replaying)) return;
  for (const p of pylons) {
    if (p.down) { p.a = Math.min(1, p.a + PYLON.fall * dt); continue; }
    for (const q of allPlayers()) {
      if (Math.abs(q.x - p.x) < PYLON.hit && Math.abs(q.y - p.y) < PYLON.hit && (q.z || 0) < 30 * S) { knockPylon(p, q.vx || q.face, q.vy || 0); break; }
    }
    if (!p.down && (ball.loose || ball.inAir) && ball.z < PYLON.ballZ && Math.abs(ball.x - p.x) < PYLON.hit && Math.abs(ball.y - p.y) < PYLON.hit) knockPylon(p, ball.vx || 1, ball.vy || 0);
  }
}
// the front pylon a carrier can launch a pylon dive at (null if he's not close enough)
const pylonFor = c => c.team === 'off' && c.x < FIELD && c.x > FIELD - PYLON.dive.depth &&
  pylons.find(p => p.x === FIELD && !p.down && Math.abs(c.y - p.y) < PYLON.dive.range) || null;
const ballX = c => c.show && c.show.pt != null ? showPlaceX(c) : (c.hasBall || (c === qb && runner === qb)) && !ball.inAir && !ball.loose && !ball.bob && !ball.pitch ? ball.x : c.x + (c.action === 'dive' && c.act && c.act.angle !== undefined ? Math.cos(c.act.angle) * 30 * S : c.face * 6 * S);   // (a showboater setting it down at the goal line: where the ball is)
// the ball held out on a dive sideways reaches over the line before his body does: any touch of the paint by it is out too
const OOB_BALL = 3 * S;
const ballInBounds = c => {
  const y = c.y + (c.action === 'dive' && c.act && c.act.angle !== undefined ? Math.sin(c.act.angle) * 30 * S : 0);
  return y >= Y_MIN + OOB_BALL && y <= Y_MAX - OOB_BALL && ballX(c) <= FIELD + ENDZONE - OOB_BALL;
};

// Wrap-up: the tackler grabs on and they go down together, the way their combined momentum takes them.
// Met head-on he's driven back and goes over backwards; caught from behind he's dragged down forwards;
// hit from the side he's knocked off his line, staggers sideways with the blow and goes down on his side.
// A heavier, faster hit takes him down quicker.
// a runner already laid out on the turf from his own dive stays lying there when he is touched (never stood up for the fall)
const TACKLE_WET = { push: 0.35, time: 0.2 };   // a tackle's slide on a slick field starts at the dry speed and lasts x(1 + push*P) x(1 + time*P) as long, so it goes that much further (P = rain + snow weight, wxP)
// the tackler on his feet with both arms round the runner (act.rx / ry = where he is now, eased onto ox / oy in updateAction)
function tkStand(c, d, back, launchFace = d.act && d.act.face) {
  const ox = d.x - c.x, oy = d.y - c.y, ol = Math.hypot(ox, oy) || 1;
  d.action = 'wrap'; d.engaged = false; d.reach = false; d.lockedTo = null;
  d.face = Math.abs(ox) > 0.1 * YD ? (ox < 0 ? 1 : -1) : launchFace || (c.x >= d.x ? 1 : -1);   // (he looks at the man he has hold of, from the side of him he is on; level with him: the way he launched)
  // they go down together the same way, so both helmets end up on the same side: the tackler falls the
  // way the runner's head goes (forward if he faces that way, over backwards underneath him if not),
  // and onto his side too when the runner's knocked over sideways
  const fd = back ? -c.face : c.face;
  d.act = { t: 0, target: c, ox: ox / ol * 0.55 * YD, oy: oy / ol * 0.45 * YD, angle: 0, back: fd !== d.face, side: c.act.side,
            fallTime: c.act.fallTime, drag: c.act.drag, rx: ox, ry: oy };
  d.tackling = false; d.z = 0;
}
const onTurfDive = c =>c.action === 'dive' && c.act && c.act.pt != null;
function wrapTackle(c, d, rnd = Math.random) {   // (rnd: the sack passes a hash stream, sackRnd, so its looks roll no Math.random)
  if (onTurfDive(c)) { c.vx = c.vy = 0; return; }
  const clasped = d && d.action === 'clasp';
  if (d && d.action === 'dive' && d.tkStyle === 'hug' && !d.isKicker) return tkTackle(c, d, 'hug');   // chest to chest, driven over backward
  // the tackler keeps facing the way he launched the tackle (not flipping as he slides past the runner)
  const launchFace = d && d.action === 'dive' && d.act && d.act.face ? d.act.face : 0;
  c.action = 'down';
  if (clasped) {
    // tripped up by the man hanging on his ankle: feet stop, the rest of him pitches forward
    c.act = { t: 0, fall: true, back: false, side: 0, fallTime: 0.38, twist: (rnd() - 0.5) * 0.5,
              vx: c.vx * 0.5, vy: c.vy * 0.5, slide: 0.35, angle: Math.atan2(c.vy, c.vx || c.face) };
    fallLookPick(c);   // (tripped)
    d.action = 'down'; d.act = { t: 0, angle: d.act.angle }; d.tackling = false; d.z = 0;
    return;
  }
  let dvx = d ? (d.svx ?? d.vx ?? 0) : 0, dvy = d ? (d.svy ?? d.vy ?? 0) : 0;
  // a diving tackler drives along his dive (his own velocity is stale mid-lunge): the runner goes down the way he was hit
  const diveDir = d && d.action === 'dive' && d.act && d.act.fx != null ? (() => {
    let ux = c.x - d.act.fx, uy = c.y - d.act.fy, ul = Math.hypot(ux, uy);
    if (ul < 0.3 * YD) { ux = Math.cos(d.act.angle || 0); uy = Math.sin(d.act.angle || 0); ul = 1; }
    return { ux: ux / ul, uy: uy / ul };
  })() : null;
  if (diveDir) { const sp = Math.max(Math.hypot(dvx, dvy), (d.hitSpeed || 0.7) * (d.top || 6 * YD)); dvx = diveDir.ux * sp; dvy = diveDir.uy * sp; }
  // a tackler arriving near full speed drives the runner with him
  const dsp = Math.hypot(dvx, dvy), extra = d && d.top ? 1 + TACKLE_FALL.speedPush * Math.max(0, dsp / d.top - 0.6) : 1;
  const nx = c.vx * TACKLE_FALL.runner + dvx * TACKLE_FALL.tackler * extra; let ny = c.vy * TACKLE_FALL.runner + dvy * TACKLE_FALL.tackler * extra;
  const ox = d ? d.x - c.x : 0, oy = d ? d.y - c.y : 0;
  const fromSide = d && Math.abs(oy) > Math.abs(ox) * TACKLE_FALL.sideRatio && Math.abs(ny) > TACKLE_FALL.sideMin * YD;
  // head-on = he came at him from in front (judged from where he launched the tackle, since the dive
  // itself carries him right onto the runner)
  const dove = d && d.action === 'dive' && d.act && d.act.fx != null;
  const ax = dove ? d.act.fx - c.x : ox, ay = dove ? d.act.fy - c.y : oy;
  const headOn = d && !fromSide && (ax * c.face > 0.2 * YD);
  // (the pair falls away from the man who hit him: hit from behind he never goes over backward into him, hit from the side never toward him)
  const behind = d && !fromSide && (ax * c.face < -0.2 * YD);
  const back = behind ? false : headOn ? nx * c.face < TACKLE_FALL.backBias * Math.abs(c.vx) : nx * c.face < 0;
  if (fromSide && ny * ay > 0) ny = -ny;
  const drive = Math.hypot(nx, ny);
  // gator roll: he wraps the ankles and rolls, sweeping the legs out sideways
  // (a diving tackler picked his tackle when he launched it: only a dive picked as a gator roll turns into one, so a wrap-up dive
  //  never switches into a second animation at contact; a man arriving on his feet still rolls the dice here)
  const gator = d && !d.isKicker && (d.action === 'dive' ? d.tkStyle === 'gator' : oo && oo.force.tackle ? oo.force.tackle === 'gator' : rnd() < (headOn ? GATOR.front : GATOR.other));
  if (gator) {
    const dir = Math.sign(ny) || (rnd() < 0.5 ? 1 : -1);
    c.act = { t: 0, fall: true, back: false, side: 0, fallTime: 0.42, twist: 0, gator: true,   // (he rolls over with the tackler: same roll, same clock)
              vx: nx * 0.5, vy: ny * 0.4 + dir * GATOR.roll * 0.8, slide: GATOR.time, angle: Math.atan2(ny, nx || c.face) };
    const ol = Math.hypot(ox, oy) || 1;
    d.action = 'wrap'; d.engaged = false; d.reach = false; d.lockedTo = null;
    // (clamped onto his legs and rolling with him, on the side he really hit him from, chest to the runner: no turning round or jumping
    //  to the other side of him; rx / ry = where he is now, eased onto ox / oy in updateAction)
    const side = Math.sign(d.x - c.x) || -c.face;
    d.act = { t: 0, target: c, gator: true, dir, ox: side * 0.55 * YD, oy: 0.12 * YD * dir, angle: 0, rx: d.x - c.x, ry: d.y - c.y };
    d.face = -side;
    d.tackling = false; d.z = 0;
    return;
  }
  c.act = { t: 0, fall: true, back, side: fromSide ? Math.sign(ny) || -Math.sign(oy) : 0, drag: d && !headOn ? TACKLE_DRAG.t : 0,   // (drag: the drawn fall waits, TACKLE_DRAG)
            fallTime: Math.max(TACKLE_FALL.fast, Math.min(TACKLE_FALL.slow, TACKLE_FALL.slow - drive / (12 * YD) * (TACKLE_FALL.slow - TACKLE_FALL.fast))),
            twist: fromSide ? 0 : Math.max(-0.5, Math.min(0.5, ny / (8 * YD))) * (rnd() < 0.5 ? 1 : 0.6),
            // a side hit carries him sideways with the tackler; otherwise he slides along the combined momentum
            vx: nx * TACKLE_FALL.push, vy: ny * (fromSide ? TACKLE_FALL.sideCarry : TACKLE_FALL.push),   // (off both men's momentum)
            slide: TACKLE_FALL.slideTime * (1 + TACKLE_WET.push * wxP()) * (1 + TACKLE_WET.time * wxP()) * wxSlideK(), angle: Math.atan2(ny, nx || c.face) };
  if (d && d.action === 'dive' && d.act && !d.act.form) {
    if (d.tkStyle === 'wrap' && !d.act.tkD) Object.assign(d.act, { tkC: c, tkD: d.lowDive ? 'ankles' : 'thigh', tkD2: d.lowDive ? 'thigh' : 'hips', tl0: d.act.t, tp0: d.act.pt || 0 });   // (the arms close round him at contact, a hand each side, and stay wrapped as they lie)
    // he dove at him: he stays laid out on the turf, riding down on the runner's legs (not popping up into a standing wrap-up)
    // (he lies behind the runner on the side he came from, helmet toward him: judged from the launch spot, since the dive can carry him past)
    // (he stays where he made contact, on the side he arrived from: a fixed spot behind the runner had him slide backwards before he settled)
    const cl = Math.hypot(ox, oy), fixed = cl < 0.25 * YD;
    d.act.pin = { target: c, ox: fixed ? -diveDir.ux * 0.5 * YD : ox / cl * Math.min(cl, 0.7 * YD), oy: fixed ? -diveDir.uy * 0.35 * YD : oy / cl * Math.min(cl, 0.5 * YD), angle: Math.atan2(diveDir.uy, diveDir.ux) };
    d.tackling = false;
  } else if (d) {
    tkStand(c, d, back, launchFace);
  }
}

// going down within reach of the goal line or the first-down marker, he stretches the ball out ahead of him
const BALL_REACH = { range: 0.9 * YL, stretch: 0.9 * YL, chance: 0.85, bigHit: 0.35 };
function reachBall(c, big) {
  if (c.team !== 'off' || c.hasBall === false || patMode === 'kick' || kickoffPlay || !feetInBounds(c)) return;
  const near = t => t > c.x && t - c.x - BALL_TIP <= BALL_REACH.range;   // (the ball tip is already out front)
  if (!(near(FIELD) || near(lineToGain)) || Math.random() > BALL_REACH.chance * (big ? BALL_REACH.bigHit : 1)) return;
  ballFar = Math.max(ballFar, c.x + BALL_REACH.stretch);
  if (near(FIELD)) c.reachGoal = true;   // (he's going down stretching the ball for the goal line: drawn reaching, and the ball's looser out there)
}
const REACH_FUMBLE = 1.35;   // x the fumble odds while going down reaching the ball for the goal line
// the kind of hit for injuryHit: [kind, cause label]. A QB tackled as a runner past the line (no slide, no dive) = qbOpen;
// a failed move on red legs (clipped hurdle, lost truck, spin stumble) = moveFail; otherwise a plain tackle / big hit
function injKind(c, big) {
  if (big) return ['stick'];
  if (c === qb && !kickoffPlay && markX(c) > los && c.action !== 'slide' && !(c.action === 'dive' && c.runDive)) return ['qbOpen'];
  if (wearZone(c) === 2) {
    const a = c.act || {}, how = c.truck ? 'FAILED TRUCK' : c.action === 'spin' && a.stum != null ? 'SPIN STUMBLE'
      : (c.action === 'hurdle' && a.look === 'hurdleClip') || (c.mvFx && c.mvFx.k === 'hurdleClipLand' && clock - c.mvFx.t < INJURY.moveFailT) ? 'HURDLE HIT' : null;
    if (how) return ['moveFail', how];
  }
  return ['tackle'];
}
function tackleCarrier(c, d, trip) {
  if (pendDown(c)) return;   // (already going down: a second man piling on doesn't tackle him again)
  if (d && d.downMiss && !trip) return;   // (a defender on the turf after a miss can't tackle, not even crawling, until he's up; trip = the piece of him the miss still got)
  if (tut && d && udCtl(d)) tutEvent('dtackle', d.userDive ? 'ddive' : '', d.hitStick ? 'dstick' : '');
  if (d) pcrTutTk(d);   // (a Career defender's PRACTICE: his tackle)
  c.reachGoal = false;
  if (d) { d.clipMate = c; c.clipMate = d; }   // (tackler and runner may overlap while they lie and get up: no shove apart, see colSkip)
  if (d) {   // the tackler squares up to the ball carrier (from where he launched, if he dove)
    const fx = d.action === 'dive' && d.act && d.act.fx != null ? d.act.fx : d.x, dxc = c.x - fx;
    if (Math.abs(dxc) > 0.15 * YD) { faceSet(d, dxc > 0 ? 1 : -1, 'square', c.x); if (d.act && d.act.face) d.act.face = d.face; }
  }
  reachBall(c, d && d.hitStick);
  const big = d && (d.hitStick || (d.action === 'dive' && (d.tkStyle === 'hit' || d.tkStyle === 'fold')));   // (the tackle launched is the tackle drawn: a dive picked as a hit never turns into a wrap at contact)
  tackleSfx(!!big, c);   // (the hit is heard on every path, a tackle over the goal line too)
  // the ball got over the plane before he was down: touchdown
  if (c.hasBall !== false && crossedGoal(c) && state !== 'done') return touchdown();
  if (c.stiffLock) { c.stiffLock.d.stiffBy = null; c.stiffLock.d.engaged = false; c.stiffLock = null; }   // somebody else got him mid-stiff-arm
  if (big) popup(c, 'BOOM!', '#ff6b6b', undefined, true);   // (called the moment the hit lands, before the fumble / injury rolls; the SACK! banner goes up after it below)
  if (d && d.hitStick) c.crease = { t: clock, a: Math.random() * 2 - 1 };   // (looks only: a paper crease across his torso until the next play, see drawPlayer / DOODLE_PL)
  if (d) xfHit = d;
  injuryHit(c, ...injKind(c, big));   // (the kind of hit: plain tackle, big hit, the QB caught in the open, a failed move on red legs)
  if (big) moraleEvent(c, 'bigHit');
  // Fumbles only come from a break-tackle move gone wrong (the ball's away from the body)
  // or from a big hit. A plain wrap-up tackle never jars it loose.
  const sh = c.show;   // (showboating: the ball is away from the body)
  let moveOdds = c.truck ? FUMBLE_MOVE.truck : c.stiff ? FUMBLE_MOVE.stiff :
                   clock - (c.spinT ?? -9) < 0.6 ? FUMBLE_MOVE.spin : clock - (c.jukeT ?? -9) < 0.5 ? FUMBLE_MOVE.juke : 0;
  if (sh) moveOdds = Math.max(moveOdds, SHOW.fumBase);
  // a big hit on a runner in the middle of a juke or spin (ball away from the body) is the likeliest to pop it
  const inMove = clock - (c.spinT ?? -9) < 0.6 || clock - (c.jukeT ?? -9) < 0.5 || !!sh;
  const hurdleHit = !!c.hurdleAir || c.action === 'hurdle'; c.hurdleAir = false;   // tackled in mid-air on a hurdle: lands awkwardly
  const backHurdle = hurdleHit && c.act && c.act.backward;
  const base = hurdleHit ? Math.max(HURDLE.airFumble, moveOdds) * (backHurdle ? HURDLE.backFumble : 1) * HURDLE.fumbleK :
               big ? Math.max(FUMBLE_HIT, moveOdds * 1.5) * (inMove ? 3 : 1) * (1 + 0.6 * (d.mom || 0)) * (1 + 0.5 * Math.max(0, (d.hitSpeed || 0.7) - 0.7)) : moveOdds;   // (more speed and momentum into the hit: slightly looser ball)
  if (tut && c.guard) tutEvent('protect');   // (tutorial: tackled with both arms on the ball)
  const odds = (c.bobSec > clock ? BOBBLE.fumK : 1) * abilFumBase(d, base) * FUMBLE_SCALE * (SIDE.ctl.off === 'cpu' ? DEF_FUMBLE : diffX('fum', d)) * (c === qb ? QB_FUMBLE * qbHitFumble(d) * pcrPerkK(c, 'qbSecure') : c === rb ? RB_FUMBLE / rbVis(RB_VISION.fumble) : 1) * (c.sprint ? SPRINT_FUMBLE : 1) * (d && d.role === 'LB' ? 1.5 : 1) * (big && d && udCtl(d) ? USER_HIT.fumble : 1) * rm(d, 'tck', 'fumble') * rm(d, 'str', FUMBLE_STR) / rm(c, 'str', 'powerResist') / rm(c, 'str', FUMBLE_STR) * (c.guard ? PROTECT.fumble : 1) * (d && d.secure ? DEF.secure.fumble : 1)   // (a strong carrier keeps the ball secure)
              * (big && (moveOdds > 0 || hurdleHit) ? HIT_MOVE_FUMBLE : 1)   // (hit stick on a man mid break-tackle move)
              * (d && d.tkB === runPid && dfxLive() ? TACKLE2.behindFum : 1)   // (TACKLE2: from behind he punches at the ball as he wraps)
              * WEAR.zoneFum[wearZone(c)] / moraleMulP(c) * abilFumK(c, d, big) * (c.reachGoal ? REACH_FUMBLE : 1) * (c.star ? 1 : BACKUP_FUMBLE) * (1 + WXF.fumble * wxP()) * wxXK('fumble') * styleX('turn');   // (a backup's low ratings made him fumble a lot: tamed; tired = looser ball; Truzz: no tackle jars it)
  let showK = 1;
  if (sh) {   // x SHOW.fumK, x hitK more from behind (he is not looking), x 1.3 more with the ball held out
    const vx = c.vx || c.face, blind = d && (d.x - c.x) * Math.sign(vx) < 0;
    showK = SHOW.fumK * (blind ? SHOW.hitK : 1) * (sh.id === 'shBallOut' ? 1.3 : 1);
    showFail(c);
  }
  const len = Math.hypot(c.vx, c.vy) || 1;
  c.stiff = null;
  const airZ = c.z || 0, wasAir = c.action === 'jump' || c.action === 'hurdle' || airZ > AIR_HIT.z * S;   // (the air-hit look: really off the turf, never a catch hop / stumble / jump-cut top)
  const tkAir = c.action === 'jump' || airZ > AIR_HIT.tk * S;   // (the tackle-look pick's own test: its looks give a low diver his half of the tackle, game state, so it is kept as it was)
  c.z = 0;
  // a sack (read before the hit moves him: a hit stick launches him, and can pop the ball loose): the banner goes up first, like sack()'s
  const sackHit = c === qb && !isRunPlay && !kickoffPlay && patMode !== 'kick' && markX(c) < los && feetInBounds(c);   // (a two-point try's sack counts too)
  pstTackle(d, sackHit);
  if (big && d) { celebNote('hit', d); xfEvent(d.src, 'bigHit'); }   // (a hit stick that landed: see celebrations)
  if (sackHit) sackCall();
  // already on the turf (a diving catch / pick still sliding, or getting up off it): touched down where he lies, no new tackle fall that stands him back up first
  if (c.action === 'getup' && c.act && c.act.t / (c.act.dur || 1) >= GETUP_TACKLE) { c.action = null; c.act = null; }   // (nearly up: a normal tackle fall)
  const onTurf = onTurfDive(c) || c.action === 'getup' || (c.action === 'dive' && (c.diveCaught || c.hasBall));
  if (onTurf) { c.vx = c.vy = 0; if (c.action === 'getup' && c.act) c.act.hold = true; }
  else if (big) bigHitLaunch(c, d);
  else wrapTackle(c, d);
  if (hurdleHit && c.act) { c.act.back = true; c.act.twist = 0.5; c.act.fallTime = 0.3; }   // (flipped over, landing on his back)
  if (!hurdleHit && !onTurf) tkLookPick(c, d, tkAir);   // (a tackle / fall look by the hash, no Math.random)
  if (wasAir && !onTurf && c.action === 'down' && c.act && !c.act.tk) airLookPick(c, d, airZ, big, hurdleHit);   // (looks only, after any air tackle look (propeller / stackDrop): a full flip only for a big hit high up / a hurdle met head on, else a milder air look)
  // not secured yet (the catch's tuck clock still running): no fumble, the catch process instead. Held through the hit catchHit already let stand (catchPin);
  // any other hit rolls HELD or JARRED LOOSE (incomplete)
  const held = catchUnsecured(c);
  if (held) {
    if (!(c.catchPin && c.catchPin.pid === runPid)) {
      if (Math.random() < CATCH_SECURE.jar * (big ? CATCH_SECURE.big : 1) / rm(c, 'ctc', 'contested') * (xfOn(c, 'viseGrip') ? 0 : 1)) {
        const hx = d ? c.x - d.x : c.vx || c.face, hy = d ? c.y - d.y : c.vy || 0;
        return jarLoose(c, hx, hy, c.vx || 0, c.vy || 0, 'Jarred loose  -  incomplete');
      }
      c.catchPin = { t: clock, pid: runPid };
    }
  }
  if (!held && !onTurf && Math.random() < odds * showK) { fumble(c, big); fumLookPick(c, d, false); return; }   // (looks only: the ragdoll fall of a man who lost it)
  // going for the strip: as he wraps him up he punches at the ball (QBs hold it loosest)
  if (!held && !big && d && d.act && !d.secure && !c.guard && !xfOn(c, 'secondWind') && Math.random() < (c === qb ? STRIP.trySack : STRIP.tryRun)) {
    d.act.punch = true; punchLookPick(d, c, 'tk');   // (which punch, and the man punched shows it)
    if (Math.random() < (c.bobSec > clock ? BOBBLE.punchK : 1) * 0.7 * STRIP.fumble * diffX('punch', d) * pcrPerkK(d, 'dbPunch') * defTraitK(d, "punch") * (c === qb ? STRIP.qb : c === rb ? STRIP.rb : 1) * rm(d, 'tck', 'fumble') * abilFumK(c, d, false)) {
      c.pkO = 1;
      popup(d, 'STRIPPED', '#ff6b6b');
      fumble(c, false, 'STRIPPED'); fumLookPick(c, d, true); return;
    }
  }
  // hit from the infield side near the sideline: he's driven over it and goes down out of bounds (clock stops)
  const near = c.y < MID ? -1 : 1, hvy = d ? (d.svy ?? d.vy ?? 0) : 0;
  const sideOut = !!d && toSideline(c) < SIDE_OUT.range * YD && (c.y - d.y) * near > Math.abs(d.x - c.x) * 0.7 && hvy * near > SIDE_OUT.speed * YD;
  if (sideOut && c.act) c.act.out = true;
  if (sideOut && c.act) c.act.vy = near * Math.max(Math.abs(c.act.vy || 0), Math.min(1.2 * Math.hypot(c.act.vx || 0, c.act.vy || 0) + 1 * YD, 2 * (toSideline(c) + SIDE_OUT.past * YD) / (c.act.slide || TACKLE_FALL.slideTime)));
  // (forward progress at the hit: driven back by the tackle he's still spotted where the ball got to; a tackle behind the line on a run backs up as before)
  let fwd0 = c.fwdRun === runStart && clock - (c.fwdAt ?? -9) < 0.6 && c.fwdX != null ? Math.max(markX(c), Math.min(FIELD, c.fwdX)) : markX(c);
  if (c.team === 'off' && c !== qb && xfOn(c, 'pencilPusher')) fwd0 = Math.min(FIELD, fwd0 + ABIL_FX.pencilPusher * YL);
  if (c === rb && FIELD - fwd0 <= 5 * YL) { const nk = pcrPerkK(c, 'rbNose'); if (nk > 1) fwd0 = Math.min(FIELD, fwd0 + (nk - 1) * YL); }   // (a Career back's NOSE FOR IT: falls forward at the goal line)   // (Pencil Pusher: falls forward 2 more yd)
  // down by contact: the play isn't over until his body (not hands / feet) hits the turf with the tackler on him (see downTick)
  downPend = { c, d, big, sackHit, sideOut, fwd0, st: state, pid: runPid, t0: clock, at: clock + (onTurf ? 0.05 : bodyDownT(c)) };
  downTick();
}
// Down by contact: the whistle waits until the runner's body (anything but hands / feet) touches the turf, which is the end of his
// fall (the tackler is wrapped on him / caused it). The spot is where the ball is at that moment (never behind the forward progress
// he had when hit); its front tip crossing the goal line before he's down is a touchdown, the first-down marker a first down (endPlay).
const DOWN_BY_CONTACT = { fall: 0.35, launch: 0.45, max: 1.2 };   // s from the hit until his body is on the turf when the fall sets no time (plain / launched), never longer than max
var downPend = null;   // (var: reset() can run before this line is reached) { c, d, big, sackHit, sideOut, fwd0, st, pid, t0, at }: a tackled runner still going down
const pendDown = c => !!downPend && downPend.c === c;
function bodyDownT(c) {
  const a = c.act;
  if (c.action !== 'down' || !a || !a.fall) return 0;   // (already lying on the turf, e.g. out of his own dive: down at once)
  let T = a.fallTime || (a.launch ? DOWN_BY_CONTACT.launch : DOWN_BY_CONTACT.fall);   // (the same fall time drawPlayer uses)
  if (a.launch) T = Math.max(T, airTime((a.launchH || 12) * S));   // (a launched man lands first)
  return Math.min(DOWN_BY_CONTACT.max, T);
}
function downTick() {
  const p = downPend, c = p.c;
  if (state !== p.st || runPid !== p.pid || clock < p.t0) { downPend = null; return; }   // (the play ended some other way: fumble, out of bounds, a new play)
  if (c.hasBall !== false && crossedGoal(c) && state !== 'done') { downPend = null; return touchdown(); }   // the ball broke the plane before he was down
  if (clock < p.at && c.action === 'down') return;
  downPend = null;
  if (c.act) c.act.maxX = FIELD - 0.4 * YL;   // down short of the goal line: the slide after it doesn't carry him over
  const oob = p.sideOut || !feetInBounds(c) || !ballInBounds(c), at = markX(c);
  // the QB brought down behind the line (tucked it, or scrambling back) is a sack too: the banner and the stat
  if (p.sackHit || (c === qb && !isRunPlay && !kickoffPlay && patMode === null && at < los && !oob)) {
    if (!p.sackHit) sackCall();
    return endPlay(`${p.big ? 'BOOM!  ' : ''}SACKED${p.d ? ' by ' + who(p.d) : ''}! -${Math.round(Math.max(0, los - at) / YL)} yds`, Math.min(los, at));
  }
  const what = kickoffPlay ? (puntRetPlay ? 'Punt return' : 'Kickoff return') : c === qb ? 'QB run' : isRunPlay ? 'Run' : `Complete, caught by ${who(c)}`;
  const spot = oob ? at : Math.max(at, p.fwd0);
  endPlay(`${p.big ? 'BOOM!  ' : ''}${what},${yardsFrom(spot)} yds${oob ? '  -  out of bounds' : ''}`, spot);
}

// knocked back and off his feet in the direction of the hit; the hitter flies through, no wrap
function bigHitLaunch(c, d) {
  if (onTurfDive(c)) { c.vx = c.vy = 0; impacts.push({ x: c.x, y: c.y - 10 * S, t: 0 }); return; }
  if (d.tkStyle === 'fold' && d.action === 'dive' && foldAlong(c, d)) {   // shoulder in the gut: folded over his back and flipped (same hit, its own look; a hit toward / away from the camera is the plain launch below)
    tkTackle(c, d, 'fold');
    impacts.push({ x: c.x, y: c.y - 10 * S, t: 0 });
    shakeKick = 16;
    return;
  }
  {
    const hx = (c.x - d.act.fx), hy = (c.y - d.act.fy), hl = Math.hypot(hx, hy) || 1;
    c.action = 'down';
    // launched with the hitter's momentum: the faster he arrives, the further the runner flies
    // (an offensive lineman's mass sends him further than his speed alone would)
    const hsp = Math.hypot(d.svx || 0, d.svy || 0), push = (BIG_HIT_PUSH.base + BIG_HIT_PUSH.speed * hsp) * (d.team === 'off' && d.big ? BIG_HIT_PUSH.olMass : 1);
    const vx = hx / hl * push + c.vx * BIG_HIT_PUSH.carry, vy = hy / hl * push + c.vy * BIG_HIT_PUSH.carry;
    // hit head-on (pushed against the way he faces) he goes over backwards; blown sideways he lands on his side
    const sideHit = Math.abs(vy) > Math.abs(vx) * BIG_HIT_PUSH.sideRatio;
    c.act = { t: 0, fall: true, back: vx * c.face < 0, hx: vx, hy: vy, launch: true, side: sideHit ? Math.sign(vy) : 0,
              twist: sideHit ? 0 : Math.max(-0.5, Math.min(0.5, vy / (8 * YD))),
              vx, vy, slide: BIG_HIT_PUSH.slide, angle: Math.atan2(vy, vx) };
    impacts.push({ x: c.x, y: c.y - 10 * S, t: 0 });
    shakeKick = 16;
    // the hitter's momentum carries him on through, toward where the runner is flying (not away from him): the faster he came in, the further
    const sp = Math.hypot(d.svx || 0, d.svy || 0), mom = Math.min(1, sp / Math.max(1, d.top || 1));
    // (along the hit, from where he is now: if the dive had already carried him past the runner, aiming at the runner would turn his helmet away from him)
    tackleLunge(d, d.x + hx / hl * 4 * YD, d.y + hy / hl * 4 * YD, 0.3, (0.9 + 1.8 * mom) * YD);   // (already diving: that dive carries him through)
    d.recoverUntil = Math.max(d.recoverUntil || 0, clock + 1.2);
  }
}

function fumble(c, big, called) {   // called = already announced (STRIPPED / STRIP SACK): no FUMBLE callout on top
  c.hasBall = false; stiffClear(c);
  if (c === tgt && c.ctPid === runPid && clock - c.ctT < CATCH_RULE.secure && patMode === null) {   // (never made it his: a live pass, dead on the turf)
    ball.x = c.x; ball.y = c.y; ball.z = (c.z || 0) + figZ(c, TUCK_Z * S); ball.vx = c.vx * 0.3; ball.vy = c.vy * 0.3;
    ball.fumble = ball.tucked = false;
    return popLoose(c, 'Knocked loose!', 60 * S, YD);
  }
  pstFumble(c);
  const fd = allPlayers().filter(o => o.team !== c.team && dist(o, c) < 2.5 * YD).sort((a, b) => dist(a, c) - dist(b, c))[0];   // (who knocked it out: the nearest opponent on him)
  celebNote('fum', fd); xfEvent(c.src, 'fumT'); if (fd) xfEvent(fd.src, 'forcedFum');   // (star factor counts)
  moraleEvent(c, 'fumble');
  if (annGate()) { if (c.team === 'off') ANN_S.pl.fumOff = true; annSay('fumble', { pri: 4 }); }   // (the announcers)
  // a fumble goes in the books whoever ends up with it
  // it starts where he had it tucked and leaves away from the hit
  ball.x = c.x; ball.y = c.y + (c.ballSide || 1) * figX(c, BOUNCE.tuckSide * S); ball.z = (c.z || 0) + figZ(c, TUCK_Z * S);
  ball.fumbleX = c.x;
  ball.loose = ball.live = true;
  ball.fumble = true;
  const run = Math.hypot(c.vx, c.vy), hx = run > 0.5 * YD ? c.vx / run : c.face || 1, hy = run > 0.5 * YD ? c.vy / run : 0;   // (his heading)
  const dx = fd ? c.x - fd.x : hx, dy = fd ? c.y - fd.y : hy, far = Math.hypot(dx, dy) || 1;   // (from the hitter through him)
  const behind = dx * hx + dy * hy > 0;
  ball.vx = c.vx * 0.4 + (Math.random() - 0.5) * 2 * YD;
  ball.vy = c.vy * 0.4 + (Math.random() - 0.5) * 2 * YD;
  if (called === 'STRIPPED') {   // ripped out: it visibly pops up and away to the side of the arm that had it (and it's live wherever it lands)
    const v = (3 + Math.random() * 3) * YD, out = c.ballSide || 1;
    ball.z += 4 * S; ball.vz = 190 * S; ball.vx += -hy * out * v; ball.vy += hx * out * v;
    ballTumble(Math.random() - 0.5, (Math.random() < 0.5 ? -1 : 1) * BOUNCE.hitSpin * (1 + Math.random()), 0);
  } else {   // punched from behind = forward and down; hit from in front or the side = knocked away
    const v = (1 + Math.random() * 2) * YD;
    ball.vx += (behind ? hx : dx / far) * v; ball.vy += (behind ? hy : dy / far) * v;
    ball.vz = (behind ? 30 : 80) * S;
    ballTumble(0.3, BOUNCE.hitSpin * (0.6 + Math.random()), 0);
  }
  state = 'fumble';
  fumbleT = clock;
  msg = called ? `${called}!` : big ? 'BOOM!  FUMBLE!' : 'FUMBLE!';
  if (!called) popup(c, 'FUMBLE', '#ff6b6b');   // (not drawn: hooks only)
  if (!tut) showBanner('FUMBLE!', c.team === 'def' ? '#7dff8a' : '#ff2a2a', c.team === 'def' ? '#0a3a14' : '#3a0000');   // every fumble gets the banner (red when the offense coughs it up, green a pick / scoop returner; flipped on defense)
  if (!tut) crowdCheer(0.6, c.team === 'off' ? SIDE.def : SIDE.off, false, true);   // (the crowd reacts the moment it comes out, not only when somebody falls on it)
}

// EVERY sack goes through here (the pocket sack and its strip, a QB tackled or run down behind the line by the computer or the defender you
// steer, and endPlay's catch-all for any play that ends SACKED): the SACK! banner, the lunch bag over the QB (showBanner), and once a play
// the crowd (a big play for the team that got it: cheers at home, boos on the road) and a highlight. Online: the guest gets showBanner /
// crowdCheer as the host's events.
let sackPid = -1;
function sackCall() {
  sackPlay = false; showBanner('SACK!'); sackPlay = true;
  if (SL.on) slFlash(2);   // (sideline cameras)
  if (sackPid === runPid || tut) return;
  sackPid = runPid;
  const rushN = dl.length + back7.filter(d => d.blitz).length;   // (clock = s since the snap: a quick or heavy blitz is never called a coverage sack)
  annSay(clock <= ANN.sackQuick || rushN >= ANN.sackRush ? 'sackBlitz' : clock >= ANN.sackLong && rushN <= 4 ? 'sackCov' : 'sack', { pri: 3, vars: annWho(qb, typeof lastTkl !== 'undefined' && lastTkl && lastTkl.team !== qb.team ? lastTkl : null) });   // (the announcers)
  if (rec && !rec.replaying) rec.big = true;
  crowdCheer(SACK_CROWD, SIDE.def, false, true);
}
// the sack's looks roll from this hash stream (wrapTackle's rnd), never Math.random: T-SAME unchanged
const SKR = { r: null, n: 0 };
function sackRnd() { return tlH(runPid, (qb && qb.num) | 0, ((SKR.r && SKR.r.num) | 0) + 301 + SKR.n++); }
// one pick: a QB-only sack look where the hit calls for one (mid-throw, from behind, low...), else a tackle look like any carrier's
const SACK_LOOK = { tkShare: 0.5 };   // the share of sacks that get a regular tackle / fall look when a sack-only look fits too
function sackLook(q, r, thr) {
  if (tlH(runPid, (r.num | 0) * 100 + (q.num | 0), 131) < SACK_LOOK.tkShare && !MOVE_LOOK.force.sack2) tkLookPick(q, r, false);
  else if (!sackLookPick(q, r, thr)) tkLookPick(q, r, false);
}
function sack(r) {
  if (ucShield()) return;   // (still taking the snap under center: he gets there a beat later)
  if (tut && udCtl(r)) tutEvent('dblitz', 'dline');
  // Brick Wall: he breaks the first blitzer's sack attempt
  if (xfOn(qb, 'untouchable') && !qb.brickUsed) {   // Untouchable: the first sack attempt every play becomes an escape
    qb.brickUsed = true; xfEvent(qb.src, 'escape'); qb.hitBy = null;
    r.engaged = false; r.action = 'sit'; r.act = { t: 0, dur: 1.2 }; r.svx = r.svy = 0;
    popup(qb, 'BROKE FREE', '#ffd23f');
    return;
  }
  xfHit = r;
  const strip = (abilOn(r, 'stripSack') ? ABIL_FX.stripSack : 1) * (xfOn(r, 'ballPunch') ? XFX.ballPunch : 1);   // (Strip Sack / Ball Punch: the ball comes out more)
  moraleEvent(qb, 'sack');
  // a rusher arriving untouched at full speed can blow the QB up; the ball often comes out
  const big = qb.hitBy === r && qb.hitBig != null ? qb.hitBig : bigSackRoll(r);
  const blindMult = qbHitFumble(r) * WEAR.zoneFum[wearZone(qb)] / moraleMulP(qb), blindHit = r && qbBlind(r) > INJURY.blindAt;   // (read before the hit turns him; tired = looser ball)
  ball.blindStrip = !!blindHit;   // (a blindside strip: not the Career QB's fault, pcrGrPlay)
  tackleLunge(r, qb.x, qb.y, 0.2, 0.95 * YD);   // (a ground distance: it was written in sprite units)
  tackleSfx(big);
  injuryHit(qb, big ? 'stick' : blindHit ? 'blind' : 'sack');   // (blindside = hit from where he isn't looking)
  pstTackle(r, true);
  sackCall();   // any turnover off this play replaces SACK!
  qb.action = 'down';
  if (big) {
    const hx = qb.x - r.x, hy = qb.y - r.y, hl = Math.hypot(hx, hy) || 1;
    qb.act = { t: 0, fall: true, back: hx / hl < 0, hx, hy, launch: true, vx: hx / hl * 5 * YD, vy: hy / hl * 5 * YD, angle: Math.atan2(hy, hx) };
    impacts.push({ x: qb.x, y: qb.y - 10 * S, t: 0 });
    shakeKick = 18;
    popup(qb, 'BOOM!', '#ff6b6b');
    sackCall();   // (popup() clears the banner: SACK! goes back up after BOOM!)
    if (Math.random() < QB_HIT.fumble * blindMult * strip * rm(r, 'tck', 'fumble')) { qb.vx = hx / hl * 3 * YD; qb.vy = hy / hl * 3 * YD; return fumble(qb, true); }
  } else {
    SKR.r = r; SKR.n = 0; wrapTackle(qb, r, sackRnd);   // (the same pair as any tackle: the rusher pinned to him, the QB driven down the way he was hit; hash rolls, no Math.random)
    // strip sack: he takes the QB down with one arm and punches at the ball with the other
    if (Math.random() < STRIP.trySack * Math.min(3, strip)) {
      r.act.punch = true; punchLookPick(r, qb, 'sack');
      if (Math.random() < STRIP.fumble * STRIP.qb * diffX('punch', r) * defTraitK(r, "punch") * blindMult * strip * rm(r, 'tck', 'fumble')) {
        qb.pkO = 1;
        popup(qb, 'STRIP SACK', '#ff6b6b');
        qb.vx = (qb.x - r.x) * 2; qb.vy = (qb.y - r.y) * 2;
        return fumble(qb, false, 'STRIP SACK');
      }
    }
  }
  sackLook(qb, r, !!aim || !!(r.act && r.act.punch));   // (looks only: a sack look or a tackle look, hash picks)
  endPlay(`${big ? 'BOOM!  ' : ''}SACKED by ${who(r)}! -${Math.round((los - qb.x) / YL)} yds`, qb.x);
}

// Hit just as he lets it go: the throw already took the pressure penalty; he gets planted.
const rusherOnQb = () => [...dl, ...back7.filter(d => d.blitz)].find(r => !r.engaged && !r.action && dist(r, qb) <= 1.2 * YD);
// the sack arrives while he's mid-drag: he's wrapped up, and for PRESSURE_THROW.window s letting go of the drag
// still gets it off (wobbling, off target: throwBall sees the rusher on him). Never thrown for you: hold on and
// it's a sack. true = hold off the sack this frame.
// (a blow-up hit stick gives him no window at all: it's a sack)
function holdForThrow(r) {
  if (qb.action === 'throw' && qb.act && qb.act.D) { qb.act.D.hitNew = true; return true; }   // (mid-delivery: the ball is coming out, he is hit as he throws: deliverTick)
  if (!aim || tut) return false;
  if (qb.hitBy !== r) { qb.hitBy = r; qb.hitUntil = clock + PRESSURE_THROW.window / (abilOn(qb, 'quickRelease') ? ABIL_FX.quickRelease : 1); qb.hitBig = bigSackRoll(r); }
  return !qb.hitBig && clock < qb.hitUntil;
}
// a rusher arriving untouched at full speed can blow the QB up (more often on harder difficulties)
const bigSackRoll = r => Math.hypot(r.vx, r.vy) > 0.6 * (r.rush || r.top) && Math.random() < QB_HIT.chance * diffX('hit', r);
function hitAsHeThrows() {
  const r = rusherOnQb();
  if (!r) return;
  annSay('hitThrow', { pri: 2 });   // (the announcers)
  tackleLunge(r, qb.x, qb.y, 0.2, 0.95 * YD);   // (a ground distance: it was written in sprite units)
  r.recoverUntil = clock + 1;
  const hx = qb.x - r.x, hy = qb.y - r.y, hl = Math.hypot(hx, hy) || 1;
  qb.action = 'down';
  // (knocked the way the hit drives him: back if it comes from in front, forward from behind, sideways from the side; the throwing arm finishes the throw: thr)
  qb.act = { t: 0, fall: true, back: hx * qb.face < 0, hx, hy, side: Math.abs(hy) > 1.5 * Math.abs(hx) ? Math.sign(hy) : 0, thr: true,
             launch: Math.random() < QB_HIT.chance, vx: hx / hl * 3 * YD, vy: hy / hl * 3 * YD, angle: Math.atan2(hy, hx) };
  if (qb.act.launch) { impacts.push({ x: qb.x, y: qb.y - 10 * S, t: 0 }); shakeKick = 14; }
  ball.wob = true;   // (looks only: knocked as it left his hand, the ball wobbles in the air)
  tackleSfx(qb.act.launch);
  injuryHit(qb, qb.act.launch ? 'stick' : 'sack');
  sackLookPick(qb, r, true);   // (the arm chop)
}

// --- movement helpers --------------------------------------------------------------

// A tackler mid-lunge keeps his eyes on the runner and steers his dive at where he'll be when it lands
// (a runner who sold a juke or spin on him gets no correction: he bit). Reach stays within reach x the lunge.
const TACKLE_HOME = { rate: 9, reach: 1.25 };
function homeLunge(d, c, dt, fooled) {
  const a = d.act;
  if (fooled || d.action !== 'dive' || !d.tackling || d.resolved || a.pin || a.t >= a.dur) return;
  const mine = d === ud && SIDE.ctl.def !== 'cpu' ? DEF.assist : 1;   // (a little aim assist on your own tackles: the dive steers harder toward the carrier and can bend a bit further)
  const rem = a.dur - a.t, k = Math.min(1, TACKLE_HOME.rate * mine * dt);
  let tx = a.tx + (c.x + c.vx * rem - a.tx) * k, ty = a.ty + (c.y + c.vy * rem - a.ty) * k;
  if (a.maxL == null) a.maxL = Math.max(YD, Math.hypot(a.tx - a.fx, a.ty - a.fy) * TACKLE_HOME.reach * (mine > 1 ? 1.15 : 1));
  const L = a.maxL, ox = tx - a.fx, oy = ty - a.fy, ol = Math.hypot(ox, oy);
  if (ol > L) { tx = a.fx + ox / ol * L; ty = a.fy + oy / ol * L; }
  a.tx = tx; a.ty = ty; a.angle = Math.atan2(ty - a.fy, tx - a.fx);
  if (Math.abs(tx - a.fx) > 0.4 * YD && !(mine > 1 && d.hitStick)) { faceSet(d, tx > a.fx ? 1 : -1, 'home', tx); a.face = d.face; }   // (your hit stick keeps the facing it launched with) (his chest follows the way he's really going: no leaping one way and landing the other)
}
// --- one dive physics ----------------------------------------------------------------
// EVERY dive in the game (a runner's dive, the pylon, diving catches, tackles, hit sticks, shoestrings, loose balls, tips, picks, kick blocks, cut blocks)
// goes through startDive and moves by the same three rules:
//  1. LAUNCH: he leaves the ground at the speed he carries into it (all of it straight ahead, `plant` of it square to his run, none of it straight back)
//     plus the push of the jump, between vMin (a standing dive) and vMax. Nobody dives faster than his own run allows.
//  2. FLIGHT: that speed is held in the air, and he rises and falls under the game's one gravity (AIR.g, the same as a leap), so how high he gets is just how
//     long he is up; never higher than AIR.dive.max (a dive that would need longer in the air than that lands and comes up short).
//  3. LANDING: he hits the turf and slides to a stop on friction. Nothing stops dead and nothing floats.
// How FAR a dive may go is still the caller's `lunge` (scaled from DIVE_FEEL.min standing to the full lunge at fullSpeed, +DIVE_PACE.reach for a ball, less
// back against his own momentum): reach did not change with the physics. A dive timed to a pass (arrive) is where the ball is when it gets there if his
// launch speed allows it (he gathers first if the ball is still a while off), then lands and slides on past it.
// push / vMin / vMax = yd/s; friction = yd/s^2 on the turf; slideMax = most of an untimed dive's length spent sliding; over = s he lands after the catch
// point of a timed dive; minT = shortest dive (s)
const DIVE = { push: 3, vMin: 4.5, vMax: 16, plant: 0.8, friction: 34, slideMax: 0.3, over: 0.05, minT: 0.12,
  topRef: 8.5, topK: [0.8, 1.25], wtRef: 200, wtExp: 0.5, wtK: [0.8, 1.12], gather: 0.12, htRef: 74, htExp: 1, htK: [0.95, 1.05], launchRule: true, gatherMax: 1.1, minAir: 0.1, sideFace: 0.5 };   // htRef in (his height / htRef)^htExp clamped htK = a taller man covers a bit more; vMin = a standing man's floor; gather = most s a timed dive spends on his feet (at the pace he had, never braking below it)
const DIVE_FEEL = { min: 0.55, fullSpeed: 8 * YD };   // reach: x the lunge standing still .. the full lunge at fullSpeed or faster
// a dive for the ball is never longer than lunge yd and never aims more than oob yd past a sideline (balls sailing out of bounds made players "teleport" after them)
const DIVE_CAP = { lunge: 5.25, oob: 1.2 };
const DIVE_BODY = { r: 0.7 };   // yd: a tackle dive that reaches a blocker's body (not the carrier's) stops there, missed; none is launched through one
const LEAP_GAP = 0.8;   // yd: the closest a leaping defender's body comes to another man's (shoulder to shoulder, never through him)
// is one of the carrier's men standing on the line from (x, y) to (tx, ty), short of the far end?
function bodyBetween(d, c, x, y, tx, ty) {
  const mx = tx - x, my = ty - y, ml = Math.hypot(mx, my);
  if (ml < 1) return false;
  for (const b of allPlayers()) {
    if (b.team === d.team || b === c || b.hasBall || lyingDown(b) || b.action === 'getup') continue;
    const bx = b.x - x, by = b.y - y, t = (bx * mx + by * my) / ml;
    if (t > 0 && t < ml - DIVE_BODY.r * YD * 0.5 && Math.abs(bx * my - by * mx) / ml < DIVE_BODY.r * YD) return true;
  }
  return false;
}
// a contested leap keeps LEAP_GAP between bodies: a leaping defender is held off every man round him; a leaping receiver holds the defenders off
// him (he stays on his spot under the ball)
function leapGap(p) {
  const own = p.team === 'def';
  for (const b of allPlayers()) {
    if (b === p || lyingDown(b) || b.action === 'dive' || (!own && b.team !== 'def')) continue;
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy), min = LEAP_GAP * YD;
    if (d >= min) continue;
    const ux = d > 0.5 ? dx / d : -p.face, uy = d > 0.5 ? dy / d : 0;
    if (own) { p.x = b.x + ux * min; p.y = b.y + uy * min; } else { b.x = p.x - ux * min; b.y = p.y - uy * min; }
  }
}
const REV_DIVE = { cut: 0.45, side: 0.45 };   // diving back against his own momentum: up to this much less reach (x), any dive; side = share of that a dive straight across his run pays (sideways is not free)
function diveLaunch(p, ux, uy) {
  const vx = p.vx || 0, vy = p.vy || 0, sp = Math.hypot(vx, vy), cos = sp > 0.3 * YD ? (vx * ux + vy * uy) / sp : 0;
  const carry = sp * (cos >= 0 ? DIVE.plant + (1 - DIVE.plant) * cos : DIVE.plant * (1 + cos));
  const top = ownTop(p), tk = Number.isFinite(top) && top > 0 ? Math.max(DIVE.topK[0], Math.min(DIVE.topK[1], top / YD / DIVE.topRef)) : 1;
  const wk = p.wt > 0 ? Math.max(DIVE.wtK[0], Math.min(DIVE.wtK[1], Math.pow(DIVE.wtRef / p.wt, DIVE.wtExp))) : 1;
  const hk = p.ht > 0 ? Math.max(DIVE.htK[0], Math.min(DIVE.htK[1], Math.pow(p.ht / DIVE.htRef, DIVE.htExp))) : 1;   // (small)
  return Math.max(DIVE.vMin, Math.min(DIVE.vMax, carry / YD + DIVE.push * tk * wk * hk)) * YD;
}
// s until a dive launched now gets to that spot (for leading a tackle: where the runner will be when the dive lands)
const diveEta = (p, tx, ty) => { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1; return Math.min(0.35, d / diveLaunch(p, dx / d, dy / d)); };
// the flight: L = px to cover, v = launch speed, arrive = s until his hands must be at L (a pass) or null, z0 = height he starts from (out of a leap),
// v0 = the speed he already has along the dive. Returns v (air speed), vg / tw (a timed dive's gather: s still on his feet first, and his speed through
// it), Tl (s until he lands), Ts (s sliding), S (total px), h (peak), airT (s in the air)
function diveKin(L, v, arrive, z0, v0 = 0) {
  const mu = DIVE.friction * YD / wxSlideK(), airCap = z0 > 0 ? airTime(0, z0) : airTime(AIR.dive.max), nat = v * v / (2 * mu);
  let vv = v, vg = 0, tw = 0, air, Ls = nat;
  if (arrive != null && z0 > 0) { vv = Math.min(v, L / Math.max(0.05, arrive)); air = airCap; Ls = vv * vv / (2 * mu); }
  else if (arrive != null) {
    const ta = Math.max(0.05, arrive), flyMax = airCap - DIVE.over;
    if (L / ta >= v) air = Math.min(ta, flyMax) + DIVE.over;   // (it needs more speed than he can launch with: he goes now, flat out, and lands short of it)
    else {
      // the ball is still a moment off: he keeps the pace he had (never faster than the ball needs) for at most DIVE.gather s, then lays out at the speed
      // that has him there with it (never above his launch speed): no braking on his feet first
      vg = Math.max(0, Math.min(v0, L / ta));
      tw = Math.max(0, Math.min(DIVE.launchRule ? DIVE.gatherMax : DIVE.gather, (v * ta - L) / (v - vg)));   // (the wait is all on his feet, so he flies at his launch speed)
      if (ta - tw > flyMax) { tw = ta - flyMax; vg = Math.max(0, Math.min(v0 || L / ta, (L - v * flyMax) / tw)); }   // (too far to fly in one dive: he closes more of it on his feet)
      if (DIVE.launchRule && ta - tw < DIVE.minAir) { tw = Math.max(0, ta - DIVE.minAir); vv = v; Ls = vv * vv / (2 * mu); air = Math.max(DIVE.minAir, ta - tw) + DIVE.over; }   // (a tiny lunge with the ball almost there: he still flies minAir s at his launch speed, carrying a little past the spot, never floating)
      else { vv = Math.max(vg, Math.min(v, (L - vg * tw) / Math.max(0.05, ta - tw))); Ls = vv * vv / (2 * mu); air = ta - tw + DIVE.over; }
    }
  } else {
    Ls = Math.min(nat, L * DIVE.slideMax);
    air = (L - Ls) / v;
    if (z0 > 0) { air = airCap; if (v * air > L) vv = L / air; Ls = Math.max(0, Math.min(nat, L - vv * air)); }
    else if (air > airCap) { air = airCap; Ls = Math.max(0, Math.min(nat, L - v * air)); }   // (he can't stay up that long: he lands, slides what his speed gives him, and comes up short)
  }
  return { v: vv, vg, tw, Tl: tw + air, Ts: vv > 1 ? 2 * Ls / vv : 0, S: vg * tw + vv * air + Ls, lift: tw, h: z0 > 0 ? 0 : AIR.g * air * air / 8, airT: air };
}
// how far along the dive he is (0-1 of its length) t s in: the gather (a timed dive), the launch speed held until he lands, then the slide
function diveE(K, t) {
  if (!(K.S > 0)) return 1;
  const tw = K.tw || 0;
  let s = (K.vg || 0) * Math.min(t, tw) + K.v * Math.max(0, Math.min(t, K.Tl) - tw);
  if (t > K.Tl && K.Ts > 0) { const u = Math.min(t - K.Tl, K.Ts); s += K.v * u - K.v * u * u / (2 * K.Ts); }
  return Math.min(1, s / K.S);
}
// where a laid-out man's hands are: DIVE_GLOVE sprite units out from his middle along the dive (diveHands). A dive for a ball is aimed so the HANDS
// get there (diveAim), and a catch by a diver is judged at them
const DIVE_GLOVE = 22;
const diveGlove = p => figReach(p, DIVE_GLOVE * S);
// the share of a lunge a slow start keeps (DIVE_FEEL)
const diveFeel = p => DIVE_FEEL.min + (1 - DIVE_FEEL.min) * Math.min(1, Math.hypot(p.vx || 0, p.vy || 0) / DIVE_FEEL.fullSpeed);
// a dive for a ball never aims more than DIVE_CAP.oob yd past a sideline (it lays out toward it, not off into the crowd)
const diveTy = (ty, forBall) => forBall ? Math.max(-DIVE_CAP.oob * YD, Math.min(FW + DIVE_CAP.oob * YD, ty)) : ty;
// the reach startDive really gives a lunge asked for toward (tx, ty): scaled by his pace (DIVE_FEEL; more for a ball: DIVE_PACE.reach), capped (DIVE_CAP),
// and cut for a dive back against or across his run (REV_DIVE). pickDiveSpot asks the same, so a spot it picks is one the dive really covers
function diveLunge(p, tx, ty, lunge, forBall) {
  const sp = Math.hypot(p.vx || 0, p.vy || 0), mom = Math.min(1, sp / DIVE_FEEL.fullSpeed);
  lunge *= (DIVE_FEEL.min + (1 - DIVE_FEEL.min) * mom) * (forBall ? 1 + DIVE_PACE.reach * mom : 1);
  ty = diveTy(ty, forBall);
  if (forBall) lunge = Math.min(lunge, DIVE_CAP.lunge * YD);
  {   // a man running one way can't turn on a dime and lay out the other way: the farther back against his speed, the shorter the dive (his launch speed drops too: diveLaunch)
    const rx = tx - p.x, ry = ty - p.y, rd = Math.hypot(rx, ry) || 1, cs = sp > 0.5 * YD ? ((p.vx || 0) * rx + (p.vy || 0) * ry) / (sp * rd) : 1, opp = Math.max(0, -cs), across = Math.sqrt(Math.max(0, 1 - cs * cs));
    const f = Math.min(1, opp + REV_DIVE.side * across) * mom;   // (across his run costs part of it too)
    if (f > 0) lunge *= 1 - REV_DIVE.cut * f;
  }
  return lunge;
}
// the body's target for a dive whose HANDS must reach (x, y): the spot pulled back along the dive by the hand reach (never past his own spot)
const DIVE_AIM = { min: 0.3 };   // yd: the least a dive for a ball goes, a ball right at his hands
function diveAim(p, x, y) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.max(DIVE_AIM.min * YD, d - diveGlove(p)) / d;
  return { x: p.x + dx * k, y: p.y + dy * k };
}
// tx, ty = where he dives at; lunge = the most he may cover (px); arrive (optional) = s until his hands should reach the spot (a pass dive: when the ball
// gets there). dur is not used any more (every dive's time comes from its physics): callers still pass their old value
function startDive(p, tx, ty, dur, lunge, arrive) {
  const forBall = (state === 'flight' || state === 'loose') && !p.tackling && !p.hitStick && !p.hasBall;   // laying out for the ball (either side)
  lunge = diveLunge(p, tx, ty, lunge, forBall); ty = diveTy(ty, forBall);
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, L = Math.min(d, lunge), ux = dx / d, uy = dy / d;
  const z0 = p.action === 'jump' ? p.z || 0 : 0;   // (out of a leap he keeps his height)
  const K = diveKin(L, diveLaunch(p, ux, uy), forBall && arrive != null && L > 0.2 * YD ? arrive : null, z0, Math.max(0, (p.vx || 0) * ux + (p.vy || 0) * uy));
  if (p.hasBall) { p.diveCaught = 0; p.jumpCaught = 0; p.oneHanded = false; }   // (a carrier's own fresh dive: the catch flags belong to the catch, so dvBallArms holds the ball, never the catch look's world-ball path)
  p.action = 'dive'; p.tkStyle = null;   // (a tackle dive sets its style right after this: see pursueMove / userLunge)
  p.act = { t: 0, dur: Math.max(DIVE.minT, K.Tl + K.Ts), fx: p.x, fy: p.y, tx: p.x + ux * K.S, ty: p.y + uy * K.S, angle: Math.atan2(dy, dx), z0,
            kin: K, airH: K.h, airT: K.airT, at: -K.lift };
  // he's squared up the way he launched: chest toward the man, and he stays that way all through it
  if (Math.abs(dx) > (forBall ? Math.max(0.15 * YD, Math.abs(dy) * DIVE.sideFace) : 0.15 * YD)) p.face = dx > 0 ? 1 : -1;   // (a dive for the ball across his run keeps the way he faced: no flip to dive sideways)
  p.act.face = p.face;
}

// coming down from a leap for a pass (either side): his momentum carries on; landing fast he can lose his feet and slide out on the turf
// (a receiver who caught it is then down like after a diving catch: a touch ends it, untouched he gets up)
// LAND: awk = extra chance he comes down off his feet after that catch style (recent = s the catch counts; over = an over-the-shoulder leap),
// how = the way that style comes down; else still = yd/s under which he sits down on his back, backK = drifting backward (share of speed
// against his facing) = on his back, sideK = carried sideways (vy over vx) = rolls; max = cap on the total odds
const LAND = { fallVk: 0.7, oddsK: 1.6, stumbleV: 3, stumbleSpan: 5, stumbleSlow: 0.4,   // fallVk = x the speed (yd/s) a leap can land at before he falls; oddsK = x the fall odds; above stumbleV yd/s he stumbles (loses up to stumbleSlow of his speed)
  max: 0.9, recent: 1.2, over: 0.1, still: 1, backK: 0.3, sideK: 1.5,
  awk: { oneBack: 0.5, mossBack: 0.4, sideOneLeap: 0.4, oneSpin: 0.35, mossOver: 0.3, mossKnee: 0.25, jumpOne: 0.18, crowd: 0.18, oneHigh: 0.12 },
  how: { oneBack: 'back', mossBack: 'back', oneSpin: 'roll', sideOneLeap: 'roll', mossOver: 'roll' } };
// down on the turf out of a leap, sliding on with his momentum: how = 'back' | 'roll' | null (on his chest). Returns the slide's s
function landOffFeet(p, how, vx, vy, wet) {
  p.action = 'dive'; p.tkStyle = null;
  if (p.hasBall && p.jumpCaught) p.diveCaught = p.jumpCaught;   // (a leaping catch that lands on the turf: the dive's tucked-in arms carry on, not a second raised pair on top of the catch arms)
  // the same landing as any dive: he slides out on friction from the speed he came down with (further on a slick field)
  const v = Math.hypot(vx, vy), Ls = v * v / (2 * DIVE.friction * YD) * (1 + WXF.wetSlide * wet) * wxSlideK(), Ts = v > 1 ? 2 * Ls / v : 0, dur = Math.max(0.3, Ts);
  p.act = { t: 0, dur, fx: p.x, fy: p.y, tx: p.x + (v > 1 ? vx / v * Ls : 0), ty: p.y + (v > 1 ? vy / v * Ls : 0), angle: how === 'back' ? (p.face > 0 ? Math.PI : 0) : Math.atan2(vy, vx),   // (on his back: head goes the way his back faces)
            kin: { v, vg: 0, tw: 0, Tl: 0, Ts, S: Ls, lift: 0, h: 0, airT: 0 }, airH: 0, airT: 0, at: 0, z0: 0, air: 0.001, face: p.face, post: how || undefined };
  return dur;
}
function jumpLand(p) {
  if (p.leapBat || p.leapKick || !['flight', 'run', 'loose', 'picked'].includes(state)) return;
  if (p.hasBall && !(state === 'run' && runner === p)) return;   // (an interceptor keeps his feet)
  const vx = p.vx || 0, vy = p.vy || 0, v = Math.hypot(vx, vy) / YD;
  const back = !!(p.act && p.act.back);   // (a falling back-leap: always down on his back, face up)
  const agiK = Math.max(0.75, Math.min(1.3, rm(p, 'agi', 0.3)));
  const wet = wxP();   // (rain / snow: slick landings go down more, and from slower)
  const fallV = DIVE_PACE.fall * LAND.fallVk / (1 + WXF.jumpFallV * wet);
  // (a contorted leap - reaching back, twisting, over a man - can put him on the turf even coming down slow: LAND)
  const sty = p.hasBall && p.catchFx && clock >= p.catchFx.t && clock - p.catchFx.t < LAND.recent ? p.catchFx.style : null;   // (clock restarts every play)
  const awk = ((sty && LAND.awk[sty]) || (p.act && p.act.over ? LAND.over : 0)) * (1 + WXF.jumpFall * wet);
  const fast = v > fallV ? Math.min(Math.min(0.9, DIVE_PACE.fallMax * (1 + WXF.jumpFall * wet)), (v - fallV) * DIVE_PACE.fallOdds * LAND.oddsK * (1 + WXF.jumpFall * wet)) : 0;
  if (!back && Math.random() >= Math.min(LAND.max, fast + awk) / agiK) {   // (kept his feet, but a leap at speed still costs him: he stumbles on the landing, more the faster he's moving)
    if (v > LAND.stumbleV && !p.action) { const k = Math.min(1, (v - LAND.stumbleV) / LAND.stumbleSpan); p.slow = Math.max(p.slow || 0, LAND.stumbleSlow * k); p.stumbleRec = clock; p.speed = (p.speed || 0) * (1 - LAND.stumbleSlow * k); }
    return;
  }
  // how he comes down: on his back (drifting the way his back faces, or barely moving), rolling (carried sideways / twisted), else on his chest
  const how = back ? 'back' : (sty && LAND.how[sty]) || (v < LAND.still || vx * p.face < -LAND.backK * Math.hypot(vx, vy) ? 'back' : Math.abs(vy) > LAND.sideK * Math.abs(vx) ? 'roll' : null);
  const dur = landOffFeet(p, how, vx, vy, wet);
  if (p.hasBall) p.diveCatch = { land: null, text: 'Leaping catch,' };
  else p.recoverUntil = clock + dur + 0.4;
}

// a tackle / sack / hit landing while he's already mid-dive keeps that dive (one animation: no second lunge starting over from where
// he is); standing, he gets the short one now. true = a new dive started
// where a tackler dives at runner c: his spot led by `lead` s of his run, minus the part of that run coming straight at the tackler
// (a man in front dives forward at him where he is now, not at a meeting spot beside or behind himself); crossing or running away = full lead
function tackleAim(d, c, lead) {
  const dx = c.x - d.x, dy = c.y - d.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  let vx = c.vx || 0, vy = c.vy || 0;
  const cs = Math.hypot(vx, vy), toward = -(vx * ux + vy * uy);   // (his speed straight at the tackler)
  if (toward > 0 && cs > 0) {
    vx += ux * toward; vy += uy * toward;   // (drop the head-on part)
    const k = Math.max(0, 1 - TACKLE_AIM.front * toward / cs); vx *= k; vy *= k;   // (and the more he's coming at him, the less the sideways lead)
  }
  return { x: c.x + vx * lead, y: c.y + vy * lead };
}
function tackleLunge(p, tx, ty, dur, lunge) {
  if (p.action === 'dive' && p.act && p.act.t < p.act.dur) return false;
  startDive(p, tx, ty, dur, lunge);
  return true;
}

function moveToward(p, tx, ty, step) {
  if (p.team) { const t = { x: tx, y: ty }; oobAim(p, t); tx = t.x; ty = t.y; }   // (AI players aim in bounds)
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d <= step) { p.x = tx; p.y = ty; return true; }
  p.x += dx / d * step; p.y += dy / d * step;
  return false;
}

const COD_K = 0.12;   // an agility rating step's pull on how fast a player changes direction (steer)
// long runs wear a man down within the play: x his top speed for the yards he has run (forward, sideways or backward)
function runFade(p) {
  if (abilOn(p, 'closer') || xfOn(p, 'secondWind')) return 1;   // (Closer late with the lead / Second Wind: no fade)
  const y = p.ranPid === runPid ? p.ranYd || 0 : 0, R = RUN_FADE;
  const f = y <= R.yd ? R.max * y / R.yd : R.max + (y - R.yd) / R.per * 0.01;
  const fl = game && game.quarter >= 4 ? facLvl('rec') : 0, late = fl && p.src && yoursEntry(p.src) ? 1 - FAC_FX.rec.late * fl : 1;   // (your Recovery Center: fresher legs in the 4th quarter and overtime)
  return 1 - Math.min(R.cap, f) * (p.retPid === runPid ? R.ret : 1) * late * staffFade(p) * styleX('wear');   // (retPid: he's this play's kick / punt returner)
}
function staffFade(p) {   // staff traits on your men late: Fresh Legs III (4th quarter), Fourth Quarter Legs (4th; II = overtime too); Tempo Freak II = their defense fades more
  if (!game || !p) return 1;
  const mine = p.src && yoursEntry(p.src), q = game.quarter || 1, side = p.team === 'off' ? 'off' : 'def';
  if (!mine) return p.team === 'def' && q >= 1 && stT('Tempo Freak') >= 2 && SIDE.ctl.off !== 'cpu' ? TRAIT_BY['Tempo Freak'].wear : 1;
  let k = 1;
  if (q === 4 || (q >= 5 && stT('Fourth Quarter Legs', side) >= 2)) { if (stT('Fourth Quarter Legs', side)) k *= TRAIT_BY['Fourth Quarter Legs'].v[0]; }
  if (q >= 4 && stT('Fresh Legs', side) >= 3) k *= TRAIT_BY['Fresh Legs'].q4;
  return k;
}
// offense turning from going backward to forward: min = the backward speed (yd/s) that counts, accel = x how fast his velocity turns, top = x his top speed for dur s after
const REVERSE = { min: 1.2, accel: 0.5, top: 0.85, dur: 0.45 };
// a kick / punt returner who runs back toward his own goal (for at least minT s) and then turns upfield: keep = x his speed,
// slow = added slowdown, fadeYd = yards added to his in-play fatigue (runFade), stam = stamina lost
const RET_REVERSE = { minT: 0.35, keep: 0.35, slow: 0.3, fadeYd: 25, stam: 0.15 };
const koReturn = p => p.retPid === runPid && kickoffPlay && !puntRetPlay;   // (a kickoff returner: running back and turning upfield costs him nothing)
function retReverse(p, fwd, dt) {   // fwd: how much his heading points upfield (-1..1)
  if (p.retPid !== runPid || koReturn(p)) return;
  if (fwd < -0.2) { p.retBack = (p.retBack || 0) + dt; return; }
  if (fwd > 0.2 && (p.retBack || 0) >= RET_REVERSE.minT) {
    if (p.speed != null) p.speed *= RET_REVERSE.keep;
    p.svx = (p.svx || 0) * RET_REVERSE.keep; p.svy = (p.svy || 0) * RET_REVERSE.keep;
    p.slow = Math.min(0.6, (p.slow || 0) + RET_REVERSE.slow);
    if (p.ranPid === runPid) p.ranYd = (p.ranYd || 0) + RET_REVERSE.fadeYd;
    if (p.stam != null) p.stam = Math.max(0, p.stam - RET_REVERSE.stam);
  }
  if (fwd > 0.2) p.retBack = 0;
}
const DB_STATES = ['pre', 'drop', 'pocket', 'flight', 'loose', 'run'];
// the top speed steer really lets him run when asked for `top`: no coverage bonus or lead takes a defender past the top speed his attributes give him, and
// the yards he has run this play wear it down (runFade). The pursuit math (pursuitPoint) reads the same number, so nobody plans an angle at a speed he hasn't got
const steerTop = (p, top) => Math.min(p.team === 'def' && p !== ud && p.top && ['CB', 'S', 'LB'].includes(p.role) && DB_STATES.includes(state) ? Math.min(top, effTop(p, p.top)) : top, spdCapTop(p)) * runFade(p);   // (never past SPEED_ABS.cap)
function steer(p, tx, ty, top, accel, dt) {
  top = steerTop(p, top);
  if (p.team === 'def' && PCR_TUT.still === runPid && PCR_TUT.live) { tx = p.x; ty = p.y; }   // (a Career QB's free-rusher rep: once beaten, the defense stops where it is)
  { const t = { x: tx, y: ty }; oobAim(p, t); tx = t.x; ty = t.y; }   // (the AI tries to stay in bounds; nothing physical stops anyone at the line)
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  let wx = 0, wy = 0;
  if (d > 1) { const s = Math.min(top, d * 4); wx = dx / d * s; wy = dy / d * s; }
  if (p.retPid === runPid && (p.svx || p.svy)) retReverse(p, (p.team === 'off' ? 1 : -1) * p.svx / Math.hypot(p.svx, p.svy), dt);   // (the returner's real heading)
  if (wxLive()) { const v = { x: wx, y: wy }; wxSteer(p, v, top, dt); wx = v.x; wy = v.y; }   // (weather: wind at his back / in his face, slips)
  let m = accel * (1 - WEAR.accel * (p.wear || 0)) * (p.fresh > 0 ? 1 + WEAR.fresh.accel : 1) * dt * wxGrip();   // (a tired player is slower to get going and to cut; a wet / snowy field is slick)
  if (p.team === 'off' && p !== PCR_NOREV && !koReturn(p) && p.svx < -REVERSE.min * YD && wx > 0) { m *= REVERSE.accel; p.revAt = clock; }   // (offense going backward and then forward: a slow turnaround)
  if (p.revAt != null && clock - p.revAt < REVERSE.dur) { wx *= REVERSE.top; wy *= REVERSE.top; }
  if (p.grp && p.at && p.at.agi != null) m *= Math.max(0.5, Math.min(1.8, rm(p, 'agi', COD_K)));   // (agility is change of direction: how fast his velocity turns)
  m *= Math.max(LAT_SPD.min, Math.min(LAT_SPD.max, 1 + LAT_SPD.k * ((p.spdRel ?? p.spdMult ?? 1) - 1)));
  if (p.hasBall) m *= abilCutK(p);   // (Cutback Kid / Field Trip)   // (speed also quickens cuts and lateral movement)
  if (p.team === 'def') m *= START.def;   // (defenders change direction quicker)
  if (p.quickK && p.grp === 'OL') m *= p.quickK;   // (OL SPEED)
  if (top > 0 && Math.hypot(p.svx, p.svy) < START.launch * top) m *= Math.max(0.6, 1 + START.push * ((p.spdRel ?? p.spdMult ?? 1) - 1));   // (the faster he is, the quicker he's off the mark)
  const ax = wx - p.svx, ay = wy - p.svy, a = Math.hypot(ax, ay);
  if (a > m) { p.svx += ax / a * m; p.svy += ay / a * m; } else { p.svx = wx; p.svy = wy; }
  oobBrake(p, dt);
  p.x += p.svx * dt; p.y += p.svy * dt;
}

// Out of bounds is just more turf: everyone has the same room past the sidelines / end lines (up to the stands), whoever he is
// and whatever the state. The lines only matter to the rules (feetInBounds / ballInBounds, the clock) and to what players WANT
// (the AI's targets stay in bounds: oobAim in steer). The old clamp walled defenders 0.2 yd INSIDE the line (more in the red zone)
// but let carriers / receivers 1.5 yd out: a tackler riding a carrier down over the sideline was yanked back in the moment he let go
// (the post-play teleport), and anyone whose role or the state changed snapped to the new wall.
const OOB_ROOM = { body: 0.9, ball: 0.15 };   // body = yd of a player's feet kept off the stands' wall, ball = the loose ball's radius off it (ballWall, 06: same geometry, corners too). The wall is the one bowlGeo() draws (07): its field-side faces + rounded corners (wallLim).
const WALL_LIM = {};
function wallLim(r = OOB_ROOM.body) {   // the rounded rectangle players' feet (r = OOB_ROOM.body) or the ball (OOB_ROOM.ball) stay inside: the bowl's field-side wall faces, r yd in (corners follow the drawn curve)
  if (WALL_LIM[r]) return WALL_LIM[r];
  const fo = r === OOB_ROOM.body ? FOOT : 0;   // (a player's y is FOOT above his drawn feet: the same room from the feet at both sidelines)
  const G = bowlGeo(), b = r * YD, cx0 = G.X0 + G.ri, cx1 = G.X1 - G.ri, cy0 = G.Y0 + G.ri - fo, cy1 = G.Y1 - G.ri - fo;
  return WALL_LIM[r] = { xl: G.X0 + G.tE + b, xr: G.X1 - G.tE - b, yt: G.Y0 + G.tT + b - fo, yb: G.Y1 - G.tB - b - fo, G, b,
    C: [[cx0, cy0, -1, -1, G.tT], [cx1, cy0, 1, -1, G.tT], [cx0, cy1, -1, 1, G.tB], [cx1, cy1, 1, 1, G.tB]] };   // (centre, outward signs, side wall's thickness)
}
// a point in a rounded corner: { centre, r = his distance from it, max = the room there, ux / uy = out from the centre }, or null off the corners
function wallCorner(x, y, W = wallLim()) {
  const G = W.G;
  for (const [cx, cy, sx, sy, ts] of W.C) {
    const dx = (x - cx) * sx, dy = (y - cy) * sy;
    if (dx <= 0 || dy <= 0) continue;
    const r = Math.hypot(dx, dy), u = Math.atan2(dy, dx) / (Math.PI / 2), t = G.tE + (ts - G.tE) * u;
    return { cx, cy, r, max: Math.max(0, G.ri - t - W.b), ux: sx * dx / r, uy: sy * dy / r };
  }
  return null;
}
const OOB_DRAG = { drag: 3.2, decel: 55 };   // out of bounds: drag = 1/s slow-down on his velocity, decel = yd/s^2 he can brake at (his speed toward the wall is capped so he stops before it, never hitting it)
function oobBrake(p, dt) {   // (steer, before the move: past a sideline / end line a runner sheds speed fast and can't carry it into the wall)
  if (p.svx == null || p.svy == null) return;
  if (p.y >= Y_MIN && p.y <= Y_MAX && p.x >= -ENDZONE && p.x <= FIELD + ENDZONE) return;
  { const f = Math.exp(-OOB_DRAG.drag * dt); p.svx *= f; p.svy *= f; }   // (in the grass past the line: drag on everything)
  const dec = OOB_DRAG.decel * YD;
  const brake = (out, room, key) => {
    if (out <= 0) return;
    const v = p[key], dir = Math.sign(v);
    if (!dir) return;
    const vmax = Math.sqrt(2 * dec * Math.max(0, room - out));   // (the fastest he can still be going outward and stop in the room that's left)
    p[key] = dir * Math.min(Math.abs(v), vmax);
  };
  const WL = wallLim(), RY = Y_MIN - WL.yt, RYB = WL.yb - Y_MAX, RX = WL.xr - (FIELD + ENDZONE), RXL = -ENDZONE - WL.xl;
  const outT = Y_MIN - p.y, outB = p.y - Y_MAX, outL = -ENDZONE - p.x, outR = p.x - (FIELD + ENDZONE);
  if (outT > 0 && p.svy < 0) brake(outT, RY, 'svy');
  if (outB > 0 && p.svy > 0) brake(outB, RYB, 'svy');
  if (outR > 0 && p.svx > 0) brake(outR, RX, 'svx');
  if (outL > 0 && p.svx < 0) brake(outL, RXL, 'svx');
  const k = wallCorner(p.x, p.y);   // (a rounded corner: his speed outward from its centre is capped the same way)
  if (k) { const vo = p.svx * k.ux + p.svy * k.uy; if (vo > 0) { const vmax = Math.sqrt(2 * dec * Math.max(0, k.max - k.r)); if (vo > vmax) { p.svx -= (vo - vmax) * k.ux; p.svy -= (vo - vmax) * k.uy; } } }
}
// oobBrake on his real velocity (the coast after the whistle has no steer): the same braking, svx / svy put back after
function oobBrakeV(p, dt) {
  const sx = p.svx, sy = p.svy; p.svx = p.vx; p.svy = p.vy;
  oobBrake(p, dt);
  p.vx = p.svx; p.vy = p.svy; p.svx = sx; p.svy = sy;
}
// feet never cross into the stands: clampField, and any speed into the wall is killed (so he stops on the apron instead of sliding along it)
// (a wall celebration sits on the wall on purpose: cel.wh)
function wallHold(p) {
  if (p.slOut || (p.cel && p.cel.wh != null)) return;
  const x = p.x, y = p.y; clampField(p);
  if (p.x !== x) p.vx = 0;
  if (p.y !== y) p.vy = 0;
}
const OOB_AIM = { margin: 0.2, rzEdge: true };   // AI players aim margin yd inside the sideline; rzEdge = red-zone coverage aims inside the back of the end zone
function clampField(p) {
  const W = wallLim();
  p.y = Math.max(W.yt, Math.min(W.yb, p.y));
  p.x = Math.max(W.xl, Math.min(W.xr, p.x));
  const k = wallCorner(p.x, p.y);
  if (k && k.r > k.max) { p.x = k.cx + k.ux * k.max; p.y = k.cy + k.uy * k.max; }
  postBump(p);
}
// the goal posts' padded base is solid: a small oval collider behind each end line, around the blue pad (drawGoalPost draws the pad from these same numbers). Anyone who runs into
// it is slid around it: no fumble, no injury, no knockdown. Players only: the ball and kicks never touch it. back / deep = yd behind the end line it starts /
// how deep it is (along the field: x YL); y / wide = yd below the middle its near edge is / how wide (across the field: x YD); body = a player's radius (yd, x YD)
const POST_PAD = { back: 0.85, deep: 0.85, y: 0.5, wide: 2.6, body: 0.45 };
function postBump(p) {
  if (p.x <= FIELD && p.x >= 0) return;   // (only behind the goal lines)
  const ns = p.x > FIELD ? 1 : -1, nx = netX(ns), nr = POST_PAD.body * YD;   // (the net behind the post (08 GNET) is a wall too: he is slid to the side of it he came from)
  if (Math.abs(p.x - nx) < nr && Math.abs(p.y - MID) < GNET.half * GOAL_HALF + nr) p.x = nx + (ns * (p.x - nx) > 0 ? nr : -nr) * ns;
  if (p.cel && CELEB_MOVES[p.cel.id] && CELEB_MOVES[p.cel.id].pad) return;   // (the post hug: the one move that lets him onto the pad)
  const far = p.x > FIELD, cx = (far ? FIELD + ENDZONE : -ENDZONE) + (far ? 1 : -1) * (POST_PAD.back + POST_PAD.deep / 2) * YL, cy = MID + (POST_PAD.y + POST_PAD.wide / 2) * YD;
  const a = POST_PAD.deep / 2 * YL + POST_PAD.body * YD, b = (POST_PAD.wide / 2 + POST_PAD.body) * YD;   // (an oval around the pad: running into it turns him along it, so he slides round instead of stopping dead)
  let u = (p.x - cx) / a, w = (p.y - cy) / b; const l = Math.hypot(u, w);
  if (l >= 1) return;
  if (l < 1e-6) { u = far ? -1 : 1; w = 0; } else { u /= l; w /= l; }   // (dead centre: out the field side)
  p.x = cx + u * a; p.y = cy + w * b;
}
// an AI player's move target, kept in bounds during a live play (he tries not to step out; the ball carrier, catchers and the
// man you steer decide for themselves: toe taps, toe drags, getting out to stop the clock)
function oobAim(p, t) {
  if (!LIVE_STATES.has(state) || p === runner || p.hasBall || catchers().includes(p) || p === controlledPlayer() || (p === ud && udCtl(p))) return;
  const m = (p.team === 'def' && !kickoffPlay && (state === 'drop' || state === 'pocket' || state === 'flight') && redZone() ? REDZONE_D.edge : OOB_AIM.margin) * YD;
  t.y = Math.max(Y_MIN + m, Math.min(Y_MAX - m, t.y));
  if (OOB_AIM.rzEdge && m > OOB_AIM.margin * YD) t.x = Math.min(t.x, FIELD + ENDZONE - REDZONE_D.edge * YL);
}

// the one way facing changes while an action runs. The game's own facing (p.face, a.face) is written exactly as before, so no result moves; what
// ANIM_FIX decides is the DRAWN facing: a turn is drawn only when it is allowed (a tackle dive in its gather, target past ANIM_FIX.homeYd on the other side)
// = act.fOk; a refused one becomes a head turn (p.eyeX = the x he looks at). why = the reason, kept for the pose pop logger.
function faceSet(p, f, why, tx) {
  p.face = f;
  p.faceWhy = why;
  const a = p.act;
  if (!p.action || !a) { p.eyeX = null; return; }
  const gather = why === 'home' && (p.z || 0) < 1 && (!a.kin || (a.at || 0) < (a.kin.tw || 0)) && tx != null && Math.abs(tx - p.x) > ANIM_FIX.homeYd * YD;
  if (gather) { a.fOk = f; p.eyeX = null; }
  else p.eyeX = tx != null ? tx : null;
}
function setVelocity(p, px, py, dt) {
  p.vx = (p.x - px) / dt; p.vy = (p.y - py) / dt;
  if (state !== 'pre' && state !== 'done' && state !== 'sim' && !(kickoff && kickoff.forming) && !(rec && rec.replaying)) {   // (yards run this play, any direction: see runFade)
    if (p.ranPid !== runPid) { p.ranPid = runPid; p.ranYd = 0; }
    p.ranYd += Math.hypot(p.x - px, p.y - py) / YD;
  }
  p.moving = Math.hypot(p.vx, p.vy) > 3;
  // (a defender doesn't flip his hips to follow a carrier who is going backwards: he only turns round for a real run the other way)
  const cov = p.team === 'def' && (state === 'flight' || state === 'loose') && !!p.role && p.role !== 'DE' && p.role !== 'DT' && !(p === ud && SIDE.ctl.def !== 'cpu');   // (a cover man with the ball up: he turns only for a real run, either way, and not again within FACE_TURN.hold s)
  const turnV = p.team === 'def' && state === 'run' && runner && runner.team === 'off' && runner.vx < 0 && !(p === ud && SIDE.ctl.def !== 'cpu') ? 5 * YD : p.hasBall || cov || (p.team === 'def' && (p.passed || p.turned)) ? FACE_TURN.run * YD : 3;   // (the man with the ball, or a cover man with his hips open, stays facing his run: a near-zero drift along the field never flips him)
  // (a passer in his follow-through / post-release drift keeps facing where he threw (throwBall set it): drifting back a
  // (a back-seven man moving before the snap keeps facing the offense: a walk back out is a backpedal, not a turn round)
  const preHold = state === 'pre' && p.team === 'def' && p.role && p.role !== 'DE' && p.role !== 'DT' && !kickoff && !(p === ud && SIDE.ctl.def !== 'cpu');
  if (!(p.coast || p.action === 'throw' || preHold || (cov && clock - (p.faceT ?? -9) < FACE_TURN.hold))) {
    const lat = FACE_TURN.lat * Math.hypot(p.vx, p.vy), f0 = p.face;
    if (p.vx > Math.max(turnV, lat)) p.face = 1; else if (p.vx < -Math.max(cov ? turnV : 3, lat)) p.face = -1;
    if (cov && p.face !== f0) p.faceT = clock;
  }
  if (p.team === 'def' && p.role && p.role !== 'DE' && p.role !== 'DT') noteDefCut(p, dt);
}
// a DB / linebacker changing direction: chop his feet on a sharp turn, plant and go on a milder one
function noteDefCut(p, dt) {
  const sp = Math.hypot(p.vx, p.vy);
  if (sp < 2.5 * YD || p.action) return;
  const ux = p.vx / sp, uy = p.vy / sp;
  if (p.hsx == null) { p.hsx = ux; p.hsy = uy; return; }
  const ang = Math.acos(Math.max(-1, Math.min(1, ux * p.hsx + uy * p.hsy)));
  // (never for the defender you steer: every back-and-forth press set off the quick chatter steps, and he looked like he was
  //  rocking back and forth in place; your own cuts just turn)
  if (p === ud && SIDE.ctl.def !== 'cpu') { /* no cut animation */ }
  else if (ang > CUT_ANIM.chopAngle) noteBreak(p, 'chop', false, ang);
  else if (ang > CUT_ANIM.plantAngle) noteBreak(p, 'plant', false, ang);
  const k = Math.min(1, CUT_ANIM.defSmooth * dt);
  p.hsx += (ux - p.hsx) * k; p.hsy += (uy - p.hsy) * k;
  const l = Math.hypot(p.hsx, p.hsy) || 1; p.hsx /= l; p.hsy /= l;
}

// Top speed after stamina drain and broken-tackle wear.
// settings SPEED: the CPU's players / yours run faster or slower without touching ratings. PLAYER SPEED moves only by hand (CUSTOM); CPU SPEED also
// follows the presets and adaptive (0.9 at DOODLE .. 1.2 at PLAYBOOK LEGEND, its row in DIFF_SLIDERS)
const SPEED_SET = { lo: 0.8, hi: 1.5, step: 0.05 };
let spdK = { t: -1, cpu: 1, me: 1 };
function speedSetK(p) {
  if (!p || tut || (typeof ONL !== 'undefined' && ONL.on)) return 1;   // (online: both sides untouched so the two games agree)
  const now = performance.now();
  if (now - spdK.t > 250) spdK = { t: now, cpu: diffX('cpuSpd'), me: diffX('youSpd') };
  const pvp = twoP && !twoP.ai, mine = pvp || p.team === (SIDE.ctl.off === 'cpu' ? 'def' : 'off');
  return mine ? spdK.me : spdK.cpu;
}
const effTop = (p, base) => Math.min(spdCapTop(p), effTop0(p, base));   // (the speed cap sits on the final top speed, so no boost goes round it)
const effTop0 = (p, base) => base * (p.show ? showSpeedK(p) : 1) * speedSetK(p) * (p.spdMult || 1) * (xfAttrK(p, 'spd') ? 1 + XF_BOOST.spdPer * XF_BOOST.amt : 1) * abilSpdK(p) * (0.9 + 0.1 * p.stam) * (1 - p.slow) * (clock < (p.breakDipUntil || 0) ? 1 - BREAK_LOOK.dip : 1) * (1 - p.fatigue) * (1 - WEAR.speed * (p.wear || 0)) * (p.fresh > 0 ? 1 + WEAR.fresh.top : 1) * (isRunPlay && !tut && (p === rb || ols.includes(p)) ? 1 - runHeat() * RUN_STREAK.spd : 1);   // (run after run tires the back and the line; top speed = his SPEED attribute only: no morale / LIMITED / condition hit)
function tire(p, base, dt) {
  p.stam = Math.max(0, p.stam - STAMINA_DRAIN * dt * Math.min(1, Math.hypot(p.vx, p.vy) / base));
  if (!(p.falterUntil && clock < p.falterUntil)) p.slow = Math.max(0, p.slow - BREAK_RECOVER * dt);   // (no recovering while still stumbling: that was a speed boost mid-stumble)
  if (p.falterUntil && clock >= p.falterUntil) {   // the stumble is over: he gathers himself (STUMBLE.recover, drawn as a low driving lean) and accelerates back up
    p.falterUntil = 0; p.slow = 0;
    p.stumbleRec = clock; p.speed = (p.speed || 0) * STUMBLE.keep;
  }
}
// Stumbles: recover = s of the gather-and-go after one; keep = share of his speed he comes out of it with (then accelerates);
// fall = chance a stumble takes him down (once per stumble, / balance^balPow) when a defender is within touch yd to touch him down
const STUMBLE = { recover: 0.45, keep: 0.65, fall: 0.12, balPow: 2, touch: 2 };
function stumbleCheck(c) {
  if (!(clock < (c.falterUntil || 0)) || c.falterRoll === c.falterUntil || c.action || tut) return false;
  c.falterRoll = c.falterUntil;
  if (Math.random() >= STUMBLE.fall / Math.pow(balK(c), STUMBLE.balPow)) return false;
  const d = [...back7, ...dl].filter(o => !o.downMiss && o.action !== 'down' && dist(o, c) <= STUMBLE.touch * YD).sort((a, b) => dist(a, c) - dist(b, c))[0];
  if (!d) return false;   // (nobody to touch him down: he keeps his feet)
  popup(c, 'STUMBLED', '#ff6b6b');
  tackleCarrier(c, d, true);   // (goes down, touched by the nearest man)
  return true;
}
// A broken tackle the player didn't make a move for still looks like something: a tackler diving low at him
// gets hurdled; otherwise he shrugs it off with a quick side-step away from the man.
// the wings icon goes up on EVERY hurdle (any state, either team); only one that clears a man is the HURDLE callout (crowd, goals, highlights)
function hurdleWings(c, cleared) {
  if (cleared) { if (c.act) c.act.called = true; popup(c, 'HURDLE', '#7fe3ff', undefined, false, false, pcrSigWings(c) ? { k: 'wings' } : undefined); pcrSigNote('hurdle', c); }   // (a CAREER player's WINGS signature: the wings doodle on his own)
  else popup(c, 'MOVE TRIED', '#7fe3ff', undefined, true, true, { k: 'wings' });
}
function autoBreak(c, d) {
  if (c.action) return;
  const sp = Math.hypot(c.vx, c.vy), vx = sp > YD ? c.vx : c.face * 4 * YD, vy = sp > YD ? c.vy : 0;
  let mv = null;
  if (c.team === 'def' ? !udCtl(c) : cpuRun(c)) {   // (a computer carrier (a pick returner unless it is your defender): the look the computer's move table picks for this angle; a hurdle only over a low dive)
    const w = aiMoveWeights(c, d); let r = Math.random() * (w.spin + w.juke + w.truck + w.stiff + w.hurdle);
    mv = (r -= w.hurdle) < 0 ? (d.action === 'dive' && !d.hitStick ? 'hurdle' : null) : (r -= w.spin) < 0 ? 'spin' : null;   // (juke / truck / stiff arm: his shrug is the beaten man's own reaction, missReel)
  } else if (d.action === 'dive' && !d.hitStick && Math.random() < HURDLE.chance) mv = 'hurdle';   // (yours: only the hop over a diver, never a move you didn't press)
  if (mv === 'hurdle') {
    c.action = 'hurdle';
    c.act = { t: 0, dur: HURDLE.dur, vx, vy, h: HURDLE.h, style: hurdleStyle(false), wing: false };   // (wings once he is in the air)
    moveLookPick(c, 'hurdle', c.act);   // (looks only)
  } else if (mv === 'spin') {   // (spun off him: the spin's look, no spin credit for the next tackler)
    c.action = 'spin'; c.act = { t: 0, dur: 0.45 / balMove(c, 'moveTime'), vx: vx * 0.8, vy: vy * 0.8 };
    moveLookPick(c, 'spin', c.act);
  }
}
// A missed tackle that still gets a hand on an ankle: the runner drags him a step or two, slowed,
// and sometimes trips over him (see the 'clasp' action and the trip check in pursueMove).
function ankleGrab(c, d, moves) {
  if (c.action || Math.random() >= (moves ? ANKLE_GRAB.moves : ANKLE_GRAB.chance)) return;
  const dur = ANKLE_GRAB.hold * (0.7 + 0.6 * Math.random());
  // (he no longer gets dragged along the turf behind the runner, pointing at him: he stays where he fell and gets up to chase)
  d.tackling = false; d.resolved = true; d.hitStick = false;
  c.slow = Math.min(0.6, c.slow + ANKLE_GRAB.slow);
  c.falterUntil = clock + dur; c.falterK = 1;
}
function brokeTackle(c) {
  c.slow = Math.min(0.5, c.slow + BREAK_SLOW);
  c.fatigue = Math.min(0.25, c.fatigue + BREAK_FATIGUE);
  c.speed *= 1 - BREAK_SLOW;
}

function looseLanding() {
  const g = ballG(), t = (ball.vz + Math.sqrt(ball.vz * ball.vz + 2 * g * Math.max(0, ball.z))) / g;
  return { x: ball.x + ball.vx * t, y: ball.y + ball.vy * t, t };
}

// The defense reads the offense through a short memory of where everyone was.
function recordSnap() {
  const tracked = [...recs, ...rbL()];
  snaps.push({ t: clock, xs: tracked.map(r => r.x), ys: tracked.map(r => r.y) });
  while (snaps.length > 2 && snaps[1].t < clock - 2.5) snaps.shift();
}
function snapAt(t) { for (let k = snaps.length - 1; k >= 0; k--) if (snaps[k].t <= t) return snaps[k]; return snaps[0]; }
function perceive(i, lag, out) {   // (out = the caller's scratch object, filled in place; none = a new one)
  const a = snapAt(clock - lag), b = snapAt(clock - lag - 0.1);
  const span = Math.max(0.05, a.t - b.t), o = out || {};
  o.x = a.xs[i]; o.y = a.ys[i]; o.vx = (a.xs[i] - b.xs[i]) / span; o.vy = (a.ys[i] - b.ys[i]) / span;
  return o;
}

// how high he gets off the ground (x the leap the play asked for): heavier / less agile men jump lower, light and quick ones higher
const JUMP_BODY = { perWt: 0.05, perAgi: 0.45, min: 0.7, max: 1.2 };   // per weight step over his position's average (BODY.wtStep lb); per point of agility rating over 1
function jumpK(p) {
  const w = wz(p) || 0, agi = typeof rm === 'function' ? rm(p, 'agi', 0.3) : 1;
  return Math.max(JUMP_BODY.min, Math.min(JUMP_BODY.max, 1 - JUMP_BODY.perWt * w + JUMP_BODY.perAgi * ((agi || 1) - 1)));
}
// a dive's flight under AIR.g (set once, on its first frame): peak from how long the lunge wants to be off the turf
// (longer / faster dives fly higher), never landing after the dive itself ends; lying-down dives (clasp, off-the-feet landings) stay down
function diveAir(p, a) {
  if (a.airT != null) return;
  const z0 = a.z0 || 0;
  let h = 0;
  if (p.action === 'dive' && a.t < a.dur && !(a.air != null && a.air < 0.01)) {
    const want = (a.air || DIVE_AIR) * a.dur;
    h = Math.max(AIR.dive.min, Math.min(a.pylon ? PYLON.dive.h : AIR.dive.max, AIR.g * want * want / 8));
    h = Math.max(0, h - z0);   // (out of a leap he comes down from there, no second rise above the dive's peak)
    for (let i = 0; i < 12 && h > 0 && airTime(h, z0) > a.dur * 0.95; i++) h *= 0.85;
  }
  a.airH = h; a.airT = airTime(h, z0); a.at = 0;
}
function updateAction(p, dt) {
  const a = p.act;
  const k = a.dur ? Math.min(a.t / a.dur, 1) : 1;
  if (p.action === 'dive' || p.action === 'slide') {
    if (p.action === 'dive' && a.kin && a.look === undefined) a.look = diveLookPick(p, a);   // (which dive it looks like: see dive looks, 07-drawing)
    a.t = Math.min(a.t + dt, a.dur);
    // (the dive's own physics: launch speed held in the air, then the slide, diveE; an act without it (lying where he let go) eases like a plain slide)
    const k2 = a.t / a.dur, m0 = a.m0 ?? 2, e = a.kin ? diveE(a.kin, a.t) : (k2 ** 3 - 2 * k2 * k2 + k2) * m0 + (3 * k2 * k2 - 2 * k2 ** 3);
    const lieX = p.x, lieY = p.y;   // (where he lay last frame: a pin let go below keeps him here)
    p.x = a.fx + (a.tx - a.fx) * e;
    p.y = a.fy + (a.ty - a.fy) * e;
    if (p.tackling && !a.pin && runner && runner !== p && a.t < a.dur) {   // (a tackle dive can't fly through a blocker: it stops dead against his body, and that dive is over)
      const mx = p.x - lieX, my = p.y - lieY;
      if (bodyBetween(p, runner, lieX, lieY, p.x + mx, p.y + my) && dist(p, runner) > DIVE_BODY.r * YD) {   // (going on would put him into a man: he lands short of him)
        p.x = lieX; p.y = lieY; a.fx = a.tx = p.x; a.fy = a.ty = p.y; p.resolved = true; p.downMiss = true;
        p.recoverUntil = Math.max(p.recoverUntil || 0, clock + MISSED_DOWN);
      }
    }
    if (a.lowHit && !a.lowHit.done && k2 >= (a.lowHit.kind === 'cut' ? CUT_LOOK.contact : 0.6)) lowContact(p, a.lowHit);   // (cut block / momentum pancake: the hit lands now)
    if (a.pin && (a.pinT || 0) > 1 && !lyingDown(a.pin.target)) {   // (the runner is off the turf: the tackler lets go where he rode him down, never dragged along behind him)
      const tg = a.pin.target; a.pin = null;
      p.x = lieX; p.y = lieY;   // (the line above had already put him back on the dive's own end spot: the get-up teleport)
      a.fx = a.tx = p.x; a.fy = a.ty = p.y;
      if (a.pt == null) { a.pt = 9; a.post = 'skid'; }   // (no landing skid / roll starting now, long after he landed)
      riseWith(p, tg);
    }
    if (a.pin) { a.pinT = (a.pinT || 0) + dt * 5; const g = Math.min(1, a.pinT); a.angle += wrapAngle(a.pin.angle - a.angle) * Math.min(1, dt * 12); p.x += (a.pin.target.x + a.pin.ox - p.x) * g; p.y += (a.pin.target.y + a.pin.oy - p.y) * g; }   // (a diving tackler rides the runner down, still laid out, helmet swung round to point at the runner and held there)
    // airborne under the same gravity as a jump (diveAir), then he lands on his chest and slides out the rest (no dead stop at the end)
    diveAir(p, a); a.at += dt;   // (real time: a fast-finishing tip dive doesn't fall faster)
    p.z = p.action === 'dive' ? airZ(a.at, a.airH, a.z0 || 0) : 0;   // (z0: dove out of a leap, so he comes down from where he was)
    // a receiver laying out for a pass keeps his eyes on the ball
    if (p.action === 'dive' && p.team === 'off' && (state === 'flight' || state === 'loose')) faceSet(p, Math.sign(ball.x - p.x) || p.face, 'eyesBall', ball.x);
    if (p.action === 'dive' && !a.pin && a.at >= a.airT) postDive(p, a, dt);   // landed: chest skid / roll over / on his back (see break-tackle & catch animations)
  } else if (p.action === 'jump') {
    if (a.H == null) { a.H = a.h * jumpK(p) * (p.team === 'def' ? DEF_JUMP_K : 1); a.dur = airTime(a.H); }   // (how long he's up = how high he goes, under AIR.g)
    a.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (state === 'flight') leapGap(p);
    if (p.team === 'def' && state === 'flight' && ball.inAir && (p.userJump || p.eyes === 'ball')) pickLookTick(p, a);
    // a receiver going up for it turns back to face the QB
    if (p.team === 'off' && state === 'flight') faceSet(p, Math.sign(qb.x - p.x) || p.face, 'eyesQb', qb.x);
    p.z = airZ(a.t, a.H);
    if (a.t >= a.dur) {
      p.action = null; p.z = 0; jumpLand(p);
      if (p.toeQ != null) { const tap = p.toeQ; p.toeQ = null; if (!p.action) toeDown(p, tap); }
      if (!p.action && p.hasBall) p.mvFx = { k: mlLandPick(p), t: clock, o: 0 };   // (looks only: how a catch on his feet lands, see move looks)
      if (!p.hasBall && !p.action) { p.reach = false; p.overShoulder = false; p.noReachUntil = clock + HANDS_DOWN; }   // (came down without it: hands down, no catch pose until the ball is really in reach again)
    }
  } else if (p.action === 'hurdle') {
    // leaping out of a diving tackle: carries straight on over him, knees up
    if (a.H == null) { a.H = a.h; a.dur = airTime(a.h); }   // (same gravity as a jump)
    a.t += dt;
    p.x += a.vx * dt; p.y += a.vy * dt;
    p.z = airZ(a.t, a.H);
    if (a.wing != null && p.z > 0) { const w = a.wing; a.wing = null; hurdleWings(p, w); }   // (the wings only once he has left the ground; a hurdle cut off before that shows none)
    // a hurdle with no space: the man in front gets a hand on him in the air - he comes down hard, ball loose
    if (a.user && !a.space && !a.hit && a.mid && state === 'run' && runner === p && Math.hypot(a.mid.x - p.x, a.mid.y - p.y) <= CONTACT * 1.4) {
      a.hit = true;
      p.hurdleAir = true;
      const mid = a.mid, r = tackleCarrier(p, mid);
      if (mid.action === 'wrap' && mid.act) mid.act.rise = 0;   // (looks only: he stands up into him, riseUp)
      return r;
    }
    if (a.t >= a.dur) {
      p.action = null; p.z = 0;
      const L = MV_LOOKS[a.look];   // (looks only: the landing's tail; a hurdle that wasn't clean lands stumbling)
      if (L) p.mvFx = a.look === 'hurdleClip' ? { k: 'hurdleClipLand', t: clock, o: 0 } : L.tail ? { k: a.look, t: clock, o: L.secs } : null;
    }
  } else if (p.action === 'hurdled') {
    // the man being hurdled: ducks / reaches up / turns to watch him go over (looks only, see HURDLED)
    a.t += dt;
    p.vx = p.vy = 0;
    if (a.t >= a.dur) p.action = null;
  } else if (p.action === 'swat') {
    a.t += dt;
    p.z = airZ(a.t, airFit(8 * S, a.dur));
    if (a.t >= a.dur) { p.action = null; p.z = 0; }
  } else if (p.action === 'toetap' && a.fine) {
    // the full toe tap (act.fine; looks, TOE_FINE): a short hang with the toes reaching for the turf, one foot down then the other just inside the
    // line, and his own momentum carries him on out of bounds in a couple of easing steps (never a dead stop on the paint)
    const F = TOE_FINE, u0 = a.t / a.dur; a.t += dt; const u = Math.min(1, a.t / a.dur);
    if (a.vx0 == null) { a.vx0 = Math.max(-F.vMax * YD, Math.min(F.vMax * YD, p.vx || 0)); a.vy0 = Math.abs(p.vy || 0); }
    if (a.z0 == null) a.z0 = p.z || 0;   // (caught at the top of a leap: he comes down from there onto his toes; caught on his feet: the short hop)
    const q0 = u / F.tap1;
    p.z = u < F.tap1 ? (a.z0 > 3 * S ? a.z0 * (1 - q0 * q0) : F.hop * S * Math.sin(Math.PI * q0)) : u > F.off ? F.step * S * Math.abs(Math.sin(Math.PI * 2 * (u - F.off) / (1 - F.off))) * (1 - u) / (1 - F.off) : 0;
    p.x += a.vx0 * F.carry * dt * (1 - u) * (1 - u);
    if (u < F.tap2) { const room = toSideline(p) - OOB_FOOT - 2; if (room > 0) p.y += (a.out || 0) * Math.min(room, a.vy0 * 0.5 * dt * (1 - u / F.tap2)); }   // (drifting to the line, feet still in)
    else if (a.out) p.y += a.out * F.out * YD * dt * smooth01((u - F.tap2) / 0.15) * (1 - 0.75 * smooth01((u - 0.7) / 0.3));
    for (const tp of [F.tap1, F.tap2]) if (u0 < tp && u >= tp) { try { wetSfx(SND_USE.wetTap, 'tap'); } catch (e) {} }
    if (a.t >= a.dur) {   // both feet were in: his momentum takes him over, down out of bounds
      const o = a.out || 0, fx = a.flat ? p.face : Math.sign(a.vx0) || p.face;   // (laid out: he goes down the way he is already tipped)
      p.z = 0; p.face = fx; p.action = 'down';
      p.act = { t: a.flat ? F.fall.time * F.flat.fallAt : 0, fall: true, back: false, side: 0, fallTime: F.fall.time, twist: 0, out: true, vx: a.vx0 * F.carry * 0.5, vy: o * F.fall.out * YD, slide: F.fall.slide, angle: Math.atan2(o, fx) };
      try { wetSfx(SND_USE.wetTap * 2, 'tap'); } catch (e) {}
    }
  } else if (p.action === 'toetap' || p.action === 'toedrag') {
    toeStep(p, a, dt);
  } else if (p.action === 'juke' || p.action === 'spin') {
    a.t += dt;
    if (a.jab) {   // the fake step, eased through zero, then the cut; the cut's start is the juke the tackle roll judges
      const s = smooth01((a.t - a.fk + JAB.ease) / (2 * JAB.ease)); a.vy = a.vy1 * (1 - s) + a.vy2 * s;
      if (!a.cut && a.t >= a.fk) { a.cut = true; p.jukeT = clock; p.jabT = clock; }
    }
    p.x += a.vx * dt; p.y += a.vy * dt;
    // (looks only, see move looks: a stumble the game started mid-spin is shown from then on; the look's tail carries on after the move)
    if (p.action === 'spin' && a.stum == null && a.look && clock < (p.falterUntil || 0)) a.stum = a.t;
    if (a.t >= a.dur) {
      p.action = null;
      const L = MV_LOOKS[a.look];
      if (L) p.mvFx = a.stum != null ? { k: 'spinStumble', t: clock, o: a.t - a.stum, side: a.side } : L.tail ? { k: a.look, t: clock, o: L.secs, side: a.side } : null;
    }
  } else if (p.action === 'down' && a.fall) {
    // going to the turf: momentum carries him a little; a big hit launches him first
    if (a.reachOut === undefined) a.reachOut = mlReachOut(p);   // (looks only: the ball reached out for the line, see move looks)
    a.t += dt;
    // (a wrap-up slides the pair along their combined momentum for a while longer: look only, the spot's already marked)
    const f = Math.min(1, a.t / (a.slide || 0.4));
    // (the slide is capped, so a fast hit never skids the pair yards past the spot; launches / sideline knock-outs keep theirs)
    let sx = a.vx * dt * (1 - f), sy = a.vy * dt * (1 - f);
    if (!a.launch && !a.gator && !a.out) {
      const room = Math.max(0, TACKLE_FALL.maxSlide * YD - (a.slid || 0)), sl = Math.hypot(sx, sy);
      if (sl > room) { const k = sl ? room / sl : 0; sx *= k; sy *= k; }
      a.slid = (a.slid || 0) + Math.hypot(sx, sy);
    }
    p.x += sx; p.y += sy;
    if (a.maxX != null) p.x = Math.min(p.x, a.maxX);
    p.z = a.launch ? airZ(a.t, (a.launchH || 12) * S) : 0;   // (a big hit's launch: same gravity as any leap)
  } else if (p.action === 'throw' && a.D) {
    deliverTick(p, a, dt);
  } else if (p.action === 'getup' || p.action === 'throw') {
    if (!a.hold) a.t += dt; else if (p.action === 'getup') a.t = Math.max(0, a.t - dt * GETUP_SINK);   // (hold: touched down while getting up, he sinks back onto the turf instead of freezing mid-rise)
    if (a.t >= a.dur) { if (p.action === 'getup') { p.vx = p.vy = p.svx = p.svy = 0; p.moving = false; } p.action = null; }   // (up off the turf: the old slide's momentum is gone, he stands still instead of drifting around)
  } else if (p.action === 'kneel') {
    a.t += dt;                       // dropping to a knee (the pose eases in over KNEEL_TIME)
  } else if (p.action === 'reel') {
    updateReel(p, a, dt);            // beaten by a move: his reaction to it (see break-tackle animations)
  } else if (p.action === 'sit') {
    a.t += dt;                       // ankles broken / jammed / shoved down: down on his backside for a moment
    if (a.vx || a.vy) { const f = Math.min(1, a.t / (a.slideT || 0.35)); p.x += a.vx * dt * (1 - f); p.y += a.vy * dt * (1 - f); }   // (a drive pancake: shoved back onto his seat)
    if (a.t >= a.dur) { p.vx = p.vy = p.svx = p.svy = 0; p.moving = false; getUp(p); }   // (then the real get-up from the seat he sat on, before he can play again: no leftover momentum)
  } else if (p.action === 'wrap') {
    a.t += dt;                       // riding the ball carrier down
    // (from where he made contact he slides onto his grip spot over a few frames, never a one-frame jump)
    const k = Math.min(1, dt * 14);
    if (a.rx == null) { a.rx = a.ox; a.ry = a.oy; }
    a.rx += (a.ox - a.rx) * k; a.ry += (a.oy - a.ry) * k;
    if (a.lx == null || a.t <= (a.fallTime || 0.4) || lyingDown(a.target)) { p.x = a.target.x + a.rx; p.y = a.target.y + a.ry; a.lx = p.x; a.ly = p.y; } else { p.x = a.lx; p.y = a.ly; }   // (the runner rising and walking off no longer drags / teleports the man still on the turf: he stays where he lay)
    p.z = 0;
    // (the runner has stood up: the tackler lets go and rises where he lies, never dragged along with the runner or snapped to a new spot)
    if (a.t > (a.fallTime || 0.4) + 0.25) riseWith(p, a.target, true);
  } else if (p.action === 'clasp') {
    // missed, but hanging onto an ankle: dragged along behind him until he shakes loose (or trips)
    a.t += dt;
    const c = a.target, dx = c.x - p.x, dy = c.y - p.y, dl = Math.hypot(dx, dy) || 1;
    a.angle = Math.atan2(dy, dx);
    p.x = c.x - dx / dl * ANKLE_GRAB.len; p.y = c.y - dy / dl * ANKLE_GRAB.len; p.z = 0;
    if (a.t >= a.dur || c.action === 'down' || !c.hasBall) {
      p.action = 'dive';   // let go: lying where he ended up
      p.act = { t: 1, dur: 1, fx: p.x, fy: p.y, tx: p.x, ty: p.y, angle: a.angle };
    }
  }
  p.moving = false;
  clampField(p);
}

// The defensive line when the ball's let go: he stops his rush dead for a beat (freeze), then heads for the ball
// at speed x his rush speed (the rest of the line has done its job: nobody keeps rushing a QB who's thrown it)
const DL_BALL = { freeze: 0, speed: 0.7, stop: 1 * YD };
function lineToBall(d, dt) {
  if (d.action) return idle(d, dt);
  const frozen = clock < (d.freezeUntil || 0);
  d.engaged = d.reach = false;
  if (frozen || dist(d, ball) <= DL_BALL.stop) { d.moving = false; return; }
  const px = d.x, py = d.y;
  moveToward(d, ball.x, ball.y, (d.rush || d.top || 6 * YD) * DL_BALL.speed * dt);
  clampField(d); setVelocity(d, px, py, dt);
  d.face = Math.sign(ball.x - d.x) || d.face;
}
const POCKET_MOVE = { accelMin: 1.1, topMin: 0.72 };   // slow QBs moving behind the line: floor on the pocket's direction-change rate (x) and on his top speed (x QB_RUN)
const QB_COAST = { min: 1.5, time: 0.9 };   // a QB who throws on the move drifts on: only above min yd/s, slowing to a stop over time s
function idleQB(p, dt) {
  idle(p, dt);
  const c = p.coast;
  if (!c) return;
  if (p.action && p.action !== 'throw') { p.coast = null; return; }
  c.t += dt;
  const k = Math.max(0, 1 - c.t / QB_COAST.time);
  if (k <= 0) { p.coast = null; return; }
  const px = p.x, py = p.y;
  p.x += c.vx * k * k * dt; p.y += c.vy * k * k * dt;
  clampField(p); setVelocity(p, px, py, dt);
}
// the QB, line and blocking TE with the ball in the air: a lineman keeps riding his man (squared up, between him and the ball), the rest
// jog toward the ball (the same moves as once it's caught, instead of standing frozen mid-pose)
function afterThrow(b, dt, speed) {
  const px = b.x, py = b.y, d = b.assign && !b.assign.action && !b.assign.hasBall && dl.includes(b.assign) ? b.assign : null;
  b.engaged = b.reach = false;
  if (d && dist(b, d) < BLOCK_RANGE * 2.2) {
    const dx = ball.tx - d.x, dy = ball.ty - d.y, dd = Math.hypot(dx, dy) || 1;
    moveToward(b, d.x + dx / dd * BLOCK_RANGE * 0.9, d.y + dy / dd * BLOCK_RANGE * 0.9, speed * 0.7 * dt);
    b.face = d.x >= b.x ? 1 : -1;
    b.engaged = true;
  } else {
    const dx = ball.tx - b.x, dy = ball.ty - b.y, dd = Math.hypot(dx, dy) || 1;
    if (dd > 2 * YD) { moveToward(b, ball.tx, ball.ty, speed * 0.55 * dt); b.face = dx >= 0 ? 1 : -1; }
  }
  clampField(b); setVelocity(b, px, py, dt);
}
// a man down from his own dive (a blocker's momentum pancake or cut block, a lineman's dive) gets up once the dive is done and his recoverUntil has
// passed: the rule the rusher loop and returnBlock always had, for every path that steps a blocker's action (idle, updateBlocker, updateLine). T-BLOCK-UP
function diveUp(p) { if (p.action === 'dive' && p.act.t >= p.act.dur && !p.act.pin && !p.hasBall && clock >= (p.recoverUntil || 0)) getUp(p); }
function idle(p, dt) {
  if (p.action) { updateAction(p, dt); diveUp(p); }
  else if (!(state === 'pre' && p === ud && SIDE.ctl.def !== 'cpu')) p.moving = false;   // (the defender you shuffle pre-snap keeps his arms and legs going)
  p.reach = p.engaged = false;
}

