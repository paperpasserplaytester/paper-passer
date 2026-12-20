// --- replays: every frame of the play is recorded, then played back (looping) once it's over ---
// The live tape is DELTA-packed (captureFrame / tapeFill): every TAPE.key-th frame keeps each player's full copy (a key); the frames between keep, per player, an object
// whose prototype is his key copy and whose own properties are only what differs from it. Reading a property (f.players[i].x) works as before; anything that
// COPIES a taped player (Object.assign, a spread, JSON) must go through tapeApply / tapeFlat, since those only see own properties. Kept clips (keepHighlight,
// hsTape: highlights, reels, exports) are flattened to plain full copies, so their format is unchanged.
const TAPE = { on: true, key: 30, eps: 1e-9 };   // key = frames between full copies; eps = numbers this close count as unchanged (clock arithmetic noise)
function tapeSame(a, b) {   // equal values; objects one level deep (a move's copy: its own nested objects are shared references)
  if (a === b) return true;
  if (typeof a === 'number') return typeof b === 'number' && Math.abs(a - b) < TAPE.eps;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  let n = 0;
  for (const k in a) { n++; const x = a[k], y = b[k]; if (x !== y && !(typeof x === 'number' && typeof y === 'number' && Math.abs(x - y) < TAPE.eps)) return false; if (y === undefined && !(k in b)) return false; }
  for (const k in b) n--;
  return n === 0;
}
const tapeFlat = q => { const b = Object.getPrototypeOf(q); return b && b !== Object.prototype ? Object.assign({}, b, q) : q; };   // a taped player as one plain object
function tapeApply(p, q) { const b = Object.getPrototypeOf(q); if (b && b !== Object.prototype) Object.assign(p, b); Object.assign(p, q); }   // (onto the live player)
// a showboat (p.show, 05) on the tape: its look clocks (k0 / pvK = when the look / the one before it began, ptA / stA = a finish's moments) moved onto the tape clock
const showTape = s => { if (!s) return null; const sh = v => v != null ? rec.t - (clock - v) : null;
  return { id: s.id, fin: s.fin, pv: s.pv, k0: sh(s.k0 ?? s.t0), pvK: sh(s.pvK), pt: s.pt != null ? 1 : null, st: s.st != null ? 1 : null, ptA: sh(s.ptA ?? s.pt), stA: sh(s.stA ?? s.st), rp: 1 }; };
// one taped player written into o (a key frame's fresh copy, or the reused scratch a delta frame is diffed from). Same props, same
// order and the same calls as the old object literal. K = his key copy (null on a key frame): a nested copy equal to the key's is the key's own object
// (tapeSame would have dropped it from the delta anyway), so a still man makes no garbage.
function tapeKT(src, Kv, kk) { const t = rec.t - (clock - src.t); if (Kv && Kv[kk] === src[kk] && Math.abs(Kv.t - t) < TAPE.eps) return Kv; const o = {}; o[kk] = src[kk]; o.t = t; return o; }   // ({ kind / k, t } on the tape clock)
function tapeShift(src, Kv, tk) {   // ({ ...src, [tk]: on the tape clock }, or Kv when it is already that)
  const t = rec.t - (clock - src[tk]);
  if (Kv && Math.abs(Kv[tk] - t) < TAPE.eps) { let n = 0, ok = true; for (const k in src) { n++; if (k === tk) continue; const x = src[k], y = Kv[k]; if (x !== y && !(typeof x === 'number' && typeof y === 'number' && Math.abs(x - y) < TAPE.eps)) { ok = false; break; } if (y === undefined && !(k in Kv)) { ok = false; break; } }
    if (ok) { for (const k in Kv) n--; if (n === 0) return Kv; } }
  const o = { ...src }; o[tk] = t; return o;
}
function tapeMate(p) { const o = bl2Mate(p); if (!o) return -1; const A = allPlayers(); for (let i = 0; i < A.length; i++) if (A[i] === o) return i; return -1; }   // (his block mate as an index into the cast)
function tapeFill(o, p, K) {
  o.stB = p.stB; o.stKey = p.stKey; o.gPad = p.gPad; o.gPi = p.gPi; o.gSp = p.gSp; o.gTo = p.gTo; o.gBk = p.gBk; o.gSh = p.gSh; o.gTn = p.gTn; o.gFx = p.gFx; o.gDr = p.gDr; o.gOw = p.gOw; o.gQc = p.gQc; o.gQh = p.gQh; o.gQp = p.gQp; o.gQf = p.gQf; o.falterK = p.falterK; o.xfg = xfGlowLive(p); o.x = p.x; o.y = p.y; o.z = p.z;
  o.face = p.face; o.vx = p.vx; o.vy = p.vy; o.action = p.action; o.act = p.act ? (K && tapeSame(p.act, K.act) ? K.act : { ...p.act }) : null; o.isUd = p === ud && aiOff();
  o.moving = p.moving; o.run = p.run; o.stride = p.stride; o.reach = p.reach; o.engaged = p.engaged; o.churn = !!p.stiffBy;
  o.hasBall = p.hasBall; o.catchMode = p.catchMode; o.hand = p.hand; o.lefty = p.lefty; o.ballSide = p.ballSide; o.stiffSide = p.stiffSide;
  o.stiff = !!p.stiff; o.truck = p.truck; o.overShoulder = p.overShoulder; o.cradle = p.cradle; o.snapK = p.snapK; o.snapIn = p.snapIn;
  o.snapArm = p.snapArm; o.exK = p.exK; o.exE = p.exE; o.paK = p.paK; o.penK = p.penK; o.penV = p.penV;
  o.penS = p.penS; o.penL = p.penL; o.penD = p.penD; o.penDx = p.penDx; o.penDy = p.penDy; o.pk = p.pk;
  o.exSet = p.exSet; o.pitchK = p.pitchK; o.twoArm = p.twoArm; o.fakeArms = p.fakeArms; o.exLean = p.exLean;
  o.ready = p.ready; o.guard = p.guard; o.swimLeft = p.swimLeft || 0; o.catchStyle = p.catchStyle; o.catchSide = p.catchSide; o.tipArms = p.tipArms;
  o.tipK = p.tipK; o.watch = watchingBall(p); o.handAim = p.action === 'jump' || p.action === 'toetap' || (!p.action && p.tipArms) ? jumpAim(p) : null; o.yawRec = p.yaw || 0; o.headRec = p.headW === undefined ? null : p.headW; o.kickSwing = p.kickSwing; o.kickK = p.kickK;
  o.kickWind = p.kickWind; o.fightOn = p.fightOn || null; o.hitStick = p.hitStick; o.spinFx = p.spinFx; o.bullFx = p.bullFx; o.jumpCaught = p.jumpCaught;
  o.diveCaught = p.diveCaught; o.ctT = p.ctT != null ? rec.t - (clock - p.ctT) : null; o.ctPid = p.ctPid; o.cgT = p.cgT != null ? rec.t - (clock - p.cgT) : null; o.ctG = p.ctG || 0; o.catchFrom = p.catchFrom ? tapeShift(p.catchFrom, K && K.catchFrom, 't') : null;   /* (where the glide started: a replay's ball flies into his hands too, heldGlide) */ o.holding = p.holding; o.tackling = p.tackling; o.hipOn = p.hipOn; o.reachGoal = p.reachGoal; o.fairSig = p.fairSig;
  o.mom = p.mom; o.eyeX = p.eyeX; o.breakFx = p.breakFx ? tapeShift(p.breakFx, K && K.breakFx, 't') : null; o.relFx = p.relFx ? tapeShift(p.relFx, K && K.relFx, 't') : null; o.headTop = p.headTop ? tapeShift(p.headTop, K && K.headTop, 't') : null; o.catchFx = p.catchFx ? tapeShift(p.catchFx, K && K.catchFx, 't') : null;
  o.mvFx = p.mvFx ? tapeShift(p.mvFx, K && K.mvFx, 't') : null; o.mlTight = p.mlTight; o.saLook = p.saLook || null; o.saT1 = p.saT1 != null ? rec.t - (clock - p.saT1) : null; o.saHeld = p.saHeld || null; o.saTx = p.saTx;
  o.saTy = p.saTy; o.saTz = p.saTz; o.saLoss = p.saLoss ? tapeKT(p.saLoss, K && K.saLoss, 'k') : null; o.lid = p.lid ? tapeShift(p.lid, K && K.lid, 't') : null; o.cel = p.cel ? tapeShift(p.cel, K && K.cel, 't0') : null; o.show = showTape(p.show);
  o.rlk = p.rlk; o.rlt = p.rlt; o.rld = p.rld; o.runWin = p.runWin; o.gs = p.gs; o.pulling = p.pulling; o.stam = p.stam; o.bl2i = p.engaged ? tapeMate(p) : -1;
  o.oneArm = !!p.oneArm; o.oneHanded = !!p.oneHanded; o.hang = p.hang || 0; o.crease = p.crease ? tapeShift(p.crease, K && K.crease, 't') : null; o.ripFrom = p.ripFrom ? tapeShift(p.ripFrom, K && K.ripFrom, 't') : null;   // (looks drawPlayer reads that change in a play)   // (the rush / block looks and what they read are on the tape: a replay showed none)
  o.lkB = p.lkB || 0; o.refToss = p.refToss || 0; o.refTossK = p.refTossK || 0; o.armsUp = !!p.armsUp;
  // (the catch decision, the catch process, toe taps, the exchange and the hand fight: decided in the step, drawn from these; times on the tape's clock)
  o.catchLook = p.catchLook || null; o.catchLookFrom = p.catchLookFrom || null; o.catchLookT = p.catchLookT != null ? rec.t - (clock - p.catchLookT) : null; o.catchBand = p.catchBand || null;
  o.catchPin = p.catchPin ? tapeShift(p.catchPin, K && K.catchPin, 't') : null; o.dbCommit = p.dbCommit || null; o.toeEnd = p.toeEnd || null; o.toeEndT = p.toeEndT != null ? rec.t - (clock - p.toeEndT) : null;
  o.exAim = p.exAim ?? null; o.exBack = p.exBack || 0; o.exHandZ = p.exHandZ ?? null; o.jamHands = p.jamHands || null; o.jamMove = p.jamMove || null; o.jamMoveT = p.jamMoveT != null ? rec.t - (clock - p.jamMoveT) : null;
  o.showLast = p.showLast || null; o.showEnd = p.showEnd != null ? rec.t - (clock - p.showEnd) : null; o.falterUntil = rec.t + ((p.falterUntil || 0) - clock); o.falterT0 = p.falterT0 != null ? rec.t + (p.falterT0 - clock) : null; o.stumL = p.stumL; o.stumX = p.stumX; o.stumN = p.stumN; o.pullT = p.pullT != null ? rec.t - (clock - p.pullT) : null; o.stumbleRec = p.stumbleRec != null ? rec.t - (clock - p.stumbleRec) : null;
  return o;
}
const TAPE_S = [];   // (captureFrame's scratch copies, one per slot: only ever diffed, never taped)
// a delta frame no longer holds a delta object per player (~22 objects a frame, ~10,000 a play, all kept until the next tape:
// old-generation garbage). It holds the key list it diffs against (TAPE_K), the numbers that change nearly every frame for every player in ONE Float64Array
// (TAPE_N, TAPE_LANE x players: NaN = not a number this frame), and every other change in ONE flat array [player, key, value, ...] (TAPE_X, null = none).
// f.players is a lazy getter (TAPE_FP) that builds the exact old delta objects (his key copy as prototype, own properties only where tapeSame says they
// differ, in tapeFill's order) the first time something reads them (a replay, a kept clip, the Post's photo), then keeps them on the frame. Code that only
// needs the count uses tapeN(f); a copy that keeps its own players uses tapePlayers(f) (builds them without keeping them on the tape). T-TAPE-SAME.
const TAPE_LANE = ['x', 'y', 'vx', 'vy', 'run', 'stride', 'gs', 'rlt', 'swimLeft', 'falterUntil'], TAPE_LIX = {};
TAPE_LANE.forEach((k, j) => { TAPE_LIX[k] = j; });
let TAPE_KEYS = null;   // (tapeFill's property order, from its first fill: own properties are made in this order, as the old for-in over the scratch did)
const TAPE_K = Symbol('tapeKeys'), TAPE_N = Symbol('tapeNums'), TAPE_X = Symbol('tapeExtra');
function tapePlayers(f) {   // a frame's players (built for a delta frame, never kept on it)
  const own = Object.getOwnPropertyDescriptor(f, 'players'); if (own) return own.value;
  const K = f[TAPE_K]; if (!K) return f.players;
  const nm = f[TAPE_N], ex = f[TAPE_X], n = K.length, L = TAPE_LANE.length, keys = TAPE_KEYS || Object.keys(K[0] || {}), list = new Array(n);
  let E = null;
  if (ex) { E = new Array(n); for (let q = 0; q < ex.length; q += 3) (E[ex[q]] || (E[ex[q]] = new Map())).set(ex[q + 1], ex[q + 2]); }
  for (let i = 0; i < n; i++) {
    const Ki = K[i], d = Object.create(Ki), Ei = E && E[i];
    for (let m = 0; m < keys.length; m++) {
      const k = keys[m], j = TAPE_LIX[k];
      if (j !== undefined) { let v = nm[i * L + j]; if (v !== v) { if (Ei && Ei.has(k)) v = Ei.get(k); else continue; } if (!tapeSame(v, Ki[k])) d[k] = v; }
      else if (Ei && Ei.has(k)) d[k] = Ei.get(k);
    }
    list[i] = d;
  }
  return list;
}
const tapeN = f => f[TAPE_K] && !Object.getOwnPropertyDescriptor(f, 'players') ? f[TAPE_K].length : f.players.length;   // (a frame's player count, built or not)
const TAPE_FP = Object.create(Object.prototype, {
  players: { configurable: true, enumerable: false,
    get() { const v = tapePlayers(this); Object.defineProperty(this, 'players', { value: v, writable: true, enumerable: true, configurable: true }); return v; },
    set(v) { Object.defineProperty(this, 'players', { value: v, writable: true, enumerable: true, configurable: true }); } } });
// a frame's scoreboard / popups / pylons records are the previous frame's own objects while nothing in them changed (a play taped 8
// pylon objects a frame, ~3,700 a play, kept until the next tape: old-generation garbage), and an empty popups / impacts list is one shared frozen array.
// Taped records are read-only (applyFrame, sbNow, the highlight copies read them; hlYard scales only ball / impacts / cam, never these). T = rec.tk.
const TAPE_NONE = Object.freeze([]);
function tapeSb(T) {
  const L = T && T.sb;
  if (L && L.blue === game.blue && L.red === game.red && L.secs === game.secs && L.quarter === game.quarter) return L;
  const o = { blue: game.blue, red: game.red, secs: game.secs, quarter: game.quarter }; if (T) T.sb = o; return o;
}
function tapePops(T, ps) {
  if (!popups.length) return TAPE_NONE;
  const L = T && T.pop;
  if (L && L.length === popups.length) { let same = true; for (let i = 0; i < popups.length && same; i++) { const q = popups[i], o = L[i]; same = o.i === ps.indexOf(q.p) && o.text === q.text && o.color === q.color && o.t === q.t && o.ico === q.ico; } if (same) return L; }
  const o = popups.map(q => ({ i: ps.indexOf(q.p), text: q.text, color: q.color, t: q.t, ico: q.ico })); if (T) T.pop = o; return o;
}
function tapePylons(T) {
  const L = T && T.pyl;
  if (L && L.length === pylons.length) { let same = true; for (let i = 0; i < pylons.length && same; i++) { const p = pylons[i], o = L[i]; same = o.a === p.a && o.down === p.down && o.dir === p.dir && o.sideways === p.sideways && o.ox === p.ox && o.oy === p.oy; } if (same) return L; }
  const o = pylons.map(p => ({ a: p.a, down: p.down, dir: p.dir, sideways: p.sideways, ox: p.ox, oy: p.oy })); if (T) T.pyl = o; return o;
}
function tapeLooks(ps) {   // (the frame's looks: one Int32Array of record offsets; a man last painted on another tape has his record copied into this one)
  const S = rec.lkS || (rec.lkS = lookStore()), n = ps.length, o = new Int32Array(n), t = animNow();
  for (let i = 0; i < n; i++) { const p = ps[i], r = lookOf(p); r.i = i; if (r.st && t - r.at < 100) o[i] = r.st === S ? r.o : lookCopy(p, S); }
  return o;
}
function captureFrame() {
  const ps = allPlayers(), n = ps.length, T = TAPE.on && rec ? (rec.tk || (rec.tk = { ps: null, key: null, n: 0, sb: null, pop: null, pyl: null })) : null;
  const keys = T && !(T.ps !== ps || !T.key || T.key.length !== n || ++T.n >= TAPE.key) ? T.key : null;   // (null = this frame is a key: a new line-up, or time for one)
  let list = null, nm = null, ex = null;
  if (!keys) { list = new Array(n); for (let i = 0; i < n; i++) list[i] = tapeFill({}, ps[i], null); if (T) { T.ps = ps; T.key = list; T.n = 0; } }
  else {   // (a delta frame = the lane's numbers in one Float64Array + the rare other changes in one flat array: see TAPE_LANE)
    const L = TAPE_LANE.length, IX = TAPE_LIX; nm = new Float64Array(n * L);
    for (let i = 0; i < n; i++) {
      const K = keys[i], c = tapeFill(TAPE_S[i] || (TAPE_S[i] = {}), ps[i], K);
      if (!TAPE_KEYS) TAPE_KEYS = Object.keys(c);
      for (let j = 0; j < L; j++) { const k = TAPE_LANE[j], v = c[k]; if (typeof v === 'number' && v === v) nm[i * L + j] = v; else { nm[i * L + j] = NaN; if (!tapeSame(v, K[k])) (ex || (ex = [])).push(i, k, v); } }
      for (const k in c) { if (IX[k] !== undefined) continue; const v = c[k]; if (!tapeSame(v, K[k])) (ex || (ex = [])).push(i, k, v); }
    }
  }
  const f = {
    __proto__: TAPE_FP,
    t: rec.t,
    ball: { x: ball.x, y: ball.y, z: ball.z, loose: ball.loose, turf: ball.turf, tumbling: ball.tumbling, vx: ball.vx, vy: ball.vy, vz: ball.vz, absorbT: ball.absorbT, lie: ball.lie, rock: ball.rock, rot: ball.rot, nose: ball.nose, snapNose: ball.snapNose, spiral: ball.spiral, wob: ball.wob, tucked: ball.tucked, inAir: ball.inAir, tx: ball.tx, ty: ball.ty, live: ball.live, dk: ball.dk,
      hitP: ball.hitP ? [rec.t - (clock - ball.hitP[0]), ball.hitP[1], ball.hitP[2]] : null,
      netH: ball.netH ? [rec.t - (clock - ball.netH[0]), ball.netH[1], ball.netH[2], ball.netH[3], ball.netH[4]] : null },   // (a kick in the net: its hit on the replay clock)   // (a doink: the post's ring on the replay clock)
    cam: [camX, camY, zoom * passPull],
    sb: tapeSb(T),   // (the scoreboard as it was this frame: replays / highlights show the clock running and a touchdown's 6 landing)
    popups: tapePops(T, ps),
    impacts: impacts.length ? impacts.map(q => ({ ...q })) : TAPE_NONE,
    runner: ps.indexOf(runner),
    pylons: tapePylons(T),
    looks: tapeLooks(ps),   // (each man's record in the tape's look store: the last paint's until this frame's own paint replaces it, lookKeep; a man nobody painted lately starts fresh)
    lkS: rec.lkS,
    lkD: LOOK_D,
  };
  if (list) f.players = list; else { f[TAPE_K] = keys; f[TAPE_N] = nm; f[TAPE_X] = ex; }
  return f;
}
function applyFrame(f) {
  const ps = allPlayers();
  for (let i = 0; i < ps.length; i++) if (f.players[i]) tapeApply(ps[i], f.players[i]);
  for (let i = 0; i < ps.length; i++) { const p = ps[i]; p.lkTape = f.looks ? f.looks[i] : 0; p.lkTape2 = f.looksB ? f.looksB[i] : 0; p.lkK = f.lkK; p.lkTS = f.lkS; }
  Object.assign(ball, f.ball);
  [camX, camY, zoom] = f.cam; passPull = 1;
  if (rec) rec.sbNow = f.sb || null;
  popups = f.popups.filter(q => q.i >= 0).map(q => ({ p: ps[q.i], text: q.text, color: q.color, t: q.t, ico: q.ico }));
  impacts = f.impacts.map(q => ({ ...q }));
  runner = f.runner >= 0 ? ps[f.runner] : null;
  if (f.pylons) f.pylons.forEach((q, i) => Object.assign(pylons[i], q));
  shake = 0;
}
// the replay starts when you click to call the play over, or by itself once RUNOFF_SECS have passed (and the
// runoff's off the clock); it keeps REPLAY_TAIL s after the whistle (or until a celebration is over)
const REPLAY_TAIL = 2.2;
const REPLAY_PRE = 0.25;   // a play's tape opens with this many seconds of the pre-snap look (everyone in his stance) before the ball is snapped
// the replays setting: every play, big plays (rec.big: a highlight callout, a 20+ yard gain, a big first down, a score
// or a turnover), touchdowns only (rec.td) or none (the game's last play still gets its replay)
const replayWanted = () => !!rec && !tut && !ONL.on && !pracLive() && SETTINGS.replays !== 'NONE' && (SETTINGS.replays === 'EVERY PLAY' || !!rec.td || !!rec.int || (SETTINGS.replays === 'BIG PLAYS' && (!!rec.big || (!!rec.flagBig && !rec.clipShown))));   // (a flag alone stops counting once its penalty clip showed the foul)
function recordFrame(dt) {
  if (!rec || rec.replaying) return;
  rec.t += dt;
  // (the tape's weather I = the full strength, not the eased value: a play right after a shift or the opening snap replays in the weather it was played in)
  if (!rec.kits) rec.kits = { wx: game.wx ? { wx: { ...game.wx, toast: null }, I: wxLive() ? { rain: game.wx.rain / 3, snow: game.wx.snow / 3, mph: game.wx.mph } : { rain: 0, snow: 0, mph: 0 } } : null, off: { ...TEAMS.off }, def: { ...TEAMS.def }, mirror: mirrorFor(), match: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home } };   // (the teams as they were in the play: two players flip the sides when the ball changes hands, before the replay; the drive direction is worked out fresh, not read off the last drawn frame)
  if (rec.kits && rec.kits.dbg === undefined) rec.kits.dbg = DBG_OV.zones || DBG_OV.routes ? dbgOvSnap() : null;   // (the debug overlay's zones / routes / combos as they were at the snap: replays draw from it)
  if (!rec.cast) castPlay();
  if (SL.on && !rec.sl) slTapeStart(rec);   // (sideline people: a start copy + their events, no per-frame data)
  if (state === 'done' && rec.doneAt == null) rec.doneAt = rec.t;   // (the whistle, on the tape's clock: the halftime reel's clips end around it)
  if (state === 'done' && rec.label == null) rec.label = (String(msg || '').split('\n')[0].split('  -  ')[0].slice(0, 60) + (playWho ? '  -  ' + playWho : '')).slice(0, 110);   // (the result, then who made the play: kept with the tape, so a highlight never shows a later play's name)
  const tail = state === 'done' && celebBusy() ? rec.doneT + 0.5 : Math.max(REPLAY_TAIL, rec.celEnd || 0);   // (a celebration is taped to its end: celebEnd notes rec.celEnd)
  if (!ONL.on && (state !== 'done' || rec.doneT < tail)) rec.frames.push(captureFrame());   // (online: no replay is ever shown, so no tape: 22 player copies a frame saved)
  if (rec.frames.length > 2400) rec.frames.shift();
  if (state === 'done') {
    rec.doneT += dt;
    if (!rec.hlEarly) { const r = rec; r.hlEarly = 1; if (!choreNow()) chore('hlCopy', u => hlPrep(r, u)); }   // (the frames up to the whistle are final: the highlight copy starts now, the tail chore below copies the rest, so a quick snap only copies the tail)
    if (rec.doneT >= tail && !rec.choreQ) { const r = rec; r.choreQ = 1; if (r.hs && !r.hs.done) { if (!choreNow()) chore('hsPrep', u => hsPrep(r, u)); chore('hsCollect', () => { hsCollect(r); }); } if (!choreNow()) chore('hlCopy', u => hlPrep(r, u)); }   // (the tape is complete: the halftime reel keeps its best window, a big play's copy is made; on the chore queue, over the next dead-ball frames)
    if (!rec.played && !game.penQ && !revWait && rec.doneT >= Math.max(RUNOFF_SECS, tail) && !(game.runoff > 0) && !bannerUp() && (replayWanted() || finalReplay())) startReplay();   // (a flag is accepted / declined first; a booth review waiting for the click is this play's replay)
  }
}
// left click during a replay: it's over, straight on (back to how the play ended)
function endReplay() {
  if (!rec || !rec.replaying) return;
  // the camera stays on the replay's view (no snap back to the zoomed-in live shot): the next play eases in from it
  const cam = [camX, camY, zoom], live = rec.liveRestore;
  if (live) {   // (a replay from before the snap: everyone back exactly where they were set up for this play, never where the old play ended)
    if (live.groups) ({ qb, rb, ols, recs, dl, back7, fgExit } = live.groups);
    for (const [p, d] of live.ps) { for (const k in p) if (!(k in d)) delete p[k]; Object.assign(p, d); }   // (props the tape added during the replay (action, act, cel, fmTo...) are removed, not left on the live man)
    for (const k in ball) if (!(k in live.ball)) delete ball[k];
    Object.assign(ball, live.ball);
    if (live.popups) { runner = live.runner; popups = live.popups; impacts = live.impacts; live.pylons.forEach((q, i) => pylons[i] && Object.assign(pylons[i], q)); shake = 0; }
    if (live.rec) live.rec.sbNow = live.sb;
  } else { applyFrame(rec.frames[rec.frames.length - 1]); for (const p of allPlayers()) { p.show = null; p.showEnd = null; p.showLast = null; } }   // (a taped showboat never stays on a live man: showTick would end it and feed the hype)
  [camX, camY, zoom] = cam;
  if (live && live.pre && live.cam) {   // (before a snap / kick the live shot comes back exactly, eased from the replay's view: never a cut, never the replay's zoom left behind)
    const c = live.cam;
    if (Math.hypot(c[0] - camX, c[1] - camY) > CAM2.fadeFar) { camFadeStart(); [camX, camY, zoom, passPull] = c; Object.assign(camS, c[4]); }   // (too far to ease: cut ON the live shot, the replay's picture fading away over it)
    else { CAM_BACK.on = true; CAM_BACK.t = 0; CAM_BACK.fx = camX; CAM_BACK.fy = camY; CAM_BACK.fz = zoom;
    camX = CAM_BACK.x = c[0]; camY = CAM_BACK.y = c[1]; zoom = CAM_BACK.z = c[2]; passPull = c[3]; Object.assign(camS, c[4]);
    camBackPost(0); }
  }
  rec.replaying = false; pressAt = 0; rec.liveRestore = null;
  wxTapeOff(rec.kits);
  if (rec.kits && rec.kits.live) { Object.assign(MATCH, rec.kits.live); rec.kits.live = null; }   // (back to the teams as they are now)
  if (live) { rec = live.rec; if (MATCH) applyKits(); msg = live.msg; sideCheck('endReplay'); return; }
  if (MATCH) applyKits();
  msg = msg.split('\nREPLAY')[0];
  sideCheck('endReplay');
}
// ...and straight to the next play: whatever's left of the runoff comes off the clock at once (no spin-down,
// nothing more of the last play), unless that ends the quarter (then that shows first)
function skipReplay() {
  const fromLive = !!(rec && rec.liveRestore && rec.liveRestore.pre);
  endReplay();
  if (fromLive || state === 'pre' || state === 'kick' || state === 'kickoff') return;   // (the last play's tape, watched before this snap / kick (a PAT or field goal): back to this play's set-up, nothing moves on)
  if (state === 'done' && game.runoff > 0) {
    const s = game.runoff;
    game.runoff = 0; game.lastRunoff += s; game.secs = Math.max(0, game.secs - s);
    checkQuarterEnd();
  }
  game.fastRunoff = false;
  if (flushQBanner()) return;
  if (!game.pendingQuarter || game.over) proceed();
}
const SCRAMBLE_DRILL = { on: false, after: 1.6, react: [0.6, 1.1] };   // on: false = receivers just run their routes when the QB scrambles   // react = s (random per receiver) the QB must be scrambling before he responds   // a release route (go, post...) runs this many s past its last break before he breaks off to work with a scrambling QB
// changes of direction: route heading turns at routeTurn rad/s at full speed (+ routeSlowTurn when slowed);
// a sharp break (> chopAngle rad) is set up with chop steps over chopDist (speed down to chopFloor x top),
// a milder one (> plantAngle) is a single plant-and-go. chop / plant = animation s. Defenders' breaks are read
// off their own heading change (defSmooth = how fast the remembered heading catches up, /s).
const CUT_ANIM = { chop: 0.3, plant: 0.22, cooldown: 0.35, chopAngle: 1.9, plantAngle: 0.8, slowTurn: 1.5, carrierCut: 1.0,
                   carrierBleed: 1.2, chopDist: 1.6 * YD, chopFloor: 0.5, chopDecel: 14 * YD, routeTurn: 5, routeSlowTurn: 16, defSmooth: 7 };
function noteBreak(p, kind, hold, ang) {
  const f = p.breakFx;
  if (!f || clock - f.t > CUT_ANIM.cooldown || (hold && f.kind === kind) || (kind === 'chop' && f.kind === 'plant')) p.breakFx = { kind, t: clock, a: ang ?? (kind === 'chop' ? 2.2 : 1.1), v: Math.hypot(p.vx || 0, p.vy || 0), g: typeof mlAgi === 'function' ? mlAgi(p) : 1 };   // (a / v / g = the cut's angle, his speed and agility: looks only, GAIT.cut)
}
// move along a heading that swings round toward (tx, ty) instead of snapping; true once he's there
function turnMove(r, tx, ty, step, dt) {
  const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy);
  if (d <= step) { r.x = tx; r.y = ty; return true; }
  const want = Math.atan2(dy, dx);
  if (r.hd == null) r.hd = want;
  const diff = Math.atan2(Math.sin(want - r.hd), Math.cos(want - r.hd));
  const rate = (CUT_ANIM.routeTurn + CUT_ANIM.routeSlowTurn * (1 - Math.min(1, r.speed / (r.topBase || WR_TOP)))) * dt * wxGrip();   // (slick field: rounder breaks)
  r.hd += Math.max(-rate, Math.min(rate, diff));
  r.x += Math.cos(r.hd) * step; r.y += Math.sin(r.hd) * step;
  // swung wide past it (or he's inside his own turning circle, which would orbit the spot): call it reached
  return Math.abs(diff) > Math.PI / 2 ? d < Math.max(0.5 * YD, 1.5 * step / Math.max(rate, 1e-6)) : false;
}
const REWIND_MIN = 0.715, REWIND_MAX = 1.43, REWIND_SPEED = 6.15;   // (30% slower)   // the rewind into a replay: the play runs backward REWIND_SPEED x real time (never under / over this many seconds)
const REPLAY_INTRO = 1.17, REPLAY_INTRO_MAX = 2.34;  // s the camera takes to ease out from the live shot to where the replay starts (longer for a long pan)
const REPLAY_LOOP_PAN = 0.7;   // s the replay camera takes to glide back to the start when it loops
const REPLAY_FAST = 2;   // A / D during a replay: rewind / fast forward at this x REPLAY_SCRUB
const REPLAY_SCRUB = 1.5;  // replay scrub speed with the arrow keys (x real time)
const replayPan = { x: 0, y: 0 };   // left-mouse drag during a replay pans the camera by this much
const REPLAY_EDGE = 10 * YD;        // the replay camera's centre can't go further than this past the stadium's edge
function replayPanClamp() {
  if (!rec || !rec.camBase) return;
  const bx = rec.camBase[0], by = rec.camBase[1];
  replayPan.x = Math.max(-ENDZONE - REPLAY_EDGE - bx, Math.min(FIELD + ENDZONE + REPLAY_EDGE - bx, replayPan.x));
  replayPan.y = Math.max(-REPLAY_EDGE - by, Math.min(FW + REPLAY_EDGE - by, replayPan.y));
}
const REPLAY_MARGIN = 3 * YD;        // replay camera: the whole field width plus this much past each sideline
const replayZoom = () => (H - TOP_BAR - FIELD_BOT) / (FW + 2 * REPLAY_MARGIN);
let lastRec = null;
// back from a pre-snap / pre-kick replay: the camera runs on from the saved live shot (x / y / z = where updateCamera really has it) and the
// picture eases from the replay's view (fx / fy / fz) onto it over REPLAY_BACK s (camBackPre puts the real shot back before each updateCamera)
const REPLAY_BACK = 0.6;
const REPLAY_KEEP = { share: 0.8, ease: 4 };   // the replay camera keeps the ball inside this share of the half view, easing at this rate (1/s)
const CAM_BACK = { on: false, t: 0, fx: 0, fy: 0, fz: 1, x: 0, y: 0, z: 1 };
function camBackPre() { const B = CAM_BACK; if (!B.on) return; camX = B.x; camY = B.y; zoom = B.z; }
function camBackPost(dt) {
  const B = CAM_BACK; if (!B.on) return;
  if (rec && rec.replaying) { B.on = false; return; }
  B.x = camX; B.y = camY; B.z = zoom; B.t += dt;
  const u = Math.min(1, B.t / REPLAY_BACK), k = u * u * (3 - 2 * u);
  if (u >= 1) { B.on = false; return; }
  camX = B.fx + (B.x - B.fx) * k; camY = B.fy + (B.y - B.fy) * k; zoom = B.fz * Math.pow(B.z / B.fz, k);
}
// the pause menu's REPLAY: the play that just ended (a finished play, or the last one before this snap); a click ends it and goes on as usual
// (also before the first click of a field goal / extra point: the power meter hasn't been started yet)
const kickBefore = () => (state === 'kick' && kick && !kick.cpuKo && (kick.phase === 'enter' || kick.phase === 'power')) || (state === 'kickoff' && kick && kick.userKo && ['wait', 'target', 'power'].includes(kick.phase));   // (a kick not yet taken: REPLAY shows the play before it, lastRec)
const replayAvail = () => !tut && !results && !game.over && !game.penQ && !(rec && (rec.replaying || rec.liveRestore)) && !(lastRec && lastRec.replaying) && !hl && (typeof revOn !== 'function' || !revOn()) && (typeof pclipOn !== 'function' || !pclipOn()) && (state === 'pre' || state === 'done' || kickBefore()) && ((rec && rec.frames.length > 5 && !rec.replaying) || ((state === 'pre' || kickBefore()) && lastRec));
function pauseReplay() {
  if (!replayAvail()) return;
  if ((rec && (rec.replaying || rec.liveRestore || (rec.kits && rec.kits.live))) || (lastRec && (lastRec.replaying || lastRec.liveRestore))) return;   // (a replay inside a replay never runs: the live restore slot is never overwritten)
  // before the snap (the last play's tape): the replay plays on the live players, so everyone's set-up for this play is kept and put back after
  // (a replay opened from the pause menu keeps the live picture in ANY state and endReplay puts it back exactly; pre = before the snap / kick, where skipReplay also stops)
  const pre = state === 'pre' || kickBefore();
  const live = { pre, ps: allPlayers().map(p => [p, { ...p }]), ball: { ...ball }, rec, msg, runner, popups: popups.slice(), impacts: impacts.slice(), pylons: pylons.map(p => ({ ...p })), sb: rec ? rec.sbNow : null, cam: [camX, camY, zoom, passPull, { ...camS }] };   // (the live shot, eased back to after a pre-snap / pre-kick replay)
  if (!(rec && rec.frames.length > 5) || kickBefore()) rec = lastRec;   // (before a kick, never the kick's own lineup)
  rec.liveRestore = live;
  if (pre && rec.castLive && rec.castShape) {   // (the tape's own players: a field goal / PAT unit has extras (fgExit) and a different line-up; put back in endReplay)
    live.groups = { qb, rb, ols, recs, dl, back7, fgExit };
    const a = rec.castLive, S = rec.castShape; let k = 2;
    const take = n => a.slice(k, k += n);
    qb = a[0]; rb = a[1]; ols = take(S[0]); recs = take(S[1]); dl = take(S[2]); back7 = take(S[3]); fgExit = take(S[4]);
    for (const p of a) if (!live.ps.some(e => e[0] === p)) live.ps.push([p, { ...p }]);
  }
  paused = false; aim = null;
  startReplay(); rec.fromClick = true;
}
// a tape's weather: the rain / snow / wind (and snow cover) as they were in that play, put back to the live weather after
function wxTapeOn(k) {
  if (!k || !k.wx || k.wxLive) return;
  k.wxLive = { wx: game.wx, I: { ...WXI } };
  game.wx = { ...k.wx.wx, toast: null }; Object.assign(WXI, k.wx.I);
}
function wxTapeOff(k) {
  if (!k || !k.wxLive) return;
  game.wx = k.wxLive.wx; Object.assign(WXI, k.wxLive.I); k.wxLive = null;
}
function startReplay() {
  celebHush();   // (a replay: the celebration's own sounds stop)
  perfNote('startReplay');   // (FRAME TIMES spike tag)
  if (rec && !rec.hl && !rec.replaying && rec.hsClip) rec.hsClip.shows = Math.max(rec.hsClip.shows || 0, 1);   // (this play's instant replay = one showing for the halftime reel)
  if (rec.replaying) return;   // (never a second start on a running replay: it would save the tape's teams as the live ones)
  rec.replaying = true; rec.played = true; rec.stale = {}; for (const k of REPLAY_HELD) rec.stale[k] = !!keys[k];   // (keys held over from the game: the replay ignores them until they are pressed again)
  wxTapeOn(rec.kits);
  const bgReel = !!(hl && hl.bg);   // (the reel behind the result screen: its clip's teams go in MATCH only for its own paint, reelBgDraw, so the result screen and its buttons keep the game's teams)
  if (rec.kits) {
    if (!bgReel) {
      if (!rec.kits.live) rec.kits.live = { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home };
      Object.assign(MATCH, rec.kits.match);   // (the play's own teams, stadium and kits, even if the sides flipped since)
      applyKits();
    }
    if (rec.kits.off && rec.kits.def) { Object.assign(TEAMS.off, rec.kits.off); Object.assign(TEAMS.def, rec.kits.def); }   // (the exact uniforms each side wore in the play: a change of possession since never swaps them)
  }
  replayPan.x = replayPan.y = 0; replayPan.lockX = null; replayUserZoom = replayZoomT = 1;
  const far = rec.frames.length ? Math.abs(rec.frames[rec.frames.length - 1].cam[0] - camX) / (40 * YL) : 0;   // how far the camera has to pan to the end of the play (where it rewinds from)
  rec.intro = { t: 0, x: camX, y: camY, z: camZ(), dur: Math.min(REPLAY_INTRO_MAX, REPLAY_INTRO + far * 0.6) };   // where the live camera was: the lead-in eases out from here
  rec.rt = 0; rec.idx = 0;
  msg = msg.replace('  -  click', '') + '\nREPLAY  -  click to skip  -  hold the mouse for slow motion  -  right-drag to look around';
}
function flagCam() {   // (stepReplay) a pure function of the tape clock: eases in on rec.flag's spot from `lead` s before it, holds, eases back out to the play's own camera
  const F = REF.flagCam, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let W = 0, ws = 0, fx = 0, fy = 0;   // (several fouls: the camera goes to each in time; overlapping windows blend between them)
  for (const f of rec.flags) { const u = rec.rt - f.t, w = u < 0 ? sm(1 + u / F.lead) : u < F.hold ? 1 : sm(1 - (u - F.hold) / F.fall); if (w <= 0) continue; W = Math.max(W, w); ws += w; fx += f.x * w; fy += f.y * w; }
  if (W <= 0) return; fx /= ws; fy /= ws;
  camX += (fx - camX) * W * F.pan; camY += (fy - camY) * W * F.pan; zoom *= 1 + (F.push - 1) * W;
}
function stepReplay(dt, scrub = 0) {
  const fr = rec.frames, slow = pressAt && performance.now() - pressAt > 200;
  rec.slow = slow;
  // the lead-in: the play holds where it ended while the camera eases out from the live shot to the replay's
  // sideline-to-sideline view of that spot (zoom eased in log space so it doesn't lurch), then the replay rolls
  const intro = rec.intro;
  if (intro && !scrub) {
    intro.t += dt;
    const ri = revOn() && !hl ? revEndI(fr) : fr.length - 1, e = smooth01(intro.t / intro.dur), startCam = fr[ri].cam;   // (a booth review eases to the whistle's shot, never the celebration's)   // (the camera eases to the shot of where the play ended, then the tape rewinds to the start)
    const zt = replayZoom() * replayUserZoom, ze = Math.exp(Math.log(intro.z) + (Math.log(zt) - Math.log(intro.z)) * e);
    camX = intro.x + (startCam[0] + replayPan.x - intro.x) * e;
    camY = intro.y + (MID + replayPan.y - intro.y) * e;
    zoom = ze / userZoom; passPull = 1;
    if (intro.t < intro.dur) return;
    // the rewind: the whole play runs backward, fast, to its starting spots, then the replay rolls
    const endT = fr[ri].t;   // (a review rewinds from the whistle)
    rec.intro = null; rec.rt = endT; rec.idx = ri; rec.rewind = { t: 0, dur: Math.max(REWIND_MIN, Math.min(REWIND_MAX, endT / REWIND_SPEED)), endT };
  }
  rec.intro = null;
  if (rec.rewind) {
    const w = rec.rewind;
    w.t += dt;
    const u = Math.min(1, w.t / w.dur);
    rec.rt = w.endT * (1 - smooth01(u));
    rec.loopPan = null;
    if (u >= 1) { rec.rewind = null; rec.rt = 0; rec.idx = 0; }
  } else if (scrub) {
    // A / D or a swipe: scrub through the play (held = moves at REPLAY_SCRUB x speed), stopping at either end
    rec.rt = Math.max(fr[0].t, Math.min(fr[fr.length - 1].t, rec.rt + dt * SPEED_BASE * scrub * REPLAY_SCRUB * (slow ? 0.3 : 1)));
    rec.loopPan = null;
  } else if (pclipOn() && !hl) {
    rec.rt = pclipTape(dt, fr);   // (only the foul, each flag in turn)
  } else if (revOn() && !hl) {
    rec.rt = revTape(dt, fr, rec.rt);   // (the booth's own playback: at speed, then slow over the deciding frames, rocked back and forth)
  } else if (rec.loopPan && rec.loopPan.t < REPLAY_LOOP_PAN) {
    rec.loopPan.t += dt;   // looped: the first frame holds while the camera glides back to where the play started
  } else {
    const hk = hsSpeed(), step = dt * SPEED_BASE * (slow ? 0.3 : 1) * hk, rt0 = rec.rt;   // (normal speed = the live game's, so one tape frame = one 60 Hz paint; the halftime reel slows down around a clip's big moment)
    if (!hsFreeze(dt, step)) rec.rt += step;
    hsCrowd(hk);
    if (reelLoud()) hsPops(rt0, rec.rt, fr);   // (the crowd reacts as each moment of the clip goes by)
    if (hl) annReelTick(rt0, rec.rt, fr);   // (and the announcers: see `// --- announcers`)
    if (hl && hl.mode === 'half' && hl.again && hl.aw) {   // (the second run jumps from one moment's window to the next with the reel's own cut, then ends)
      const w = hl.aw[hl.awi];
      if (w && rec.rt > w.b) { if (hl.awi + 1 < hl.aw.length) { hl.awi++; hl.fx = { t0: performance.now(), snap: reelSnap() }; rec.rt = hl.aw[hl.awi].a; rec.idx = 0; while (fr[rec.idx + 1] && fr[rec.idx + 1].t <= rec.rt) rec.idx++; } else { hl.ended = true; rec.rt = Math.min(rec.rt, fr[fr.length - 1].t); } }
    }
    else if (hl && hl.mode === 'half' && rec.rt > fr[fr.length - 1].t + HLREEL.hold) { hl.ended = true; rec.rt = fr[fr.length - 1].t; }   // (the halftime reel plays a clip once, then the next)
    else if (rec.rt > fr[fr.length - 1].t + 0.8) { rec.rt = 0; rec.idx = 0; rec.loopPan = { t: 0, x: rec.camBase ? rec.camBase[0] : camX - replayPan.x }; }   // loop (until a click ends it)
  }
  if (hl && hl.mode === 'half') {   // a reel clip is cut up: on to its next window from a new angle. Near the last spot the camera pans over to it; far away it fades in there
    const nx = fr[rec.idx + 1];
    if (nx && nx.cut && rec.rt > fr[rec.idx].t + 0.05) {
      const far = Math.hypot(nx.ball.x - fr[rec.idx].ball.x, nx.ball.y - fr[rec.idx].ball.y) > HLREEL.panYd * YD;
      rec.rt = nx.t; rec.ang = ((rec.ang || 0) + 1) % HLREEL.angles.length;
      if (far) { rec.hsCam = null; hl.fx = { t0: performance.now(), snap: reelSnap() }; }
      else hl.fx = { t0: performance.now(), soft: true, snap: reelSnap() };   // (near: the camera glides over under a short cross-fade, so the players' jump in time isn't a hard pop)
    }
    else if (!hl.again && !rec.paused && hl.skipI !== hl.i) {   // cut ahead through a long run: once a clip, from its first moment to just before the next
      const c = hl.list[hl.i], K = HLREEL.jump, ap = c && c.apex;
      if (ap && ap.length) {
        let first = Infinity; for (const e of ap) if (e.t < first) first = e.t;
        if (rec.rt > first + K.after && !(c.folOn && rec.rt < c.fol.t1)) {   // (a follow shot is never cut before its catch / pick / tip)
          let next = c.td ? fr[fr.length - 1].t - HLREEL.finMin * 0.5 : Infinity; for (const e of ap) if (e.t > rec.rt && e.t < next) next = e.t;
          hl.skipI = hl.i;
          if (next < Infinity && next - rec.rt > K.lead + K.gap) { rec.rt = next - K.lead; while (fr[rec.idx + 1] && fr[rec.idx + 1].t <= rec.rt) rec.idx++; rec.ang = ((rec.ang || 0) + 1) % HLREEL.angles.length; rec.hsCam = null; hl.fx = { t0: performance.now(), snap: reelSnap() }; }
        }
      }
    }
  }
  while (rec.idx > 0 && fr[rec.idx].t > rec.rt) rec.idx--;
  while (rec.idx < fr.length - 1 && fr[rec.idx + 1].t <= rec.rt) rec.idx++;
  applyFrame(fr[rec.idx]);
  // one fixed, zoomed-out camera for replays: sideline to sideline, following the play along the field only.
  // Set every frame, even on the last one (applyFrame just put the live, zoomed-in camera back): the zoom only
  // changes with the scroll wheel, and eases there.
  replayUserZoom += (replayZoomT - replayUserZoom) * Math.min(1, dt * ZOOM_EASE);
  const a = fr[rec.idx], b = fr[rec.idx + 1], last = !b || b.t <= a.t || !!b.cut;   // (never blend across a jump cut)
  rec.camBase = [last ? a.cam[0] : a.cam[0] + (b.cam[0] - a.cam[0]) * Math.min(1, Math.max(0, (rec.rt - a.t) / (b.t - a.t))), MID];
  if (!hl && !revOn() && !pclipOn() && a.ball) {   // (the taped camera only while the ball is in the view; otherwise it eases over to keep the ball in frame)
    let bx = a.ball.x; const ps = a.players; if (ps) for (let i = 0; i < ps.length; i++) if (ps[i] && ps[i].hasBall) { bx = ps[i].x; break; }   // (a held ball's taped spot is stale: the carrier is the ball)
    const hw = REPLAY_KEEP.share * W / (2 * Math.max(1e-3, replayZoom() * replayUserZoom)), cx = rec.camBase[0];
    const want = bx > cx + hw ? bx - hw : bx < cx - hw ? bx + hw : cx;
    rec.camOff = (rec.camOff || 0) + ((want - cx) - (rec.camOff || 0)) * Math.min(1, dt * REPLAY_KEEP.ease);
    rec.camBase[0] = cx + rec.camOff;
  }
  if (rec.loopPan) {
    const e = smooth01(Math.min(1, rec.loopPan.t / REPLAY_LOOP_PAN));
    rec.camBase[0] = rec.loopPan.x + (rec.camBase[0] - rec.loopPan.x) * e;
    if (e >= 1) rec.loopPan = null;
  }
  if (replayPan.lockX != null) { rec.camBase[0] = replayPan.lockX; rec.loopPan = null; }   // right-dragged: you steer the camera now
  replayPanClamp();
  camX = rec.camBase[0] + replayPan.x; camY = rec.camBase[1] + replayPan.y; zoom = replayZoom() * replayUserZoom / userZoom; passPull = 1;
  if (revOn() && !hl) revCam(dt, a, b, last);   // (the booth's camera: follows the ball, then pushes in on it at the line)
  else if (pclipOn() && !hl) pclipCam();   // (flagCam at full weight on this flag)
  else if (rec.flags && rec.flags.length && !hl && replayPan.lockX == null && !rec.clipShown) flagCam();   // (not again after the penalty clip)   // (pushed in on each foul around its time)
  if (hl && hl.mode === 'half') {   // the halftime reel's director: tighter than a replay, on the ball (or the blocker at a big block), leading the runner, pushing in at each moment
    const C = HLREEL.cam, apx = (hl.list[hl.i] || {}).apex || [];
    const kk = last ? 0 : Math.min(1, Math.max(0, (rec.rt - a.t) / (b.t - a.t))), bx = last ? a.ball.x : a.ball.x + (b.ball.x - a.ball.x) * kk, by = last ? a.ball.y : a.ball.y + (b.ball.y - a.ball.y) * kk;
    // Smoothness (HLREEL.smooth): nothing the shot aims at may jump. The runner's lead and the hold on a blocker are eased in and out as their own values (they
    // slows down, never changes speed at once), and every zoom influence feeds ONE target the zoom springs toward (in log space: the same feel in or out).
    const M = HLREEL.smooth, gl = r => 1 - Math.exp(-r * dt);   // (gl: an ease that is the same at any frame rate)
    // (the follow shot: from the snap the camera rides the man the ball ends up with, a little ahead of him and toward his man; after the catch it widens back over follow.out s)
    const clip = hl.list[hl.i], FO = HLREEL.follow, fol = clip && clip.folOn && clip.fol, wf = fol ? (rec.rt <= fol.t1 ? 1 : Math.max(0, 1 - (rec.rt - fol.t1) / FO.out)) : 0;
    // (while a follow shot rides a man, a block moment only counts when he is the blocker: no pan or zoom punch onto someone else's pancake)
    let near = null, bump = 0;
    for (const e of apx) { if (wf > 0 && e.k === 'block' && e.i !== fol.i) continue; const d = Math.abs(e.t - rec.rt); bump = Math.max(bump, 1 - Math.min(1, d / C.apexWin)); if (d <= C.hold && (!near || d < Math.abs(near.t - rec.rt))) near = e; }
    const blk = near && near.k === 'block' ? a.players[near.i] : null, run = !a.ball.inAir && a.runner >= 0 ? a.players[a.runner] : null;
    const fresh = !rec.hsCam, cam = rec.hsCam || (rec.hsCam = { x: bx, y: by, vx: 0, vy: 0, lx: 0, ly: 0, bk: 0, bx, by, z: 0, vz: 0, zk: 0, kt: 9 });
    let fx = 0, fy = 0;
    if (wf > 0 && a.players[fol.i]) {
      const m0 = a.players[fol.i], m1 = (!last && b.players[fol.i]) || m0, mx = m0.x + (m1.x - m0.x) * kk, my = m0.y + (m1.y - m0.y) * kk, cs = rec.cast;
      let ox = mx, oy = my, od = Infinity;
      for (let j = 0; j < a.players.length; j++) { const q = a.players[j]; if (!q || !cs || !cs[j] || !cs[fol.i] || cs[j].team === cs[fol.i].team) continue; const d = Math.hypot(q.x - mx, q.y - my); if (d < od) { od = d; ox = q.x; oy = q.y; } }
      fx = mx + (ox - mx) * FO.man + (m0.vx || 0) * FO.lead - bx; fy = my + (oy - my) * FO.man + (m0.vy || 0) * FO.lead - by;   // (as an offset from the ball, eased out with wf)
    }
    let lx = 0, ly = 0;
    if (run) {
      const r2 = (!last && b.players[a.runner]) || run;   // (his speed blended between the two taped frames, like his spot)
      lx = ((run.vx || 0) + ((r2.vx || 0) - (run.vx || 0)) * kk) * C.lead; ly = ((run.vy || 0) + ((r2.vy || 0) - (run.vy || 0)) * kk) * C.lead;
      const m = Math.hypot(lx, ly); if (m > C.leadMax) { lx *= C.leadMax / m; ly *= C.leadMax / m; }
    }
    cam.lx += (lx - cam.lx) * gl(M.lead); cam.ly += (ly - cam.ly) * gl(M.lead);
    if (blk) { const pb = (!last && b.players[near.i]) || blk; cam.bx = blk.x + (pb.x - blk.x) * kk; cam.by = blk.y + (pb.y - blk.y) * kk; }
    cam.bk += ((blk ? 1 : 0) - cam.bk) * gl(M.focus);
    const fx0 = bx + cam.lx + fx * wf, fy0 = by + cam.ly + fy * wf, wb = smooth01(cam.bk), tx = fx0 + (cam.bx - fx0) * wb, ty = fy0 + (cam.by - fy0) * wb;
    if (fresh) { cam.x = tx; cam.y = ty; cam.lx = lx; cam.ly = ly; }
    else { [cam.x, cam.vx] = camSpring(cam.x, tx, cam.vx, M.pan, dt, M.panCap); [cam.y, cam.vy] = camSpring(cam.y, ty, cam.vy, M.pan, dt, M.panCap); }
    camX = cam.x; camY = cam.y;
    // (a hit lands, a new impact on the tape: the zoom kicks and the screen shakes for a moment. A short swell, not a jump)
    if (cam.ni != null && a.impacts.length > cam.ni) cam.kt = 0;
    cam.ni = a.impacts.length; cam.kt += dt;
    const kick = Math.min(1, cam.kt / M.kickIn) * Math.exp(-Math.max(0, cam.kt - M.kickIn) * M.kickOut);
    shake = C.shake * kick;
    // (dynamic: pushes in when a defender closes on the ball / carrier (a tackle, a break, a catch in traffic), eases back out in open field)
    let nearD = Infinity; for (const p of allPlayers()) if (!p.hasBall && Math.hypot(p.x - bx, p.y - by) > 0.4 * YD) nearD = Math.min(nearD, Math.hypot(p.x - bx, p.y - by));
    const want = Math.max(0, Math.min(1, 1 - (nearD - HLREEL.nearIn) / (HLREEL.nearOut - HLREEL.nearIn)));
    cam.zk += (want - cam.zk) * gl(M.near);
    // (a pass in the air: the shot widens so the ball and the man it is going to both fit, and follows the ball down; each window of a cut-up clip has its own angle)
    const zt = Math.log((1 + C.apex * smooth01(bump) + HLREEL.punch * smooth01(cam.zk)) * (hl.again ? C.again : 1) * (a.ball.inAir ? HLREEL.air.zoom + (1 - HLREEL.air.zoom) * wf : 1) * (1 + (FO.zoom - 1) * wf) * HLREEL.angles[rec.ang || 0]);
    if (fresh) { cam.z = zt; cam.vz = 0; cam.zk = want; }
    else [cam.z, cam.vz] = camSpring(cam.z, zt, cam.vz, M.zoom, dt, M.zoomCap);
    zoom *= HLREEL.zoom * Math.exp(cam.z) * (1 + C.kick * kick);
  }
  // blend toward the next recorded frame so slow motion (and any display rate) stays smooth (the live blend's rules: none across a cut, a new
  // line-up or a move too big to be running)
  if (last || tapeN(a) !== tapeN(b)) return;
  const k = Math.min(1, Math.max(0, (rec.rt - a.t) / (b.t - a.t))), J = SPEED_JUMP * YD, ps = allPlayers();
  const lerp = (u, v) => u + (v - u) * k;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i], pa = a.players[i], pb = b.players[i];
    if (!pa || !pb || Math.abs(pb.x - pa.x) >= J || Math.abs(pb.y - pa.y) >= J) continue;   // (someone not on this tape, or put somewhere else)
    p.x = lerp(pa.x, pb.x); p.y = lerp(pa.y, pb.y); p.z = lerp(pa.z, pb.z); p.run = lerp(pa.run, pb.run);
    if (typeof pa.stride === 'number' && typeof pb.stride === 'number') p.stride = lerp(pa.stride, pb.stride);
    if (pa.act && pb.act && pa.action === pb.action && typeof pa.act.t === 'number') { p.act = replayAct(p, pa); p.act.t = lerp(pa.act.t, pb.act.t); }
  }
  if (Math.abs(b.ball.x - a.ball.x) < J && Math.abs(b.ball.y - a.ball.y) < J) {
    ball.x = lerp(a.ball.x, b.ball.x); ball.y = lerp(a.ball.y, b.ball.y); ball.z = lerp(a.ball.z, b.ball.z);
    ball.rot = lerp(a.ball.rot || 0, b.ball.rot || 0);
  }
  for (const q of popups) q.t += (b.t - a.t) * k;
}
// a blended move's clock goes on a copy: p.act after applyFrame is the tape's own object, and writing it would change the tape. One copy a man,
// remade when his taped move changes (the hands' latched start, afHandStart, carries over to the same move's next copy)
const REPLAY_ACT = new WeakMap();
function replayAct(p, pa) {
  let S = REPLAY_ACT.get(p);
  if (!S) REPLAY_ACT.set(p, S = { from: null, act: null, move: null });
  if (S.from !== pa.act) {
    const o = { ...pa.act }, w = S.act;
    if (o.ah0x == null && w && w.ah0x != null && S.move === pa.action) { o.ahT = w.ahT; o.ah0x = w.ah0x; o.ah0y = w.ah0y; o.ah1x = w.ah1x; o.ah1y = w.ah1y; }
    S.from = pa.act; S.act = o; S.move = pa.action;
  }
  return S.act;
}

// --- highlights: every big play's tape (rec.big) is kept for the game; HIGHLIGHTS on the result screen plays them back in order.
// A tape is the play's recorded frames put on copies of the players as they were in it (rec.cast, taken at its first frame):
// nothing is simulated or animated again, it is exactly what happened.
const HIGHLIGHTS = { max: 24, gap: 0.7 };   // most full tapes kept a game for the HIGHLIGHTS button (memory: past it the oldest non-touchdown goes first); s held on a play's last frame before the next one
let highlights = [];   // this game's tapes
let hl = null;         // playing them back: { i, live: everything put back afterwards }
const HL_BTN = { x: 700, y: 605, w: 260, h: 75 };   // (on the result screen, next to CONTINUE)
const reelOn = () => !!(hl && hl.mode === 'half');   // a reel is playing (halftime, or the whole game's behind the result screen): nothing is drawn over the play
const reelLoud = () => reelOn() && !hl.bg;   // a reel with sound: the halftime one (the end-of-game reel behind the result screen is muted)
const hlFront = () => !!hl && !hl.bg;                 // highlights that own the screen and the input (the end-of-game reel plays behind the result screen instead)
const cinemaOn = () => !!(hl && hl.mode !== 'half' && SETTINGS.cinema);   // CINEMATIC mode (highlight reels: post-game and saved): only the bottom bar and its buttons stay (and the pause icon), no top bar or scoreboard, nothing over the field
const HL_BAR = { cine: { x: 300, y: H - 36, w: 150, h: 32 }, prev: { x: 20, y: H - 36, w: 130, h: 32 }, next: { x: 160, y: H - 36, w: 130, h: 32 }, done: { x: W - 150, y: H - 36, w: 130, h: 32 },
                  exp: { x: W - 350, y: H - 36, w: 190, h: 32 } };   // (EXPORT HIGHLIGHTS sits left of DONE, clear of the centred key hint)
function castCopy(p) { const o = {}; for (const k in p) if (p[k] !== undefined) o[k] = p[k]; return o; }   // (a player's copy without the properties declared up front and never set: PLAYER_LAZY; same as the old { ...p })
function castPlay() {   // (from recordFrame, at a play's first frame)
  const ps = allPlayers();
  rec.castLive = ps; rec.cast = ps.map(castCopy);
  rec.castShape = [ols.length, recs.length, dl.length, back7.length, fgExit.length];
  rec.field = { los, lineToGain, down, yl: YL };   // (yl: tapes saved before a yard change are rescaled in hlYard)
  rec.sb = sbSnap();
}
// the scoreboard as it was (score, quarter, clock, timeouts, and the other team's timeouts in a two-player game): a highlight puts it back while it plays
const sbSnap = () => ({ blue: game.blue, red: game.red, quarter: game.quarter, secs: game.secs, timeouts: game.timeouts, over: false, pendingQuarter: false, to: twoP ? twoP.to : null });
function sbApply(s) {
  if (!s) return;
  const { to, blue, red, ...g } = s;   // (the score is never borrowed: tallyScores credits any change of game.blue / red to the quarter and the log, and a tape taken on their drive holds it with the sides flipped. The taped board is drawn from rec.sbNow)
  Object.assign(game, g);
  if (twoP && to != null) twoP.to = to;
}
// the tape's own copy of the frames (the live replay keeps using the originals), with every reference to a live player
// (the copies' own, and the moves aimed at a man) pointed at the copies instead. made in steps (r.hlJob: frames copied so far, by index; a tape that grew
// is continued, one shifted at the front is started again); keepHighlight finishes it and pushes the clip at the same moment as before.
function hlFix(o, map) { if (o && typeof o === 'object') for (const k in o) if (map.has(o[k])) o[k] = map.get(o[k]); return o; }
function hlCopy(r, until) {
  const fr = r.frames; let J = r.hlJob;
  if (!J || J.f0 !== fr[0]) { J = r.hlJob = tapeCopyInit(r); J.f0 = fr[0]; }
  return tapeCopyStep(J, fr, until);
}
function tapeCopyInit(r) { const cast = r.cast.map(o => ({ ...o })), map = new Map(r.castLive.map((p, i) => [p, cast[i]])); cast.forEach(o => hlFix(o, map)); return { cast, map, out: [], keys: new Map() }; }
// a kept clip stays delta-packed like the live tape (read it through tapeApply / tapeFlat). A taped player is shared with the live tape
// unless his act / fightOn points at a live player (then a copy with those pointed at the cast copies); a key copy is made once and its frames' deltas
// are re-parented onto it.
function hlNeedFix(o, map) { if (o && typeof o === 'object') for (const k in o) if (map.has(o[k])) return true; return false; }
function hlOwnFix(o, map) { return o && typeof o === 'object' ? hlFix({ ...o }, map) : o; }
function tapeCopyKey(J, K) {   // (the clip's version of a key copy: K itself when nothing in it points at a live player)
  let c = J.keys.get(K); if (c) return c;
  c = K; const m = J.map;
  if (hlNeedFix(K.act, m) || hlNeedFix(K.fightOn, m)) { c = Object.assign({}, K); c.act = hlOwnFix(K.act, m); c.fightOn = hlOwnFix(K.fightOn, m); }
  J.keys.set(K, c); return c;
}
function tapeCopyP(J, q) {
  const b = Object.getPrototypeOf(q), m = J.map;
  if (!b || b === Object.prototype) return tapeCopyKey(J, q);
  const K = tapeCopyKey(J, b), oa = Object.prototype.hasOwnProperty.call(q, 'act'), of = Object.prototype.hasOwnProperty.call(q, 'fightOn');
  const fa = oa && hlNeedFix(q.act, m), ff = of && hlNeedFix(q.fightOn, m);
  if (K === b && !fa && !ff) return q;
  const d = Object.assign(Object.create(K), q); if (fa) d.act = hlOwnFix(q.act, m); if (ff) d.fightOn = hlOwnFix(q.fightOn, m);
  return d;
}
function tapeFrameCopy(f) { const g = {}; for (const k in f) if (k !== 'players') g[k] = f[k]; return g; }   // (a kept clip's frame: plain, its players its own)
function tapeLookCopy(J, f, g) {   // (a kept clip's looks: only the records its frames point at, in its own store (J.lk), so the clip never keeps the whole play's store)
  if (!f.looks || !f.lkS) return;
  const S = J.lk || (J.lk = lookStore());
  g.looks = tapeLookRecs(J, f.lkS.a, f.looks); if (f.looksB) g.looksB = tapeLookRecs(J, f.lkS.a, f.looksB);
  g.lkS = S;
}
function tapeLookRecs(J, A, L) {   // (those records, in the clip's store: their offsets there)
  const S = J.lk, M = J.lkMap || (J.lkMap = new Map()), o = new Int32Array(L.length);
  for (let i = 0; i < L.length; i++) {
    const r = L[i]; if (!r) continue;
    let b = M.get(r);
    if (b === undefined) { const n = A[r - 1]; lookRoom(S, n + 1); b = S.n + 1; S.a[b - 1] = n; S.a.set(A.subarray(r, r + n), b); S.n = b + n; M.set(r, b); }
    o[i] = b;
  }
  return o;
}
function tapeLookStamp(J) {   // (a clip's store carries its own layout: the column order and word list are rebuilt every session, lookLoad reads by these names)
  const S = J.lk; if (!S) return;
  if (S.a.length > S.n) S.a = S.a.slice(0, S.n);
  S.cols = LOOK_COLS.map(c => [c.k, c.t, c.n, c.age]); S.words = LOOK_WORDS.slice();
}
function tapeCopyStep(J, src, until) {   // (copies src[J.out.length ..] into J.out until the clock passes until; true = all copied)
  let i = J.out.length;
  while (i < src.length) { const f = src[i++], ps = tapePlayers(f), n = ps.length, out = new Array(n); for (let j = 0; j < n; j++) out[j] = tapeCopyP(J, ps[j]); const g = tapeFrameCopy(f); g.players = out; tapeLookCopy(J, f, g); J.out.push(g); if (!(i & 1) && performance.now() > until) break; }
  if (i >= src.length) tapeLookStamp(J);   // (all copied: the store trimmed to what it holds and stamped)
  return i >= src.length;
}
function hlFlat(c) {
  if (!c || !c.frames || !c.frames.some(f => f.players.some(q => { const b = Object.getPrototypeOf(q); return b && b !== Object.prototype; }))) return c;
  const own = o => o && typeof o === 'object' ? { ...o } : o;
  return Object.assign({}, c, { frames: c.frames.map(f => ({ ...f, players: f.players.map(q => ({ ...tapeFlat(q), act: own(q.act), fightOn: own(q.fightOn) })) })) });
}
function hlPrep(r, until) {   // (the hlCopy chore: only a tape keepHighlight will keep without force; true = more to copy)
  if (!r || r.hlKept || r.hl || !r.big || !r.cast || !r.castLive || tut || !r.frames || r.frames.length < 10) return false;
  if (!r.hlJob && r.frames.some(f => tapeN(f) !== r.cast.length)) return false;
  return !hlCopy(r, until);
}
// force = saved by hand (SAVE during a replay): kept whether or not it was a big play, and never dropped for room. true = it's in.
function keepHighlight(r, force) {
  perfNote('keepHighlight');   // (FRAME TIMES spike tag)
  hsCollect(r);   // (the play is being replaced: the halftime reel takes its window now if it hasn't)
  if (!r || r.hlKept || r.hl || !(r.big || force) || !r.cast || !r.castLive || tut || !r.frames || r.frames.length < 10) { if (r) r.hlJob = null; return !!(r && r.hlKept); }
  const n = r.cast.length;
  if (r.frames.some(f => tapeN(f) !== n)) return false;   // (the unit changed mid-play: can't be put back exactly)
  r.hlKept = true;
  hlCopy(r, Infinity); const J = r.hlJob; r.hlJob = null; const cast = J.cast, frames = J.out;   // (most of it is usually copied already by the hlCopy chore)
  const now = sbSnap();
  highlights.push({ frames, kits: r.kits, sl: r.sl, cast, shape: r.castShape, field: r.field, sb: r.sb && { ...r.sb, blue: now.blue, red: now.red }, td: !!r.td, mine: !!force, label: r.label || '' });   // (the clock, timeouts and down from the snap; the score once the play was over, so a touchdown shows)
  if (highlights.length > HIGHLIGHTS.max) { const i = highlights.findIndex(c => !c.td && !c.mine); if (i >= 0) highlights.splice(i, 1); }
  return true;
}
const REPLAY_BADGE = { x: 14, y: TOP_BAR + 38, w: 120, h: 38 }, REPLAY_SAVE = { x: 0, y: TOP_BAR + 38, w: 120, h: 38 };   // (under the replay controls strip)
function replayBadge() { REPLAY_BADGE.w = rec && rec.paused ? 330 : rec && rec.slow ? 220 : rec && rec.hl ? 160 : 120; return REPLAY_BADGE; }
function replaySaveBtn() { REPLAY_SAVE.x = replayBadge().x + REPLAY_BADGE.w + 12; return REPLAY_SAVE; }
function saveReplay() {   // ★ SAVE on a replay: this play goes into the game's highlights
  if (!rec || rec.hl || rec.hlKept) return;
  const had = highlights.length;
  if (!keepHighlight(rec, true)) msg = msg.split('\nREPLAY')[0] + '\nREPLAY  -  this one can\'t be saved (the units changed during the play)';
  else if (highlights.length > had || rec.hlKept) { const c = highlights[highlights.length - 1]; if (c && !savedHighlights.includes(c)) { savedHighlights.push(c); galThAdd(c); hlStore(); } }   // (a ★ SAVE goes to the gallery too)
}
let savedHighlights = [];   // the tapes kept for good, shown by the start screen's GALLERY (saved in IndexedDB: hlStore / hlLoad)
// a tape is far too big for localStorage, so the saved ones live in IndexedDB (structured clone keeps the shared player
// references inside a tape). Rewritten on every SAVE / gallery delete / new batch of thumbnails, read once at load.
const HL_DB = { name: 'pocketPasser.hl', store: 'tapes', key: 'saved' };
function hlDb() {
  return new Promise((ok, no) => {
    try { const q = indexedDB.open(HL_DB.name, 1); q.onupgradeneeded = () => q.result.createObjectStore(HL_DB.store); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }
    catch (e) { no(e); }
  });
}
function hlPlain(v, seen) {   // a clone-safe copy: plain objects, arrays and typed arrays only (functions, canvases, Sets dropped), shared references kept
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
  if (ArrayBuffer.isView(v)) return v;   // (a tape's looks: IndexedDB clones them as they are)
  if (seen.has(v)) return seen.get(v);
  if (Array.isArray(v)) { const a = []; seen.set(v, a); for (let i = 0; i < v.length; i++) { const x = hlPlain(v[i], seen); a[i] = x === undefined ? null : x; } return a; }
  const pr = Object.getPrototypeOf(v);
  if (pr !== Object.prototype && pr !== null) return undefined;
  const o = {}; seen.set(v, o);
  for (const k in v) { const x = hlPlain(v[k], seen); if (x !== undefined) o[k] = x; }
  return o;
}
// Now each tape's copy is made once, cached,
// one tape per timer tick after the frame, and the IndexedDB write follows once they are all ready)
const HL_PLAIN = new WeakMap();
let hlStoreTok = null;
function hlStore() {
  const list = savedHighlights.slice(), tapes = [], tok = hlStoreTok = {};
  let i = 0;
  const step = () => {
    if (tok !== hlStoreTok) return;   // (a newer SAVE / DELETE took over)
    if (i < list.length) {
      try { let t = HL_PLAIN.get(list[i]); if (!t) { t = hlPlain(hlFlat(list[i]), new Map()); HL_PLAIN.set(list[i], t); } tapes.push(t); } catch (e) { return; }
      i++; setTimeout(step, 0); return;
    }
    hlDb().then(db => { const tx = db.transaction(HL_DB.store, 'readwrite'); tx.objectStore(HL_DB.store).put(tapes, HL_DB.key); tx.oncomplete = tx.onerror = () => db.close(); }).catch(() => {});
  };
  setTimeout(step, 60);
}
function hlLoad() {
  hlDb().then(db => {
    const q = db.transaction(HL_DB.store).objectStore(HL_DB.store).get(HL_DB.key);
    q.onsuccess = () => { if (Array.isArray(q.result) && !savedHighlights.length) savedHighlights = q.result; db.close(); };
    q.onerror = () => db.close();
  }).catch(() => {});
}
hlLoad();
function hlKeep() {   // SAVE on a game's reel: the tape goes into the gallery's saved highlights
  if (!hl) return;
  const c = hl.list[hl.i];
  if (c && !savedHighlights.includes(c)) { savedHighlights.push(c); galThAdd(c); hlStore(); }
}
function hlOpen(list = highlights, mode = 'game', bg = false) {   // (bg: the end-of-game reel behind the result screen, set before its first clip starts)
  if (hl && hl.bg) hlClose();   // (the reel behind the result screen makes way)
  if (!list.length) return;
  hl = { i: -1, mode, bg, list, live: { sb: sbSnap(), over: game.over, pendingQuarter: game.pendingQuarter, qb, rb, ols, recs, dl, back7, fgExit, los, lineToGain, down, state, rec, msg, runner, popups, impacts,
                        cam: [camX, camY, zoom, userZoom, passPull], ball: { ...ball }, ps: allPlayers().map(p => [p, { ...p }]) } };
  if (mode === 'half') state = 'done';   // (the halftime reel plays over the plain field: no sim panel or kick overlay; hlClose puts the state back)
  hlPlay(0);
}
function hlKitsBack() { if (rec) wxTapeOff(rec.kits); if (rec && rec.kits && rec.kits.live) { Object.assign(MATCH, rec.kits.live); rec.kits.live = null; } }
// a tape saved with another yard size (YL): every field x in it (players, their move targets, ball, camera, spots) is stretched to today's yard, once
const HL_XKEYS = ['x', 'fx', 'tx', 'rx', 'sx', 'lx', 'gx', 'bx', 'px', 'ex', 'x0', 'x1'];
function hlYard(c) {
  if (!c.field || c.field.yl === YL) return;
  c.frames = hlFlat(c).frames;   // (a delta-packed clip is scaled as plain copies)
  const k = ylFix(c.field.yl), sc = o => { if (o) for (const n of HL_XKEYS) if (typeof o[n] === 'number') o[n] *= k; };
  c.field.los *= k; c.field.lineToGain *= k; c.field.yl = YL;
  for (const f of c.frames || []) {
    for (const p of f.players || []) { sc(p); sc(p.act); }
    sc(f.ball); for (const q of f.impacts || []) sc(q);
    if (f.cam) f.cam[0] *= k;
  }
  HL_PLAIN.delete(c);
}
const hsShownOut = c => !hl.bg && hl.mode === 'half' && (c.shows || 0) >= HLREEL.maxShows;   // (no play is shown a third time by any path of the halftime show; an instant replay counts as one)
function hlPlay(i, dir = 1) {
  perfNote('hlPlay ' + i + (hl ? ' ' + hl.mode : ''));   // (FRAME TIMES: which clip started, to find clips started frame after frame)
  hlKitsBack();   // (the last tape's teams off first)
  if (i < 0) i = 0;
  if (!hl.bg && hl.mode === 'half') { while (i >= 0 && i < hl.list.length && hsShownOut(hl.list[i])) i += dir < 0 ? -1 : 1; if (i < 0) i = 0; }
  if (i >= hl.list.length) { if (hl.bg) i = 0; else return hlClose(); }   // (the end-of-game reel loops)
  if (hsShownOut(hl.list[i])) return hlClose();
  hlYard(hl.list[i]);
  const c = hl.list[i], a = c.cast, S = c.shape;
  hl.i = i;
  let k = 2;
  const take = n => a.slice(k, k += n);
  qb = a[0]; rb = a[1]; ols = take(S[0]); recs = take(S[1]); dl = take(S[2]); back7 = take(S[3]); fgExit = take(S[4]);
  los = c.field.los; lineToGain = c.field.lineToGain; down = c.field.down;
  if (!hl.bg) sbApply(c.sb);   // (the reel behind the result screen borrows nothing of the game: its board is drawn from each frame's own, rec.sbNow, and the result screen reads the final quarter / clock)
  popups = []; impacts = [];
  rec = { frames: c.frames, kits: c.kits, sl: c.sl, t: 0, doneT: 0, replaying: false, hl: true };   // (sl: the tape's sideline people; none = nobody drawn)
  startReplay();
  rec.intro = rec.rewind = rec.loopPan = null; rec.hsCam = null; rec.rt = hl.mode === 'half' ? c.frames[0].t : 0; rec.idx = 0; rec.paused = false; pressAt = 0; hl.ended = false;   // (a halftime clip is a slice of a play: it starts at its own first frame)
  if (hl.mode === 'half' && !hl.bg) c.shows = (c.shows || 0) + 1;
  if (hl.mode === 'half' && !c.folOn && c.a0 != null) { rec.rt = c.a0; while (c.frames[rec.idx + 1] && c.frames[rec.idx + 1].t <= rec.rt) rec.idx++; }   // (tape kept from the snap for a follow that sits this one out: it opens on the normal cut)
  hl.aw = hl.mode === 'half' && hl.again ? hsAgainWins(c) : null; hl.awi = 0;   // (the second run = only the windows round its moments)
  if (hl.aw) { rec.rt = hl.aw[0].a; rec.idx = 0; while (c.frames[rec.idx + 1] && c.frames[rec.idx + 1].t <= rec.rt) rec.idx++; }
  stepReplay(0);
  msg = hl.mode === 'half' ? (c.title || 'HIGHLIGHT') : `HIGHLIGHT ${i + 1} OF ${hl.list.length}${c.label ? '  -  ' + c.label : ''}`;
  if (!PHOTO_SHOOT) annReelClip(c);   // (the halftime reel: the booth sets the clip up; not for a Post photo)
}
function hlStep(dt) {   // a highlight is a replay: it loops until the player moves on, with every replay control
  if (!rec || !rec.hl) return hlClose();
  if (hl.mode === 'half' && hl.ended) {   // (the reel: the play of the half runs twice, then a page crumple into the next clip)
    hl.ended = false;
    const c = hl.list[hl.i];
    hl.fx = { t0: performance.now(), snap: reelSnap() };   // (no pause, no page turn: the next clip is already running under a short cross-fade)
    if (c && c.top && !hl.again && !hl.bg && hsAgainWins(c) && (c.shows || 0) < HLREEL.maxShows) { hl.again = true; return hlPlay(hl.i); }   // (no moment = no second run)
    hl.again = false; return hlPlay(hl.i + 1);
  }
  replayTick(dt);
}
// the reel's slow motion: the 3 best clips (and the play of the half's second run) drop to HLREEL.slow.k at each moment, eased back over slow.win s
function hsSpeed() {
  if (!(hl && hl.mode === 'half')) return 1;
  const c = hl.list[hl.i], W = HLREEL.slow;
  let k = hl.again ? W.again : 1;
  if (c && (c.slow || hl.again)) for (const e of c.apex || []) { const d = Math.abs(rec.rt - e.t); if (d < W.win) k = Math.min(k, W.k + (1 - W.k) * smooth01(d / W.win)); }
  return k;
}
// the second run's windows: HLREEL.againWin [before, after] s round each moment, inside the tape, overlaps merged; null = no moment (no second run)
function hsAgainWins(c) {
  const fr = c && c.frames; if (!fr || !fr.length || !(c.apex || []).length) return null;
  const [pre, post] = HLREEL.againWin, t0 = fr[0].t, t1 = fr[fr.length - 1].t, out = [];
  for (const e of [...c.apex].sort((a, b) => a.t - b.t)) { const a = Math.max(t0, e.t - pre), b = Math.min(t1, e.t + post); if (b <= a) continue; const l = out[out.length - 1]; if (l && a <= l.b + 0.15) l.b = Math.max(l.b, b); else out.push({ a, b }); }
  return out.length ? out : null;
}
const hsTopApex = c => c && (c.apex || []).reduce((a, e) => (!a || (HLREEL.ev[e.k] || HLREEL.turnover) > (HLREEL.ev[a.k] || HLREEL.turnover) ? e : a), null);
// the second run of the play of the half stops once on its biggest moment (drawHsFreeze circles the man)
function hsFreeze(dt, step) {
  if (!(hl && hl.mode === 'half' && hl.again)) return false;
  const e = hsTopApex(hl.list[hl.i]);
  if (!e) return false;
  if (rec.frz == null && rec.rt <= e.t && rec.rt + step >= e.t) { rec.rt = e.t; rec.frz = 0; }
  if (rec.frz != null && rec.frz < HLREEL.cam.freeze) { rec.frz += dt; return true; }
  return false;
}
function drawHsFreeze() {   // (world space, from draw() right after drawPopups)
  if (!(hl && hl.mode === 'half' && hl.again && rec && rec.frz != null && rec.frz < HLREEL.cam.freeze)) return;
  const c = hl.list[hl.i], e = hsTopApex(c), p = e && e.i >= 0 ? allPlayers()[e.i] : null;
  const x = p ? p.x : ball.x, y = p ? p.y - 28 * S - (p.z || 0) : ball.y - (ball.z || 0), R = 1.15 * YD, on = Math.min(1, rec.frz / (HLREEL.cam.freeze * 0.35));
  ctx.save();
  ctx.translate(x, y);
  ctx.save(); ctx.scale(R, R * 1.25); ctx.lineCap = 'round';
  ddSeed = 11 + (Math.floor(performance.now() / 140) % 3) * 131;   // (the pencil line boils)
  ddLine(ddEll(0, 0, 1, 1, 20, -1.9, -1.9 + Math.PI * 2.08 * on), '#ffd94a', 0.1);
  ctx.restore();
  const name = String((p && p.src && p.src.name) || c.who || '');
  if (name && on >= 1) hsNameTag(name, R, Math.min(1, (rec.frz - HLREEL.cam.freeze * 0.35) / HLREEL.ring.pop));   // (the name pops up beside him on a scrap of paper, no plain text)
  ctx.restore();
}
// every reel clip: the clip's main man (its biggest moment's) gets his head circled in pencil at that moment, his name popping up beside it.
// World space, from draw() beside drawHsFreeze; looks only (reads the tape's players, never moves anything). HLREEL.ring = its timing / size.
function hsNameTag(name, R, k) {   // (inside a translate to his head) a small paper tag to his right on screen, popping in by k 0..1
  if (k <= 0) return;
  ctx.save(); ctx.scale(MIRROR, 1);   // (undo the world mirror for text)
  const s = cBack(Math.min(1, k)), fs = HLREEL.ring.font * YD;
  ctx.font = `bold ${fs}px monospace`;
  const w = ctx.measureText(name).width + fs, h = fs * 1.5, x = R * 0.95, y = -R * 1.1;
  ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.06);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(3, 3, w, h);
  ctx.fillStyle = '#fbf6e4'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = Math.max(1.5, fs * 0.08); ctx.strokeRect(0, 0, w, h);
  ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(name, fs * 0.5, h / 2);
  ctx.restore();
}
function drawHsRing() {
  if (!(hl && hl.mode === 'half' && !hl.again && rec && !rec.frz)) return;
  const c = hl.list[hl.i], e = hsTopApex(c), G = HLREEL.ring; if (!e || e.i < 0) return;
  const dt = rec.rt - e.t; if (dt < -G.pre || dt > G.hold) return;
  const p = allPlayers()[e.i]; if (!p) return;
  const R = G.r * YD, on = Math.min(1, (dt + G.pre) / G.draw), out = Math.min(1, (G.hold - dt) / G.fade);
  ctx.save(); ctx.globalAlpha *= Math.max(0, out);
  ctx.translate(p.x, p.y - 28 * S - (p.z || 0));
  ctx.save(); ctx.scale(R, R * 1.15); ctx.lineCap = 'round';
  ddSeed = 23 + (Math.floor(performance.now() / 140) % 3) * 131;   // (the pencil line boils)
  ddLine(ddEll(0, 0, 1, 1, 20, -1.9, -1.9 + Math.PI * 2.08 * on), '#ffd94a', 0.1);
  ctx.restore();
  const name = String((p.src && p.src.name) || c.who || '');
  if (name) hsNameTag(name, R, (dt + G.pre - G.draw) / G.pop);
  ctx.restore();
}
// the reel's crowd: coming out of slow motion they react to the play; while it's slow, any crowd clip playing drops in pitch
let hsSlowOf = null;   // (the clip that's in slow motion right now)
function hsCrowd(k) {
  const c = hl && hl.mode === 'half' ? hl.list[hl.i] : null, base = c && hl.again ? HLREEL.slow.again : 1;
  if (hsSlowOf && hsSlowOf !== c) { hsSlowOf = null; hsPitch(1); }   // (the clip was skipped or the reel closed mid slow motion)
  if (!c) return;
  if (!hsSlowOf && k < 0.6 * base) { hsSlowOf = c; hsPitch(HLREEL.slow.pitch); }
  else if (hsSlowOf && k >= 0.99 * base) { hsSlowOf = null; hsPitch(1); }
}
// the reel's crowd pops: each moment of a clip gets the reaction it would get live (HLREEL.pop: level, a touchdown / turnover layers two clips,
// a big hit or a move draws the ooh), for the team it was good for (the home crowd cheers its own, boos / groans the other)
// (a clip's fav is the real you; the halftime show runs before proceed's unflip, so on a half that ended on their drive MATCH is still flipped)
const HALF_CROWD = 0.14;   // the idle bed's level through the whole halftime show, nothing else (0.1 read as silence, near CROWD_SFX.base now)
const hsHalfQuiet = () => !!HT && !HT.pre;
const hsFavNow = f => (twoP && twoP.flipped ? (f === 'you' ? 'opp' : 'you') : f);
function hsPop(c, k) {
  if (!c.lg && hsHalfQuiet()) return;   // (halftime: only the quiet idle bed for your own plays; a league clip has its own home crowd)
  const P = HLREEL.pop[k] || HLREEL.pop.def, hf = MATCH.home === 'opp' ? 'opp' : 'you', f = c.lg ? (c.lgH ? hf : hf === 'you' ? 'opp' : 'you') : hsFavNow(c.fav || 'you');   // (a league clip: cheered when the play is the home team's)
  try { if (P[2]) { oohAt = -1e9; oohSfx(P[0] * 0.8); } crowdCheer(P[0], f, false, true, !!P[1]); } catch (e) {}
}
function hsPops(t0, t1, fr) {
  const c = hl.list[hl.i]; if (!c || rec.paused) return;
  for (const e of c.apex || []) if (e.t > t0 && e.t <= t1) hsPop(c, e.k);
  const end = fr[fr.length - 1].t - HLREEL.finMin * 0.5;
  if (c.td && t0 < end && t1 >= end) hsPop(c, 'td');
}
// the cross-fade between reel clips: the last picture of the play that just ended (a copy of the screen, one canvas reused) is
// drawn over the next play and fades away (HLREEL.cross s). No fade to black any more.
let REEL_SNAP = null;
const reelSnap = () => !!hl && !hl.bg && screenSnap();
function screenSnap() {   // the screen as it is now, copied onto REEL_SNAP (the camera's far-shot cross-fade takes it too)
  try {
    const c = REEL_SNAP || (REEL_SNAP = cvMake('other'));
    const k = TOUCH && gfxMode() === 'AUTO' ? 0.5 : 1, w = Math.ceil(canvas.width * k), h = Math.ceil(canvas.height * k);   // (half size on a phone: it is only ever a fading cross-fade)
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    c.getContext('2d').drawImage(canvas, 0, 0, w, h); snapUnbright(c);
    c._ann = ANN_S.rect ? ANN_S.rect.slice() : null;
    return true;
  } catch (e) { return false; }
}
function reelSnapFree() { if (REEL_SNAP) { freeCanvas(REEL_SNAP); REEL_SNAP = null; } }
function reelSnapDone() { if (!CAM_FADE.on && !(hl && hl.fx)) reelSnapFree(); }   // (a fade is over: the copy is one-use, made again at the next one)
function drawReelFx() {   // the short cross-fade a new clip (or a far-away part of the same play) comes in under
  if (!hl) return;
  if (hl.bg) { hl.fx = null; return; }   // (the end-of-game reel behind the result screen: straight cuts, no fades)
  const f = hl.fx; if (!f) return;
  const k = (performance.now() - f.t0) / ((f.soft ? HLREEL.crossNear : HLREEL.cross) * 1000);
  if (k >= 1 || !f.snap || !REEL_SNAP) { hl.fx = null; reelSnapDone(); return; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - smooth01(k);
  const R = REEL_SNAP._ann; if (R) { ctx.beginPath(); ctx.rect(0, 0, canvas.width, canvas.height); ctx.rect(R[0], R[1], R[2], R[3]); ctx.clip('evenodd'); }   // (the old bubble is never baked into the fade)
  ctx.drawImage(REEL_SNAP, 0, 0, canvas.width, canvas.height); ctx.restore();
}
// the end of the game: the whole game's best plays (HTS.game, kept while it was played) run behind the result screen, the same reel as halftime, looping
function hsEndReel() { choreFlush('hsEndReel');
  try {
    if (!hsOn() || tut || liteLevel() > 0 || SETTINGS.replays === 'NONE' || !htOn('highlights')) { HTS.game = []; return; }
    hsCollect(rec);
    const list = hsPick(HTS.game.filter(c => c.frames), HLREEL.endBudget, HLREEL.endClips);
    HTS.game = list;   // (only the reel's own tapes stay in memory)
    if (!list.length) return;
    for (const c of list) c.top = false;   // (no second run of the best one: it loops anyway)
    hlOpen(list, 'half', true);
  } catch (e) { console.warn('end reel', e); HTS.game = []; }
}
function hsPitch(r) { for (const k in sfxCtl) if (/cheer|boo|crowd|ooh|disappoint/i.test(k)) { try { const a = sfxCtl[k].a; if (a && !a.paused) a.playbackRate = r; else if (a && r === 1) a.playbackRate = 1; } catch (e) {} } }
function hsClip(d) { if (!hl || hl.mode !== 'half') return; hl.again = false; hlPlay(hl.i + d, d); }   // the reel's next / previous clip (past the last one the list closes and the show moves on)
function hlClose() {
  if (!hl) return;
  if (hl.mode === 'half' && !hl.bg) annClear();   // (the reel's last line goes with it)
  if (hl.bg) reelBgFree();   // (the result screen's half-size reel canvas)
  hlKitsBack();
  const L = hl.live, half = hl.mode === 'half', bg = hl.bg, si = hl.mode === 'saved' ? hl.i : -1;
  hl = null; reelSnapFree();
  if (bg) HTS.game = [];   // (the end-of-game reel is over: its tapes are let go)
  hsCrowd(1);   // (a crowd clip slowed by the reel goes back to its own pitch)
  sbApply(L.sb); game.over = L.over; game.pendingQuarter = L.pendingQuarter;
  ({ qb, rb, ols, recs, dl, back7, fgExit, los, lineToGain, down, state, rec, msg, runner, popups, impacts } = L);
  for (const [p, d] of L.ps) Object.assign(p, d);
  Object.assign(ball, L.ball);
  [camX, camY, zoom, userZoom, passPull] = L.cam;
  if (MATCH) applyKits();
  if (half) hsAdvance();   // (a halftime clip list is over, or was skipped: on to the next segment)
  if (si >= 0) galBack(si);   // (the gallery's tapes: back to the gallery, on the page of the last one shown)
}
// --- halftime show (presentation only: nothing here touches a score, the clock or any roll). At the Q2 -> Q3 break (halfOK) a skippable show plays its segments in
// order: HIGHLIGHTS (the first half's best plays of either team as a cut-up, played with the highlight player (hl mode 'half'); title cards when replays are
// off, and stat cards for simulated drives, which have no frames), AROUND THE LEAGUE (the league tapes banked on the menus, then the cards), HISTORIC STATS, QB COMPARISON,
// DEFENSE COMPARISON, MATCHUP SPOTLIGHT (canvas cards from the live first-half lines in PST + rosters). SETTINGS.halftime = master switch, SETTINGS.ht.<segment>
// = one each (htOn); an empty segment is dropped, no segments = straight to the second half. Off in the tutorial, online and two-player games; simulated
// games never get the break banner.
// The reel: every callout of a play is tagged (hsEv: when, kind, who) and the play scored at its end (hsScoreRec: yards, score, turnover, moments with caps,
// bonuses). While the half is played the HLREEL.pool best tapes are kept (hsCollect), each cut down to windows around its moments + a score's finish
// (hsTape: every HLREEL.skip-th frame, `cut` marks a jump). At the break hsBuild picks by score up to HLREEL.budget s with some variety and plays them in
// the order they happened: jump cuts in stepReplay, a director camera (HLREEL.cam: blocker / runner lead / push in / hit kick), slow motion on the 3 best
// (hsSpeed), the best one twice as the PLAY OF THE HALF with a freeze frame (hsFreeze / drawHsFreeze), per-clip skip (hsClip), pips, a lower third and the
// (drawHsClipUI). Everything is freed when the show ends.
const HLREEL = {
  pool: 12, minScore: 30,                                       // tapes kept while the half is played; a play needs this score to count
  budget: 70, cards: 4, maxClips: 10,                           // reel length in s; most text cards; most clips in the halftime reel
  gamePool: 14, endBudget: 90, endClips: 14,                    // the whole game's reel (behind the result screen): tapes kept while the game is played, its length in s, most clips
  defMin: 2,                                                    // the defense's best plays (picks, forced fumbles, big hits, sacks, break-ups) that always make a reel when there are any
  yd: 0.5, td: 40, longTd: 0.4, turnover: 45, fg: 0.8, fgBase: 15, fgFrom: 35,   // weights: per yard gained, a touchdown (+ per yard over 20), a turnover, a field goal (per yard over fgFrom)
  celebHype: 0.6, celebTail: 4.5, celebEv: ['pick', 'poWin', 'bowlWin'],   // a celebration this hyped (or a cast of 2+, or one of celebEv) is part of its play's clip: the tape runs on up to celebTail s past the whistle (never more), weight ev.celeb
  ev: { iconic: 45, spectacular: 40, moss: 35, tipcatch: 35, hit: 32, pbu: 28, move: 12, broken: 10, block: 12, celeb: 14 }, evCap: { move: 3, broken: 3 },   // per moment; a kind counts up to its cap in one play (default 1)
  air: { min: 0.9, pre: 0.5, post: 0.9, zoom: 0.84, w: 18 },    // a completed pass in the air min s or longer is shown from pre s before the throw to post s after the catch (the shot widens by zoom while it flies); w = its score
  smooth: { pan: 8, panCap: 70 * YD, zoom: 5.5, zoomCap: 3,   // (a tighter follow, was pan 6 / 60 yd, zoom 4.5 / 2.5)   // the director's springs: how fast the pan / the zoom settle (1/s; higher = tighter, lower = floatier) and their top speeds (px/s; zoom in e-folds a second)
            lead: 3, focus: 3.5, near: 2,                        // eases (1/s): the runner's lead turning on / with a cut, the hold on a blocker, the push-in when defenders close
            kickIn: 0.07, kickOut: 6 },                            // a hit's zoom kick swells over kickIn s, then dies away at kickOut /s
  cross: 0.4, crossNear: 0.3,                                  // s the last play's picture takes to fade away over the next one (a new clip / a far cut; a near cut inside one play)
  panYd: 10, angles: [1.12, 1.28, 1.02, 1.2],   // (closer, four angles)
  jump: { after: 0.8, gap: 2.5, lead: 1.6 },
  ring: { pre: 0.25, draw: 0.35, pop: 0.25, hold: 1.4, fade: 0.3, r: 0.9, font: 0.5 },   // the main man's pencil ring: from pre s before his moment, drawn on over `draw` s, the name tag pops over `pop` s, gone by hold s after (fading over `fade`); r = ring radius / font = tag text, in yd   // a long stretch with nothing in it: from `after` s past a clip's first moment, when the next one (the touchdown) is more than lead + gap s off, the reel cuts ahead to `lead` s before it (the far-cut fade; the tape is untouched)
              // parts of one play closer than panYd are joined by a camera pan, further by that fade; zoom of each part in turn (a new angle)
  pop: { td: [1, 1], pick: [0.95, 1], fumble: [0.9, 1], iconic: [0.8, 0, 1], spectacular: [0.85], moss: [0.8], tipcatch: [0.7], hit: [0.7, 0, 1], pbu: [0.7], move: [0.45, 0, 1], broken: [0.45], block: [0.4], celeb: [0.8, 1], def: [0.5] },   // the crowd at each moment: [level, two clips layered, the ooh first]
  bgPaper: 0.5,                                                 // how much of the result screen's paper covers the reel behind it (0 = none, 1 = hidden)
  bgEvery: 2, bgK: 0.5,                                         // the reel behind the result screen is drawn every bgEvery-th frame into a canvas bgK x the size (the paper over it hides the softness)
  bonus: { lead: 10, down: 6, star: 6 },                        // ties / takes the lead, a 3rd / 4th down converted, a Star Factor player (glow on) made the moment
  perKind: 3, perMan: 2, monster: 4,                            // variety: clips of one kind, clips of one player (unless he has `monster`+ qualifying plays)
  win: { td: [5, 0.8], pick: [1.6, 2.2], pickTd: [1.2, 0.8], fumble: [1.2, 1.4], hit: [1.0, 1.2], gain: [5, 0.4], fg: [2.5, 0.8] },   // seconds kept before / after the anchor (the whistle, or the moment itself)
  cut: { def: [0.8, 0.5], pick: [1.2, 0.6], fumble: [1.0, 0.8] },   // a clip is cut up: seconds kept before / after each of its moments, by kind
  fin: 1.3, finMin: 0.7, out: 0.6, join: 0.6, hold: 0, keyPre: 1.0, maxHard: 15,   // (keyPre = s kept before a trimmed clip's biggest moment; maxHard = the longest a clip ever runs)
            // a score also keeps its last fin s (cut back to finMin first when the clip runs long); every clip ends out s after the whistle; windows closer than join s become one; the last frame holds this long
  cam: { hold: 0.6, lead: 0.3, leadMax: 3 * YD, apex: 0.22, apexWin: 0.9, kick: 0.04, shake: 3, again: 1.2, freeze: 0 },   // the director: a block's moment holds on the blocker for hold s either side; the shot leads the runner by lead s of his speed (up to leadMax); it pushes in by apex around each moment (within apexWin s); a hit kicks the zoom + shakes the screen; the second run of the play of the half is again x closer and freezes on its moment for freeze s
  slow: { k: 0.3, win: 0.35, again: 0.6, pitch: 0.7 }, againWin: [0.6, 0.9], maxShows: 2,   // againWin = s before / after each moment the second run plays (the rest is cut); maxShows = most showings of one play in the halftime show (an instant replay counts)             // slow motion on the 3 best clips: speed at the moment, eased back over win s; the whole second run plays at again; the crowd clips' pitch while slow
  follow: { share: 0.55, tight: 1.2, open: 4, zoom: 1.35, lead: 0.25, man: 0.5, out: 0.8 },   // the follow shot: share of the clips that earn it (never two in a row); earned by the catcher's / picker's nearest man within tight yd at the catch, or open yd clear when the ball leaves; zoom = x tighter; lead = s of his speed; man = share of the way toward his nearest opponent; out = s it widens back after the catch
  nearIn: 1.5 * YD, nearOut: 7 * YD, punch: 0.35, maxSecs: 11, skip: 2, maxFrames: 460, zoom: 1.35, pan: 0.5,   // zoom = extra zoom on the reel, pan = camera follow ease (how fast it tracks the ball)                      // a clip's longest window; keep every n-th frame; most frames a clip holds
};
const HALFTIME = { preSecs: 6, cardSecs: 14, leagueMax: 4, pace: 2, gapW: 10 };   // a card stays this long unless NEXT; league cards; first-half stat x pace = on pace for a high; rating gap weight in the matchup pick
const HTS = { clips: [], cards: [], game: [] };   // (game = the whole game's pool for the end-of-game reel; a tape taken for both pools is one shared object)   // the reel so far: clips (tapes or, with replays off, titles only) and simulated-drive cards
let HT = null;                          // the show playing: { segs, i, t0, after, skip }
const LGHL_KEY = 'pocketPasser.lgHL';   // per franchise slot: one best-stat-line per simulated league game, last 2 weeks
let LGHL = [];
const htOn = k => SETTINGS.halftime !== false && !(k === 'league' && typeof LEAGUE !== 'undefined' && LEAGUE && LEAGUE.ft && LEAGUE.ft.g <= 1 && !exhibition) && (   // (no AROUND THE LEAGUE in a rookie's first game)
  !SETTINGS.ht || SETTINGS.ht[k] !== false);   // every halftime segment is on unless its settings row turns it off
const HS_EV = [[/^(INTERCEPTED|PICK SIX)/, 'pick'], [/FUMBLE|PUNCHED OUT|SCOOP/, 'fumble'], [/ICONIC/, 'iconic'], [/HELMET CATCH|SPECTACULAR|ONE-HAND|LAYOUT GRAB|SHOESTRING GRAB|SNAGGED/, 'spectacular'], [/MOSS|RIPPED AWAY|CAUGHT IN TRAFFIC/, 'moss'], [/BOOM|KNOCKOUT|TRUCKED|SACKED|BLOCKED/, 'hit'], [/^(BROKEN UP|BATTED DOWN|TIPPED|(SWATTED|PUNCHED|JARRED) LOOSE)$/, 'pbu'], [/^(HURDLE|STIFF ARM|JUKED|ANKLES BROKEN|SPUN AWAY|SPIN MOVE)$/, 'move'], [/^BROKEN TACKLE$/, 'broken'], [/^PANCAKE$/, 'block']];   // (first match wins)
const hsEventKind = text => { for (const [rx, k] of HS_EV) if (rx.test(String(text))) return k; return null; };
// a moment of the play being taped: when, what kind, and who (his index in allPlayers(), the order the frames keep)
function hsEv(k, p) { if (!k || !rec || rec.replaying || tut) return; (rec.ev || (rec.ev = [])).push({ t: rec.t, k, i: p ? allPlayers().indexOf(p) : -1 }); crowdApex(k, p); }
// his line so far this game, one short string (PST's live line; '' for a nobody or before his first stat)
function hsStat(s) {
  const e = s && PST[s.name], g = e && e.games[e.games.length - 1];
  if (!g || !pstGame || g.id !== pstGame.id) return '';
  const td = n => n ? `, ${n} TD` : '', G = s.group;
  if (G === 'QB') return `${g.pc}/${g.pa}, ${g.py} YDS${td(g.pt)}${g.pi ? `, ${g.pi} INT` : ''}`;
  if (G === 'RB') return g.ca || !g.rc ? `${g.ca} CAR, ${g.cy} YDS${td(g.ct)}` : `${g.rc} REC, ${g.ry} YDS${td(g.rt)}`;
  if (G === 'WR' || G === 'TE') return `${g.rc} REC, ${g.ry} YDS${td(g.rt)}`;
  if (G === 'K') return `${g.fg}/${g.fa} FG`;
  if (G === 'OL') return '';
  return [g.tk && `${g.tk} TKL`, g.sk && `${g.sk} SACK${g.sk > 1 ? 'S' : ''}`, g.ic && `${g.ic} INT`].filter(Boolean).join(', ');
}
const hsTn = t => t && NFL[t] ? shortName(t) : (t || '-');
const hsClock = () => `Q${Math.min(game.quarter, 4)} ${Math.floor(game.secs / 60)}:${String(Math.floor(game.secs % 60)).padStart(2, '0')}`;
const hsOn = () => !tut && !ONL.on && !(twoP && !twoP.ai) && !pracLive();   // (no highlight tape in a practice drill)
// a live play ended (endPlay): its highlight score and what kind of clip it makes
function hsScoreRec(text, next, kind) {
  perfNote('hsScoreRec');   // (FRAME TIMES spike tag)
  try { if (!(rec && rec.replaying) && game && game.quarter >= 4 && season && !exhibition && !tut) postDecNote(text, next, kind); } catch (e) {}   // (the Post's game-winning / losing play, see postDecider)
  const blk = /BLOCK/i.test(String(text));   // (a blocked punt / PAT / field goal always makes a highlight)
  if (!rec || rec.replaying || rec.hl || !hsOn() || (patMode !== null && !blk) || !htOn('highlights')) return;   // (every quarter: the first half feeds the halftime reel, the whole game the one behind the result screen)
  const W = HLREEL, ev = rec.ev || [], has = k => ev.find(e => e.k === k);
  const td = kind === 'td', to = kind === 'turnover' || /INTERCEPT|FUMBLE|PICK SIX/i.test(text), fg = kind === 'fg';
  let gain = 0;
  if (!to && !rec.st && Number.isFinite(next)) gain = Math.max(0, Math.min(100, Math.round(((td ? FIELD : next) - los) / YL)));
  let s = gain * W.yd + (td ? W.td + Math.max(0, gain - 20) * W.longTd : 0) + (to ? W.turnover : 0);
  if (fg) s += W.fgBase + W.fg * Math.max(0, Math.round((FIELD - los) / YL) + 17 - W.fgFrom);
  const cnt = {}; for (const e of ev) { const w = W.ev[e.k]; if (!w) continue; cnt[e.k] = (cnt[e.k] || 0) + 1; if (cnt[e.k] <= (W.evCap[e.k] || 1)) s += w; }
  // a long completion: the throw is part of the clip (from the release until the ball is in his hands)
  const th = [...ev].reverse().find(e => e.k === 'throw'), ct = th && ev.find(e => e.k === 'catch' && e.t > th.t), air = th && ct && !to && ct.t - th.t >= W.air.min ? [th.t, ct.t] : null;
  if (air) s += W.air.w;
  if (blk && !has('hit')) s += W.ev.hit;
  const ap = allPlayers(), wOf = e => W.ev[e.k] || (e.k === 'pick' || e.k === 'fumble' ? W.turnover : 0);
  const apex = ev.filter(e => wOf(e)).map(e => ({ ...e })), top = apex.reduce((a, e) => (!a || wOf(e) > wOf(a) ? e : a), null);
  // bonuses: the score ties it / takes the lead (an offense's points aren't on the board yet here, a return's six already is), a 3rd / 4th down converted, a glowing Star Factor man
  const defSix = /PICK SIX|SCOOP|RETURN TD/.test(text), add = td ? 6 : fg && patMode === null ? 3 : 0;
  if (add && game.blue <= game.red && game.blue + add >= game.red) s += W.bonus.lead;
  else if (defSix && game.red - 6 <= game.blue && game.red >= game.blue) s += W.bonus.lead;
  if (down >= 3 && !to && !fg && !rec.st && patMode === null && (td || (Number.isFinite(next) && next >= lineToGain))) s += W.bonus.down;
  if (apex.some(e => e.i >= 0 && xfGlowLive(ap[e.i]))) s += W.bonus.star;
  const pick = has('pick'), fum = has('fumble'), big = ev.find(e => W.ev[e.k]);
  const type = td || (defSix && pick) ? (pick ? 'pickTd' : 'td') : pick ? 'pick' : fum ? 'fumble' : big ? 'hit' : fg ? 'fg' : 'gain';
  const head = String(text || '').split('\n')[0].split('  -  ')[0].toUpperCase().slice(0, 34);
  // who it's about (the top moment's man, else whoever has the ball, the kicker on a field goal), his line so far, and whose good play it was
  const tp = top && top.i >= 0 ? ap[top.i] : null, car = fg ? rb : runner || (playCatcher && playCatcher.hasBall ? playCatcher : null);
  const man = tp && !((type === 'td' || type === 'gain') && car && tp.team !== car.team) ? tp : car || tp, src = man && man.src;   // (a score / gain clip is the carrier's: never the defender he beat)
  const offGood = to ? false : td || fg || gain > 0 || !tp ? true : tp.team === 'off';
  if (SL.on && (td || to || big)) slFlash(td ? 4 : 3);   // (a play the reel rates: the sideline cameras)
  rec.hs = { score: s, type, six: defSix, title: `${head}  -  ${hsClock()}`,
    apex, kind: top && W.ev[top.k] ? top.k : type, who: src && src.name ? src.name : '', stat: src ? hsStat(src) : '', fav: offGood === !aiOff() ? 'you' : 'opp',
    q: game.quarter, air, ci: ct ? ct.i : -1, ct: ct && !to ? ct.t : null, tt: th ? th.t : null, def: !offGood, tal: hsTal() };   // (ci = the catcher: the Post's photo of a catch; tal = the booth's tallies of the play, for the reel's named line)
}
// the booth's tallies of this play, kept on the clip (ANN_S.pl is reset at the next snap): hurdles, moves by kind, the escape spin, a cross-body throw
function hsTal() { const P = ANN_S.pl, mv = P.mv; return { br: P.br || 0, hu: P.hu || 0, mv: mv ? { ...mv } : null, spin: !!P.spin, cross: !!P.cross, race: !!P.race }; }
const HS_MOVE = { juke: 'juke', spin: 'spin move', truck: 'truck', stiff: 'stiff arm' };
function hsMoveWord(c) {   // the move the reel's line names: what the tallies say he did, else what kind of clip it is
  const t = c.tal || {}, mv = t.mv;
  if (t.hu >= 2) return 'double hurdle'; if (t.hu) return 'hurdle';
  if (mv) { const k = Object.keys(mv).sort((a, b) => mv[b] - mv[a])[0]; if ((t.br || 0) >= 3) return 'run'; if (HS_MOVE[k]) return HS_MOVE[k]; }
  if (t.spin) return 'escape'; if (t.cross) return 'throw'; if (t.race) return 'run';
  return { pick: 'pick', pickTd: 'pick six', fumble: 'strip', fg: 'kick', hit: 'hit', spectacular: 'catch', moss: 'catch', tipcatch: 'catch', pbu: 'breakup', block: 'block', td: 'touchdown' }[c.kind] || (/TOUCHDOWN/.test(c.title || '') ? 'touchdown' : null);
}
// the tape is complete (or about to be replaced): keep its apex window if it's one of the best so far (copies, so the live tape can go)
function hsCollect(r) {
  const m = r && r.hs;
  if (!m || m.done || r.replaying || r.hl) return;
  m.done = true;
  { const c = hsCelOf(r), W = HLREEL; if (c) { m.cel = c; m.score += W.ev.celeb; m.apex = [...(m.apex || []), { t: c.t, k: 'celeb', i: -1 }]; } }   // (a big celebration: noted by celebBegin, after the whistle that scored the play)
  if (m.score < HLREEL.minScore * styleX('reel') || !htOn('highlights') || !hsOn()) { r.hsJob = null; return; }
  const { lowH, lowG, inH, inG } = hsWhere(m, m.score);
  if (!inH && !inG) { r.hsJob = null; return; }
  const e = { score: m.score, title: m.title, label: r.label || '', kind: m.kind, who: m.who, stat: m.stat, fav: m.fav, apex: m.apex || [], def: !!m.def, shows: r.played ? 1 : 0, air: m.air, ci: m.ci, type: m.type, stk: m.stk || null, stv: m.stv || null };   // (air / ci / type: the Post's photos pick their frame from them)   // (shows: the live instant replay already showed it once; one that plays after this is counted in startReplay via r.hsClip)
  r.hsClip = e;
  if (SETTINGS.replays !== 'NONE' && r.cast && r.castLive && r.frames && r.frames.length >= 10) { try { Object.assign(e, hsTape(r, m)); } catch (err) {} }
  if (e.frames && e.frames.length < 10) delete e.frames;   // (nothing usable on the tape: a title card at most, never a clip)
  if (inH) { HTS.clips.push(e); if (lowH) HTS.clips.splice(HTS.clips.indexOf(lowH), 1); }
  if (inG && e.frames) { HTS.game.push(e); if (lowG) HTS.game.splice(HTS.game.indexOf(lowG), 1); }   // (the whole game's reel: tapes only)
  r.hsJob = null;
}
function hsCelOf(r) { const c = r.cel, W = HLREEL; return c && (c.hy >= W.celebHype || c.n > 1 || W.celebEv.includes(c.ev)) ? c : null; }   // (a big celebration: noted by celebBegin, after the whistle that scored the play)
// a full pool drops its weakest clip for a better one (never one of the last defMin defensive clips): the pools are the cap on what is kept in memory
function hsLow(L, cap) { if (L.length < cap) return null; const nd = L.filter(c => c.def).length, C = L.filter(c => !c.def || nd > HLREEL.defMin); return (C.length ? C : L).reduce((a, c) => (c.score < a.score ? c : a)); }
function hsWhere(m, score) { const half = (m.q || 1) <= 2, lowH = half ? hsLow(HTS.clips, HLREEL.pool) : null, lowG = hsLow(HTS.game, HLREEL.gamePool); return { lowH, lowG, inH: half && !(lowH && score <= lowH.score), inG: liteLevel() === 0 && !(lowG && score <= lowG.score) }; }
// the hsPrep chore (queued before the hsCollect one): copies the frames hsTape will cut, a few ms a frame, onto r.hsJob; hsTape uses them only if its cut is the same frames
function hsPrep(r, until) {
  const m = r && r.hs;
  if (!m || m.done || r.replaying || r.hl || SETTINGS.replays === 'NONE' || !r.cast || !r.castLive || !r.frames || r.frames.length < 10) return false;
  if (!r.hsJob) {
    const c = hsCelOf(r), score = m.score + (c ? HLREEL.ev.celeb : 0);
    if (score < HLREEL.minScore * styleX('reel') || !htOn('highlights') || !hsOn()) return false;
    const w = hsWhere(m, score); if (!w.inH && !w.inG) return false;
    const S = hsTapeSel(r, m, c || m.cel); if (!S) return false;
    r.hsJob = tapeCopyInit(r); r.hsJob.sel = S.sel;
  }
  return !tapeCopyStep(r.hsJob, r.hsJob.sel, until);
}
// the reel's pick: the defense's best first (defMin), then by score until it is budget s or maxClips long, with some variety (kinds, players); shown in the
// order they happened. Fewer plays that qualify = a shorter reel, never padded. The best one is the play of the half, the 3 best get slow motion.
function hsPick(pool, budget, maxClips) { choreFlush('hsPick');
  const R = HLREEL, byScore = [...pool].sort((a, b) => b.score - a.score), best = new Set(), nKind = {}, nMan = {}, all = {};
  for (const c of pool) if (c.who) all[c.who] = (all[c.who] || 0) + 1;
  let secs = 0;
  const take = c => { best.add(c); nKind[c.kind] = (nKind[c.kind] || 0) + 1; if (c.who) nMan[c.who] = (nMan[c.who] || 0) + 1; secs += c.secs || 0; };
  for (const c of byScore.filter(c => c.def).slice(0, R.defMin)) take(c);
  for (const c of byScore) {
    if (best.has(c)) continue;
    if (secs >= budget || best.size >= maxClips) break;
    if ((nKind[c.kind] || 0) >= R.perKind || (c.who && (nMan[c.who] || 0) >= R.perMan && all[c.who] < R.monster)) continue;
    take(c);
  }
  byScore.filter(c => best.has(c)).forEach((c, i) => { c.top = i === 0; c.slow = i < 3; });
  const out = pool.filter(c => best.has(c));
  let last = false;   // (the follow shot: hsFollowOf picked the clips that earn it; here never two in a row)
  for (const c of out) { c.folOn = !!c.fol && !last; last = c.folOn; }
  return out;
}
function hsTape(r, m) {
  const S = hsTapeSel(r, m, m.cel); if (!S) return null;
  const { sel, wins } = S, len = ws => ws.reduce((s, w) => s + Math.max(0, w.b - w.a), 0);
  let J = r.hsJob; r.hsJob = null;
  if (!J || J.sel.length !== sel.length || J.sel.some((f, i) => f !== sel[i])) { J = tapeCopyInit(r); J.sel = sel; }   // (hsPrep's copy, when it is of the same frames)
  tapeCopyStep(J, sel, Infinity);
  const cast = J.cast, frames = J.out;
  for (let i = 1; i < frames.length; i++) if (frames[i].t - frames[i - 1].t > 0.25) frames[i].cut = true;   // (a gap between two windows: stepReplay jumps it)
  const t0 = frames.length ? frames[0].t : 0;
  const fol = S.fol, a0 = fol && frames.length ? S.a0 : null;
  return { fol, a0, secs: len(wins), apex: (m.apex || []).filter(e => e.t >= t0 && wins.some(w => e.t >= w.a && e.t <= w.b)).map(e => ({ ...e })), frames, kits: r.kits, sl: r.sl, cast, shape: r.castShape, field: r.field, sb: r.sb && { ...r.sb, blue: game.blue, red: game.red }, td: m.type === 'td' || m.type === 'pickTd', mine: false };
}
// the follow shot's man (hsTapeSel, once a clip): the receiver who caught it, the defender who picked it or the one who tipped / broke it up, when the tape
// shows tight coverage at that moment or a man wide open when the ball left; a share of those (rolled on the clip's title, so the reel is the same every time
// and the game's random numbers are untouched). null = the normal shot. { i (his index in the cast), t1 (the catch / pick / tip) }
function hsFollowOf(cast, frames, m) {
  const F = HLREEL.follow, ev = m.apex || [], pk = ev.find(e => e.k === 'pick'), tp = !pk && m.ct == null ? ev.find(e => e.k === 'pbu' && cast[e.i] && cast[e.i].team === 'def') : null, d = pk || tp;
  const i = d ? d.i : m.ci, t1 = d ? d.t : m.ct;
  if (i == null || i < 0 || t1 == null || !cast[i] || !frames.length) return null;
  let h = 0; const title = String(m.title); for (let k = 0; k < title.length; k++) h = (h * 31 + title.charCodeAt(k)) >>> 0;
  if ((h % 1000) / 1000 >= F.share) return null;
  const at = t => { let f = frames[0]; for (let k = 0; k < frames.length && frames[k].t <= t; k++) f = frames[k]; return f; };
  const sep = f => { const ps = f.players, me = ps && ps[i]; if (!me) return Infinity; let d = Infinity; for (let j = 0; j < ps.length; j++) if (ps[j] && cast[j] && cast[j].team !== cast[i].team) d = Math.min(d, Math.hypot(ps[j].x - me.x, ps[j].y - me.y)); return d / YD; };
  const tight = sep(at(t1)) <= F.tight, open = !pk && m.tt != null && sep(at(m.tt)) >= F.open;
  return tight || open ? { i, t1 } : null;
}
function hsTapeSel(r, m, cel) {   // (hsTape's cut: which frames, cheap; cel = the big celebration whose tail it keeps)
  const W = HLREEL, fr = r.frames, n = r.cast.length, end = r.doneAt != null ? r.doneAt : fr[fr.length - 1].t;
  if (fr.some(f => tapeN(f) !== n)) return null;
  // the cut: one window per moment, plus the finish of a score (the last yards and the goal-line cross); no moment at all = one window up to the whistle.
  // Nothing after end + out: no pile, no celebration.
  const stop = end + W.out, wOf = e => W.ev[e.k] || W.turnover;
  const stopC = cel && cel.t < fr[fr.length - 1].t ? Math.max(stop, Math.min(fr[fr.length - 1].t, end + W.celebTail)) : stop;   // (a big celebration: its tail is kept, capped)
  const raw = (m.apex || []).filter(e => e.k !== 'celeb').map(e => { const [pre, post] = W.cut[e.k] || W.cut.def; return { a: e.t - pre, b: Math.min(stop, e.t + post), w: wOf(e) }; }).filter(w => w.b > w.a);
  if (!raw.length) raw.push({ a: end - (W.win[m.type] || W.win.gain)[0], b: stop, w: Infinity });
  if (m.air) raw.push({ a: m.air[0] - W.air.pre, b: Math.min(stop, m.air[1] + W.air.post), w: W.air.w });   // (the throw: the ball followed from the release into his hands)
  const fin = ['td', 'pickTd', 'fg'].includes(m.type) || m.six ? { a: end - W.fin, b: stop, w: Infinity, fin: true } : null;
  if (fin) raw.push(fin);
  // ONE unbroken window per play (no jump cuts inside it: a pick is shown with its whole return, a catch with the run after it, a sack to the whistle): from the
  // earliest moment's lead-in to the whistle. A long one loses its front first, but never its biggest moment.
  const topE = (m.apex || []).reduce((a, e) => (!a || wOf(e) > wOf(a) ? e : a), null), keyT = topE ? topE.t : m.air ? m.air[0] : end;
  let a = Math.max(fr[0].t, Math.min(...raw.map(w => w.a)));
  if (stop - a > W.maxSecs) a = Math.min(stop - W.maxSecs, keyT - W.keyPre);
  a = Math.max(a, stop - W.maxHard, fr[0].t);
  const a0 = a, fol = hsFollowOf(r.cast, fr, m);
  if (fol) a = Math.max(stop - W.maxHard, fr[0].t);   // (a follow shot rides his man from the snap: the tape opens a moment before it)
  let wins = [{ a, b: stopC }];
  let sel = fr.filter(f => f.t >= a && f.t <= stopC);
  if (sel.length < 10) { sel = fr.filter(f => f.t <= stop).slice(-60); wins = sel.length ? [{ a: sel[0].t, b: sel[sel.length - 1].t }] : []; }
  sel = sel.filter((f, i) => i % W.skip === 0 || i === sel.length - 1).slice(-W.maxFrames);
  return { sel, wins, fol, a0 };
}
// a simulated play of the other team's drive (simAdvance): no frames, so only a stat card, scored the same way
function hsSimPlay(l) {
  const s = l && l.stat;
  if (!s || s.kick || s.xp || simGame || simFast || !hsOn() || game.quarter > 2 || !htOn('highlights')) return;
  const W = HLREEL, td = !!s.td, to = s.flag === 'int' || s.flag === 'fumble', gain = to || s.sacked || s.incompl ? 0 : Math.max(0, s.gain || 0);
  const sc = gain * W.yd + (td ? W.td + Math.max(0, gain - 20) * W.longTd : 0) + (to ? W.turnover : 0);
  if (sc < W.minScore) return;
  HTS.cards.push({ score: sc, sim: true, title: `${String(l.t || '').replace(/\s+/g, ' ').toUpperCase().slice(0, 46)}  -  ${hsClock()}`, label: sim && sim.team ? `${hsTn(teamOf(sim.team))} DRIVE (SIMULATED)` : 'SIMULATED DRIVE' });
  if (HTS.cards.length > 8) HTS.cards.sort((a, b) => b.score - a.score).length = 8;
}
// one best stat line per simulated league game (pstSimGame): for the show's league cards of the following week
function lgHLAdd(g, wk, lines) {
  if (!season || exhibition || tut || !LEAGUE) return;
  const val = (p, l) => p.group === 'QB' ? l.py / 25 + l.pt * 6 : p.group === 'RB' ? l.cy / 12 + l.ct * 6 : p.group === 'WR' || p.group === 'TE' ? l.ry / 12 + l.rt * 6 : p.group === 'K' ? (l.fgl >= 45 ? l.fgl / 2 : 0) : OFF_GROUPS.includes(p.group) ? 0 : l.sk * 8 + l.ic * 10;
  let best = null;
  for (const [p, l] of lines) { const v = val(p, l); if (v > 0 && (!best || v > best.v)) best = { p, l, v }; }
  if (!best) return;
  const { p, l } = best, G = p.group, tm = (ROSTER[g.h] || []).includes(p) ? g.h : g.a;
  const text = G === 'QB' ? `${p.name} (QB) THROWS FOR ${l.py} YDS, ${l.pt} TD` : G === 'RB' ? `${p.name} (RB) RUSHES FOR ${l.cy} YDS${l.ct ? `, ${l.ct} TD` : ''}` : G === 'K' ? `${p.name} (K) HITS A ${l.fgl}-YD FIELD GOAL` : G === 'WR' || G === 'TE' ? `${p.name} (${G}) CATCHES FOR ${l.ry} YDS${l.rt ? `, ${l.rt} TD` : ''}` : l.ic ? `${p.name} (${p.tag}) PICKS OFF ${l.ic}` : `${p.name} (${p.tag}) GETS ${l.sk} SACKS`;
  const kind = G === 'QB' ? 'pass' : G === 'RB' ? 'rush' : G === 'K' ? 'fg' : G === 'WR' || G === 'TE' ? 'rec' : l.ic ? 'pick' : 'sack';   // (what the show's staged clip re-enacts; entries saved before this have none and get no clip)
  LGHL.push({ yr: LEAGUE.year, wk, h: g.h, a: g.a, hs: g.hs, as: g.as, team: tm, text, pn: p.name, grp: G, kind, v: Math.round(best.v) });
  LGHL = LGHL.filter(e => e.yr === LEAGUE.year && e.wk >= wk - 1);
}
// --- the show's flow
function hsBegin(after) {
  if (HT) return true;
  const quiet = () => { HTS.clips = []; HTS.cards = []; return false; };
  if (hsSkipNext) { hsSkipNext = false; return quiet(); }
  if (!hsOn() || game.over || game.quarter !== 2 || SETTINGS.halftime === false) return quiet();
  try { hsCollect(rec); } catch (e) {}
  let segs = [];
  try { segs = hsBuild(); } catch (e) { console.warn('halftime show', e); }
  if (!segs.length) return quiet();
  HT = { segs, i: -1, t0: 0, after, skip: false };
  hsAdvance();
  return !!HT;
}
function hsBuild() {
  const segs = [];
  if (htOn('highlights')) {
    // the reel: the best plays by score until it's HLREEL.budget s long, with some variety (kinds, players), shown in the order they happened.
    // Fewer plays that qualify = a shorter reel, never padded. The best one is the PLAY OF THE HALF, the 3 best get slow motion at their moment.
    const tapes = hsPick(HTS.clips.filter(c => c.frames), HLREEL.budget, HLREEL.maxClips);
    if (tapes.length) segs.push({ k: 'clips', list: tapes });   // (no BEST PLAYS list after the reel any more: drawHsCards stays for old shows only)
  }
  const add = (key, k, fn) => { if (!htOn(key)) return; let d = null; try { d = fn(); } catch (e) { console.warn('halftime ' + k, e); } if (d) segs.push({ k, data: d }); };
  // around the league: the cards are built once (their SO FAR scores are rolled); the tapes banked on the menus go first
  let lg = null; if (htOn('league')) { try { lg = hsLeague(); } catch (e) { console.warn('halftime league', e); } }
  if (htOn('league') && lgShowOk() && LG_TAPES.size) { const L = []; for (const v of LG_TAPES.values()) L.push(...v); segs.push({ k: 'clips', list: lgOrder(L), lg: true }); }
  if (MATCH.playoff && po && htOn('road')) { let d = null; try { d = pgPath(true); } catch (e) { console.warn('halftime road', e); } if (d) segs.push({ k: 'road', data: d }); }   // (THE ROAD HERE in AROUND THE LEAGUE's place)
  if (showsShort()) return segs.filter(s => s.k === 'clips');   // (SHORT: the reel and AROUND THE LEAGUE's banked tapes)
  add('league', 'league', () => lg); add('historic', 'hist', hsHistoric); add('qb', 'qb', hsQB); add('def', 'def', hsDef); add('match', 'match', hsMatch);
  return segs;
}
function hsAdvance() {
  if (!HT) return;
  if (HT.i >= 0 && !HT.skip) camFadeStart();   // (the canvas still holds the last picture: it fades away over whatever comes next)
  HT.i++; HT.t0 = performance.now(); HT.flip = false;
  if (HT.skip || HT.i >= HT.segs.length) return hsEnd();
  const s = HT.segs[HT.i];
  if (s.k === 'clips') { const snap = HT.i > 0 && CAM_FADE.on; hlOpen(s.list, 'half'); if (snap && hl) hl.fx = { t0: performance.now(), snap: true }; }
}
// the league reel's order: grouped by game (games in a week-seeded order, next week's opponent's game, else the best one, last), offense / defense taking turns inside a game,
// never the same kind twice in a row where a swap can avoid it, the best clip last. The first clip of each game carries the lower-third (c.lt).
function lgOrder(L) {
  if (L.length < 2) { for (const c of L) c.lt = 1; return L; }
  let sd = ((LEAGUE.year || 1) * 131 + (season ? season.week : 0) * 977) >>> 0; const rnd = () => { sd = (sd * 1103515245 + 12345) >>> 0; return ((sd >>> 8) & 0xffff) / 0x10000; };
  const G = new Map(); for (const c of L) { const k = (c.lgI && c.lgI.gk) || '?'; if (!G.has(k)) G.set(k, []); G.get(k).push(c); }
  const nw = L.find(c => c.lgI && c.lgI.nw), top = L.reduce((a, c) => (c.score > a.score ? c : a), L[0]), bk = ((nw || top).lgI && (nw || top).lgI.gk) || '?';
  const best = G.get(bk).reduce((a, c) => (c.score > a.score ? c : a));
  const games = [...G.keys()].filter(k => k !== bk).map(k => [k, rnd()]).sort((a, b) => a[1] - b[1]).map(x => x[0]); games.push(bk);
  const out = [];
  for (const k of games) {
    const g = G.get(k).sort((a, b) => a.score - b.score); if (k === bk) { g.splice(g.indexOf(best), 1); g.push(best); }
    const o = g.filter(c => !c.def), d = g.filter(c => c.def), seq = [], last = k === bk ? g.pop() : null;
    let pd = out.length ? !!out[out.length - 1].def : rnd() < 0.5;
    for (const c of g) { if (c === last) continue; const pool = (pd ? o : d).filter(x => x !== last && !seq.includes(x)), alt = (pd ? d : o).filter(x => x !== last && !seq.includes(x)), x = pool[0] || alt[0]; if (!x) break; seq.push(x); pd = !!x.def; }
    for (const c of g) if (c !== last && !seq.includes(c)) seq.push(c);
    if (last) seq.push(last);
    seq[0].lt = 1; for (let i = 1; i < seq.length; i++) seq[i].lt = 0;
    out.push(...seq);
  }
  for (let i = 1; i < out.length - 1; i++) if (out[i].kind === out[i - 1].kind) { for (let j = i + 1; j < out.length - 1; j++) if (out[j].kind !== out[i - 1].kind && (out[j].lgI && out[j].lgI.gk) === (out[i].lgI && out[i].lgI.gk) && !out[j].lt && !out[i].lt) { const t = out[i]; out[i] = out[j]; out[j] = t; break; } }
  return out;
}
// a league clip's score bug (quarter + the score before the snap, from lgI) on every clip, and the game's lower-third on its first one (both teams + the
// real final, NEXT WEEK on next week's opponent's game) for LG_TAPE.ltS s; each baked once (ctxBake) on the clip's first frame
function lgLowerThird(c) {
  if (!c || !c.lg || !c.lgG || !c.lgI || !rec || !c.frames || !c.frames[0]) return;
  if (!c.lt || rec.rt - c.frames[0].t > LG_TAPE.ltS) return;
  if (!c.ltB) { const g = c.lgG, y = H - 150, N = COACH_NOTE, txt = `${hsTn(g.a)} ${g.as}  @  ${hsTn(g.h)} ${g.hs}`;   // (a yellow sticky note, the tour / tip look)
    c.ltB = ctxBake(8, y - 20, 450, 96, () => { ctx.save(); ctx.translate(230, y + 30); ctx.rotate(N.tilt); ctx.translate(-210, -30);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(4, 5, 420, 60); ctx.fillStyle = N.paper; ctx.fillRect(0, 0, 420, 60); ctx.fillStyle = 'rgba(200,170,40,0.35)'; ctx.fillRect(180, -8, 60, 16);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = N.ink; ctx.font = 'bold 22px monospace'; ctx.fillText(txt, 14, 22, 392);
      ctx.fillStyle = 'rgba(40,34,20,0.7)'; ctx.font = 'bold 14px monospace'; ctx.fillText(c.lgI.nw ? 'NEXT WEEK' : 'FINAL (LAST WEEK)', 14, 46); ctx.restore(); }); }
  const b = c.ltB, a = Math.min(1, (LG_TAPE.ltS - (rec.rt - c.frames[0].t)) / 0.4);
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.drawImage(b, b._x, b._y, b._w, b._h); ctx.restore();
}
function hsEnd() { if (HT && PFS && !PFS.n) camFadeStart(); if (hl && hl.list) for (const c of hl.list) if (c) { if (c.ltB) { freeCanvas(c.ltB); c.ltB = null; } } if (PFS && !PFS.n) PFS = null; if (!exhibition && HT && !HT.pre) LG_TAPES.clear(); const a = HT && HT.after; if (HT && performance.now() - showEscAt < 600) paused = false; HT = null; HTS.clips = []; HTS.cards = []; if (a) a(); }   // (a franchise game's show lets the league clips go here: the tapes are the biggest thing the show holds; a Quick Play game's or the tape sandbox's leaves them for the franchise's game)
function hsNext() { if (!HT || HT.wait && !HT.skip) return; if (hl && hl.mode === 'half') hlClose(); else hsAdvance(); }
let hsSkipNext = false;   // Esc on the halftime banner / card: the show is skipped before it starts
let showEscAt = -1e9;  // when Esc last skipped a pregame / halftime show
function hsSkip() { if (!HT) return; showEscAt = performance.now(); HT.skip = true; hsNext(); }
function hsTick() { if (!HT || HT.wait || hl) return; const el = performance.now() - HT.t0, T0 = (HT.pre ? HALFTIME.preSecs : HALFTIME.cardSecs) * 1000;
  if (!HT.flip && el >= HALFTIME.preSecs * 500 && HT.segs[HT.i] && HT.segs[HT.i].k === 'qb') { HT.flip = true; camFadeStart(); }   // (the QB card's second man: a camera jump)
  if (el <= T0) return;
  if (HT.pre && HT.i === HT.segs.length - 1 && el < T0 + PREGAME_FIELD.holdMax * 1000 && pgBusy()) return;   // (the last pregame card covers the loading; a skip still skips)
  hsAdvance(); }   // (the pregame cards move on by themselves after preSecs; a click anywhere skips one)
function hsBarClick(pt) { }   // (no NEXT / FINISH button any more: cards move on by themselves, a click anywhere = next, SKIP is a hold: HSK)
// hold to skip the pregame / halftime show, the cold open's way (COLD.skip: time, zone, touch size, a still finger): hold the bottom right corner,
// hold Esc, or on touch a finger held still anywhere. A tap never skips (it is still NEXT). Pointer logic in 14 (before TAP_DEFER), tick from frame().
const HSK = { at: 0, f: null, ptr: null };   // at = when the hold began (0 = none), f = the pointer holding { id, x, y, zone, moved }, ptr = where it is (the ring round it)
const hsShowOn = () => !!HT && (!hl || (hl.mode === 'half' && !hl.bg));
const hsHoldZone = () => ({ x: W + PAD - COLD.skip.w, y: H - COLD.skip.h, w: COLD.skip.w + PAD, h: COLD.skip.h });
function hsHoldTick() { if (!HSK.at) return; if (!hsShowOn()) { HSK.at = 0; HSK.f = null; return; } if (performance.now() - HSK.at >= COLD.skip.ms) { HSK.at = 0; HSK.f = null; hsSkip(); } }
function hsHoldDraw(onlyHeld) {
  const k = HSK.at ? Math.min(1, (performance.now() - HSK.at) / COLD.skip.ms) : 0;
  if (onlyHeld && !k) return;
  if (k) menuMoving = true;
  const tk = TOUCH ? COLD.skip.touchK : 1;
  holdRingDraw({ cx: W + PAD - 34 * tk, cy: TOUCH ? H - HS_TOUCH.strip / 2 : H - 22, R: TOUCH ? COLD.skip.r * HS_TOUCH.ringText : COLD.skip.r * tk, k, tk: TOUCH ? HS_TOUCH.ringText : tk, label: TOUCH ? 'hold anywhere to skip' : 'hold or Esc to skip', ink: RES.line, ptr: HSK.f && !HSK.f.zone ? HSK.ptr : null });
}
// the hold-to-skip ring (shared: the cold open's coldSkipDraw and the shows'): a faint pencil circle, filled clockwise in gold as k goes 0 -> 1
function holdRingDraw(o) {
  const { cx, cy, R, k, tk = 1, label, ink = '#f4f1e4', ptr } = o;
  ctx.save(); ctx.globalAlpha = k ? 1 : 0.55;
  if (label) cText(label, cx - R - 10, cy, 15 * tk, ink, { align: 'right', seed: 2 });
  ctx.save(); ctx.globalAlpha *= 0.5; cLine(cEll(cx, cy, R, R, 20), ink, 2 * tk, 801, 1, true); ctx.restore();
  if (k) { cLine(cEll(cx, cy, R, R, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k), '#ffd94a', 4.5, 802);
    if (ptr) cLine(cEll(ptr.x, ptr.y, 30, 30, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k), '#ffd94a', 4, 803); }   // (the ring round the finger / cursor)
  ctx.restore();
}
// the show's bottom strip on TOUCH (the footer and the hold-to-skip live in it, off the field's numbers and men): its height, the footer's and the skip label's size x the laptop's
const HS_TOUCH = { strip: 62, foot: 24, ringText: 1.6 };
function drawHsBar() {
  ctx.save();
  const onF = hsOnField(HT.segs[HT.i]);
  if (TOUCH) {
    if (onF) { ctx.fillStyle = 'rgba(8,14,20,0.66)'; ctx.fillRect(-PAD, H - HS_TOUCH.strip, W + 2 * PAD, HS_TOUCH.strip); } else paperStrip(H - HS_TOUCH.strip, HS_TOUCH.strip + 10);
    ctx.font = `bold ${HS_TOUCH.foot}px monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = onF ? '#f6f3e8' : RES.line;
    ctx.fillText(`${HT.pre ? 'PREGAME' : 'HALFTIME'} SHOW ${HT.i + 1} / ${HT.segs.length}    TAP FOR NEXT`, 24 - PAD, H - HS_TOUCH.strip / 2, W - 440);
    hsHoldDraw(); ctx.restore(); return;
  }
  if (!onF) paperStrip(H - BOT_BAR - 2, BOT_BAR + 12);   // (no strip, outlined text) (paper theme: a torn notebook strip, not the dark game bar)

  ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.line;
  { const t = `${HT.pre ? 'PREGAME' : 'HALFTIME'} SHOW ${HT.i + 1} / ${HT.segs.length}     ${hl && hl.mode === 'half' ? 'CLICK / ENTER next clip     BACKSPACE previous' : 'CLICK ANYWHERE FOR THE NEXT SCREEN'}`;
    if (onF) pfOut(t, W / 2 - 120, H - BOT_BAR / 2, '#f6f3e8', 4, W - 400); else ctx.fillText(t, W / 2 - 120, H - BOT_BAR / 2, W - 400); }
  hsHoldDraw();
  ctx.restore();
}
function drawHsClipUI() {   // over a clip: nothing but the announcers' corner on the halftime reel. No bar, ticker, title card, pips or name strip (click / Enter = next clip, Backspace = the last one, hold Esc = skip the show)
  drawReelFx();
  if (hl && hl.mode === 'half' && !hl.bg) try { lgLowerThird(hl.list[hl.i]); } catch (e) {}   // (a league game's first clip: teams + final)
  if (hl && hl.mode === 'half' && !hl.bg) annDraw();
  if (hl && hl.mode === 'half' && !hl.bg) hsHoldDraw(true);   // (only the ring while a skip is being held: nothing else is drawn over a reel)
}
// the reel's furniture: pips (one box per clip, the current one filling) just above the bottom bar, and a lower-third name strip on the left above them
// --- the segments' data (all from live first-half lines and the rosters)
function hsLines() {   // everyone with a line in this game: { name, e, g (zero-filled), p (roster player), team, me }
  if (!pstGame) return [];
  const out = [];
  for (const [name, e] of Object.entries(PST)) {
    const g = e.games[e.games.length - 1]; if (!g || g.id !== pstGame.id) continue;
    const mine = (ROSTER[MATCH.you] || []).find(s => s.name === name), p = mine || (ROSTER[MATCH.opp] || []).find(s => s.name === name);
    if (p) out.push({ name, e, g: { ...PST_BLANK(), ...g }, p, team: mine ? MATCH.you : MATCH.opp, me: !!mine });
  }
  return out;
}
const hsBest = (arr, f) => arr.reduce((m, x) => (!m || f(x) > f(m) ? x : m), null);
// a first-half score built from real scoring plays near the expected points: mostly TD + PAT and field goals, the odd missed PAT / two-pointer, safeties almost never
const HALF_SCORES = [[7, 0.56], [3, 0.36], [6, 0.03], [8, 0.04], [2, 0.01]];
function halfPts(exp) {
  let pts = 0;
  for (let n = 0; n < 8 && pts < exp - 1.5; n++) {
    let r = Math.random(), s = 7;
    for (const [v, w] of HALF_SCORES) { if ((r -= w) <= 0) { s = v; break; } }
    if (pts + s > exp + 4 && Math.random() < 0.6) s = 3;   // (close to the mark: a field goal more likely than another touchdown)
    pts += s;
  }
  return pts;
}
const lgShowOk = () => !!season && !exhibition && !!LEAGUE && !MATCH.playoff;   // AROUND THE LEAGUE belongs to a franchise's regular-season game only (not a Quick Play game, the tape sandbox or the playoffs)
function hsLeague() {
  if (!lgShowOk()) return null;
  const wk = season.week, sched = season.sched && season.sched[wk - 1];
  const cards = [], star = t => hsBest([...startersOf(t)].filter(p => p.name && OFF_GROUPS.includes(p.group) && p.group !== 'K'), p => p.stars || 0);
  if (sched) {
    const open = sched.filter(g => g.hs == null && g.h !== season.team && g.a !== season.team)
      .map(g => ({ g, w: teamStars(g.h).off + teamStars(g.a).off + teamStars(g.h).def + teamStars(g.a).def })).sort((x, y) => y.w - x.w).slice(0, HALFTIME.leagueMax);
    for (const { g } of open) {   // (their games are simmed now with the week's own sim, the half score taken from that final, naming only a star on the leading roster)
      let pre = SIM_PRE.get(g);   // (this week's real result, rolled now and kept for the week's sim: the half is part of that final)
      if (!pre) { const f = { h: g.h, a: g.a }; simGameScore(f); pre = { hs: f.hs, as: f.as, hh: Math.min(f.hs, halfPts(f.hs * (0.4 + Math.random() * 0.2))), ah: Math.min(f.as, halfPts(f.as * (0.4 + Math.random() * 0.2))) }; SIM_PRE.set(g, pre); }
      const hp = pre.hh, ap = pre.ah;
      const lead = hp >= ap ? g.h : g.a, s = star(lead);
      cards.push({ h: g.h, a: g.a, hs: hp, as: ap, tag: 'SO FAR', text: hp === ap ? 'ALL TIED AT THE HALF' : `${hsTn(lead)} LEADS AT THE HALF`, sub: s && hp !== ap ? `${s.name} (${s.tag}) LEADING THE WAY` : '' });
    }
  }
  for (const e of LGHL) if (e.yr === LEAGUE.year && e.wk === wk - 1 && cards.length < HALFTIME.leagueMax) cards.push({ h: e.h, a: e.a, hs: e.hs, as: e.as, tag: 'LAST WEEK  -  FINAL', text: e.text, sub: '', kind: e.kind });
  return cards.length ? cards : null;
}
// --- league tapes: REAL plays for AROUND THE LEAGUE. On a still franchise menu (no game of yours in memory: game.over), each featured game of last week
// (lgGames) is played as real snaps between its two teams in a sandboxed scrimmage: the computer runs both sides (the twoP.ai flip, DEF.idle 0), the offense
// taking turns. Each try is stepped headless with update() for LG_TAPE.ms a frame, taped by the normal recorder and scored by hsScoreRec; a game keeps its best
// (hsPick), and stops trying once it has LG_TAPE.perGame clips. The games take turns, fewest clips first, so each has one before any gets a second. Between slices everything the menus read is swapped back (lgSwap), so no screen ever sees the sandbox; a game of yours
// starting drops the job. LG_SAND gates the side effects inside a slice (player stats, goals, Star Factor events, injuries, celebrations); sound is muted.
// Halftime only plays the banked tapes back (hsBuild) and frees them in hsEnd.
const LG_TAPE = { ms: 10, msTouch: 5, photoGap: 300, idleMs: 300, dt: 1 / 50,   // ms = sandbox time a frame (msTouch on a phone), dt = its step; idleMs = no tape work within this many ms of any press / key (mtAnyT); photoGap = ms between two league photos
  maxT: 16, tries: 8, games: 3, perGame: 2, secs: 14, ltS: 3.2,   // maxT = s a try may run; tries = snaps a game; games = featured games a week; perGame / secs = most clips and reel seconds a game keeps; ltS = s the lower-third stays up
  mix: ['pass', 'rush', 'pass', 'pick', 'rush', 'pass', 'sack', 'pass'] };   // the situation family of each try in turn (LG_SIT)
// the situation a try starts in, per family, picked with lgPick (never the same one inside this week's job or last week's): yd = their yard line from their
// own goal [lo, hi], down, toGo (yards to go, 0 = goal to go), q = quarter [lo, hi], t = share of that quarter still on the clock [lo, hi]. The sandbox score is
// that game's real final scaled by the time gone.
const LG_SIT = {
  rush: { goalLine: { yd: [96, 98], down: 1, toGo: 0, q: [1, 4], t: [0.15, 0.9] }, short3: { yd: [42, 58], down: 3, toGo: 2, q: [1, 4], t: [0.2, 0.9] },
    backed: { yd: [4, 12], down: 1, toGo: 10, q: [1, 3], t: [0.3, 0.9] }, open: { yd: [28, 62], down: 1, toGo: 10, q: [1, 4], t: [0.2, 0.9] }, second: { yd: [30, 66], down: 2, toGo: 6, q: [2, 4], t: [0.2, 0.8] } },
  pass: { long3: { yd: [30, 60], down: 3, toGo: 9, q: [1, 4], t: [0.2, 0.9] }, redZone: { yd: [80, 90], down: 2, toGo: 7, q: [1, 4], t: [0.2, 0.9] },
    deepShot: { yd: [35, 45], down: 1, toGo: 10, q: [1, 4], t: [0.3, 0.9] }, twoMin: { yd: [40, 65], down: 2, toGo: 8, q: [2, 2], t: [0.08, 0.25] }, late: { yd: [45, 70], down: 1, toGo: 10, q: [4, 4], t: [0.1, 0.3] } },
  pick: { late3: { yd: [30, 55], down: 3, toGo: 10, q: [4, 4], t: [0.1, 0.5] }, redZone: { yd: [80, 92], down: 2, toGo: 6, q: [1, 4], t: [0.2, 0.9] }, mid: { yd: [35, 60], down: 2, toGo: 9, q: [1, 3], t: [0.2, 0.9] } },
  sack: { long3: { yd: [25, 55], down: 3, toGo: 11, q: [1, 4], t: [0.2, 0.9] }, second: { yd: [30, 60], down: 2, toGo: 10, q: [1, 4], t: [0.2, 0.9] }, twoMin: { yd: [40, 60], down: 1, toGo: 10, q: [2, 2], t: [0.08, 0.25] } },
};
LG_SIT.rec = LG_SIT.pass;
let LG_SAND = false, LGJ = null;
const LG_TAPES = new Map();
const LG_MEM = { cur: [], prev: [] };   // the situations this week's job and last week's used ('tag:option')
function lgPick(tag, opts) {
  const M = LG_MEM, key = o => tag + ':' + o;
  let c = opts.filter(o => !M.cur.includes(key(o)) && !M.prev.includes(key(o)));
  if (!c.length) c = opts.filter(o => !M.cur.includes(key(o)));
  if (!c.length) c = opts;
  const o = c[Math.floor(Math.random() * c.length)];
  M.cur.push(key(o)); return o;
}
function lgGames() {   // last week's featured games: next week's opponent's game (nw: shown last, tagged NEXT WEEK), then upsets, then the biggest lines
  if (!season || exhibition || !LEAGUE || MATCH.playoff) return null;
  const wk = season.week, me = season.team, ns = season.sched && season.sched[wk - 1], ng = ns && ns.find(g => g.h === me || g.a === me);
  const nx = ng ? (ng.h === me ? ng.a : ng.h) : null, tot = t => { const q = teamStars(t); return q.off + q.def; }, G = new Map();
  for (const e of LGHL) {
    if (e.yr !== LEAGUE.year || e.wk !== wk - 1 || e.h === me || e.a === me || !NFL[e.h] || !NFL[e.a]) continue;
    const k = e.h + ':' + e.a, g = G.get(k);
    if (!g || (e.v || 0) > (g.e.v || 0)) G.set(k, { h: e.h, a: e.a, hs: e.hs, as: e.as, e, nw: !!nx && (e.h === nx || e.a === nx) });
  }
  const rank = g => { const win = g.hs >= g.as ? g.h : g.a, lose = win === g.h ? g.a : g.h; return (g.nw ? 2e6 : 0) + (g.hs !== g.as && tot(win) < tot(lose) ? 1e6 : 0) + (g.e.v || 0); };
  const L = [...G.values()].sort((a, b) => rank(b) - rank(a)).slice(0, LG_TAPE.games);
  return L.length ? L : null;
}
// a franchise menu that may bank tapes: nothing of yours in play, no show, reel, page turn or settings over it (today's gates kept)
const lgMenuOk = () => !!results && !!season && !exhibition && !tut && !ONL.on && !suspended && game.over && !MATCH.playoff && !HT && !hl && !settingsOpen && !crumple
  && htOn('league') && SETTINGS.replays !== 'NONE' && liteLevel() < 2;
const LG_VARS = [
  [() => exhibition, v => { exhibition = v; }], [() => results, v => { results = v; }], [() => twoP, v => { twoP = v; }], [() => simMode, v => { simMode = v; }],
  [() => tossWinner, v => { tossWinner = v; }], [() => highlights, v => { highlights = v; }], [() => lastRec, v => { lastRec = v; }], [() => rec, v => { rec = v; }],
  [() => STATS, v => { STATS = v; }], [() => pgPending, v => { pgPending = v; }], [() => HT, v => { HT = v; }], [() => simGame, v => { simGame = v; }],
  [() => paused, v => { paused = v; }], [() => msg, v => { msg = v; }], [() => kick, v => { kick = v; }], [() => kickoff, v => { kickoff = v; }],
  [() => celebQ, v => { celebQ = v; }], [() => celebLive, v => { celebLive = v; }], [() => ud, v => { ud = v; }],
  [() => pendingBanner, v => { pendingBanner = v; }], [() => turnoverBanner, v => { turnoverBanner = v; }],
  [() => pstGame, v => { pstGame = v; }], [() => playPass, v => { playPass = v; }],   // (the result screen's player of the game reads pstGame)
];
function lgGrab() { return { v: LG_VARS.map(([g]) => g()), match: { ...MATCH }, game: { ...game }, hts: { clips: HTS.clips, cards: HTS.cards, game: HTS.game } }; }
function lgPut(S) {
  LG_VARS.forEach(([, s], i) => s(S.v[i]));
  for (const k of Object.keys(MATCH)) if (!(k in S.match)) delete MATCH[k];
  Object.assign(MATCH, S.match); applyKits();
  for (const k of Object.keys(game)) if (!(k in S.game)) delete game[k];
  Object.assign(game, S.game); Object.assign(HTS, S.hts);
}
function lgSwap(on) {
  const J = LGJ;
  if (on) {
    J.real = lgGrab(); J.knobs = { sd: SETTINGS.simDefense, idle: DEF.idle };
    if (J.sand) lgPut(J.sand);
    else { results = null; simMode = 'none'; HT = null; }
    if (!exhibition || !exhibition.lg) exhibition = { from: 'lg', lg: true, diff: 'NORMAL', saved: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home } };   // (a sandbox play that ended its 'game' cleared it, and the next try's start threw (forceInt))
    SETTINGS.simDefense = false; DEF.idle = 0; LG_SAND = true;
    J.awr = aiWantsRun; aiWantsRun = () => { const k = LGJ && LGJ.cur && LGJ.cur.kd; return k === 'rush' ? true : k ? false : J.awr(); };   // (the call fits the try's family; put back in the swap out)
  } else {
    LG_SAND = false; if (J.awr) { aiWantsRun = J.awr; J.awr = null; } J.sand = lgGrab(); lgPut(J.real); J.real = null;
    SETTINGS.simDefense = J.knobs.sd; DEF.idle = J.knobs.idle;
  }
}
function lgTryStart(g) {
  const J = LGJ, n = J.n[J.i], kd = LG_TAPE.mix[n % LG_TAPE.mix.length], O = n % 2 ? g.a : g.h, D = O === g.h ? g.a : g.h;   // (the offense takes turns)
  twoP = null; simMode = 'none'; newGame(); STATS = newStats(); game.kickPending = null; game.quarter = 2; pgPending = false;   // (twoP cleared first: newGame would un-flip the last try's sides)
  Object.assign(MATCH, { you: D, opp: O, home: g.h === D ? 'you' : 'opp', playoff: null }); defaultKits();   // (twoPlayerBall flips the sides: the team in MATCH.opp before it has the ball)
  twoP = { flipped: false, to: 3, ai: true }; J.cur = { t: 0, kd };
  const ST = LG_SIT[kd], sn = lgPick('sit:' + kd, Object.keys(ST)), sit = ST[sn], rr = (a) => a[0] + Math.random() * (a[1] - a[0]);
  game.quarter = Math.round(rr(sit.q)); game.secs = Math.max(8, Math.round(QUARTER_SECS * rr(sit.t)));   // (the down, the clock and the score of a real moment in that game)
  const gone = Math.max(0.05, Math.min(1, ((game.quarter - 1) * QUARTER_SECS + QUARTER_SECS - game.secs) / (4 * QUARTER_SECS))), sc = t => { const f = (t === g.h ? g.hs : g.as) || 0, v = Math.min(f, Math.round(f * gone)); return v === 1 ? 0 : v === 4 ? 3 : v; };   // (no 1 or 4 on a board)
  game.blue = sc(D); game.red = sc(O);   // (blue = MATCH.you before the flip)
  twoPlayerBall(Math.round(rr(sit.yd)), []);
  if (sit.down !== 1 || sit.toGo !== 10) { nextLos = los; nextDown = sit.down; nextLtg = sit.toGo ? Math.min(FIELD, los + sit.toGo * YL) : FIELD; reset(); }   // (the down and distance before the line-up is read: one more reset, same slice)
  pendingBanner = null; turnoverBanner = null;   // (banners run on the wall clock: headless they would hold the snap for ever)
  Object.assign(J.cur, { D, O, sit: sn, yd: Math.round(los / YL), hs: sc(g.h), as: sc(g.a) });
}
function lgTryEnd(g) {   // the play is over: a good one joins the game's pool (its best few only), and after LG_TAPE.tries the game keeps its pick
  const J = LGJ, m = rec && rec.hs, C = J.cur || {};
  if (m && m.score >= HLREEL.minScore * styleX('reel') && rec.cast && rec.castLive && rec.frames && rec.frames.length >= 10) {
    const tm = m.def ? C.D : C.O, tag = lgTag(m, rec.ev || [], C), head = String(m.title || '').split('  -  ')[0] || 'BIG PLAY';
    let c = null;
    try { c = Object.assign({ score: m.score, title: `${hsTn(tm)}  -  ${tag || head}`, label: tag || head, kind: m.kind, who: m.who, stat: '', fav: 'you', apex: m.apex || [], def: !!m.def, lg: true, lgH: tm === g.h,
      lgG: g, lgI: { sit: C.sit || null, q: game.quarter, hs: C.hs, as: C.as, gk: g.h + ':' + g.a, nw: g.nw }, slow: true, top: false, shows: 0, air: m.air, ci: m.ci, type: m.type }, hsTape(rec, m)); } catch (err) { c = null; }
    if (c && c.frames && c.frames.length >= 10) J.pool[J.i].push(c);
  }
  lgTried(g);
}
function lgTried(g) {   // (a try is over, kept or not) the game is done at its clips or its tries; the next game's turn: fewest clips, then fewest tries (-1 = all done)
  const J = LGJ; J.n[J.i]++; J.cur = null;
  if (J.n[J.i] >= LG_TAPE.tries || J.pool[J.i].length >= LG_TAPE.perGame) lgTake(J.i);
  let k = -1;
  J.list.forEach((x, i) => { if (!J.done[i] && (k < 0 || (J.pool[i].length - J.pool[k].length || J.n[i] - J.n[k]) < 0)) k = i; });
  J.i = k;
}
function lgTake(i) { const J = LGJ, g = J.list[i], keep = J.pool[i].length ? hsPick(J.pool[i], LG_TAPE.secs, LG_TAPE.perGame) : []; if (keep.length) { LG_TAPES.set(g.h + ':' + g.a, keep); PHOTO_LGQ.push({ e: g.e, clip: keep[0] }); } J.done[i] = true; J.pool[i] = []; }
// a clip's label from what hsScoreRec tagged (null = its own headline)
const LG_TAG_TXT = { gain: 'BIG GAIN', hit: 'BIG HIT', fg: 'FIELD GOAL', td: 'TOUCHDOWN' };
function lgTag(m, ev, C) {
  const t = m.type, has = k => ev.some(x => x.k === k);
  if (t === 'pickTd') return 'PICK SIX'; if (t === 'pick') return 'INTERCEPTED'; if (t === 'fumble') return 'FUMBLE FORCED';
  if (t === 'td') return (C && C.yd >= 80) ? 'RED ZONE SCORE' : 'LONG TOUCHDOWN';
  if (has('pbu')) return 'PASS BROKEN UP';
  if (C && C.sit && /3$/.test(C.sit) && (t === 'hit' || has('sack'))) return 'THIRD DOWN STOP';
  return has('sack') ? 'SACKED' : LG_TAG_TXT[t] || null;
}
function lgTapeTick() {   // (frame(), every frame: starts / steps / pauses / drops the job)
  mtWatch();
  // nothing heavy during the matchup entrance (mtSettled), the game warm-up goes first (warmDone), and ONE heavy item a frame:
  // the game list, a try's start (newGame), a slice of steps, a clip kept (hsTape), a photo shot, or a photo's levels + encode
  if (LGJ && (exhibition || !game.over || !season)) { LGJ.pool.forEach((p, i) => { if (p.length) lgTake(i); }); LGJ = null; }   // (a game of yours started: the job is dropped, the try in play with it (the real newGame rebuilt the engine); every game keeps the good plays it already has)
  if ((PHOTO_LGQ.length || PHOTO_LGF) && !lgMenuOk()) { PHOTO_LGQ.length = 0; PHOTO_LGF = null; }
  if (!lgMenuOk() || !mtSettled() || !warmDone() || (typeof pageTurning === 'function' && pageTurning()) || performance.now() - mtAnyT < LG_TAPE.idleMs) return;   // (a menu that isn't still: paused, never dropped)
  if (PHOTO_LGF || PHOTO_LGQ.length && performance.now() - PHOTO_LGT >= LG_TAPE.photoGap) { photoLgTick(); mtHeavyT = performance.now(); return; }   // (a found tape's picture for the Post: its own frame, a gap between two)
  if (!LGJ) {
    const key = `${LEAGUE.year}:${season.week}`; if (LG_TAPE.done === key) return;
    let list = null; try { list = lgGames(); } catch (err) {}
    if (!list) return;   // (no games banked for this week yet: tried again on a later menu frame, the week is not marked done)
    LG_TAPE.done = key; LG_TAPES.clear(); LG_MEM.prev = LG_MEM.cur; LG_MEM.cur = [];   // (last week's situations are remembered)
    LGJ = { list, i: 0, n: list.map(() => 0), pool: list.map(() => []), done: [], cur: null, sand: null, real: null };
    mtHeavyT = performance.now(); return;
  }
  if (LGJ.i < 0) { LGJ = null; return; }
  lgSlice(); mtHeavyT = performance.now();
}
function lgSlice() {   // one frame's share: the sandbox in, ONE of: a try's start / a kept clip / plays stepped for the budget; the sandbox out
  const t0 = performance.now(), ms = typeof TUI !== 'undefined' && TUI.on ? LG_TAPE.msTouch : LG_TAPE.ms;
  lgSwap(true);
  try {
    const g = LGJ.list[LGJ.i], C = LGJ.cur;
    if (!C) lgTryStart(g);   // (newGame + kits + twoPlayerBall: a slice of its own)
    else if (C.end) lgTryEnd(g);   // (hsTape: a slice of its own)
    else while (performance.now() - t0 < ms) {
      update(LG_TAPE.dt); C.t += LG_TAPE.dt;
      const over = state === 'done' && rec && rec.doneT >= REPLAY_TAIL, bad = ['kick', 'punt', 'kickoff', 'sim'].includes(state) || fourthPending || game.over;
      if (over) { C.end = true; break; }
      if (bad || C.t > LG_TAPE.maxT) { lgTried(g); break; }
    }
  } catch (err) { console.warn('league tapes', err); LGJ.i = -1; }
  lgSwap(false);
}
// a doodle icon on a card (screen space): k = a DOODLE drawer, r = its half-size in px
// HISTORIC STATS = only men really chasing a record-book mark (rbList: the league book, and your franchise's for your men): tonight's game (first half
// x HALFTIME.pace vs the game record), his season (pace over RB.games, after RB.chaseWk games) or his career (in reach by the end of this season). Rows: name,
// team, one line, a pencil bar to the mark; HIST_CH.max rows, yours first. Nobody chasing = no segment (null).
const HIST_CH = { keys: { py: 'pass yds', pt: 'pass TD', cy: 'rush yds', ct: 'rush TD', ry: 'rec yds', rc: 'catches', rt: 'rec TD', sk: 'sacks', ic: 'picks', tk: 'tackles' }, max: 4, minK: 0.6 };
function histChase(list, half) {   // list = [{ name, team, me, g (tonight's line or null), all (career lines before tonight), seas (this season's before tonight) }]
  const out = [], P = HALFTIME.pace;
  for (const m of list) {
    let best = null;
    const books = m.me ? ['L', m.team] : ['L'];
    const top = (id, not) => { const c = RB_BY[id]; if (!c) return null; let t = null; for (const bk of books) { const e = rbList(c, bk).find(x => !not(x)); if (e && (!t || e.v < t.e.v)) t = { e, bk, c }; } return t; };   // (the easiest of the books he can break)
    const consider = (sc, k, cur, pace, T) => { if (!T || !(cur > 0) || cur >= T.e.v || pace < T.e.v) return; const q = cur / T.e.v; if (q < HIST_CH.minK && sc !== 'GAME') return; const sk = q + (pace / T.e.v - 1) * 0.3; if (!best || sk > best.sk) best = { sk, sc, k, cur, T }; };
    const sum = l => l.length ? pstSum(l) : null, S = sum(m.seas), A = sum(m.all);
    for (const k in HIST_CH.keys) {
      const now = m.g ? m.g[k] || 0 : 0;
      if (half && now > 0) consider('GAME', k, now, now * P, top('g_' + k, () => false));
      if (S && S.gp >= RB.chaseWk) { const cur = S[k] + now, gp = S.gp + (m.g ? 1 : 0); consider('SEASON', k, cur, cur / gp * RB.games, top('s_' + k, x => x.n === m.name && x.y === m.yr)); }
      if (A && A.gp) { const cur = A[k] + now, left = Math.max(0, RB.games - (S ? S.gp : 0) - (m.g ? 1 : 0)); consider('CAREER', k, cur, cur + A[k] / A.gp * left, top('c_' + k, x => x.n === m.name)); }
    }
    if (best) out.push({ ...best, name: m.name, team: m.team, me: m.me });
  }
  out.sort((a, b) => (b.me - a.me) || b.sk - a.sk);
  const rows = out.slice(0, HIST_CH.max).map(r => ({ name: r.name, team: r.team, me: r.me, prog: r.cur / r.T.e.v,
    line: `${rbFmt(r.T.c, r.cur)} ${HIST_CH.keys[r.k]}${r.sc === 'GAME' ? ' at the half' : ''}, record ${rbFmt(r.T.c, r.T.e.v)}`,
    tag: `${r.sc} RECORD  -  ${r.T.bk === 'L' ? 'LEAGUE' : hsTn(r.T.bk)}` }));
  return rows.length ? rows : null;
}
function hsHistoric() {
  const L = hsLines(); if (!L.length) return null;
  return histChase(L.map(x => { const all = pstGames(x.name).filter(g => g.id !== pstGame.id && g.yr); return { name: x.name, team: x.team, me: x.me, g: x.g, yr: pstGame.yr, all, seas: all.filter(g => g.yr === pstGame.yr) }; }), true);
}
function hsQB() {
  const L = hsLines(), pick = me => hsBest(L.filter(x => x.me === me && x.p.group === 'QB' && x.g.pa > 0), x => x.g.pa);
  const a = pick(true), b = pick(false);
  return a && b ? [a, b] : null;
}
function hsDef() {
  const L = hsLines(); if (!L.length) return null;
  const ty = game.ty, side = me => {
    const T = L.filter(x => x.me === me && !OFF_GROUPS.includes(x.p.group)), sm = k => T.reduce((n, x) => n + x.g[k], 0), team = me ? MATCH.you : MATCH.opp, o = ty && ty[me ? 'opp' : 'you'];
    return { team, sk: sm('sk'), ic: sm('ic'), tk: sm('tk'), yds: o ? o.rush + o.pass : null, stars: teamStars(team).def };
  };
  return [side(true), side(false)];
}
function hsMatch() {
  const L = hsLines(), out = [], W = HALFTIME.gapW;
  for (const me of [true, false]) {
    const O = L.filter(x => x.me === me), D = L.filter(x => x.me !== me), gap = (a, b) => Math.abs((a.p.stars || 0) - (b.p.stars || 0)) * W;
    const wr = hsBest(O.filter(x => ['WR', 'TE'].includes(x.p.group) && x.g.tg > 0), x => x.g.ry + 5 * x.g.rc), cb = hsBest(D.filter(x => ['CB', 'S'].includes(x.p.group) && x.g.ctg > 0), x => x.g.ctg + x.g.pd);
    if (wr && cb) out.push({ type: 'wrcb', o: wr, d: cb, s: gap(wr, cb) + wr.g.ry / 10 + wr.g.rc + cb.g.pd * 2 });
    const rb = hsBest(O.filter(x => x.p.group === 'RB' && x.g.ca > 0), x => x.g.cy), lb = hsBest(D.filter(x => x.p.group === 'LB' && x.g.tk > 0), x => x.g.tk);
    if (rb && lb) out.push({ type: 'rblb', o: rb, d: lb, s: gap(rb, lb) + rb.g.cy / 10 + rb.g.ca / 2 + lb.g.tk + lb.g.tfl * 2 });
  }
  return out.sort((a, b) => b.s - a.s)[0] || null;
}
// --- the pregame show: the same cards before the opening kickoff (HT.pre), built from ratings and the stat history instead of first-half lines
// (a season / career / best game from pstGames: nothing there = no numbers shown, never invented). SETTINGS.pregame = master, SETTINGS.pg.<segment>.
// newGame sets pgPending; frame() starts the show once the game screen is up. Off in the tutorial, test mode, online, two-player and simmed games.
let pgPending = false;
const pgOn = k => SETTINGS.pregame !== false && (!SETTINGS.pg || SETTINGS.pg[k] !== false);
function pgTry() {
  if (!pgPending || results || HT || hl || slotUI) return;
  pgPending = false;
  if (!hsOn() || simGame || simFast || SETTINGS.pregame === false || (exhibition && (exhibition.testId || exhibition.pcrCol)) || game.over) return;
  if (season && !exhibition && (LEAGUE.firstRun === 'game' && !LEAGUE.firstPlayed || LEAGUE.ft && LEAGUE.ft.g === 1)) return;   // (a franchise's first ever game / the field tutorial's game 1: straight to the kickoff)
  const segs = [], add = (key, k, fn) => { if (pgOn(key)) segs.push({ k, fn }); };   // (only listed here; each card's data is built in a frame of its own by pgWaitFrame)
  if (MATCH.playoff && po) { add('title', 'title', pgTitle); if (!showsShort()) { if (po.round >= 2) add('path', 'path', pgPath); if (po.round === PO_ROUNDS.length - 1) add('stars', 'stars', pgStars); } }   // (the round stamped, the runs, the bowl's stars)
  if (!showsShort() || !segs.length) { if (!showsShort()) add('historic', 'hist', pgHist), add('qb', 'qb', pgQB), add('def', 'def', pgDef); add('match', 'match', pgMatch); }
  if (showsShort() && segs.length > 1) segs.length = 1;   // (SHORT: one card)
  if (!segs.length) return;
  HT = { segs: [], jobs: segs, ji: 0, i: -1, t0: 0, after: null, skip: false, pre: true, wait: true };   // (wait = the cards' data and the scene are still being built, one item a frame, over the backdrop)
}
// (220 + 429 ms frames on the phone). Now: one card's data a frame, then the scene, then card 1; never in a frame gameWarm already worked in (mtHeavyT).
function pgWaitFrame() {
  const H0 = HT;
  if (performance.now() - mtHeavyT >= 8) {
    if (H0.ji < H0.jobs.length) { const j = H0.jobs[H0.ji++]; let d = null; try { d = j.fn(); } catch (e) { console.warn('pregame ' + j.k, e); } if (d) H0.segs.push({ k: j.k, data: d }); mtHeavyT = performance.now(); }
    else if (!H0.built) { H0.built = true; if (H0.segs.some(hsOnField)) { pfBuild(); PFS.wIn = null; } mtHeavyT = performance.now(); }
    else { H0.wait = false; if (!H0.segs.length) { HT = null; return; } hsAdvance(); }
  }
  pfBackdropDraw(1);
}
function pgBusy() {   // work the game still needs before its first frame: the last pregame card holds for it (PREGAME_FIELD.holdMax)
  if (!warmDone() || (typeof crowdJ !== 'undefined' && crowdJ)) return true;
  for (let i = 0; i < CHORE_Q.length; i++) if (!CHORE_Q[i].keep) return true;
  return false;
}
function pfBackdropDraw(a) {   // a plain turf sheet baked once (PAD-wide, rebaked when PAD changes): under the cards until the stands and the field exist
  let B = PFS_BG;
  if (!B || B._w !== W + 2 * PAD || B.dk !== darkOn()) {
    if (B) freeCanvas(B);
    B = PFS_BG = ctxBake(-PAD, 0, W + 2 * PAD, H, () => {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2f4a2b'); g.addColorStop(0.5, '#4a6e42'); g.addColorStop(1, '#2f4a2b');
      ctx.fillStyle = g; ctx.fillRect(-PAD, 0, W + 2 * PAD, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3;
      for (let i = -6; i <= 6; i++) { const x = W / 2 + i * 110; ctx.beginPath(); ctx.moveTo(x - 30, H * 0.18); ctx.lineTo(x + 30, H * 0.9); ctx.stroke(); }
    }, 'menu');
    B.dk = darkOn();
  }
  if (a <= 0) return;
  if (a < 1) { ctx.save(); ctx.globalAlpha = a; ctx.drawImage(B, B._x, B._y, B._w, B._h); ctx.restore(); }
  else ctx.drawImage(B, B._x, B._y, B._w, B._h);
}
let PFS_BG = null;
const pgTop = (t, grp) => hsBest([...startersOf(t)].filter(p => p.name && grp.includes(p.group)), p => p.stars || 0);
function pgStats(p) {   // his stat history: { all, seas } sums (null = none), best single-game value of a counter
  const yr = LEAGUE && season && !exhibition ? LEAGUE.year : -1, all = pstGames(p.name).filter(g => g.yr), seas = all.filter(g => g.yr === yr);
  return { all: all.length ? pstSum(all) : null, seas: seas.length ? pstSum(seas) : null, best: k => all.filter(g => !g.gp).reduce((m, g) => Math.max(m, g[k] || 0), 0) };
}
function pgHist() {   // (the same chase rows: season pace and career reach, no game line yet)
  const yr = LEAGUE && season && !exhibition ? LEAGUE.year : -1, list = [];
  for (const [me, t] of [[true, MATCH.you], [false, MATCH.opp]]) for (const p of startersOf(t)) if (p && p.name) { const all = pstGames(p.name).filter(g => g.yr); list.push({ name: p.name, team: t, me, g: null, yr, all, seas: all.filter(g => g.yr === yr) }); }
  return histChase(list, false);
}
function pgQB() {
  const q = t => { const p = pgTop(t, ['QB']); return p && { p, team: t, S: pgStats(p) }; }, a = q(MATCH.you), b = q(MATCH.opp);
  return a && b ? [a, b] : null;
}
function pgDef() {
  const side = t => {
    const avg = grp => { const l = [...startersOf(t)].filter(p => p.name && grp.includes(p.group)); return l.length ? l.reduce((n, p) => n + (p.stars || 0), 0) / l.length : 0; };
    let sk = 0, ic = 0, hist = false;
    for (const p of ROSTER[t] || []) if (!OFF_GROUPS.includes(p.group)) { const S = pgStats(p); if (S.seas) { hist = true; sk += S.seas.sk; ic += S.seas.ic; } }
    return { team: t, stars: teamStars(t).def, dl: avg(['DL']), lb: avg(['LB']), db: avg(['CB', 'S']), sk, ic, hist };
  };
  return [side(MATCH.you), side(MATCH.opp)];
}
function pgMatch() {
  const out = [], W = HALFTIME.gapW;
  for (const [me, t, u] of [[true, MATCH.you, MATCH.opp], [false, MATCH.opp, MATCH.you]]) {
    const mk = (p, tm, m) => ({ name: p.name, p, team: tm, me: m, g: pgStats(p).seas || PST_BLANK() });
    const wr = pgTop(t, ['WR']), cb = pgTop(u, ['CB']), rb = pgTop(t, ['RB']), lb = pgTop(u, ['LB']);
    if (wr && cb) out.push({ type: 'wrcb', o: mk(wr, t, me), d: mk(cb, u, !me), s: Math.abs(wr.stars - cb.stars) * W + wr.stars + cb.stars });
    if (rb && lb) out.push({ type: 'rblb', o: mk(rb, t, me), d: mk(lb, u, !me), s: Math.abs(rb.stars - lb.stars) * W + rb.stars + lb.stars });
  }
  return out.sort((a, b) => b.s - a.s)[0] || null;
}
// --- drawing the cards
// paper theme: a card is an index card / note taped onto the page (soft shadow, wobbly pencil edge, a strip of tape; tape < 0 = none)
function hsNote(x, y, w, h, tape = 0, fill = '#fffdf4') {
  ctx.save();
  ctx.fillStyle = 'rgba(40,25,5,0.16)'; ctx.fillRect(x + 4, y + 5, w, h);
  const sh = panelShape(w, h);
  ctx.beginPath(); sh.pts.forEach(([px, py], i) => i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.8; ctx.stroke();
  if (tape >= 0) { ctx.translate(x + w * (0.3 + 0.4 * ((tape * 37) % 10) / 10), y); ctx.rotate(((tape * 13) % 7 - 3) * 0.02); ctx.fillStyle = 'rgba(232,222,170,0.75)'; ctx.fillRect(-36, -9, 72, 18); }
  ctx.restore();
}
function hsFrame(title, sub) {
  paperBg();
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, W / 2, 36, 1100);
  const sc = twoP && twoP.flipped ? [game.red, game.blue] : [game.blue, game.red];
  ctx.fillStyle = RES.dim; ctx.font = 'bold 17px monospace';
  ctx.fillText(HT && HT.pre ? `${sub ? sub + '   -   ' : ''}PREGAME  ${hsTn(MATCH.you)} VS ${hsTn(MATCH.opp)}` : `${sub ? sub + '   -   ' : ''}HALFTIME  ${hsTn(MATCH.you)} ${sc[0]}  -  ${hsTn(MATCH.opp)} ${sc[1]}`, W / 2, 70, 1100);
  resPanel(40, 92, 1200, 548, [], RES.bright);
}
const HS_FIELD_K = ['hist', 'qb', 'def', 'match'];   // (halftime cards drawn on the field the pregame way)
const hsOnField = s => !!s && !!HT && (HT.pre || HS_FIELD_K.includes(s.k));
function drawHalfShow() {
  const s = HT.segs[HT.i]; if (!s) return;
  if (hsOnField(s)) pfFrame(s);   // (halftime's stat cards too) (the pregame show sits on the field: warmups, a scripted camera, floating numbers)
  else if (s.k === 'title' || s.k === 'path' || s.k === 'stars') { hsFrame(pfData(s).title || s.data.name || '', ''); pfCard(s, (performance.now() - HT.t0) / 1000); }
  else ({ cards: drawHsCards, league: drawHsLeague, hist: drawHsHist, qb: drawHsQB, def: drawHsDef, match: drawHsMatch, road: drawHsRoad })[s.k](s);
  if (HT) drawHsBar();   // (a staged league clip can end the show from its own draw)
  if (HT) { annShow(s); if (ANN_S.cur) { annDraw(H - (TOUCH ? HS_TOUCH.strip : BOT_BAR + 2) - ANN.pad); } }   // (the booth talks over each card, low left: its bottom edge ANN.pad above the show's strip)
  if (HT) hsTutDraw();
}
// the first halftime show he ever sees: three coach's notes (skip a clip, skip the show, turn shows off); once per account, never in a scrimmage or online
const HS_TUT = { key: 'pocketPasser.htTutDone', stepS: 3.2, t0: 0 };
function hsTutDraw() {
  if (HT.pre || exhibition || ONL.on || (hl && hl.bg)) return;
  if (HS_TUT.t0 < 0) return;
  if (!HS_TUT.t0) { let seen = true; try { seen = !!localStorage.getItem(HS_TUT.key); localStorage.setItem(HS_TUT.key, '1'); } catch (e) {} HS_TUT.t0 = seen ? -1 : performance.now(); if (seen) return; }   // (t0 -1 = seen: storage read once a session)
  const i = Math.floor((performance.now() - HS_TUT.t0) / 1000 / HS_TUT.stepS); if (i > 2) { HS_TUT.t0 = -1; return; }
  const t = !!TOUCH, z = hsHoldZone();
  const txt = i === 0 ? (t ? 'Tap to skip this clip' : 'Click to skip this clip') : i === 1 ? (t ? 'Hold still to skip it all' : 'Hold Esc to skip it all') : 'Settings, SHOWS turns these off';
  menuMoving = true;
  if (i === 1) { ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(z.x + (z.w - PAD) / 2, z.y + z.h / 2, z.w / 2, z.h / 2, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }   // (the corner to hold)
  ftNote(txt, i === 1 ? z.x - ftNoteW() - 16 : W / 2 - ftNoteW() / 2, i === 1 ? z.y - 150 : TOP_BAR + 80);
}
function drawHsCards(s) {
  hsFrame('HALFTIME HIGHLIGHTS', 'BEST PLAYS OF THE FIRST HALF');
  s.list.forEach((c, i) => {
    const y = 108 + i * 132;
    hsNote(60, y, 1160, 118, i);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = RES.gold; ctx.font = 'bold 56px monospace'; ctx.fillText(String(i + 1), 112, y + 59);
    ctx.textAlign = 'left'; ctx.fillStyle = RES.line; ctx.font = 'bold 30px monospace'; ctx.fillText(c.title, 170, y + 36, 1020);
    ctx.fillStyle = RES.dim; ctx.font = 'bold 18px monospace'; ctx.fillText(c.label || '', 170, y + 74, 1020);
    ctx.fillStyle = RES.dim; ctx.font = 'bold 14px monospace'; ctx.fillText(c.sim ? 'NO REPLAY: THEIR DRIVE WAS SIMULATED' : SETTINGS.replays === 'NONE' ? 'REPLAYS ARE OFF' : '', 170, y + 100, 1020);
  });
}
function drawHsLeague(s) {
  hsFrame('AROUND THE LEAGUE', 'THE OTHER GAMES THIS WEEK');
  s.data.forEach((c, i) => {
    const x = 60 + (i % 2) * 600, y = 108 + Math.floor(i / 2) * 266, w = 560, h = 250;
    hsNote(x, y, w, h, i);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillStyle = RES.gold; ctx.font = 'bold 14px monospace'; ctx.fillText(c.tag, x + w / 2, y + 18);
    drawLogo(c.h, x + 90, y + 84, 96); drawLogo(c.a, x + w - 90, y + 84, 96);
    ctx.fillStyle = RES.line; ctx.font = 'bold 54px monospace'; ctx.fillText(`${c.hs} - ${c.as}`, x + w / 2, y + 80);
    ctx.font = 'bold 16px monospace'; ctx.fillText(hsTn(c.h), x + 90, y + 150, 160); ctx.fillText(hsTn(c.a), x + w - 90, y + 150, 160);
    ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace'; ctx.fillText(c.text, x + w / 2, y + 190, w - 30);
    ctx.fillStyle = RES.dim; ctx.font = 'bold 15px monospace'; ctx.fillText(c.sub, x + w / 2, y + 220, w - 30);
  });
}
function drawHsHist(s) {   // (one row per record chase: name, team, one line, a pencil bar to the mark)
  hsFrame('HISTORIC STATS', 'CHASING THE RECORD BOOK');
  s.data.forEach((r, i) => {
    const y = 124 + i * 124;
    hsNote(56, y, 1168, 108, i, r.me ? '#fff1b8' : '#fffdf4');
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = RES.line; ctx.font = 'bold 26px monospace'; ctx.fillText(r.name, 80, y + 32, 380);
    ctx.fillStyle = RES.dim; ctx.font = 'bold 15px monospace'; ctx.fillText(hsTn(r.team), 80, y + 64, 380);
    ctx.fillStyle = RES.gold; ctx.font = 'bold 13px monospace'; ctx.fillText(r.tag, 500, y + 22, 680);
    ctx.fillStyle = RES.line; ctx.font = 'bold 22px monospace'; ctx.fillText(r.line, 500, y + 48, 690);
    pencilBar(500, y + 70, 680, 18, r.prog, r.me ? 'green' : undefined, 24, 7 + i);
  });
}
// two columns (yours / theirs) with the better number of each row highlighted: rows = [label, left text, right text, left value, right value, lowerIsBetter]
function hsCompareRows(rows, y0, step) {
  rows.forEach(([lab, tl, tr, vl, vr, low], i) => {
    const y = y0 + i * step, better = vl === vr ? 0 : (vl > vr) !== !!low ? -1 : 1;   // -1 left wins, 1 right wins
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillStyle = RES.dim; ctx.font = 'bold 15px monospace'; ctx.fillText(lab, 640, y, 250);
    [[330, tl, -1], [950, tr, 1]].forEach(([x, t, side]) => {
      const win = better === side;
      if (win) { ctx.fillStyle = 'rgba(63,138,90,0.22)'; ctx.fillRect(x - 130, y - 15, 260, 30); }
      ctx.fillStyle = win ? IN_GAME_PAPER.go : RES.line; ctx.font = `bold ${win ? 24 : 20}px monospace`; ctx.fillText(String(t), x, y, 250);
    });
  });
}
function hsPlayerHead(x, x2, p, team, y) {   // portrait, name, team and stars above a column
  drawPortrait(p, x, y, 4.2, team);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = RES.line; ctx.font = 'bold 24px monospace'; ctx.fillText(p.name, x, y + 20, 340);
  ctx.fillStyle = RES.dim; ctx.font = 'bold 15px monospace'; ctx.fillText(`${hsTn(team)}  ${p.tag}`, x, y + 44, 340);
  starsRow(x - 4.4 * 13, y + 68, p.stars, 13);
}
function drawHsQB(s) {
  hsFrame('QB COMPARISON', `${hsTn(MATCH.you)} VS ${hsTn(MATCH.opp)}`);
  const [a, b] = s.data;
  hsPlayerHead(330, 0, a.p, a.team, 255); hsPlayerHead(950, 0, b.p, b.team, 255);
  const pct = x => x.g.pc / Math.max(1, x.g.pa);
  const sp = x => x.S && x.S.seas, per = (x, k) => sp(x) ? Math.round(sp(x)[k] / Math.max(1, sp(x).gp) * 10) / 10 : null, show = v => v == null ? '-' : v;
  const pcts = x => sp(x) && sp(x).pa ? sp(x).pc / sp(x).pa : 0;
  const rows = HT.pre ? (sp(a) || sp(b) ? [['SEASON COMP %', sp(a) ? Math.round(pcts(a) * 100) + '%' : '-', sp(b) ? Math.round(pcts(b) * 100) + '%' : '-', pcts(a), pcts(b)],
    ['PASS YDS / GAME', show(per(a, 'py')), show(per(b, 'py')), per(a, 'py') || 0, per(b, 'py') || 0], ['TD / GAME', show(per(a, 'pt')), show(per(b, 'pt')), per(a, 'pt') || 0, per(b, 'pt') || 0],
    ['INT / GAME', show(per(a, 'pi')), show(per(b, 'pi')), per(a, 'pi') || 0, per(b, 'pi') || 0, true], ['SACKED / GAME', show(per(a, 'sq')), show(per(b, 'sq')), per(a, 'sq') || 0, per(b, 'sq') || 0, true]] : [])
    : [['COMP / ATT', `${a.g.pc}/${a.g.pa}`, `${b.g.pc}/${b.g.pa}`, pct(a), pct(b)], ['YARDS', a.g.py, b.g.py, a.g.py, b.g.py], ['TD', a.g.pt, b.g.pt, a.g.pt, b.g.pt],
    ['INTERCEPTIONS', a.g.pi, b.g.pi, a.g.pi, b.g.pi, true], ['SACKED', a.g.sq, b.g.sq, a.g.sq, b.g.sq, true]];
  if (!HT.pre) { hsCompareRows(rows, 400, 58); return; }   // (halftime: this game's lines only, no attribute points)
  hsCompareRows(rows, 376, 30);
  if (rows.length) { ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(200, 520); ctx.lineTo(1080, 520); ctx.stroke(); }
  hsCompareRows(['acc', 'pow', 'awr'].map(k => [attrName(a.p, k), `${hsRaw(a.p, k)}/15`, `${hsRaw(b.p, k)}/15`, hsRaw(a.p, k), hsRaw(b.p, k)]), rows.length ? 550 : 410, rows.length ? 32 : 60);
}
function drawHsDef(s) {
  hsFrame('DEFENSE COMPARISON', HT.pre ? 'RATINGS AND SEASON TOTALS' : 'FIRST-HALF TEAM DEFENSE');
  const [a, b] = s.data;
  [[330, a], [950, b]].forEach(([x, t]) => {
    drawLogo(t.team, x, 190, 120);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = RES.line; ctx.font = 'bold 26px monospace'; ctx.fillText(hsTn(t.team), x, 270, 340);
    if (HT.pre) starsRow(x - 4.4 * 16, 306, Math.round(t.stars * 2) / 2, 16);   // (stars only before the game: halftime shows what happened)
  });
  const f1 = n => n == null ? '-' : n;
  if (HT.pre) {
    hsCompareRows([['DEFENSE STARS', a.stars.toFixed(1), b.stars.toFixed(1), a.stars, b.stars], ['LINE (AVG STARS)', a.dl.toFixed(1), b.dl.toFixed(1), a.dl, b.dl], ['LINEBACKERS (AVG)', a.lb.toFixed(1), b.lb.toFixed(1), a.lb, b.lb],
      ['SECONDARY (AVG)', a.db.toFixed(1), b.db.toFixed(1), a.db, b.db], ...(a.hist || b.hist ? [['SEASON SACKS', a.sk, b.sk, a.sk, b.sk], ['SEASON INTS', a.ic, b.ic, a.ic, b.ic]] : [])], 364, 48);
    return;
  }
  hsCompareRows([['SACKS', a.sk, b.sk, a.sk, b.sk], ['INTERCEPTIONS', a.ic, b.ic, a.ic, b.ic], ['TACKLES', a.tk, b.tk, a.tk, b.tk],
    ['YARDS ALLOWED', f1(a.yds), f1(b.yds), a.yds == null ? 0 : a.yds, b.yds == null ? 0 : b.yds, true]], 370, 66);
}
const hsRaw = (p, k) => p.raw && p.raw[k] != null ? Math.max(0, Math.min(15, Math.round(p.raw[k]))) : 0;   // (an attribute out of 15, as on the player page)
function hsAttrBars(p, keys, x, y) {   // three ratings as labelled bars under a portrait
  keys.forEach((k, i) => {
    const yy = y + i * 30, v = hsRaw(p, k);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; ctx.font = 'bold 14px monospace'; ctx.fillText(attrName(p, k), x - 150, yy, 150);
    ctx.fillStyle = '#e4dcc6'; ctx.fillRect(x + 10, yy - 7, 140, 14); ctx.fillStyle = RES.gold; ctx.fillRect(x + 10, yy - 7, 140 * Math.min(1, v / 16), 14);
    ctx.fillStyle = RES.line; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'right'; ctx.fillText(String(v), x + 196, yy);
  });
}
function drawHsMatch(s) {
  const m = s.data, o = m.o, d = m.d, wr = m.type === 'wrcb';
  hsFrame('MATCHUP SPOTLIGHT', wr ? 'RECEIVER VS CORNER' : 'RUNNING BACK VS LINEBACKER');
  hsPlayerHead(330, 0, o.p, o.team, 252); hsPlayerHead(950, 0, d.p, d.team, 252);
  hsAttrBars(o.p, wr ? ['spd', 'ctc', 'agi'] : ['spd', 'bal', 'str'], 250, 384);
  hsAttrBars(d.p, wr ? ['spd', 'cov', 'tck'] : ['tck', 'spd', 'cov'], 870, 384);
  const g = o.g, h = d.g;
  if (HT.pre) {   // before the game: the season's numbers (none if there's no history) and who the ratings favour
    const has = o.g.gp !== undefined && (o.g.gp || 0) > 0, hd = (d.g.gp || 0) > 0, no = ['NO SEASON STATS', '', ''];
    const L = !has ? no : wr ? [`${g.rc} CATCHES`, `${g.ry} YDS`, `${g.rt} TD`] : [`${g.ca} CARRIES`, `${g.cy} YDS`, `${g.ct} TD`];
    const R = !hd ? no : wr ? [`${h.ic} INTERCEPTIONS`, `${h.pd} PASSES DEFENDED`, `${h.tk} TACKLES`] : [`${h.tk} TACKLES`, `${h.sk} SACKS`, `${h.tfl} FOR LOSS`];
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = RES.dim; ctx.font = 'bold 15px monospace'; ctx.fillText('THIS SEASON', 640, 480);
    ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace';
    for (let i = 0; i < 3; i++) { ctx.fillText(L[i], 330, 506 + i * 26, 400); ctx.fillText(R[i], 950, 506 + i * 26, 400); }
    const sum = (p, ks) => ks.reduce((n, k) => n + hsRaw(p, k), 0), so = sum(o.p, wr ? ['spd', 'ctc', 'agi'] : ['spd', 'bal', 'str']), sd = sum(d.p, wr ? ['spd', 'cov', 'tck'] : ['tck', 'spd', 'cov']);
    ctx.fillStyle = RES.gold; ctx.font = 'bold 24px monospace';
    ctx.fillText(so === sd ? 'EVEN MATCHUP ON THE RATINGS' : `${so > sd ? o.name : d.name} HAS THE RATING EDGE: ${Math.max(so, sd)} TO ${Math.min(so, sd)}`, 640, 610, 1120);
    return;
  }
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = RES.dim; ctx.font = 'bold 15px monospace'; ctx.fillText('FIRST HALF', 640, 480);
  const L = wr ? [`${g.tg} TARGETS`, `${g.rc} CATCHES`, `${g.ry} YDS${g.rt ? `, ${g.rt} TD` : ''}`] : [`${g.ca} CARRIES`, `${g.cy} YDS`, g.ct ? `${g.ct} TD` : ''];
  const R = wr ? [`${h.ctg} TARGETED`, `${h.crc} ALLOWED`, `${h.pd} PASSES DEFENDED`] : [`${h.tk} TACKLES`, `${h.tfl} FOR LOSS`, h.ff ? `${h.ff} FORCED FUMBLE` : ''];
  ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace';
  for (let i = 0; i < 3; i++) { ctx.fillText(L[i], 330, 506 + i * 26, 400); ctx.fillText(R[i], 950, 506 + i * 26, 400); }
  const ypc = g.cy / Math.max(1, g.ca), offWon = wr ? (g.rc >= Math.ceil(g.tg * 0.6) || g.ry >= 60) : ypc >= 4.5;
  const line = wr ? (offWon ? `${o.name} HAS THE EDGE: ${g.rc} OF ${g.tg} FOR ${g.ry} YDS` : `${d.name} HAS THE EDGE: HELD ${o.name} TO ${g.rc} OF ${g.tg}, ${g.ry} YDS`)
    : (offWon ? `${o.name} HAS THE EDGE: ${g.cy} YDS ON ${g.ca} CARRIES` : `${d.name} HAS THE EDGE: ${o.name} HELD TO ${g.cy} YDS ON ${g.ca}`);
  ctx.fillStyle = RES.gold; ctx.font = 'bold 24px monospace'; ctx.fillText(line, 640, 610, 1120);
}
// --- pregame on the field (v0.79): while HT.pre the world is drawn under the cards (pfFrame, from drawHalfShow): warmups by real roster men (clones made ONCE
// in pfBuild; positions are pure functions of the scene clock PFS.t), one scripted camera a card (pfCam, kept inside the stands by coldCamFit),
// the card as floating outlined numbers (pfCard: title / labels / names baked once a card with ctxBake, only the count-up digits drawn live).
// LOOKS ONLY: camX / camY / zoom / passPull / kits / ball are put back after every paint (pfWorld), no game random numbers (pfRnd = a hash), allPlayers() is
// only read for one man to clone. The same scene engine stages the trophy ceremony and the walk-off (// --- trophy ceremony, below).
const PREGAME_FIELD = { men: 16, menTouch: 8, lite: 4, panSpeed: 1, zWide: 1.05, zMid: 1.6, zClose: 1.9, endBlend: 1.4, reveal: 0.35,
  count: 0.6, ring: 0.25, out: 0.25, rise: 20, line: 0.3, rowY: 214, rowStep: 56, colL: 330, colR: 950, tq: 4, worldIn: 0.5, holdMax: 2 };   // (worldIn = s the world fades in over the backdrop once the stands and the field exist; holdMax = s the last card may wait for the loading)   // men = warmup bodies (touch / lite caps); z* = shot sizes x replayZoom; count / ring / out / line = s
let PFS = null;
const showsShort = () => SETTINGS.shows === 'SHORT';   // (SHOWS: SHORT = one pregame card on a held wide shot, halftime = the reel and AROUND THE LEAGUE's tapes, no road / stars / ceremony / walk-off)
const pfRnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // (a hash: never the game's random numbers)
const pfSm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const pfMod = (v, p) => ((v % p) + p) % p;
const pfByY = (a, b) => a.y - b.y;
const pfLite = () => liteOn() || liteLevel() >= 1;
function pfPick(t, grps, used) { for (const q of ROSTER[t] || []) if (q && q.name && grps.includes(q.group) && !isOut(q) && !used.has(q)) { used.add(q); return q; } return null; }
function pfMan(src, q, side, kind, j, me) {
  const m = animMk(src, 0, 1);
  Object.assign(m, { team: side, src: null, cv: null, lgX: false, pk: kind, pj: j, pme: me, pd: me ? -1 : 1, pcx: (me ? 0.3 : 0.7) * FIELD, po: pfRnd(j * 7 + (me ? 3 : 11) + kind.length) * 3,
    psx: 0, psy: 0, px: 0, py: 0, armsUp: false, hide: false, hang: false, pw: 0 });
  if (q) Object.assign(m, { name: q.short, look: q.look ? fieldLook(q) : m.look, gear: gearFill(q, q.group), gearZ: gearZ(q, q.group), gearY: gearY(q), pride: q.me && typeof pcrPride === 'function' ? pcrPride(q) : 0, ht: q.ht, wt: q.wt, num: jerseyNum(q.num) });
  else Object.assign(m, { name: '', gear: 0, gearZ: 0, gearY: 0, pride: 0 });   // (his own gear, never the cloned man's: a filler gets the team issue)
  return m;
}
function pfNew(n) {   // the scene's state (scratch objects made once here: pfWorld / pfBalls write into them)
  return { men: [], ord: [], t: 0, last: performance.now(), si: -1, seg: null, prev: null, lite: pfLite(), qb: [null, null], wr: [[], []], db: [null, null],
    mo: null, md: null, cam: { x: FIELD / 2, y: MID, k: PREGAME_FIELD.zWide }, fin: 0, err: null, n: n || 0,
    keep: { cx: 0, cy: 0, z: 0, pp: 1, ball: null, mk: { you: '', opp: '' }, off: {}, def: {} },
    b: { x: 0, y: 0, z: 0, inAir: true, nose: 0, spiral: 0, rot: 0, loose: false, tucked: false, tumbling: null }, tb: { dx: 0, dy: 0 }, nm: [{ x: 0, y: 0 }, { x: 0, y: 0 }] };
}
function pfBuild() {
  const P = PREGAME_FIELD, lite = pfLite(), short = showsShort(), cap = lite || short ? P.lite : TOUCH ? P.menTouch : P.men, per = Math.max(2, Math.floor(cap / 2));
  const src = allPlayers()[0];
  PFS = pfNew(); PFS.ht = HT;
  if (short) PFS.lite = true;
  if (!src) return;
  const wk = season && season.week || 0, hk = String(homeKey()); let h = wk * 31;
  for (let i = 0; i < hk.length; i++) h += hk.charCodeAt(i) * (i + 7);
  PFS.h = h; PFS.sc0 = PF_SCRIPTS[Math.floor(pfRnd(h) * PF_SCRIPTS.length) % PF_SCRIPTS.length];
  const ORDER = PFS.sc0.o;   // (the script's men, most telling first: the phone cap keeps the front of the list)
  const G = { qb: ['QB'], wr: ['WR', 'TE'], ol: ['OL'], dl: ['DL'], k: ['K'], kh: ['QB', 'WR'], ks: ['OL', 'TE'], pt: ['K'], db: ['CB', 'S'], bq: ['QB'], wc: ['WR', 'TE', 'RB'],
    ret: ['WR', 'RB', 'CB'], gc: ['RB', 'WR'], gs: ['LB', 'DL', 'S'], st: ['OL', 'DL', 'LB', 'TE'], xc: ['OL'], xq: ['QB'] };
  const used = new Set(), mseg = HT ? HT.segs.find(x => x.k === 'match') : null;
  if (mseg && mseg.data) {   // (the matchup card's two men: on the same hash for that card only)
    const o = mseg.data.o, d = mseg.data.d; used.add(o.p); used.add(d.p);
    PFS.mo = pfMan(src, o.p, o.team === MATCH.you ? 'off' : 'def', 'mo', 0, o.team === MATCH.you); PFS.md = pfMan(src, d.p, d.team === MATCH.you ? 'off' : 'def', 'md', 1, d.team === MATCH.you);
    PFS.mo.hide = PFS.md.hide = true; PFS.men.push(PFS.mo, PFS.md);
  }
  for (const me of [true, false]) {
    const t = me ? MATCH.you : MATCH.opp, side = me ? 'off' : 'def', i = me ? 0 : 1, cnt = {};
    let n = 0;
    for (const kind of ORDER) {
      if (n >= per) break;
      const j = cnt[kind] || 0; cnt[kind] = j + 1;
      const m = pfMan(src, pfPick(t, G[kind], used), side, kind, j, me);
      if (kind === 'qb') PFS.qb[i] = m; else if (kind === 'wr') PFS.wr[i].push(m); else if (kind === 'db' && !j) PFS.db[i] = m;
      PFS.men.push(m); n++;
    }
  }
  pfDrills();
  const PAIR = { ret: 'pt', bq: 'wc', xq: 'xc' };   // (each ball's other man, found once)
  for (let i = 0; i < PFS.men.length; i++) { const m = PFS.men[i], k = PAIR[m.pk]; m.pmt = k ? PFS.men.find(q => q.pk === k && q.pme === m.pme) || null : null; }
  pfStep(0);
}
// the warm-ups as drills, compiled ONCE in pfBuild (pfDrills): a drill is waypoints with a pace (PF_PACE yd/s, 's' = the man's own top PF_TOP), pfComp turns distance
// into time (a trapezoid ease: up to speed over PF_COMP.ramp of a leg from a stand, down to a stand the same way, never faster than the pace) and returns keyed legs
// [second, along (yd, + = his drive direction), across (yd, x his side sign), facing (+1 = his drive direction), pose, ease]; a man's spot is a pure function of the scene
// clock (pfDrillAt). Facing follows his travel (a backpedal leg 'b' keeps it), a hold names its own. Poses: 'up' hands up, 'ball' carrying, 'throw' the game's throw,
// 'kw' / 'ks' kick wind-up / swing, 'hold' the holder on one knee, 'chop' hands up feet chopping, stance keys (STANCE: 'three', 'four', 'qbUC', 's', 'lb') = his stance.
// Waypoint: ['m', along, across, pace, pose, flags ('b' backpedal, 'c' carry on through)] or ['h', secs, pose, face]. A drill ends where it began (pfComp jogs him home).
const PF_PACE = { w: 2, j: 4.5, r: 7.5 };
const PF_TOP = { qb: 8, wr: 9, ol: 6.8, dl: 7, k: 7.2, kh: 7.8, ks: 6.8, db: 9, ret: 9, pt: 7.2, bq: 8, wc: 8.6, gc: 8.6, gs: 7.5, st: 8, xc: 6.8, xq: 8 };   // yd/s
const PF_COMP = { ramp: 0.3, tol: 0.02 };   // ramp = share of a leg spent getting up to / down from speed
const PF_DRILLS = {
  ol: [['h', 0.6, 'three', 1], ['m', 0.9, 0, 's', 'up'], ['h', 1.1, 'chop', 1], ['m', 0, 0, 'w', '', 'b'], ['h', 0.5, '', 1]],
  db: [['h', 0.5, 's', 1], ['m', -4, 0, 'j', '', 'b'], ['m', -2.2, 2.6, 'r'], ['m', -6, 2.6, 'j', '', 'b'], ['m', -4, 5.2, 'r'], ['h', 0.4, '', 1]],
  kh: [['h', 0.8, 'hold', 1], ['h', 1.6, 'hold', 1], ['h', 2.1, '', 1], ['h', 0.5, 'hold', 1]],
  ks: [['h', 0.8, 'four', 1], ['h', 4.2, '', 1]],
  k: [['h', 1.35, '', 1], ['m', -0.25, -0.12, 'j', 'kw'], ['h', 0.3, 'ks', 1], ['h', 0.9, '', 1], ['m', -1.5, -0.9, 'w', '', 'b']],   // (from 1.5 yd behind and 0.9 yd off the holder's spot)
  pt: [['h', 0.6, 'ball', 1], ['m', 1.3, 0, 'w', 'ball'], ['h', 0.35, 'ks', 1], ['h', 2.4, '', 1], ['m', 0, 0, 'w', '', 'b'], ['h', 1.6, '', 1]],
  bq: [['h', 0.5, 'throw', 1], ['h', 1.45, '', 1], ['h', 0.25, 'up', 1], ['h', 0.6, 'ball', 1]],
  wc: [['h', 0.55, '', 1], ['h', 0.25, 'up', 1], ['h', 0.6, 'ball', 1], ['h', 0.5, 'throw', 1], ['h', 0.9, '', 1]],
  gc: [['h', 0.6, 'ball', 1], ['m', 10, 0, 'r', 'ball', 'c'], ['m', 13, 0, 'j', 'ball'], ['m', 13, 3, 'w', 'ball'], ['m', 0, 3, 'j', 'ball'], ['h', 0.4, 'ball', 1]],
  st: [['h', 2.2, '', 1], ['h', 1.6, 'up', 1], ['h', 1.8, 'lb', 1], ['h', 1.4, '', 1]],
  xc: [['h', 0.9, 'four', 1], ['h', 3.6, '', 1], ['h', 0.3, 'four', 1]],
  xq: [['h', 0.9, 'qbUC', 1], ['m', -3, 0, 'r', 'ball', 'b'], ['h', 0.6, 'ball', 1], ['m', 0, 0, 'j', 'ball', 'b'], ['h', 0.3, 'qbUC', 1]]
};
// a script = which drills the two teams run (ORDER, first come first served under the body cap: the first four read on a phone) and the pass drill's routes
const PF_SCRIPTS = [
  { r: ['slant', 'speedOutDeep', 'curl', 'go'], sd: 1, o: ['qb', 'wr', 'ol', 'dl', 'k', 'kh', 'ks', 'db', 'wr', 'wr', 'bq', 'wc'] },
  { r: ['go', 'seam', 'go', 'slant'], sd: -1, o: ['qb', 'wr', 'wr', 'st', 'pt', 'ret', 'db', 'st', 'st', 'wr', 'bq', 'wc'] },   // (pat-and-go lines, a punt to the returner)
  { r: ['curl', 'go', 'stick', 'slant'], sd: 1, o: ['xc', 'xq', 'db', 'db', 'ol', 'dl', 'qb', 'wr', 'k', 'kh', 'ks', 'wr'] },   // (the QB / center exchange, the DBs' W drill)
  { r: ['speedOut', 'seam', 'curl', 'slant2'], sd: -1, o: ['qb', 'wr', 'gc', 'gs', 'gs', 'ol', 'dl', 'pt', 'ret', 'wr', 'st', 'st'] },   // (the ball-security gauntlet)
  { r: ['slant', 'curl', 'go', 'speedOutDeep'], sd: 1, o: ['st', 'st', 'st', 'st', 'qb', 'wr', 'ol', 'dl', 'k', 'kh', 'ks', 'wr'] }   // (the stretch line)
];
const PF_KICK = { snapAt: 0.8, L: 5.2 };   // the kick unit: the snap (s into its loop), the loop all three share
const PF_PASS = { snap: 0.3, drop: 5, dropPace: 6.5, set: 0.15, air: 0.32, airYd: 0.045, arc: 0.11, kAir: 1.6, retAir: 2.4, catchAir: 0.6, upS: 0.3, run: 4, back: 0.4, snapAir: 0.35 };   // QB: snap s, drop yd at dropPace, set s; flight = air + airYd x yd, arc height x distance; kick / punt / catch-pair hang (s); upS = hands up before the catch, run = yd on with it, back = s at the line before the next rep
const PF_CATCH = { deep: ['basketStride'], sit: ['comebackKnees', 'catchBrace', 'lateTurn'], cross: ['possession', 'chestTrap'] };   // CATCH_ST looks by route kind
function pfEase(k, e) {   // the share of a leg's way done at k (0..1): 0 trapezoid, 1 straight, 2 from a stand, 3 to a stand
  if (e === 1) return k; const a = PF_COMP.ramp;
  if (e === 2) return k < a ? k * k / (2 * a * (1 - a / 2)) : (k - a / 2) / (1 - a / 2);
  if (e === 3) return 1 - pfEase(1 - k, 2);
  const v = 1 / (1 - a); return k < a ? v * k * k / (2 * a) : k > 1 - a ? 1 - v * (1 - k) * (1 - k) / (2 * a) : v * (k - a / 2);
}
const PF_PEAK = [1 / (1 - PF_COMP.ramp), 1, 1 / (1 - PF_COMP.ramp / 2), 1 / (1 - PF_COMP.ramp / 2)];   // peak speed / mean speed per ease
function pfComp(pts, top, t0, x0, y0, f0, moving, legs, m) {   // waypoints -> legs (appended to legs), from (x0, y0) at t0; returns { t, x, y, f }
  let t = t0, x = x0, y = y0, f = f0, mv = moving;
  if (!legs.length) legs.push([t, x, y, f, '', 1]);
  const leg = (q, i) => {
    if (q[0] === 'h') { const L = legs[legs.length - 1]; L[3] = q[3] != null ? q[3] : f; L[4] = q[2] || ''; f = L[3]; t += q[1]; legs.push([t, x, y, f, q[2] || '', 1]); mv = false; return; }
    const nx = q[1], ny = q[2], d = Math.hypot((nx - x) * YL, (ny - y) * YD) / YD; if (d < 1e-3) return;
    const want = q[3] === 's' ? top : typeof q[3] === 'number' ? q[3] : PF_PACE[q[3]] || PF_PACE.j, pace = Math.min(top, want);
    if (want > top + PF_COMP.tol && !PFS.slow) { PFS.slow = true; console.warn('pregame: a leg asked ' + want + ' yd/s of a ' + top + ' yd/s man (' + (m && m.pk) + '): stretched'); }
    const nxt = pts[i + 1], go = (q[5] || '').includes('c') && nxt && nxt[0] === 'm', e = mv ? (go ? 1 : 3) : (go ? 2 : 0);
    const L = legs[legs.length - 1], back = (q[5] || '').includes('b');
    if (Math.abs(nx - x) * YL > 0.3 * Math.abs(ny - y) * YD) f = (back ? -1 : 1) * Math.sign(nx - x);
    L[3] = f; L[4] = q[4] || ''; L[5] = e;
    t += d / pace * PF_PEAK[e]; x = nx; y = ny; legs.push([t, x, y, f, q[4] || '', 1]); mv = go;
  };
  for (let i = 0; i < pts.length; i++) leg(pts[i], i);
  return { t, x, y, f };
}
function pfHome(legs, top, s, x0, y0, f0) { if (Math.hypot(s.x - x0, s.y - y0) > 1e-3) s = pfComp([['m', x0, y0, 'j']], top, s.t, s.x, s.y, s.f, false, legs); legs[legs.length - 1][3] = f0; return s; }
function pfSeg(legs, u) { let i = 0; while (i < legs.length - 2 && u >= legs[i + 1][0]) i++; return i; }
function pfK(legs, i, u) { const a = legs[i], b = legs[i + 1], k0 = b[0] > a[0] ? Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))) : 1; return pfEase(k0, a[5]); }
function pfDrillAt(m) {   // a drill man's spot, facing and pose at the scene clock (pure)
  const D = m.pl, u = pfMod(PFS.t + m.po, m.pL), i = pfSeg(D, u), a = D[i], b = D[i + 1], k = pfK(D, i, u), pose = a[4];
  m.x = m.ax + m.pd * (a[1] + (b[1] - a[1]) * k) * YL; m.y = m.ay + m.ps * (a[2] + (b[2] - a[2]) * k) * YD; m.face = m.pd * a[3];
  m.armsUp = pose === 'up' || pose === 'chop'; m.hasBall = pose === 'ball';
  m.stHold = STANCE[pose] ? pose : null;
  if (pose === 'throw') { m.action = 'throw'; m.act = m.pact; m.pact.t = u - a[0]; }
  else if (pose === 'hold') { m.action = 'kneel'; m.act = m.pact; m.pact.t = 9; }
  else if (m.action) { m.action = null; m.act = null; }
  m.holding = pose === 'hold';
  m.kickWind = pose === 'kw' ? 1 : 0; m.kickSwing = pose === 'ks'; m.kickK = pose === 'ks' ? Math.min(1, (u - a[0]) / 0.3) : 0;
  if (pose === 'chop') { m.pbf.t = clock; m.breakFx = m.pbf; } else if (m.breakFx === m.pbf) m.breakFx = null;
  if (m.pct != null && u >= m.pct && u < m.pct + 0.6) { m.hasBall = true; m.pcf.t = clock - (u - m.pct); m.catchFx = m.pcf; } else if (m.catchFx === m.pcf) m.catchFx = null;
}
function pfAt(legs, u, o) {   // the along / across yd of legs at u; o = scratch { x, y }
  const i = pfSeg(legs, u), a = legs[i], b = legs[i + 1], k = pfK(legs, i, u);
  o.x = a[1] + (b[1] - a[1]) * k; o.y = a[2] + (b[2] - a[2]) * k; return o;
}
function pfMine(m, legs, L) { m.pl = legs; m.pL = L; m.pact = m.pact || { t: 0, dur: 0.5 }; m.pbf = m.pbf || { kind: 'chop', t: 0 }; m.pcf = m.pcf || { style: '', t: 0 }; }
function pfPad(m, L) { if (!m || !m.pl) return; const g = m.pl[m.pl.length - 1]; if (g[0] < L) m.pl.push([L, g[1], g[2], g[3], g[4], 1]); m.pL = L; }   // (a group shares one loop: the shorter ones stand at the end)
const pfPoseT = (m, pose) => { if (!m || !m.pl) return 0; for (const g of m.pl) if (g[4] === pose) return g[0]; return 0; };   // (when in his loop a pose starts)
function pfDrills() {   // (pfBuild, once) every man's anchor and compiled legs; the pass drill times each receiver's rep to the QB and the QB waits for him; groups share a loop
  const SC = PFS.sc0, P = PF_PASS, o = { x: 0, y: 0 }, mate = (m, k) => PFS.men.find(q => q.pk === k && q.pme === m.pme) || null;
  for (const m of PFS.men) {
    const k = m.pk, d = m.pd, cx = m.pcx, sg = SC.sd * (m.pme ? 1 : -1), top = PF_TOP[k] || 8, j = m.pj || 0; m.pTop = top; m.ps = sg; m.po = 0;
    if (k === 'wr' || k === 'qb' || k === 'mo' || k === 'md' || k === 'ret' || k === 'gs') continue;
    let x0 = 0, y0 = 0;
    if (k === 'ol' || k === 'dl') { m.ax = cx - d * (k === 'ol' ? 6 : 4) * YL; m.ay = MID + sg * 14 * YD; if (k === 'dl') m.pd = -d; }
    else if (k === 'db') { m.ax = m.psx = cx + d * 12 * YL; m.ay = m.psy = MID + sg * (2 + 7 * j) * YD; m.pd = -d; m.po = 0.7 * j; }
    else if (k === 'k' || k === 'kh' || k === 'ks') { m.ax = cx + d * (k === 'ks' ? 12 : 5) * YL; m.ay = MID + sg * 9 * YD; if (k === 'k') { x0 = -1.5; y0 = -0.9; } if (k === 'ks') m.pd = -d; }
    else if (k === 'pt') { m.ax = cx + d * 14 * YL; m.ay = MID + sg * 20 * YD; m.pd = -d; }
    else if (k === 'bq' || k === 'wc') { m.ax = cx - d * (k === 'bq' ? 17 : 7) * YL; m.ay = MID - sg * 18 * YD; if (k === 'wc') m.pd = -d; }
    else if (k === 'gc') { m.ax = cx - d * 18 * YL; m.ay = MID - sg * 12 * YD; }
    else if (k === 'st') { m.ax = cx - d * 22 * YL; m.ay = MID + sg * (-6 + 3.5 * j) * YD; m.po = 0.25 * j; }
    else if (k === 'xc' || k === 'xq') { m.ax = cx - d * (k === 'xc' ? 13 : 13.9) * YL; m.ay = MID - sg * 3 * YD; }
    const legs = [], D = PF_DRILLS[k === 'dl' ? 'ol' : k]; if (!D) continue;
    const s = pfHome(legs, top, pfComp(D, top, 0, x0, y0, 1, false, legs, m), x0, y0, 1);
    pfMine(m, legs, s.t);
  }
  for (const m of PFS.men) {   // the groups that work off another man: the returner (the punt), the swatters (the carrier)
    const k = m.pk, d = m.pd, cx = m.pcx, sg = m.ps, top = m.pTop, j = m.pj || 0, legs = [];
    if (k === 'ret') {   // drifts under the punt, settles, takes it into his body, bursts, jogs back
      const pt = mate(m, 'pt'), kick = pt ? pfPoseT(pt, 'ks') + 0.12 : 1.2, land = kick + P.retAir;
      m.ax = cx - d * 22 * YL; m.ay = MID + sg * 20 * YD;
      let s = pfComp([['h', Math.max(0.2, land - 1.6), '', 1], ['m', 0, 1.6, 'j'], ['h', 0.3, 'up', 1]], top, 0, -2, 0, 1, false, legs, m);
      m.pct = s.t; s = pfComp([['h', 0.35, 'ball', 1], ['m', 5, 1.6, 'r', 'ball'], ['m', 5.5, 1.6, 'j'], ['m', -2, 0, 'j'], ['h', 0.4, '', 1]], top, s.t, s.x, s.y, s.f, false, legs, m);
      pfMine(m, legs, s.t); m.pcf.style = 'chestTrap'; m.pkT = kick;
      if (pt) { const L = Math.max(pt.pL, m.pL); pfPad(pt, L); pfPad(m, L); }
    } else if (k === 'gs') {   // crouched beside the lane, hands up while the carrier goes by
      const gc = mate(m, 'gc'); m.ax = cx - d * (12 + 3 * j) * YL; m.ay = MID - sg * (12 + (j % 2 ? 1.4 : -1.4)) * YD;
      let tp = 1; if (gc && gc.pl) { const a = 6 - 3 * j; for (let i = 0; i < gc.pl.length - 1; i++) if (gc.pl[i][1] <= a && gc.pl[i + 1][1] >= a) { tp = gc.pl[i][0] + (gc.pl[i + 1][0] - gc.pl[i][0]) * pfEaseInv(gc.pl, i, a); break; } }
      const s = pfComp([['h', Math.max(0.1, tp - 0.3), 'lb', 1], ['h', 0.55, 'up', 1], ['h', 0.4, 'lb', 1]], top, 0, 0, 0, 1, false, legs, m);
      pfMine(m, legs, s.t); if (gc && gc.pl) pfPad(m, Math.max(m.pL, gc.pL));
    }
  }
  for (const [a, b, c] of [['k', 'kh', 'ks'], ['xc', 'xq', null]]) for (const me of [true, false]) {   // the kick unit / the exchange: one loop each
    const g = PFS.men.filter(m => m.pme === me && (m.pk === a || m.pk === b || m.pk === c) && m.pl); if (g.length < 2) continue;
    const L = Math.max(a === 'k' ? PF_KICK.L : 0, ...g.map(m => m.pL)); for (const m of g) pfPad(m, L);
    const kk = g.find(m => m.pk === 'k'); if (kk) { kk.pkH = mate(kk, 'kh'); kk.pkS = mate(kk, 'ks'); kk.pkT = pfPoseT(kk, 'ks') + 0.15; }
  }
  for (let i = 0; i < 2; i++) {   // the pass drill: rep by rep, the QB's next rep waits until his receiver is back at the line
    const q = PFS.qb[i], R = PFS.wr[i]; if (!q) continue;
    const sg = SC.sd * (q.pme ? 1 : -1), qtop = PF_TOP.qb, ql = []; q.ax = q.pcx; q.ay = MID - sg * 6 * YD; q.ps = sg; q.pTop = qtop;
    let qs = { t: 0, x: 0, y: 0, f: 1 }, r0 = 0;
    const reps = R.length ? R : [null];
    reps.forEach((m, j) => {
      qs = pfComp([['h', P.snap, 'ball', 1], ['m', -P.drop, 0, P.dropPace, 'ball', 'b'], ['h', P.set, 'ball', 1]], qtop, qs.t, qs.x, qs.y, qs.f, false, ql, q);
      const rel = qs.t; qs = pfComp([['h', 0.5, 'throw', 1]], qtop, qs.t, qs.x, qs.y, qs.f, false, ql, q);
      let back = qs.t + 0.6;
      if (m) {
        const top = PF_TOP.wr, rt = ROUTES[SC.r[j % SC.r.length]] || ROUTES.slant, rl = [];
        m.ax = m.psx = m.pcx + m.pd * YL; m.ay = m.psy = MID - sg * (11 + 1.4 * j) * YD; m.ps = sg; m.pTop = top;
        const way = [['h', r0 + P.snap, '', 1]]; for (const p of rt.pts) way.push(['m', p[0], p[1], 'r', '', 'c']);
        if (!rt.stop) { const a = rt.pts[rt.pts.length - 1], b = rt.pts.length > 1 ? rt.pts[rt.pts.length - 2] : [0, 0], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; way.push(['m', a[0] + (a[0] - b[0]) / l * 9, a[1] + (a[1] - b[1]) / l * 9, 'r']); }
        else { way[way.length - 1][5] = ''; way.push(['h', 2, '', -1]); }
        const re = pfComp(way, top, 0, 0, 0, 1, false, rl, m);
        let ct = rel + 0.8;   // the catch: the ball leaves the QB at rel and meets him where his legs have him (a few passes: the flight depends on the distance)
        for (let it = 0; it < 3; it++) { pfAt(rl, ct, o); const qx = q.ax - q.pd * P.drop * YL, ax = m.ax + m.pd * o.x * YL, ay = m.ay + sg * o.y * YD; ct = rel + P.air + P.airYd * Math.hypot((ax - qx) / YL, (ay - q.ay) / YD); }
        ct = Math.min(ct, re.t - 0.05);
        const c = pfAt(rl, ct, { x: 0, y: 0 }), hu = pfAt(rl, ct - P.upS, { x: 0, y: 0 }), L2 = [];
        for (const g of rl) { if (g[0] >= ct - P.upS) break; L2.push(g); }
        const lg = L2[L2.length - 1], f = lg ? lg[3] : 1;
        L2.push([ct - P.upS, hu.x, hu.y, f, 'up', 1], [ct, c.x, c.y, f, 'ball', 3]);
        const dx = c.x - hu.x, dy = c.y - hu.y, dl = Math.hypot(dx, dy) || 1, ex = c.x + dx / dl * P.run, ey = c.y + dy / dl * P.run;
        const s = pfComp([['m', ex, ey, 'j', 'ball'], ['m', ex * 0.5, -3, 'j'], ['m', 0, -3, 'j'], ['m', 0, 0, 'w']], top, ct, c.x, c.y, f, true, L2, m);
        L2[L2.length - 1][3] = 1;
        pfMine(m, L2, s.t); m.pct = ct; m.pcx2 = m.ax + m.pd * c.x * YL; m.pcy2 = m.ay + sg * c.y * YD; m.pRel = rel; m.pR0 = r0;
        const kind = rt.stop ? 'sit' : Math.abs(dy) * YD < Math.abs(dx) * YL ? 'deep' : 'cross', pool = PF_CATCH[kind]; m.pcf.style = pool[Math.floor(pfRnd(PFS.h + j * 13) * pool.length) % pool.length];
        back = Math.max(back, s.t + P.back);
      }
      qs = pfComp([['h', Math.max(0.1, back - qs.t - 2.6), '', 1], ['m', 0, 0, 'j', '', 'b'], ['h', 0.2, '', 1]], qtop, qs.t, qs.x, qs.y, qs.f, false, ql, q);
      if (qs.t < back) { ql.push([back, qs.x, qs.y, 1, '', 1]); qs.t = back; }
      if (m) m.pRepEnd = qs.t; r0 = qs.t;
    });
    pfMine(q, ql, r0); pfPad(q, r0);
    for (const m of R) pfPad(m, r0);
  }
}
function pfEaseInv(legs, i, a) { const g = legs[i], h = legs[i + 1], w = h[1] - g[1]; if (!(Math.abs(w) > 1e-6)) return 0; const f = (a - g[1]) / w; let lo = 0, hi = 1; for (let n = 0; n < 12; n++) { const mid = (lo + hi) / 2; if (pfEase(mid, g[5]) < f) lo = mid; else hi = mid; } return lo; }   // (the share of a leg's time at which its way reaches a)
function pfBallAt(x0, y0, x1, y1, u, h, z0, z1, kind) {   // kind 0 spiral, 1 end over end, 2 lying still, 3 in his hands (one scratch ball, drawn by the game's own drawBallBody)
  const b = PFS.b; b.x = x0 + (x1 - x0) * u; b.y = y0 + (y1 - y0) * u; b.z = kind === 2 ? 0 : Math.max(0, (z0 + (z1 - z0) * u) * S + Math.sin(Math.PI * u) * h);
  b.nose = kind === 3 ? 0 : Math.atan2(y1 - y0, x1 - x0); b.inAir = kind === 0; b.loose = kind === 1 || kind === 2; b.spiral = kind === 3 ? 0 : PFS.t * 28; b.rot = kind === 1 ? PFS.t * 16 : 0.5;
  if (kind === 1) { PFS.tb.dx = Math.cos(b.nose); PFS.tb.dy = Math.sin(b.nose); b.tumbling = PFS.tb; } else b.tumbling = null;
  ball = b; drawBallBody();
}
function pfHeld(m) { if (m.armsUp) pfBallAt(m.x + figX(m, 6 * S) * m.face, m.y, m.x, m.y, 0, 0, 24, 0, 3); }   // (a tucked ball is drawPlayer's own, in his arm: pfWorld draws the men with the scene's ball tucked; only a ball held up is drawn here, at updateBall's spot)
function pfBalls() {   // the drills' balls, from the same legs as the men
  const P = PF_PASS, L = YL, Y = YD;
  for (let i = 0; i < 2; i++) {
    const q = PFS.qb[i], R = PFS.wr[i];
    if (q && q.pl && R.length) {   // the pass drill: in the QB's hands, the pass, the catch and carry
      const u = pfMod(PFS.t + q.po, q.pL); let r = R[R.length - 1]; for (let j = 0; j < R.length; j++) if (u < R[j].pRepEnd) { r = R[j]; break; }
      if (u < r.pR0 + r.pRel) pfHeld(q);
      else if (u < r.pR0 + r.pct) { const x0 = q.ax - q.pd * P.drop * L, y0 = q.ay, dd = Math.hypot((r.pcx2 - x0) / L, (r.pcy2 - y0) / Y); pfBallAt(x0, y0, r.pcx2, r.pcy2, (u - r.pR0 - r.pRel) / (r.pct - r.pRel), P.arc * dd * Y, 52, 40, 0); }
      else if (r.hasBall) pfHeld(r);
    }
  }
  for (let n = 0; n < PFS.men.length; n++) {
    const m = PFS.men[n]; if (!m.pl) continue;
    const u = pfMod(PFS.t + m.po, m.pL), k = m.pk;
    if (k === 'k') {   // the snap back to the holder, the hold, the kick through the posts
      const H = m.pkH, Sn = m.pkS, hx = m.ax + m.pd * 0.45 * L, hy = m.ay, gx = m.pd > 0 ? POST_X + 4 * L : -ENDZONE - 4 * L, sa = PF_KICK.snapAt;
      if (H && Sn && u < sa) pfBallAt(Sn.x - Sn.face * 0.35 * Y, Sn.y, Sn.x, Sn.y, 0, 0, 0, 0, 2);
      else if (H && Sn && u < sa + P.snapAir) pfBallAt(Sn.x, Sn.y, hx, hy, (u - sa) / P.snapAir, 0.3 * Y, 10, 12, 0);
      else if (u < m.pkT) pfBallAt(hx, hy, hx, hy, 0, 0, 0, 0, 2);
      else if (u < m.pkT + P.kAir) pfBallAt(hx, hy, gx, MID, (u - m.pkT) / P.kAir, Math.abs(gx - hx) * 0.18, 0, 130, 1);
    } else if (k === 'ret') {   // the punt, off the punter's foot, into the returner's body
      const pt = m.pmt, kx = pt ? pt.x - pt.face * 0.6 * Y : m.ax + m.pd * 36 * L, ky = pt ? pt.y : m.ay, cx = m.ax, cy = m.ay + m.ps * 1.6 * Y;
      if (u >= m.pkT && u < m.pct) pfBallAt(kx, ky, cx, cy, (u - m.pkT) / (m.pct - m.pkT), 24 * Y, 30, 40, 0);
      else if (m.hasBall) pfHeld(m);
    } else if (k === 'pt' || k === 'gc' || k === 'xq') { if (m.hasBall) pfHeld(m); else if (k === 'xq') { const c = m.pmt; if (c) pfBallAt(c.x + c.face * 0.4 * Y, c.y, c.x, c.y, 0, 0, 0, 0, 2); } }
    else if (k === 'bq') {   // the catch pair
      const c = m.pmt; if (!c || !c.pl) continue;
      if (u < 0.2) pfHeld(m); else if (u < 0.2 + P.catchAir) pfBallAt(m.x + m.face * 0.4 * Y, m.y, c.x, c.y, (u - 0.2) / P.catchAir, 1.4 * Y, 50, 42, 0);
      else if (u < 1.6) pfHeld(c); else if (u < 1.6 + P.catchAir) pfBallAt(c.x + c.face * 0.4 * Y, c.y, m.x, m.y, (u - 1.6) / P.catchAir, 1.4 * Y, 50, 42, 0); else pfHeld(m);
    }
  }
}
function pfPos(m) {   // where a warmup man is at the scene clock: the drills, the matchup pair, the ceremony
  if (m.pl) { pfDrillAt(m); return; }
  if (m.pk === 'cer') { pfCerPos(m); return; }
  if (m.pk === 'mo' || m.pk === 'md') { const s = m.pk === 'mo' ? -1 : 1; m.x = FIELD / 2 + s * 2.2 * YL; m.y = MID - 4 * YD; m.face = -s; m.armsUp = false; }
}
function pfStep(dt) {
  for (let i = 0; i < PFS.men.length; i++) {
    const m = PFS.men[i];
    m.px = m.x; m.py = m.y;
    pfPos(m);
    if (dt > 0) { m.vx = (m.x - m.px) / dt; m.vy = (m.y - m.py) / dt; } else m.vx = m.vy = 0;
    const sp = Math.hypot(m.vx, m.vy); m.moving = sp > 0.7 * YD;
    if (m.moving) m.run += dt * PF_STRIDE * sp / YD;   // (the run cycle at his real speed)
  }
}
const PF_STRIDE = 1.6;   // leg-cycle radians per yd run
function pfCam(s, tau) {   // one scripted move a card (PFS.cam: centre + shot size x replayZoom)
  const P = PREGAME_FIELD, C = PFS.cam, D = HALFTIME.preSecs, u = pfSm(tau * P.panSpeed / D), k = s ? s.k : '';
  C.x = FIELD / 2; C.y = MID; C.k = P.zWide;
  if (PFS.lite) return;   // (performance / SHORT: one held wide shot)
  if (k === 'hist') { C.x = -0.4 * ENDZONE + (FIELD / 2 + 0.4 * ENDZONE) * u; C.k = P.zWide * 0.95 + (P.zMid * 0.85 - P.zWide * 0.95) * u; }
  else if (k === 'qb') { const h = HT.flip ? 1 : 0, q = PFS.qb[h] || PFS.qb[1 - h]; if (q) { const v = pfSm((tau - h * D / 2) * P.panSpeed / (D * 0.3)); C.x = q.pcx - q.pd * 1.5 * YL + q.pd * 20 * YL * (1 - v); C.y = q.ay != null ? q.ay - 2 * YD : MID - 8 * YD; C.k = P.zClose; } }   // (on the drill's QB spot)
  else if (k === 'def') { const d = PFS.db[0] || PFS.db[1]; if (d) { C.x = d.psx + d.pd * (-4 + 14 * u) * YL; C.y = d.psy + 2 * YD; C.k = P.zClose * 1.05; } }
  else if (k === 'match' && PFS.mo) { C.x = FIELD / 2; C.y = MID - 5 * YD; C.k = P.zClose * (0.95 + 0.12 * u); }
  else if (k === 'path') { C.x = FIELD / 2 + 8 * YL * Math.sin(tau * 0.25); C.k = P.zWide * 1.05; }
  else C.k = P.zWide * (1 + 0.08 * u);
}
function pfWorld() {   // the world under the scene: field (its cache), stands, sideline people, the scene's men and balls; every global it moves goes back
  const K = PFS.keep;
  K.cx = camX; K.cy = camY; K.z = zoom; K.pp = passPull; K.ball = ball; K.mk.you = MATCH.youKit; K.mk.opp = MATCH.oppKit; Object.assign(K.off, TEAMS.off); Object.assign(K.def, TEAMS.def);
  ctx.fillStyle = '#3f5f39'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H);
  ctx.save(); dmHold++;
  try {
    defaultKits();
    const C = PFS.cam;
    camX = C.x; camY = C.y; passPull = 1; zoom = replayZoom() * C.k / userZoom;
    coldCamFit();
    if (PFS.fin > 0) { const b = PFS.fin; camX += (K.cx - camX) * b; camY += (K.cy - camY) * b; zoom += (K.z - zoom) * b; passPull += (K.pp - passPull) * b; }   // (the last card drifts onto the kickoff's own shot)
    ctx.beginPath(); ctx.rect(-PAD, 0, W + 2 * PAD, H); ctx.clip();
    ctx.translate(W / 2, viewCenterY());
    const z = camZ(); ctx.scale(MIRROR * z, z); ctx.translate(-camX, -camY);
    fieldWarmRK = warmSt && warmSt.gk || 0;   // (the field cache at the coming game's scale: the one bake gameWarm made, not a second at the menu's)
    fieldScene = true;   // (the scene's field: no line of scrimmage, line to gain, awareness or legs dots from the live play behind it)
    try { drawField(); } finally { fieldWarmRK = 0; fieldScene = false; }
    if (SL.on) slDrawSide(0);
    drawGoalPost(POST_X, 1, 'base'); drawGoalPost(-ENDZONE, -1, 'base');
    const O = PFS.ord, cull = (W / 2 + PAD) / z + 6 * YD; O.length = 0;
    for (const m of PFS.men) if (!m.hide && Math.abs(m.x - camX) < cull) O.push(m);
    O.sort(pfByY);
    ball = PFS.b; PFS.b.tucked = true;   // (a man with the ball carries it tucked, drawn by drawPlayer like a game's carrier; K.ball goes back below)
    for (const m of O) drawPlayer(m);
    PFS.b.tucked = false;
    if (PFS.n) pfCerWorld(); else pfBalls();
    if (SL.on) slDrawSide(1);
    const vc = viewCenterY();
    if (PFS.mo) { PFS.nm[0].x = W / 2 + MIRROR * z * (PFS.mo.x - camX); PFS.nm[0].y = vc + z * (PFS.mo.y - 3.4 * YD - camY); PFS.nm[1].x = W / 2 + MIRROR * z * (PFS.md.x - camX); PFS.nm[1].y = vc + z * (PFS.md.y - 3.4 * YD - camY); }
    ctx.restore(); ctx.save();   // (back to screen space, the scene's camera still on: the game's own weather falls over the scene, as in draw())
    wxDraw();
  } catch (e) { if (!PFS.err) { PFS.err = e; console.warn('scene on the field', e); } }
  finally {
    ctx.restore(); dmHold = Math.max(0, dmHold - 1);
    camX = K.cx; camY = K.cy; zoom = K.z; passPull = K.pp; ball = K.ball;
    MATCH.youKit = K.mk.you; MATCH.oppKit = K.mk.opp; Object.assign(TEAMS.off, K.off); Object.assign(TEAMS.def, K.def);
  }
  if (PFS.n) { try { pfCerScreen(); } catch (e) { if (!PFS.err) { PFS.err = e; console.warn('ceremony screen', e); } } }
}
function pfFrame(s) {
  if (!PFS || PFS.n || PFS.ht !== HT) pfBuild();
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - PFS.last) / 1000)), tau = Math.max(0, (now - HT.t0) / 1000);
  PFS.last = now; PFS.t += dt; menuMoving = true;
  if (PFS.si !== HT.i) { if (PFS.seg && PFS.seg.pfB) PFS.prev = { s: PFS.seg, t0: now }; PFS.si = HT.i; PFS.seg = s; }
  for (const m of [PFS.mo, PFS.md]) if (m) m.hide = s.k !== 'match';
  try { pfStep(dt); pfCam(s, tau); } catch (e) { if (!PFS.err) { PFS.err = e; console.warn('pregame field', e); } }
  PFS.fin = HT.pre && HT.i === HT.segs.length - 1 ? pfSm((tau - (HALFTIME.preSecs - PREGAME_FIELD.endBlend)) / PREGAME_FIELD.endBlend) : 0;
  { const ok = warmWorld(); if (PFS.wIn == null) PFS.wIn = ok ? -1e9 : 0; if (ok && !PFS.wIn) PFS.wIn = now;   // (no world until the stands and the field cache exist: the backdrop, then a fade)
    if (ok) pfWorld(); camFadeDraw(); pfBackdropDraw(ok ? 1 - pfSm((now - PFS.wIn) / 1000 / PREGAME_FIELD.worldIn) : 1); }
  ctx.save();
  try { pfCard(s, tau); } catch (e) { if (!PFS.err) { PFS.err = e; console.warn('pregame card', e); } } finally { ctx.restore(); }
}
// the floating card
function pfOut(t, x, y, fill, lw, maxW) { ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(14,14,14,0.92)'; ctx.lineWidth = lw; ctx.strokeText(t, x, y, maxW); ctx.fillStyle = fill; ctx.fillText(t, x, y, maxW); }
function pfParse(t) { const m = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(String(t)); return m ? { n: +m[1], dec: (m[1].split('.')[1] || '').length, suf: m[2], t: String(t) } : { n: null, t: String(t) }; }
function pfTape(cx, cy, w, h, sd) {   // a torn strip of masking tape
  ctx.beginPath(); const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  ctx.moveTo(x0, y0); for (let i = 1; i <= 8; i++) ctx.lineTo(x0 + w * i / 8, y0 + (pfRnd(sd + i) - 0.5) * 3);
  for (let i = 1; i <= 5; i++) ctx.lineTo(x1 + (i % 2 ? 6 : -2) * pfRnd(sd + 20 + i), y0 + h * i / 5);
  for (let i = 7; i >= 0; i--) ctx.lineTo(x0 + w * i / 8, y1 + (pfRnd(sd + 40 + i) - 0.5) * 3);
  for (let i = 4; i >= 1; i--) ctx.lineTo(x0 - (i % 2 ? 6 : -2) * pfRnd(sd + 60 + i), y0 + h * i / 5);
  ctx.closePath(); ctx.fillStyle = 'rgba(236,226,178,0.93)'; ctx.fill();
}
function pfData(s) {   // a card as { title, rows: [label, left text, right text, left value, right value, low], names, teams, lines (hist), foot, live (names over the men) }
  const D = s.data, o = { title: '', rows: [], names: null, teams: [MATCH.you, MATCH.opp], lines: null, foot: '', live: false };
  if (s.k === 'hist') { o.title = 'HISTORIC STATS'; o.lines = (D || []).map(r => [`${r.name}  ${r.line}`, r.team]); }
  else if (s.k === 'qb') {
    const [a, b] = D; o.title = 'QB COMPARISON'; o.names = [a.p.name, b.p.name];
    if (!HT.pre) { const pc = x => x.g.pc / Math.max(1, x.g.pa);
      o.rows.push(['COMP / ATT', `${a.g.pc}/${a.g.pa}`, `${b.g.pc}/${b.g.pa}`, pc(a), pc(b)], ['YARDS', a.g.py, b.g.py, a.g.py, b.g.py], ['TD', a.g.pt, b.g.pt, a.g.pt, b.g.pt], ['INTERCEPTIONS', a.g.pi, b.g.pi, a.g.pi, b.g.pi, true]);   // (7 rows with the ratings: what fits on the field)
    } else {
    const sp = x => x.S && x.S.seas, per = (x, k) => sp(x) ? Math.round(sp(x)[k] / Math.max(1, sp(x).gp) * 10) / 10 : null, pc = x => sp(x) && sp(x).pa ? Math.round(sp(x).pc / sp(x).pa * 100) : null;
    if (sp(a) || sp(b)) for (const [lab, f, suf, low] of [['SEASON COMP %', pc, '%'], ['PASS YDS / GAME', x => per(x, 'py'), ''], ['TD / GAME', x => per(x, 'pt'), ''], ['INT / GAME', x => per(x, 'pi'), '', true]]) {
      const l = f(a), r = f(b); o.rows.push([lab, l == null ? '-' : l + suf, r == null ? '-' : r + suf, l || 0, r || 0, !!low]);
    } }
    for (const k of ['acc', 'pow', 'awr']) o.rows.push([attrName(a.p, k), hsRaw(a.p, k) + '/15', hsRaw(b.p, k) + '/15', hsRaw(a.p, k), hsRaw(b.p, k)]);
  } else if (s.k === 'def') {
    const [a, b] = D; o.title = 'DEFENSE COMPARISON'; o.names = [hsTn(a.team), hsTn(b.team)];
    if (!HT.pre) { const f1 = n => n == null ? '-' : n;
      o.rows.push(['SACKS', a.sk, b.sk, a.sk, b.sk], ['INTERCEPTIONS', a.ic, b.ic, a.ic, b.ic], ['TACKLES', a.tk, b.tk, a.tk, b.tk], ['YARDS ALLOWED', f1(a.yds), f1(b.yds), a.yds || 0, b.yds || 0, true], ['DEFENSE STARS', a.stars.toFixed(1), b.stars.toFixed(1), a.stars, b.stars]);
      return o; }
    o.rows.push(['DEFENSE STARS', a.stars.toFixed(1), b.stars.toFixed(1), a.stars, b.stars], ['LINE (AVG STARS)', a.dl.toFixed(1), b.dl.toFixed(1), a.dl, b.dl], ['LINEBACKERS (AVG)', a.lb.toFixed(1), b.lb.toFixed(1), a.lb, b.lb], ['SECONDARY (AVG)', a.db.toFixed(1), b.db.toFixed(1), a.db, b.db]);
    if (a.hist || b.hist) o.rows.push(['SEASON SACKS', a.sk, b.sk, a.sk, b.sk], ['SEASON INTS', a.ic, b.ic, a.ic, b.ic]);
  } else if (s.k === 'match') {
    const m = D, wr = m.type === 'wrcb', ko = wr ? ['spd', 'ctc', 'agi'] : ['spd', 'bal', 'str'], kd = wr ? ['spd', 'cov', 'tck'] : ['tck', 'spd', 'cov'];
    o.title = wr ? 'RECEIVER VS CORNER' : 'RUNNING BACK VS LINEBACKER'; o.names = [m.o.name, m.d.name]; o.teams = [m.o.team, m.d.team]; o.live = false;   // (the names sit under their rating columns, not over the men)
    for (let i = 0; i < 3; i++) { const a = hsRaw(m.o.p, ko[i]), b = hsRaw(m.d.p, kd[i]); o.rows.push([ko[i] === kd[i] ? attrName(m.o.p, ko[i]) : `${attrName(m.o.p, ko[i])} / ${attrName(m.d.p, kd[i])}`, a + '/15', b + '/15', a, b]); }
    const so = ko.reduce((n, k) => n + hsRaw(m.o.p, k), 0), sd = kd.reduce((n, k) => n + hsRaw(m.d.p, k), 0);
    if (!HT.pre) {   // (the first half's numbers and who won it)
      const g = m.o.g, h = m.d.g;
      if (wr) o.rows.push(['TARGETS / TARGETED', g.tg || 0, h.ctg || 0, g.tg || 0, h.ctg || 0], ['CATCHES / ALLOWED', g.rc || 0, h.crc || 0, g.rc || 0, h.crc || 0]);
      else o.rows.push(['CARRIES / TACKLES', g.ca || 0, h.tk || 0, g.ca || 0, h.tk || 0], ['RUSH YDS / FOR LOSS', g.cy || 0, h.tfl || 0, g.cy || 0, h.tfl || 0]);
      const ypc = g.cy / Math.max(1, g.ca), won = wr ? (g.rc >= Math.ceil(g.tg * 0.6) || g.ry >= 60) : ypc >= 4.5;
      o.foot = `${won ? m.o.name : m.d.name} WON THE FIRST HALF`;
      return o;
    }
    o.foot = so === sd ? 'EVEN MATCHUP ON THE RATINGS' : `${so > sd ? m.o.name : m.d.name} HAS THE RATING EDGE`;
  } else if (s.k === 'path') o.title = 'THE ROAD HERE';
  else if (s.k === 'stars') o.title = 'STAR POWER';
  return o;
}
function pfBake(s) {   // once a card: the title, the labels and the names / foot line as canvases (ctxBake: drawn with the main ctx's hooks)
  const P = PREGAME_FIELD, o = pfData(s), B = { o, title: null, lab: null, low: null, tw: 0, rev: s.k === 'qb' && !PFS.lite ? 0.3 * HALFTIME.preSecs / P.panSpeed : P.reveal, nums: [] };
  s.pfB = B;
  ctx.save(); ctx.font = 'bold 46px monospace'; B.tw = Math.min(1100, ctx.measureText(o.title).width); ctx.restore();
  B.title = ctxBake(90, 20, 1100, 90, () => { ctx.font = 'bold 46px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; pfOut(o.title, 640, 60, '#f6f3e8', 8, 1100); });
  for (const r of o.rows) B.nums.push([pfParse(r[1]), pfParse(r[2])]);
  if (o.rows.length) B.lab = ctxBake(440, P.rowY - 28, 400, o.rows.length * P.rowStep, () => {
    ctx.font = TOUCH ? 'bold 24px monospace' : '17px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    o.rows.forEach((r, i) => {
      const y = P.rowY + i * P.rowStep;
      if (TOUCH) { const w = Math.min(300, ctx.measureText(r[0]).width) + 24; ctx.fillStyle = 'rgba(8,14,20,0.72)'; ctx.fillRect(640 - w / 2, y - 19, w, 38); }   // (a plate: the yard numbers and the midfield logo run under the labels)
      pfOut(r[0], 640, y, '#f6f3e8', 5, 300);
    });
  });
  if (o.lines && o.lines.length) B.lab = ctxBake(40, 160, 1200, 420, () => {
    ctx.font = '24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    o.lines.forEach(([t, tm], i) => pfOut(t, 640, 200 + i * 72, teamColor(tm), 6, 1150));
  });
  if ((o.names && !o.live) || o.foot) B.low = ctxBake(0, 516, W, 136, () => {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (o.names && !o.live) for (let i = 0; i < 2; i++) { const x = i ? P.colR : P.colL; pfTape(x, 604, 470, 54, 31 + i * 97); ctx.fillStyle = RES.line; ctx.font = '26px monospace'; ctx.fillText(o.names[i], x, 598, 440); ctx.font = '13px monospace'; ctx.fillStyle = RES.dim; ctx.fillText(hsTn(o.teams[i]), x, 622, 440); }
    if (o.foot) { ctx.font = '26px monospace'; pfOut(o.foot, 640, o.names && !o.live ? 542 : 600, '#ffd94a', 6, 1100); }
  });
}
const pfBlit = (c, dy) => { if (c) ctx.drawImage(c, c._x, c._y + (dy || 0), c._w, c._h); };
function pfTitle(s, tau) {
  if (!s.pfB) pfBake(s);
  const B = s.pfB, k = Math.min(1, tau / PREGAME_FIELD.line);
  pfBlit(B.title);
  if (!B.tw) return;
  ctx.save(); ctx.strokeStyle = '#f6f3e8'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();   // (the underline draws itself left to right)
  const x0 = 640 - B.tw / 2, n = 12;
  ctx.moveTo(x0, 94);
  for (let i = 1; i <= n; i++) { const u = Math.min(k, i / n); ctx.lineTo(x0 + B.tw * u, 94 + (pfRnd(i + 3) - 0.5) * 3.5); if (u >= k) break; }
  ctx.stroke(); ctx.restore();
}
function pfNums(s, tau, dy) {   // the two columns counting up (with a small overshoot), the better one circled in pencil
  const P = PREGAME_FIELD, B = s.pfB; if (!B) return;
  const t = tau - B.rev; if (t < 0) return;
  const u = Math.min(1, t / P.count), e = u >= 1 ? 1 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
  ctx.save(); ctx.globalAlpha *= Math.min(1, t / 0.15);
  pfBlit(B.lab, dy);
  ctx.font = '34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const o = B.o;
  for (let i = 0; i < o.rows.length; i++) {
    const r = o.rows[i], y = P.rowY + i * P.rowStep + dy, better = r[3] === r[4] ? 0 : (r[3] > r[4]) !== !!r[5] ? 0 : 1;
    for (let c = 0; c < 2; c++) {
      const N = B.nums[i][c], x = c ? P.colR : P.colL;
      pfOut(N.n == null || u >= 1 ? N.t : (N.n * e).toFixed(N.dec) + N.suf, x, y, teamColor(o.teams[c]), 6, 260);
    }
    if (r[3] !== r[4]) { const kr = Math.min(1, (t - P.count) / P.ring); if (kr > 0) { const x = better ? P.colR : P.colL;
      ctx.save(); ctx.strokeStyle = '#f6f3e8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y + 1, 82, 25, -0.06, -2.2, -2.2 + 6.9 * kr); ctx.stroke(); ctx.restore(); } }
  }
  if (B.low) pfBlit(B.low, dy + 12 * (1 - Math.min(1, t / 0.2)));
  if (o.live && o.names && dy === 0) { ctx.font = '26px monospace'; for (let c = 0; c < 2; c++) pfOut(o.names[c], PFS.nm[c].x, PFS.nm[c].y, teamColor(o.teams[c]), 6, 400); }
  ctx.restore();
}
function pfCard(s, tau) {
  const P = PREGAME_FIELD;
  if (PFS.prev) { const k = (performance.now() - PFS.prev.t0) / 1000 / P.out; if (k >= 1) PFS.prev = null; else { ctx.save(); ctx.globalAlpha = 1 - k; pfNums(PFS.prev.s, 99, -P.rise * k); ctx.restore(); } }   // (the last card's numbers drift up and fade)
  if (s.k === 'title') { pfStamp(s.data, tau); return; }
  pfTitle(s, tau);
  if (s.k === 'path') pfPath(s.data, tau, false);
  else if (s.k === 'stars') pfStars(s.data, tau);
  else pfNums(s, tau, 0);
}
// playoff segments: the round stamped on the shot, the two teams' runs as a self-drawing bracket, the bowl's top three stars on tape
function pgTitle() { const bowl = po.round === PO_ROUNDS.length - 1; return { name: bowl ? pbName() : PO_ROUNDS[po.round], bowl }; }
function pgPath(any) {   // (any: every round, for halftime's THE ROAD HERE; the pregame's only from the conference final)
  if (!po || (po.round < 2 && any !== true)) return null;
  const side = t => { const g = []; for (let r = 0; r < po.round; r++) for (const x of po.rounds[r] || []) if (poHas(x, t) && x.hs != null) { const h = x.h === t; g.push({ r, opp: h ? x.a : x.h, us: h ? x.hs : x.as, them: h ? x.as : x.hs }); }
    const T = po.T && po.T[t]; return { team: t, seed: po.seed[t], rec: T ? `${T.w}-${T.l}${T.t ? '-' + T.t : ''}` : '', g }; };
  return [side(MATCH.you), side(MATCH.opp)];
}
function pgStars() { const top = t => [...(ROSTER[t] || [])].filter(p => p && p.name && !isOut(p)).sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 3); return [{ team: MATCH.you, l: top(MATCH.you) }, { team: MATCH.opp, l: top(MATCH.opp) }]; }
function pfStamp(d, tau) {   // a rubber stamp: drops in oversized, a 2-frame squash, ink splatter, sits crooked; the bowl's trophy rises behind it between unfolding laurels
  const cx = 640, cy = 330, land = 0.22, u = Math.min(1, tau / land), sc = 1 + 2.2 * (1 - u) * (1 - u), sq = tau > land && tau < land + 2 / 60 ? 0.82 : 1, ink = PO_UI.stamp;
  ctx.save();
  if (d.bowl) { const r = pfSm((tau - 0.3) / 0.8);
    ctx.save(); ctx.globalAlpha = r; trophy(cx, cy - 40 - 120 * r, 64, '#e8b923'); ctx.restore();
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(cx + s * 90, cy - 150); ctx.scale(2.4 * r, 2.4); laurel(0, 0, 32, s); ctx.restore(); } }
  ctx.translate(cx, cy); ctx.rotate(-0.07); ctx.scale(sc, sc * sq); ctx.globalAlpha = u;
  ctx.font = `bold ${d.bowl ? 66 : 58}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(d.name).width + 60, h = d.bowl ? 104 : 92;
  ctx.fillStyle = 'rgba(246,243,232,0.9)'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 6; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18);
  ctx.fillText(d.name, 0, 4, w - 40);
  if (tau > land) for (let i = 0; i < 12; i++) { const a = pfRnd(i * 3 + 1) * 6.28, r = w * 0.36 + pfRnd(i * 3 + 2) * w * 0.25; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.45, 2 + 4 * pfRnd(i * 3 + 3), 0, 6.28); ctx.fill(); }
  ctx.restore();
}
function pfPath(D, tau, paper) {   // each team's run, one pencil line and score at a time (left / right interleaved), the line gold once drawn
  if (!D) return;
  ctx.save(); ctx.textBaseline = 'middle';
  for (let c = 0; c < 2; c++) {
    const S = D[c], x0 = c ? 700 : 120, col = paper ? RES.line : '#f6f3e8';
    ctx.textAlign = 'left'; ctx.font = '30px monospace';
    if (paper) { ctx.fillStyle = teamColor(S.team); ctx.fillText(hsTn(S.team), x0, 180, 300); } else pfOut(hsTn(S.team), x0, 180, teamColor(S.team), 6, 300);
    ctx.font = '17px monospace'; const rec = `${S.seed ? '#' + S.seed + ' SEED  ' : ''}${S.rec}`;
    if (paper) { ctx.fillStyle = RES.dim; ctx.fillText(rec, x0, 212, 420); } else pfOut(rec, x0, 212, col, 4, 420);
    S.g.forEach((g, i) => {
      const y = 280 + i * 92, k = Math.min(1, Math.max(0, (tau - 0.4 - i * 1.0 - c * 0.5) / 0.35)); if (k <= 0) return;
      ctx.strokeStyle = k >= 1 ? '#e8b923' : (paper ? RES.line : '#f6f3e8'); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y);
      for (let j = 1; j <= 8; j++) { const u = Math.min(k, j / 8); ctx.lineTo(x0 + 220 * u, y + (pfRnd(i * 9 + j + c * 50) - 0.5) * 3); if (u >= k) break; }
      ctx.stroke();
      ctx.font = '13px monospace'; if (paper) { ctx.fillStyle = RES.dim; ctx.fillText(PO_ROUNDS[g.r], x0, y - 18); } else pfOut(PO_ROUNDS[g.r], x0, y - 18, col, 4);
      if (k >= 1) { ctx.font = '22px monospace'; const t = `W ${g.us}-${g.them}  ${hsTn(g.opp)}`; if (paper) { ctx.fillStyle = RES.line; ctx.fillText(t, x0 + 236, y, 300); } else pfOut(t, x0 + 236, y, col, 5, 300); }
    });
    if (!S.g.length) { const t = po && po.round ? 'FIRST-ROUND BYE' : 'THE RUN STARTS HERE'; ctx.font = '20px monospace'; if (paper) { ctx.fillStyle = RES.dim; ctx.fillText(t, x0, 280); } else pfOut(t, x0, 280, col, 4); }
  }
  ctx.restore();
}
function pfStars(D, tau) {   // top three a team on tape strips, sliding in from their own side one after another
  ctx.save();
  for (let j = 0; j < 3; j++) for (let c = 0; c < 2; c++) {
    const S = D[c], p = S.l[j]; if (!p) continue;
    const k = pfSm(Math.min(1, Math.max(0, (tau - 0.2 - (j * 2 + c) * 0.3) / 0.45))); if (k <= 0) continue;
    const tx = c ? 900 : 380, x = (c ? W + 300 : -300) + (tx - (c ? W + 300 : -300)) * k, y = 210 + j * 128;
    ctx.save(); ctx.translate(x, y); ctx.rotate((c ? 1 : -1) * 0.02 * (j + 1));
    pfTape(0, 0, 470, 108, 70 + j * 11 + c * 5);
    drawPortrait(p, -170, 44, 2.6, S.team);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.line; ctx.font = 'bold 24px monospace'; ctx.fillText(p.name, -110, -22, 320);
    ctx.fillStyle = RES.dim; ctx.font = 'bold 14px monospace'; ctx.fillText(`${hsTn(S.team)}  ${p.group}${pcrTitle(p) ? '  "' + pcrTitle(p) + '"' : ''}`, -110, 4, 320);   // (a CAREER player's TITLE)
    starsRow(-110, 24, p.stars || 0, 11);
    ctx.restore();
  }
  ctx.restore();
}
function drawHsRoad(s) {   // halftime of a playoff game, in AROUND THE LEAGUE's place: the same bracket on the paper
  hsFrame('THE ROAD HERE', 'HOW THEY GOT HERE');
  pfPath(s.data, (performance.now() - HT.t0) / 1000, true);
}
// --- trophy ceremony (v0.79): your Paper Bowl title, played (openResults' gate cerGate, before the result screen) or simmed (on the bracket, before drawPoCard:
// cerSimFrame), and the walk-off after a playoff game you lost (PO_UI.walk s). The pregame's scene engine (PFS / pfWorld) with its own cast; LOOKS ONLY.
// Any press / tap / key skips (window capture listeners below eat the input: nothing reaches the game or the menus under a scene). Never online, in the
// tutorial, a scrimmage or with SHOWS: SHORT. Timings: PO_UI.ceremony / walk / lift / jump / mvpAt (10).
let CER = null, cerPass = false;
const CER_EAT = new Set(), CER_TOUCH = new Set();
function cerGate() {   // true = a scene started (openResults waits for it)
  if (cerPass) { cerPass = false; return false; }
  if (CER) return true;
  if (ONL.on || tut || exhibition || !season || !MATCH.playoff || !po || showsShort() || !hsOn()) return false;
  const won = game.blue > game.red, bowl = po.round === PO_ROUNDS.length - 1;
  if (won && !bowl) return false;
  cerStart(won ? 'cer' : 'walk', false);
  return !!CER;
}
function cerMvp(t) {   // the champion's Paper Bowl MVP: the bracket's box score once it exists, else the lines of the game just played
  try {
    if (po && po.over && po.pbStats) return poMvp();
    const L = pbReal(t) || {}; let top = null, ts = -1e9;
    for (const p of ROSTER[t] || []) { const s = pbMvpScore(p, L[p.name]); if (s > ts) { ts = s; top = p; } }
    return top;
  } catch (e) { return null; }
}
function cerStart(kind, sim) {
  const src = allPlayers()[0]; if (!src) return;
  const P = PREGAME_FIELD, U = PO_UI, win = kind === 'cer' ? MATCH.you : MATCH.opp, cols = NFL[win] ? NFL[win].home : ['#ffd23f', '#ffffff'];
  CER = { kind, sim: !!sim, dur: kind === 'cer' ? U.ceremony : U.walk, team: win, mvp: null, mvpMan: null, coach: null, lk: null, cols: [cols[0], cols[1] || '#ffffff'], camSet: false };
  PFS = pfNew(1);
  if (kind === 'walk') {   // everyone where the last play left him: your team turns for your sideline, heads hung
    const mine = aiOff() ? 'def' : 'off', sy = MATCH.home === 'you' ? -2 * YD : FW + 2 * YD;
    for (const p of allPlayers()) { if (!p) continue;
      const m = animMk(p, p.x, p.face); m.y = p.y; m.pk = 'cer'; m.cx0 = p.x; m.cy0 = p.y; m.team = p.team === mine ? 'off' : 'def';
      if (p.team === mine) { m.cr = 'walk'; m.cd = pfRnd(PFS.men.length) * 0.5; const v = 1.6 * YD; m.cvy = Math.sign(sy - p.y) * v; m.cvx = (pfRnd(PFS.men.length + 40) - 0.5) * 0.4 * YD; m.cf = p.x > FIELD / 2 ? -1 : 1; }
      else { m.cr = 'stay'; m.cf = p.face; }
      PFS.men.push(m); }
  } else {
    const n = PFS.lite ? P.lite : TOUCH ? P.menTouch : P.men, used = new Set(), list = [], mvp = cerMvp(win);
    if (mvp) { used.add(mvp); list.push(mvp); }
    for (const q of ROSTER[win] || []) { if (list.length >= n) break; if (q && q.name && !isOut(q) && !used.has(q)) { used.add(q); list.push(q); } }
    const N = list.length, mid = Math.floor(N / 2), sy = 1.5 * YD, R = 10 * YD;
    for (let i = 0; i < N; i++) {
      const slot = i === 0 ? mid : i <= mid ? i - 1 : i, a = Math.PI + Math.PI * (slot + 0.5) / N, m = pfMan(src, list[i], 'off', 'cer', i, true);
      m.tx = FIELD / 2 + Math.cos(a) * R * 1.3; m.ty = MID - 1 * YD + Math.sin(a) * R * 0.6; m.cx0 = m.tx + (pfRnd(i + 7) - 0.5) * 12 * YD; m.cy0 = sy; m.cd = 0.12 * i; m.cr = 'arc';
      PFS.men.push(m); if (i === 0) CER.mvpMan = m;
    }
    CER.mvp = mvp;
    const c = pfMan(src, null, 'off', 'cer', 0, true); c.cr = 'coach'; c.coach = true; c.num = ''; c.name = ''; c.cx0 = FIELD / 2 - 16 * YL; c.cy0 = sy; c.tx = FIELD / 2; c.ty = MID + 1.5 * YD;
    try { const lk = coachKitLook(slSideKey(celebCoachSide(c))); c.look = lk; c.size = lk.z; CER.lk = lk; } catch (e) { c.look = CELEB_COACH_LOOK; }
    CER.coach = c; PFS.men.push(c);
    if (po) po.cerSeen = true;   // (the bracket's card never stages it again)
  }
  pfStep(0);
}
function pfCerPos(m) {   // (pfPos for the ceremony's / walk-off's cast)
  const t = PFS.t, U = PO_UI;
  if (m.cr === 'walk') { const k = Math.max(0, t - m.cd); m.x = m.cx0 + m.cvx * k; m.y = m.cy0 + m.cvy * k; m.face = m.cf; m.hang = true; return; }
  if (m.cr === 'stay') { m.x = m.cx0; m.y = m.cy0; m.face = m.cf; return; }
  if (m.cr === 'coach') { const u = pfSm((t - 1) / 2.5); m.x = m.cx0 + (m.tx - m.cx0) * u; m.y = m.cy0 + (m.ty - m.cy0) * u; m.face = 1; m.armsUp = t > U.lift; return; }
  const u = pfSm((t - m.cd) / 2), j = t - U.jump - m.pj * 0.03;
  m.x = m.cx0 + (m.tx - m.cx0) * u; m.y = m.cy0 + (m.ty - m.cy0) * u; m.face = u < 1 ? (m.tx >= m.cx0 ? 1 : -1) : (m.tx > FIELD / 2 ? -1 : 1);
  m.z = j > 0 && j < 0.45 ? Math.sin(Math.PI * j / 0.45) * 14 * S : 0; m.armsUp = j > -0.1 && j < 0.9;
}
function pfCerWorld() {   // (inside pfWorld's world transform) the trophy in the coach's hands, the pencil spotlight round the MVP
  if (!CER || CER.kind !== 'cer') return;
  const t = PFS.t, U = PO_UI, c = CER.coach;
  if (c) { const lift = pfSm((t - U.lift) / 0.6); ctx.save(); ctx.translate(c.x, c.y - (16 + 24 * lift) * S); ctx.scale(MIRROR * S * 0.55, S * 0.55); trophy(0, 0, 16, '#e8b923'); ctx.restore(); }
  const m = CER.mvpMan, k = Math.min(1, Math.max(0, (t - U.mvpAt - 0.2) / 0.6));
  if (m && k > 0) { ctx.save(); ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(m.x, m.y + FOOT, 1.7 * YD, 0.85 * YD, 0, -1.9, -1.9 + 6.9 * k); ctx.stroke();
    if (k > 0.6) { ctx.beginPath(); ctx.ellipse(m.x + 3, m.y + FOOT + 2, 1.8 * YD, 0.8 * YD, 0.05, -1.5, -1.5 + 6.6 * (k - 0.6) / 0.4); ctx.stroke(); } ctx.restore(); }
}
function pfCerScreen() {   // (screen space, after pfWorld put the camera back) confetti, the MVP's name strip
  if (!CER) return;
  const t = PFS.t, U = PO_UI, thin = CER.kind === 'cer' ? Math.max(0, Math.min(1, (CER.dur - t) / 2)) : 1;
  const n = Math.floor((TOUCH ? 0.5 : 1) * ((typeof CELEB !== 'undefined' && CELEB.confetti) || 60) * thin), C = CER.cols;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const sp = 70 + 60 * pfRnd(i + 900), x = -PAD + (W + 2 * PAD) * pfRnd(i) + 26 * Math.sin(t * 1.3 + i), y = pfMod(pfRnd(i + 500) * (H + 40) + t * sp, H + 40) - 20, w = 7 * Math.abs(Math.cos(t * 4 + i));
    ctx.fillStyle = C[i & 1]; ctx.fillRect(x - w / 2, y - 3, w + 1, 6);
  }
  if (CER.kind === 'cer' && CER.mvp) { const k = pfSm((t - U.mvpAt) / 0.4);
    if (k > 0) { const y = H + 70 - 170 * k, p = CER.mvp;
      pfTape(W / 2, y, 600, 96, 211); drawPortrait(p, W / 2 - 230, y + 42, 2.4, CER.team);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.gold; ctx.font = 'bold 16px monospace'; ctx.fillText('PAPER BOWL MVP', W / 2 - 170, y - 20);
      ctx.fillStyle = RES.line; ctx.font = 'bold 30px monospace'; ctx.fillText(p.name, W / 2 - 170, y + 12, 440); } }
  ctx.restore();
}
function cerFrame() {
  if (!CER || !PFS || !PFS.n) { CER = null; return; }
  const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - PFS.last) / 1000)), P = PREGAME_FIELD, C = PFS.cam;
  PFS.last = now; PFS.t += dt; menuMoving = true;
  const t = PFS.t;
  if (CER.kind === 'cer') { const u = pfSm(t / (CER.dur * 0.8)); C.x = FIELD / 2; C.y = MID - 2 * YD; C.k = P.zClose * 1.1 + (P.zMid * 0.8 - P.zClose * 1.1) * u; }
  else if (!CER.camSet) { C.x = camX; C.y = camY; C.k = zoom * userZoom / replayZoom(); CER.camSet = true; }   // (the walk-off holds the game's own shot)
  try { pfStep(dt); } catch (e) { if (!PFS.err) { PFS.err = e; console.warn('ceremony', e); } }
  if (CER.lk && typeof celebKits !== 'undefined') celebKits.skin = CER.lk.skin;
  PFS.fin = 0;
  pfWorld();
  if (t >= CER.dur) cerEnd();
}
function cerEnd() {   // (the result screen now: a played game; the bracket's card: a simmed final)
  if (!CER) return;
  const sim = CER.sim; CER = null; PFS = null;
  if (sim) { if (po) po.cerSeen = true; return; }
  cerPass = true; openResults();
}
const cerSimOK = () => !showsShort() && hsOn() && !ONL.on && allPlayers().length > 0;
function cerSimFrame() {   // the bracket screen, your simmed title: the ceremony staged on an empty field before the trophy card
  const g = po.rounds[PO_ROUNDS.length - 1][0], ky = MATCH.you, ko = MATCH.opp, kh = MATCH.home, cr = crowdImg ? { home: crowdImg.home, kit: crowdImg.kit } : null;
  try {
    MATCH.you = po.champ; MATCH.opp = g.h === po.champ ? g.a : g.h; MATCH.home = g.h === po.champ ? 'you' : 'opp';
    if (crowdImg) { crowdImg.home = homeKey(); crowdImg.kit = benchKit(); }   // (the stands keep their canvases: no rebuild for a new home team, the league clips' way)
    if (!CER) { cerStart('cer', true); if (!CER) { po.cerSeen = true; return; } }
    gameWarm(); cerFrame();
  } catch (e) { console.warn('ceremony (sim)', e); CER = null; PFS = null; po.cerSeen = true; }
  finally { MATCH.you = ky; MATCH.opp = ko; MATCH.home = kh; if (crowdImg && cr) Object.assign(crowdImg, cr); }
}
// input under a scene: eaten here (02 registers before 14's window listeners); a press acts on its release; only fingers pressed under the scene are eaten at their end
window.addEventListener('pointerdown', e => { if (!CER) return; CER_EAT.add(e.pointerId); e.stopImmediatePropagation(); e.preventDefault(); }, true);
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => { if (!CER_EAT.has(e.pointerId)) return; CER_EAT.delete(e.pointerId); e.stopImmediatePropagation(); e.preventDefault(); if (ev === 'pointerup' && CER) cerEnd(); }, true);
window.addEventListener('touchstart', e => { if (!CER) return; for (const t of e.changedTouches) CER_TOUCH.add(t.identifier); e.stopImmediatePropagation(); }, { capture: true, passive: true });
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => { let all = e.changedTouches.length > 0; for (const t of e.changedTouches) { if (!CER_TOUCH.has(t.identifier)) all = false; CER_TOUCH.delete(t.identifier); } if (all) e.stopImmediatePropagation(); }, { capture: true, passive: true });
window.addEventListener('keydown', e => { if (!CER) return; e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) cerEnd(); }, true);
window.addEventListener('contextmenu', e => { if (CER) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// export / import (the shared ioExport / ioImport): a file holds the list being watched (the saved ones on the main menu's reel, else this game's);
// JSON can't keep the players a tape shares between its frames, so ioPack writes a repeated object once ($id) and points at it after ($ref).
function ioPack(root) {
  const seen = new Map(), ids = new Map();
  let n = 0;
  const count = v => {
    if (!v || typeof v !== 'object') return;
    if (seen.has(v)) { seen.set(v, 2); return; }
    seen.set(v, 1);
    if (ArrayBuffer.isView(v)) return;
    if (Array.isArray(v)) v.forEach(count); else for (const k in v) count(v[k]);
  };
  count(root);
  const out = v => {
    if (!v || typeof v !== 'object') return v;
    const shared = seen.get(v) > 1;
    if (shared && ids.has(v)) return { $ref: ids.get(v) };
    let id; if (shared) { id = n++; ids.set(v, id); }
    if (ArrayBuffer.isView(v)) {   // (a typed array: its type and bytes as base64: exact, NaN too, and a third the size of JSON numbers)
      const u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); let bin = '';
      for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      const t = { $ta: v instanceof Int32Array ? 'i' : 'f', b: btoa(bin) };
      if (shared) t.$id = id; return t;
    }
    if (Array.isArray(v)) { const a = v.map(out); return shared ? { $id: id, $a: a } : a; }
    const o = {}; if (shared) o.$id = id;
    for (const k in v) o[k] = out(v[k]);
    return o;
  };
  return out(root);
}
function ioUnpack(root) {
  const byId = new Map(), bad = { __proto__: 1, constructor: 1, prototype: 1 };
  const back = v => {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(back);
    if ('$ref' in v) return byId.get(v.$ref);
    if ('$ta' in v) {
      const bin = atob(v.b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const a = v.$ta === 'i' ? new Int32Array(u.buffer) : new Float32Array(u.buffer);
      if ('$id' in v) byId.set(v.$id, a); return a;
    }
    if ('$a' in v) { const a = []; byId.set(v.$id, a); v.$a.forEach((x, i) => { a[i] = back(x); }); return a; }
    const o = {}; if ('$id' in v) byId.set(v.$id, o);
    for (const k of Object.keys(v)) if (k !== '$id' && !bad[k]) o[k] = back(v[k]);
    return o;
  };
  return back(root);
}
const hlSig = c => [c.label, c.frames.length, c.sb && c.sb.blue, c.sb && c.sb.red, c.sb && c.sb.quarter, c.sb && c.sb.secs, c.field && c.field.los].join('|');   // (two tapes with the same sig are the same play)
const hlValid = c => !!c && Array.isArray(c.frames) && c.frames.length >= 10 && Array.isArray(c.cast) && Array.isArray(c.shape) && c.shape.length === 5 && c.shape.every(Number.isFinite)
  && c.shape.reduce((a, b) => a + b, 2) <= c.cast.length && !!c.field && c.frames.every(f => f && Array.isArray(f.players) && f.players.length === c.cast.length);
function hlExport(list) {   // (the player's reel, or the gallery's EXPORT ALL)
  if (!list || !list.length) return;
  let data;
  try { data = { v: 1, tapes: ioPack(hlPlain(list.map(hlFlat), new Map())) }; } catch (e) { ioToast('COULD NOT EXPORT'); return; }
  if (ioExport('highlights', data, `paper-passer-highlights-${list.length}`)) ioToast(`${list.length} HIGHLIGHT${list.length > 1 ? 'S' : ''} EXPORTED`, false);
}
function hlImportData(d) {   // merged into the saved highlights: invalid and repeated tapes skipped, the cap (HIGHLIGHTS.max) respected
  if (!d || d.v !== 1 || !Array.isArray(d.tapes)) { ioToast('HIGHLIGHT FILE IS INVALID OR INCOMPATIBLE'); return; }
  let tapes;
  try { tapes = ioUnpack(d.tapes); } catch (e) { tapes = null; }
  if (!Array.isArray(tapes)) { ioToast('HIGHLIGHT FILE IS INVALID OR INCOMPATIBLE'); return; }
  const have = new Set(savedHighlights.map(hlSig));
  let added = 0, dup = 0, bad = 0, capped = 0;
  for (const c of tapes) {
    if (!hlValid(c)) { bad++; continue; }
    const s = hlSig(c);
    if (have.has(s)) { dup++; continue; }
    if (savedHighlights.length >= HIGHLIGHTS.max) { capped++; continue; }
    have.add(s); savedHighlights.push(c); galThAdd(c); added++;
  }
  if (added) hlStore();
  ioToast(`IMPORTED ${added}${dup ? `, ${dup} DUPLICATE` : ''}${bad ? `, ${bad} INVALID` : ''}${capped ? `, ${capped} OVER THE CAP` : ''}`, !added);
}
const hlBarHit = pt => hl.mode === 'half' ? false : inBtn(pt, HL_BAR.done) || inBtn(pt, HL_BAR.cine) || inBtn(pt, HL_BAR.exp) || inBtn(pt, HL_BAR.prev) || inBtn(pt, HL_BAR.next) || (hl.mode !== 'saved' && !!rec && !rec.intro && !rec.rewind && inBtn(pt, replaySaveBtn()));
function hlClick(pt) {
  if (hl.mode === 'half') return hsBarClick(pt);
  if (inBtn(pt, HL_BAR.done)) hlClose();
  else if (inBtn(pt, HL_BAR.cine)) { SETTINGS.cinema = !SETTINGS.cinema; saveSettings(); }
  else if (inBtn(pt, HL_BAR.exp)) hlExport(hl.list);
  else if (inBtn(pt, HL_BAR.prev)) hlPlay(hl.i - 1);
  else if (inBtn(pt, HL_BAR.next)) hlPlay(hl.i + 1);
  else if (hl.mode !== 'saved' && rec && !rec.intro && !rec.rewind && inBtn(pt, replaySaveBtn())) hlKeep();
}
function drawHlBar() {
  if (hl.mode === 'half') return drawHsClipUI();
  ctx.save();
  ctx.fillStyle = '#16211a'; ctx.fillRect(0, H - BOT_BAR, W, BOT_BAR);
  menuBtn(HL_BAR.prev, '◂ PREV', hl.i > 0 ? IN_GAME_PAPER.blue : IN_GAME_PAPER.off, 16);
  menuBtn(HL_BAR.next, hl.i < hl.list.length - 1 ? 'NEXT ▸' : 'FINISH', IN_GAME_PAPER.blue, 16);
  menuBtn(HL_BAR.done, 'DONE', IN_GAME_PAPER.red, 16);
  menuBtn(HL_BAR.cine, SETTINGS.cinema ? 'CINEMATIC: ON' : 'CINEMATIC: OFF', SETTINGS.cinema ? IN_GAME_PAPER.go : IN_GAME_PAPER.yellow, 14);
  menuBtn(HL_BAR.exp, 'EXPORT HIGHLIGHTS', IN_GAME_PAPER.yellow, 16);
  ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e8e8e8';
  ctx.fillText('ENTER next   BACKSPACE prev   ESC done', W / 2, H - BOT_BAR / 2);
  ctx.restore();
}

// Floating callouts over a player's head (CAUGHT, FUMBLE, ...).
const POPUP_LIFE = 1.2;   // seconds a callout stays up
// the play's yardage (+7 YDS) over whoever had it at the whistle: up for YARDS_TAG_LIFE s, above any callout
let yardsTag = null;
const YARDS_TAG_LIFE = 2.2;
// One announcement at a time: a new callout, banner or top-of-screen call ends whatever was up.
// INTERCEPTION! stays up at least PICK_BANNER_MS before another banner can replace it (a new banner waits in pendingBanner)
// the HALFTIME card waits until the play has settled, i.e. until REPLAY can be clicked (and while a replay plays)
let halfGo = false;   // (the click that moves on from the last play: only then does the HALFTIME card come up)
const halfShown = () => halfHold && (state !== 'done' || (halfGo && playSettled() && !(rec && (rec.replaying || rec.rewind))));
const bannerShown = () => !!turnoverBanner && animNow() - turnoverBanner.t0 < (turnoverBanner.texts.length > 1 ? BANNER_FLASH_MS : BANNER_MS);   // (a banner is on screen now)
const bannerUp = () => !!pendingBanner || halfShown() || bannerShown();   // (a replay waits for every banner)
const PICK_BANNER_MS = 2400;   // (its whole life: BANNER_MS)
let pendingBanner = null;
const pickHeld = () => !!turnoverBanner && annFade === null && (turnoverBanner.text === 'INTERCEPTION!' || turnoverBanner.text === 'TOUCHDOWN!' || turnoverBanner.text === 'SCORED!') && animNow() - turnoverBanner.t0 < PICK_BANNER_MS;
function clearAnnouncements() { popups = []; if (!pickHeld()) { turnoverBanner = null; annFade = null; } topCallout = null; }
// clicking on past the end of a play: whatever's still up fades out in ANN_FADE_MS (callouts on players go at once)
const ANN_FADE_MS = 150;
let annFade = null;
// the next play is being set up (reset / startKickoff): a banner or top callout still up fades out in ANN_FADE_MS even if it is a held pick / score banner, and a banner queued behind it for the play just over is dropped
function fadeForNextPlay() { pendingBanner = null; if ((turnoverBanner || topCallout) && annFade === null) annFade = animNow(); }
function fadeAnnouncements() { popups = []; if (pickHeld()) return; if (turnoverBanner || topCallout) annFade = animNow(); }
const POPUP_YOURS = new Set(['PERFECT JUMP', 'PERFECT DIVE', 'PERFECT PICK', 'PICK SIX', 'SCOOP & SCORE', 'PUNT RETURN TD', 'KICK RETURN TD', 'EARLY', 'LATE', 'MISSED STRIP', 'DROPS', 'ENGAGES', 'SWIM MOVE', 'BULL RUSH', 'SPIN MOVE']);   // (already colored for the defender you play)
// move callouts: a runner who just got one doesn't also get the generic BROKEN TACKLE when a tackler misses
const MOVE_CALLS = new Set(['HURDLE', 'STIFF ARM', 'SPIN MOVE', 'SPUN AWAY', 'JUKED', 'TRUCKED', 'TRUCK']), MOVE_CALL_WINDOW = 1.2;
const moveCalled = p => !!p && clock - (p.moveCallT ?? -9) < MOVE_CALL_WINDOW;
function popup(p, text, color = '#ffffff', fav, quiet = false, keep = false, ico) {   // fav: whose good play it is ('you' / 'opp'), for the crowd; quiet: just the callout, not a big play; keep: leave the banner / other callouts up (NEW RECORD! on a touchdown); ico: doodle icon base (see `// --- doodle icons`; undefined = by text, false = no callout)
  // green is good for you, red bad: the offense's colors turn around when you're on defense (a fumble is green there)
  if (twoP && !twoP.ai) color = '#ffffff';
  else if (aiOff() && !POPUP_YOURS.has(text)) color = color === '#ff6b6b' ? '#7dff8a' : color === '#7dff8a' ? '#ff6b6b' : color;
  if (p && MOVE_CALLS.has(text)) p.moveCallT = clock;
  const base = ico === undefined ? iconFor(p, text) : ico;
  const ic = base ? icoMake(p, base) : null;
  // not drawn (the hooks below still run): hidden callouts, a better icon of the same kind already up on him (an iconic glove isn't replaced
  // by a TOE TAP glove), and the ones that go up as a banner instead (recoveries, blocked kicks)
  const banner = ICON_BANNER[text], hidden = base === false || !!banner || (ic && popups.some(q => q.p === p && q.ico && q.ico.k === ic.k && q.ico.rank > ic.rank));
  if (banner) iconBanner(banner, p, color);
  if (!hidden) {
    if (!keep && ic) {   // (an icon only clears what it would overlap: icons on other men, or on another spot of his body, stay up)
      const slotOf = k => { const a = ICON.at[k]; return ICON.slot[a] || a; };
      const stay = popups.filter(q => q.ico && !(slotOf(q.ico.k) === slotOf(ic.k) && (q.p === p || slotOf(ic.k) === 'spot')));
      clearAnnouncements(); popups = stay;
    } else if (!keep) { const stay = popups.filter(q => q.ico && q.p !== p); clearAnnouncements(); popups = stay; }   // (a text callout: icons on other men stay)
    popups.push(ic ? { p, text, color, t: 0, ico: ic } : { p, text, color, t: 0 });
  }
  goalPopup(p, text);
  annPopup(p, text);   // (the announcers: see ANN_POP)
  { const k = hsEventKind(text); if (k && !(text === 'SPIN MOVE' && p && !p.hasBall)) hsEv(k, p); }   // (when a big moment happened in the play, and who made it: the halftime reel's clip is cut around it; SPIN MOVE is also a pass-rush move)
  if (tut) tutEvent(TUT_POPUPS[text]);
  const level = quiet ? 0 : CHEER_POPUPS[text];
  if (rec && !rec.replaying && level >= 0.5) rec.big = true;   // (a highlight: replayed on the BIG PLAYS setting)
  if (level) crowdCheer(level, fav || (OPP_POPUPS.has(text) ? 'opp' : 'you'), false, text === 'TOUCHDOWN' || text === 'INTERCEPTED', text === 'TOUCHDOWN' || text === 'INTERCEPTED');   // (a score or a pick always gets the crowd, and a big one)
}

// --- doodle icons: colored-pencil icons in place of on-field text callouts (looks only)
// popup() turns a callout into an icon by its text (ICON_TEXT) or an explicit base { k, c, one, sx, sy, sz }; the popup keeps its text for the
// crowd / tutorial / goals / highlight hooks, it just isn't drawn. k = glove (catch; one = one glove), finger (breakup / tip; lock = right on the
// receiver), shield (pick, at the spot), sandwich (a pass nobody was near), impact (truck / knockout), steam (stiff arm, from the carrier's head),
// wings (hurdle), punch (punch-out / strip, on the puncher's hand), bull (bull rush), ankle (fooled / slipped, at his feet).
// c = a color name in ICON.col or 'side' (green = your man made it, red = theirs, white in two-player). rank: a better icon of the same kind wins.
const ICON = {
  size: 0.8,           // half-size of an icon in YD (popup text is 0.7 YD tall)
  popT: 0.14,          // s to pop in
  boil: 7,             // pencil lines re-jitter this many times a second (a hand-drawn "boil")
  lockYd: 1.6,         // a breakup / tip within this many yd of the intended receiver = padlock
  sandwichYd: 5,       // an incompletion with nobody (but the QB) within this many yd of where it lands = sandwich
  col: { grey: '#b9b9b9', blue: '#4fa3ff', purple: '#b56bff', iconic: '#ff9f1c', good: '#7dff8a', bad: '#ff6b6b', pvp: '#ffffff',
         impact: '#ffd94a', steam: '#f2f2f2', wings: '#ffffff', punch: '#e8433a', bull: '#8a5a3a', ankle: '#f4d9b8', sandwich: '#e0a85a', tornado: '#c4ccd6',
         chain: '#c0c6cc', butter: '#ffe066', bone: '#f5f0e1', pancake: '#e7b469', bag: '#c9a06a', hands: '#7dff8a', stick: '#ffb347', wood: '#f3d9a4' },
  rank: { iconic: 3, purple: 2, blue: 1 },
  at: { trophy: 'over', chain: 'body', butter: 'hand', hands: 'hand', bone: 'head', pancake: 'head', bag: 'over', glove: 'hand', punch: 'hand', finger: 'head', lock: 'head', bull: 'head', wave: 'head', tornado: 'around', steam: 'ears', shield: 'spot', sandwich: 'spot', impact: 'body', stick: 'body', wings: 'body', ankle: 'feet' },
  wingsY: 22,   // the hurdle wings sit this high (S units) on him: at his back / shoulders, around the body (they spread upward from there, so the chest spot put them round the helmet)
  big: { wings: 1.75, bag: 1.9, wave: 1.25, tornado: [1.4, 2.1] },   // per-icon size (x ICON.size; [x, y] = stretched)
  over: 46, around: 30, ears: 52,   // sprite units above his feet: the sack bag over his helmet, the tornado's middle, ear level for the stiff-arm steam
  overDown: 14,   // ...the bag once he's on the turf
  slot: { around: 'body' },   // icons on one man stay up together unless they share a spot (these count as the same spot)
};
const ICON_ANKLE = { k: 'ankle' };
const ICON_TEXT = {
  'CAUGHT': { k: 'glove', c: 'grey' }, 'TOE TAP': { k: 'glove', c: 'grey' }, 'TOE DRAG': { k: 'glove', c: 'grey' }, 'FEET IN!': { k: 'glove', c: 'grey' },
  'ONE-HANDED GRAB': { k: 'glove', c: 'purple', one: true }, 'MOSSED': { k: 'glove', c: 'purple' }, 'RIPPED AWAY!': { k: 'glove', c: 'purple' },
  'BROKEN UP': { k: 'finger' }, 'TIPPED': { k: 'finger' }, 'BATTED DOWN': { k: 'finger' },
  'DIVING PICK': { k: 'shield', c: 'side', rank: 3 }, 'ONE-HANDED PICK': { k: 'shield', c: 'side', rank: 3 }, 'SPECTACULAR PICK!': { k: 'shield', c: 'side', rank: 3 }, 'INTERCEPTED': { k: 'shield', c: 'side' }, 'PERFECT PICK': { k: 'shield' }, 'PICKED': { k: 'shield' },
  'KNOCKOUT': { k: 'punch' }, 'KNOCKED OUT OF BOUNDS': { k: 'punch' }, 'TRUCKED': { k: 'impact' },   // (stick = the hit stick's own icon)
  'STIFF ARM': { k: 'steam' }, 'HURDLE': { k: 'wings' }, 'PUNCHED OUT': { k: 'punch' }, 'STRIPPED': { k: 'punch' }, 'BULL RUSH': { k: 'bull' },
  'SWIM': { k: 'wave' }, 'SWIM MOVE': { k: 'wave' }, 'RIP': { k: 'wave' }, 'EDGE': { k: 'wave' }, 'INSIDE MOVE': { k: 'wave' }, 'PUSH-PULL': { k: 'wave' }, 'HUMP': { k: 'wave' }, 'CLUB-RIP': { k: 'wave' }, 'CLUB-SWIM': { k: 'wave' }, 'CROSS-CHOP': { k: 'wave' }, 'SWIPE': { k: 'wave' }, 'INSIDE SPIN': { k: 'wave' }, 'DIP & BEND': { k: 'wave' },   // (rush moves: green yours, red theirs)
  'RIP MOVE': { k: 'wave' }, 'RIP RELEASE': { k: 'wave' }, 'SWIM RELEASE': { k: 'wave' }, 'CLUB RELEASE': { k: 'wave' },   // (every rip / swim / club with the hands, rushers and receivers' releases alike)
  'BROKEN TACKLE': { k: 'chain' },
  'SPIN': { k: 'tornado' }, 'SPIN MOVE': { k: 'tornado' }, 'SPUN AWAY': { k: 'tornado' },   // (spin rush moves and ball carriers' spins)
  'JUKED': ICON_ANKLE, 'ANKLES BROKEN': ICON_ANKLE, 'OFF BALANCE': ICON_ANKLE, 'SOLD IT': ICON_ANKLE, 'SLIPPED': ICON_ANKLE, 'STUMBLES': ICON_ANKLE, 'STUMBLED': ICON_ANKLE,
};
Object.assign(ICON_TEXT, {
  'FRESH LEGS': { k: 'wings', c: 'good' }, 'SMART SLIDE': { k: 'check', c: 'good' }, 'SMART THROWAWAY': { k: 'check', c: 'good' },
  'DROPPED': { k: 'butter' }, 'JAMMED': { k: 'impact', small: true }, 'INJURED': { k: 'bone' }, 'REINJURED': { k: 'bone' }, 'PANCAKE': { k: 'pancake' }, 'SACK': { k: 'bag' }, 'FLAG': { k: 'flag' }, 'HOLDING': { k: 'flag' },
});
// not announced at all (TRUCK / CRAZY CATCH: attempts, only a move that works gets an icon and a catch gets its glove when it's made)
const ICON_HIDE = new Set(['TRUCK', 'CRAZY CATCH', 'BOOM!', 'SHOVED DOWN', 'LOOSE!', 'ON IT', 'BOBBLED', 'KNEEL', 'KNEE', 'NEW RECORD!', 'BROKE FREE', 'FUMBLE', 'STRIP SACK', 'OUT OF BOUNDS',
  'CHIP', 'STUNT', 'SLIDE', 'DROPS', 'ENGAGES', 'RE-ENGAGED', 'PICKED UP', 'RECOVERS', 'FORWARD PROGRESS', 'PYLON DIVE', 'SPIKE',
  'PICK SIX', 'KICK RETURN TD', 'PUNT RETURN TD', 'SCOOP & SCORE',
  'LEAPS!', 'DIVES!', 'DOWNED', 'SAFETY', 'GOOD!']);
Object.assign(ICON_TEXT, {   // special teams
  'TIPPED!': { k: 'finger' }, 'PUNTER TACKLED': { k: 'impact' }, 'FAIR CATCH': { k: 'hands', c: '#ffd94a' }, 'MUFFED!': { k: 'butter' },
  'JUMP BALL': { k: 'hands', c: 'side' }, 'KNOCKED LOOSE': { k: 'punch' },
});
// up as a banner instead (green / red = the popup's own good-for-you color, white two-player): recoveries name the team that has it
const ICON_BANNER = { 'RECOVERED': 'rec', 'RECOVERED!': 'rec', 'SCOOPED': 'rec', 'UP WITH IT': 'rec', 'BLOCKED': 'block', 'TOUCHBACK': 'tb' };
function iconBanner(kind, p, color) {
  const good = color === '#7dff8a', bad = color === '#ff6b6b';
  const [c, e] = good ? ['#7dff8a', '#0a3a14'] : bad ? ['#ff2a2a', '#3a0000'] : ['#ffffff', '#1b2a3a'];
  if (kind === 'tb') return showBanner('TOUCHBACK', '#7fe3ff', '#0a2a3a', null, true);
  if (kind === 'block') return showBanner('BLOCKED!', c, e, null, true);
  showBanner('RECOVERED!', c, e, p ? `BY ${teamName(p.team === 'off' ? 'BLUE' : 'RED').toUpperCase()}` : null, true);
}
function iconFor(p, text) {
  if (ICON_HIDE.has(text)) return false;
  const b = ICON_TEXT[text];
  if (b && b.k === 'ankle' && p && (p.hasBall || p === runner)) return false;   // (the ball carrier stumbling / slipping isn't announced)
  if (!b && p && p.team) return false;   // (words with no doodle are never written over a player's head: JARRED LOOSE and the like; the hooks still run)
  return b || null;
}
function icoSide(p) {
  if (twoP && !twoP.ai) return ICON.col.pvp;
  return p && (aiOff() ? p.team === 'def' : p.team === 'off') ? ICON.col.good : ICON.col.bad;
}
function icoMake(p, b) {
  const ic = { k: b.k, one: !!b.one, small: !!b.small, rank: b.rank ?? (ICON.rank[b.c] || 0), seed: 1 + (Math.random() * 99991 | 0) };
  if (ic.k === 'finger' && tgt && p && p !== tgt && dist(p, tgt) <= ICON.lockYd * YD) ic.k = 'lock';
  const c = b.c || (ic.k === 'finger' || ic.k === 'lock' || ic.k === 'shield' || ic.k === 'wave' ? 'side' : ic.k);
  ic.c = c === 'side' ? icoSide(p) : ICON.col[c] || c;
  if (ICON.at[ic.k] === 'spot') { ic.sx = b.sx ?? ball.x; ic.sy = b.sy ?? ball.y; ic.sz = b.sz ?? (ball.z || 0); }
  return ic;
}
// a catch: grey, blue diving / leaping, purple one-handed or mossed, iconic for the spectacular ones (CATCH_TEXT); one-handed = one glove
function catchIco(kind, spec, r = tgt) {
  const one = /one/i.test(kind) || /one/i.test(spec || ''), t = CATCH_TEXT[spec] || '';
  let c = r.diveCaught || r.jumpCaught || r.action === 'dive' || r.action === 'jump' || (r.z || 0) > 2 * S || r.jumped || /dive|jump/i.test(kind) ? 'blue' : 'grey';   // (from the catch itself: a leap that came down a moment before it registered is still a leaping catch)
  if (c === 'grey' && r.bobOk === runPid) c = 'blue';   // (he had to bobble it in: never the plain one)
  if (one || /moss/i.test(spec || '')) c = 'purple';
  if (t && !/ONE-HANDED|RIPPED|MOSS/.test(t)) c = 'iconic';
  return { k: 'glove', c, one };
}
// colored pencil: every line drawn twice with a little seeded wobble, fills hatched over a light wash
let ddSeed = 1;
const ddRand = () => { ddSeed = ddSeed * 16807 % 2147483647; return ddSeed / 2147483647 - 0.5; };
function ddPath(pts, closed, j) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) { const X = pts[i][0] + ddRand() * j, Y = pts[i][1] + ddRand() * j; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }   // (index loop: drawn every frame, no closure)
  if (closed) ctx.closePath();
}
function ddInk(c) {
  const n = parseInt(c.slice(1), 16), k = 0.45;
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
}
function ddShape(pts, fill, ink = ddInk(fill), w = 0.09) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let i = 0; i < pts.length; i++) { const x = pts[i][0], y = pts[i][1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const a = ctx.globalAlpha;
  ctx.save();
  ddPath(pts, true, 0); ctx.clip();
  ctx.globalAlpha = a * 0.5; ctx.fillStyle = fill; ctx.fill();
  ctx.globalAlpha = a * 0.9; ctx.strokeStyle = fill; ctx.lineWidth = 0.075;
  const h = y1 - y0;
  ctx.beginPath();
  for (let x = x0 - h; x < x1; x += 0.12) { ctx.moveTo(x + ddRand() * 0.04, y1 + 0.05); ctx.lineTo(x + h + ddRand() * 0.06, y0 - 0.05); }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = ink;
  for (let i = 0; i < 2; i++) { ctx.lineWidth = w * (i ? 0.55 : 1); ddPath(pts, true, 0.05); ctx.stroke(); }
}
function ddLine(pts, ink, w = 0.09) {
  ctx.strokeStyle = ink;
  for (let i = 0; i < 2; i++) { ctx.lineWidth = w * (i ? 0.55 : 1); ddPath(pts, false, 0.04); ctx.stroke(); }
}
const ddEll = (cx, cy, rx, ry, n = 14, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const ddFlip = pts => pts.map(([x, y]) => [-x, y]);
const DD_GLOVE = [[-0.45, 0.7], [-0.5, 0.02], [-0.86, -0.2], [-0.76, -0.4], [-0.42, -0.22], [-0.44, -0.84], [-0.26, -0.9], [-0.19, -0.36], [-0.16, -1.0], [0.02, -1.0], [0.06, -0.36],
                  [0.1, -0.95], [0.27, -0.92], [0.28, -0.34], [0.33, -0.76], [0.48, -0.7], [0.47, 0.02], [0.42, 0.7]];
const DD_SHIELD = [[0, -0.95], [0.75, -0.7], [0.7, 0.1], [0, 0.95], [-0.7, 0.1], [-0.75, -0.7]];
// a feathered wing from the shoulder (0, 0): curved leading edge up and out, scalloped flight feathers along the trailing edge
const DD_WING = [[0, 0], [0.1, -0.45], [0.42, -0.86], [0.9, -1.08], [1.42, -1.06], [1.28, -0.82], [1.52, -0.66], [1.26, -0.5], [1.44, -0.32], [1.12, -0.2], [1.24, -0.02],
                 [0.9, 0.04], [0.94, 0.24], [0.6, 0.18], [0.56, 0.36], [0.28, 0.22]];
const DD_WING_QUILLS = [[[0.2, -0.3], [1.28, -0.82]], [[0.22, -0.2], [1.26, -0.5]], [[0.22, -0.1], [1.12, -0.2]], [[0.2, 0], [0.9, 0.04]], [[0.16, 0.06], [0.6, 0.18]]];
const DD_HORN = [[-0.48, -0.32], [-0.92, -0.5], [-1.08, -0.95], [-0.78, -0.62], [-0.34, -0.48]];
const DD_FOOT = [[-0.25, -0.95], [0.15, -0.95], [0.16, 0.22], [0.8, 0.32], [0.86, 0.66], [-0.3, 0.66], [-0.3, 0.22]];
const DOODLE = {
  glove(ic) {
    const one = (x, s) => { ctx.save(); ctx.translate(x, 0); ctx.scale(s * 0.85, 0.85); ddShape(DD_GLOVE, ic.c); ddLine([[-0.44, 0.42], [0.44, 0.42]], ddInk(ic.c), 0.07); ctx.restore(); };
    if (ic.one) one(0, 1); else { one(-0.5, -1); one(0.5, 1); }
  },
  finger(ic, t) {
    // "no no no": the index finger up from the side of the fist (thumb wrapped across the curled fingers), wagged from the wrist
    ctx.save(); ctx.translate(0, 0.75); ctx.rotate(Math.sin(t * 14) * 0.4); ctx.translate(0, -0.75);
    const ink = ddInk(ic.c);
    ddShape([[-0.42, -1.0], [-0.16, -1.0], [-0.12, -0.12], [-0.46, -0.12]], ic.c);                          // index finger, at the fist's left edge
    ddShape([[-0.48, -0.18], [0.44, -0.18], [0.5, 0.48], [0.32, 0.75], [-0.34, 0.75], [-0.5, 0.45]], ic.c);   // fist
    for (const x of [-0.04, 0.2]) ddLine(ddEll(x + 0.11, -0.18, 0.12, 0.13, 6, Math.PI, Math.PI * 2), ink, 0.07);   // curled finger knuckles on top
    ddLine([[-0.04, -0.18], [-0.04, 0.12]], ink, 0.05); ddLine([[0.2, -0.18], [0.2, 0.12]], ink, 0.05); ddLine([[0.44, -0.18], [0.44, 0.1]], ink, 0.05);
    ddShape([[-0.5, 0.12], [0.1, 0.06], [0.22, 0.2], [0.08, 0.34], [-0.48, 0.38]], ic.c);                       // thumb wrapped across the front
    ddLine([[-0.3, -0.42], [-0.22, -0.42]], ink, 0.05);                                                         // index knuckle crease
    ctx.restore();
    ddLine(ddEll(0, 0.1, 0.95, 0.95, 5, -2.5, -1.9), '#ffffff', 0.07); ddLine(ddEll(0, 0.1, 0.95, 0.95, 5, -1.25, -0.65), '#ffffff', 0.07);
  },
  trophy(ic, t) {   // a record fell: a gold cup with handles, a little bob and a glint
    ctx.save(); ctx.translate(0, Math.sin(t * 5) * 0.06);
    const ink = ddInk(ic.c);
    ddLine(ddEll(-0.62, -0.42, 0.24, 0.26, 8, Math.PI * 0.5, Math.PI * 1.5), ink, 0.1); ddLine(ddEll(0.62, -0.42, 0.24, 0.26, 8, -Math.PI * 0.5, Math.PI * 0.5), ink, 0.1);   // handles
    ddShape([[-0.6, -0.85], [0.6, -0.85], [0.52, -0.3], [0.28, 0.05], [-0.28, 0.05], [-0.52, -0.3]], ic.c);   // bowl
    ddShape([[-0.1, 0.05], [0.1, 0.05], [0.14, 0.45], [-0.14, 0.45]], ic.c);                              // stem
    ddShape([[-0.42, 0.45], [0.42, 0.45], [0.48, 0.78], [-0.48, 0.78]], ic.c);                            // base
    ddLine([[-0.3, -0.7], [-0.2, -0.35]], '#ffffff', 0.07);                                               // glint
    ctx.restore();
  },
  lock(ic) {
    ddLine(ddEll(0, -0.15, 0.36, 0.5, 10, Math.PI, Math.PI * 2), '#d6d6d6', 0.17);
    ddShape([[-0.6, -0.15], [0.6, -0.15], [0.6, 0.8], [-0.6, 0.8]], ic.c);
    ddShape(ddEll(0, 0.25, 0.12, 0.12, 8), '#222222'); ddLine([[0, 0.3], [0, 0.55]], '#222222', 0.1);
  },
  shield(ic, t) {
    ddShape(DD_SHIELD, ic.c);
    ddLine([[-0.38, -0.25], [0, 0.1], [0.38, -0.25]], ddInk(ic.c), 0.1);
    if (ic.rank) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * 3; ddLine([[Math.cos(a) * 1.05, Math.sin(a) * 1.05], [Math.cos(a) * 1.35, Math.sin(a) * 1.35]], '#fff3a0', 0.08); }
  },
  sandwich() {
    ddShape(ddEll(0, 0.0, 0.9, 0.62, 12, Math.PI, Math.PI * 2), ICON.col.sandwich);
    ddShape([[-0.85, 0.05], [0.85, 0.05], [0.7, 0.32], [0, 0.18], [-0.7, 0.32]], '#ffd23f');
    ddLine([[-0.9, 0.02], [-0.6, 0.14], [-0.3, 0.0], [0, 0.14], [0.3, 0.0], [0.6, 0.14], [0.9, 0.02]], '#4fc03a', 0.13);
    ddShape([[-0.8, 0.2], [0.8, 0.2], [0.8, 0.34], [-0.8, 0.34]], '#e8433a');
    ddShape([[-0.88, 0.36], [0.88, 0.36], [0.82, 0.62], [-0.82, 0.62]], ICON.col.sandwich);
  },
  impact(ic, t) {
    const pulse = 1 + 0.25 * Math.max(0, 1 - t / 0.2), n = 12, out = [], inn = [];
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = (i % 2 ? 0.45 : 1) + ddRand() * 0.15; out.push([Math.cos(a) * r * pulse, Math.sin(a) * r * pulse]); inn.push([Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48]); }
    ddShape(out, ic.c); ddShape(inn, '#fff8d6', ddInk(ic.c), 0.06);   // (coloured-pencil outline from its own colour, like the glove)
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; ddLine([[Math.cos(a) * 1.15 * pulse, Math.sin(a) * 1.15 * pulse], [Math.cos(a) * 1.45 * pulse, Math.sin(a) * 1.45 * pulse]], '#ffffff', 0.08); }
  },
  stick(ic, t) {   // a hit stick: a pencil impact burst with a pencil snapped in two across it (the halves jerk apart)
    const pulse = 1 + 0.25 * Math.max(0, 1 - t / 0.2), snap = Math.min(1, t / 0.18), ink = ddInk(ic.c), n = 9, out = [];
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + 0.2, r = (i % 2 ? 0.5 : 1.05) + ddRand() * 0.12; out.push([Math.cos(a) * r * pulse, Math.sin(a) * r * pulse]); }
    ddShape(out, ic.c);
    ctx.save(); ctx.rotate(-0.55);
    ctx.save(); ctx.translate(-0.12 - 0.22 * snap, 0.06 * snap); ctx.rotate(-0.18 * snap);   // (the shaft end, with its jagged break)
    ddShape([[-0.95, -0.15], [-0.08, -0.15], [-0.02, -0.05], [-0.1, 0.02], [-0.03, 0.15], [-0.95, 0.15]], ICON.col.wood, ink, 0.07);
    ddLine([[-0.95, 0], [-0.1, 0]], ink, 0.04);
    ctx.restore();
    ctx.save(); ctx.translate(0.12 + 0.22 * snap, -0.06 * snap); ctx.rotate(0.22 * snap);   // (the tip end: shaft stub, sharpened cone, graphite point)
    ddShape([[0.04, -0.15], [0.42, -0.15], [0.9, 0], [0.42, 0.15], [0.06, 0.15], [0.12, 0.04], [0.02, -0.03]], ICON.col.wood, ink, 0.07);
    ddShape([[0.74, -0.05], [0.9, 0], [0.74, 0.05]], ink, ink, 0.05);
    ddLine([[0.42, -0.15], [0.42, 0.15]], ink, 0.05);
    ctx.restore();
    ctx.restore();
    for (const [x, y] of [[-0.05, -0.55], [0.15, 0.6], [0.5, -0.4]]) ddLine([[x * snap, y * snap * 0.6], [x * snap * 1.3, y * snap]], ink, 0.06);   // (splinters)
  },
  steam(ic, t) {   // steam blowing out of both ears (stiff arm): jets puff outward and drift up
    const a = ctx.globalAlpha, col = ic.rank ? ICON.col.iconic : ICON.col.steam;
    for (const s of [-1, 1]) {
      ddLine([[s * 0.36, 0], [s * 0.62, -0.06]], '#ffffff', 0.07);
      for (let i = 0; i < 3; i++) {
        const u = (t * 1.8 + i / 3) % 1;
        ctx.globalAlpha = a * (1 - u);
        ddShape(ddEll(s * (0.5 + u * 0.95), -u * 0.75 + Math.sin(u * 6 + i) * 0.08, 0.12 + u * 0.28, 0.1 + u * 0.24, 10), col, '#8a8a8a', 0.06);
      }
    }
    ctx.globalAlpha = a;
  },
  wings(ic, t) {   // a pair of feathered wings flapping on his back (hurdle)
    const flap = Math.sin(t * 14);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 0.3, -0.2); ctx.scale(s, 1 - 0.15 * flap); ctx.rotate(-flap * 0.4);
      ddShape(DD_WING, ic.c, '#6f7f96', 0.08);
      for (const q of DD_WING_QUILLS) ddLine(q, '#6f7f96', 0.05);
      ddLine(ddEll(0.55, -0.62, 0.42, 0.22, 8, Math.PI * 0.9, Math.PI * 1.9), '#6f7f96', 0.05);   // (the covert feathers' edge)
      ctx.restore();
    }
  },
  punch(ic, t, dir) {
    const jab = Math.sin(Math.min(1, t / 0.35) * Math.PI) * 0.45;
    ctx.save(); ctx.scale(dir, 1); ctx.translate(jab, 0);
    for (let i = -1; i <= 1; i++) ddLine([[-1.35, i * 0.3], [-0.95, i * 0.3]], '#ffffff', 0.07);
    ddShape([[-0.85, -0.35], [-0.45, -0.38], [-0.45, 0.4], [-0.85, 0.38]], '#f4f4f4', '#777777', 0.07);
    ddShape(ddEll(0.12, 0.02, 0.62, 0.55, 14), ic.c);
    ddShape(ddEll(-0.05, -0.42, 0.26, 0.2, 10), ic.c);
    ctx.restore();
  },
  bull(ic) {
    ddShape(DD_HORN, '#f1e3c2'); ddShape(ddFlip(DD_HORN), '#f1e3c2');
    ddShape(ddEll(-0.66, -0.2, 0.2, 0.12, 8), ic.c); ddShape(ddEll(0.66, -0.2, 0.2, 0.12, 8), ic.c);
    ddShape(ddEll(0, 0.05, 0.6, 0.58, 14), ic.c);
    ddShape(ddEll(0, 0.38, 0.42, 0.26, 12), '#f0a8a0');
    ddShape(ddEll(-0.15, 0.38, 0.06, 0.07, 6), '#3a2016'); ddShape(ddEll(0.15, 0.38, 0.06, 0.07, 6), '#3a2016');
    ddLine([[-0.38, -0.2], [-0.12, -0.08]], '#1e120c', 0.09); ddLine([[0.38, -0.2], [0.12, -0.08]], '#1e120c', 0.09);
    ddShape(ddEll(-0.22, -0.02, 0.06, 0.06, 6), '#ffffff', '#1e120c', 0.05); ddShape(ddEll(0.22, -0.02, 0.06, 0.06, 6), '#ffffff', '#1e120c', 0.05);
    ddLine(ddEll(0, 0.62, 0.14, 0.12, 8, 0, Math.PI), '#ffd23f', 0.07);
  },
  chain(ic, t) {   // a broken chain (broken tackle): the two ends jerk apart, the snapped link's halves fly off
    const pull = Math.min(1, t / 0.25), gap = 0.12 + 0.35 * pull, ink = '#5a6068';
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * gap, 0); ctx.rotate(s * 0.1 * pull);
      ddLine(ddEll(s * 0.95, 0, 0.32, 0.18, 12), ink, 0.16); ddLine(ddEll(s * 0.95, 0, 0.32, 0.18, 12), ic.c, 0.08);   // whole link
      ddLine(ddEll(s * 0.48, 0, 0.26, 0.13, 10, s > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, s > 0 ? Math.PI * 1.4 : Math.PI * 0.4), ink, 0.16);   // snapped half link
      ddLine(ddEll(s * 0.48, 0, 0.26, 0.13, 10, s > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, s > 0 ? Math.PI * 1.4 : Math.PI * 0.4), ic.c, 0.08);
      ctx.restore();
    }
    for (const [a, r] of [[-1.2, 0.5], [-1.9, 0.55], [1.25, 0.5], [1.95, 0.5]]) ddLine([[Math.cos(a) * 0.15 * pull, Math.sin(a) * 0.15 * pull], [Math.cos(a) * (0.15 + r) * pull, Math.sin(a) * (0.15 + r) * pull]], '#fff3a0', 0.07);   // snap sparks
  },
  butter(ic, t) {   // a stick of butter (drops), wobbling
    ctx.save(); ctx.rotate(-0.25 + Math.sin(t * 9) * 0.12);
    ddShape([[-0.85, -0.2], [0.55, -0.2], [0.85, -0.4], [-0.55, -0.4]], '#fff3b0', ddInk(ic.c), 0.07);   // top face
    ddShape([[0.55, -0.2], [0.85, -0.4], [0.85, 0.15], [0.55, 0.35]], '#f2cf3a', ddInk(ic.c), 0.07);    // end
    ddShape([[-0.85, -0.2], [0.55, -0.2], [0.55, 0.35], [-0.85, 0.35]], ic.c);                          // front
    ddShape([[-0.85, -0.2], [-0.35, -0.2], [-0.35, 0.35], [-0.85, 0.35]], '#ffffff', '#8a7a40', 0.06);   // wrapper
    ctx.restore();
    ddLine([[-0.5, 0.6], [-0.65, 0.85]], '#ffffff', 0.06); ddLine([[0.4, 0.62], [0.55, 0.88]], '#ffffff', 0.06);   // (slipping)
  },
  hands(ic, t) {   // your leap's timing: two hand outlines (green perfect, yellow a bit off, red way off)
    const a = ctx.globalAlpha;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 0.5, 0); ctx.scale(s * 0.85, 0.85);
      ctx.globalAlpha = a * 0.35; ctx.lineWidth = 0.32; ctx.strokeStyle = ic.c; ddPath(DD_GLOVE, true, 0); ctx.stroke();   // (soft glow)
      ctx.globalAlpha = a; ddLine([...DD_GLOVE, DD_GLOVE[0]], ic.c, 0.13);
      ctx.restore();
    }
  },
  bone(ic, t) {   // a broken bone (injury): two halves with a crack, wobbling apart
    const gap = 0.08 + 0.06 * Math.sin(t * 8);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * gap, 0); ctx.rotate(s * 0.12);
      const end = s * 0.75;
      ddShape(ddEll(end, -0.18, 0.2, 0.2, 10), ic.c, '#6a6250', 0.08); ddShape(ddEll(end, 0.18, 0.2, 0.2, 10), ic.c, '#6a6250', 0.08);
      ddShape([[end, -0.13], [s * 0.12, -0.13], [s * 0.02, -0.04], [s * 0.14, 0.04], [s * 0.04, 0.13], [end, 0.13]], ic.c, '#6a6250', 0.08);
      ctx.restore();
    }
    ddLine([[-0.1, -0.5], [0.1, -0.7]], '#e8433a', 0.07); ddLine([[0.12, 0.5], [-0.08, 0.7]], '#e8433a', 0.07);
  },
  pancake(ic) {   // a stack of pancakes, butter and syrup
    for (let i = 0; i < 3; i++) ddShape(ddEll(0, 0.45 - i * 0.28, 0.85 - i * 0.04, 0.22, 14), ic.c);
    ddShape([[-0.75, -0.18], [0.7, -0.2], [0.55, 0.05], [0.2, 0.0], [0.05, 0.25], [-0.2, 0.02], [-0.55, 0.1]], '#9a4f12', '#5a2a08', 0.06);
    ddShape([[-0.2, -0.32], [0.2, -0.32], [0.24, -0.12], [-0.16, -0.12]], '#ffe066', '#8a7a40', 0.06);
  },
  flag(ic) {   // a crumpled yellow sticky note
    ddShape([[-0.75, -0.5], [0.1, -0.85], [0.8, -0.3], [0.65, 0.6], [-0.3, 0.8], [-0.85, 0.15]], '#ffd23f', '#8a6a00', 0.08);
    ddLine([[-0.4, -0.35], [0.25, 0.15]], '#8a6a00', 0.05); ddLine([[0.15, -0.5], [-0.1, 0.4]], '#8a6a00', 0.05);
  },
  bag(ic) {   // a paper lunch bag (sack), folded top
    ddShape([[-0.6, -0.45], [0.6, -0.45], [0.7, 0.85], [-0.7, 0.85]], ic.c);
    ddShape([[-0.6, -0.45], [0.6, -0.45], [0.55, -0.8], [-0.55, -0.8]], '#dcbb88', ddInk(ic.c), 0.08);
    ddLine([[-0.6, -0.45], [-0.45, -0.3], [0.45, -0.3], [0.6, -0.45]], ddInk(ic.c), 0.06);
    ddLine([[-0.62, 0.0], [-0.2, 0.85]], ddInk(ic.c), 0.05); ddLine([[0.62, 0.0], [0.2, 0.85]], ddInk(ic.c), 0.05);
  },
  wave(ic, t, dir) {   // a breaking wave (swim / rip): the swell rolls toward his facing, the crest rises, curls over and throws spray, again and again
    ctx.save(); ctx.scale(dir, 1);
    const a = ctx.globalAlpha, ink = ddInk(ic.c), u = (t * 1.3) % 1, curl = Math.sin(u * Math.PI);
    const crest = [[-0.95, 0.55], [-0.9, 0.1], [-0.65, -0.4], [-0.2, -0.75], [0.3, -0.78], [0.72, -0.5], [0.8, -0.15], [0.55, 0.05], [0.3, -0.05], [0.38, -0.3], [0.2, -0.38],
                   [-0.05, -0.2], [-0.05, 0.15], [0.3, 0.4], [0.95, 0.42], [0.95, 0.55]];
    const cx = -0.3 + 0.5 * u, sx = 0.65 + 0.4 * curl, sy = 0.45 + 0.6 * curl;   // (the crest travels forward and grows as it curls)
    ctx.save(); ctx.translate(cx, 0.45); ctx.scale(sx, sy); ctx.translate(0, -0.45);
    ctx.globalAlpha = a * Math.min(1, 4 * Math.min(u, 1 - u) + 0.3);
    ddShape(crest, ic.c);
    ddLine([[-0.6, 0.0], [-0.35, -0.38], [0.05, -0.58]], '#ffffff', 0.08);
    ctx.restore();
    ctx.globalAlpha = a;
    const top = []; for (let i = 0; i <= 12; i++) { const x = -1.15 + i * 2.3 / 12; top.push([x, 0.42 + 0.09 * Math.sin(x * 5 - t * 9)]); }   // (the swell underneath, scrolling)
    ddShape([...top, [1.15, 0.85], [-1.15, 0.85]], ic.c);
    for (let j = 0; j < 2; j++) { const ln = []; for (let i = 0; i <= 10; i++) { const x = -1.05 + i * 0.21; ln.push([x, 0.6 + j * 0.14 + 0.04 * Math.sin(x * 7 - t * 11 + j * 2)]); } ddLine(ln, j ? ink : '#ffffff', 0.06); }
    const lx = cx + 0.72 * sx, ly = 0.45 + (-0.5 - 0.45) * sy;   // (spray off the lip)
    for (let i = 0; i < 4; i++) { const s = (t * 2.6 + i / 4) % 1; ctx.globalAlpha = a * (1 - s) * curl; ddShape(ddEll(lx + s * (0.3 + 0.12 * i), ly - s * 0.45 + s * s * 0.7, 0.06, 0.06, 6), '#ffffff', ink, 0.03); }
    ctx.globalAlpha = a;
    ctx.restore();
  },
  tornado(ic, t) {   // a funnel spinning around him (spin moves): the far side of each ring fades behind him, the near side wraps in front
    const a = ctx.globalAlpha, n = 7, TAU = Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const y = -0.95 + i * 0.3, rx = 1.0 - i * 0.07, ph = t * 16 + i * 0.9, sx = Math.sin(t * 5 + i * 0.6) * 0.1, col = i % 2 ? ic.c : ddInk(ic.c);
      ctx.globalAlpha = a * 0.3; ddLine(ddEll(sx, y, rx, 0.14, 10, Math.PI, TAU), col, 0.07);   // (behind him)
      ctx.globalAlpha = a * 0.85; ddLine(ddEll(sx, y, rx, 0.14, 10, 0, Math.PI), col, 0.09);    // (in front)
      const s0 = ph % TAU; ctx.globalAlpha = a; ddLine(ddEll(sx, y, rx, 0.14, 5, s0, s0 + 0.9), '#ffffff', 0.06);   // (a streak whipping round)
    }
    ctx.globalAlpha = a;
    for (let i = 0; i < 4; i++) { const u = (t * 2 + i / 4) % 1, ang = u * Math.PI * 4 + i; if (Math.sin(ang) < 0) continue; ddShape(ddEll(Math.cos(ang) * (1.0 - u * 0.3), -0.9 + u * 1.7, 0.06, 0.06, 6), '#9aa3ad', '#555555', 0.04); }
  },
  ankle(ic, t, dir) {
    ctx.save(); ctx.scale(dir * 0.8, 0.8); ctx.rotate(Math.sin(t * 20) * 0.08);
    ddShape(DD_FOOT, ic.c);
    ddLine([[-0.5, -0.05], [-0.18, 0.1], [-0.02, -0.12], [0.14, 0.08], [0.42, -0.1]], '#e8433a', 0.11);
    ddLine([[-0.6, -0.6], [-0.85, -0.75]], '#ffffff', 0.06); ddLine([[0.38, -0.6], [0.65, -0.78]], '#ffffff', 0.06);
    ctx.restore();
  },
};
// the Post's category doodles (same unit space, -1..1; drawn on menu screens by drawDoodle): media, medical, money, fans, owner, locker, league, phone, dice, agent, camera, weather, thermometer, scout / leak
Object.assign(DOODLE, {
  mic(ic, t) { const ink = ddInk(ic.c); ddShape(ddEll(0, -0.45, 0.32, 0.42, 12), ic.c); for (let y = -0.7; y < -0.15; y += 0.18) ddLine([[-0.26, y], [0.26, y]], ink, 0.05);
    ddLine(ddEll(0, -0.3, 0.5, 0.5, 10, 0, Math.PI), ink, 0.08); ddLine([[0, 0.2], [0, 0.75]], ink, 0.1); ddLine([[-0.35, 0.78], [0.35, 0.78]], ink, 0.12); },
  check(ic) { ddLine([[-0.7, 0.02], [-0.18, 0.55], [0.75, -0.62]], ddInk(ic.c), 0.36); ddLine([[-0.7, 0.02], [-0.18, 0.55], [0.75, -0.62]], ic.c, 0.2); },   // a tick (smart play)
  bandaid(ic) { ctx.save(); ctx.rotate(-0.6); ddShape([[-0.95, -0.28], [0.95, -0.28], [0.95, 0.28], [-0.95, 0.28]], ic.c); ddShape([[-0.32, -0.28], [0.32, -0.28], [0.32, 0.28], [-0.32, 0.28]], '#f2e2c8');
    for (const [x, y] of [[-0.15, -0.1], [0.15, -0.1], [-0.15, 0.1], [0.15, 0.1]]) ddShape(ddEll(x, y, 0.04, 0.04, 5), '#9b6b4a'); ctx.restore(); },
  coin(ic, t) { ctx.save(); ctx.scale(Math.max(0.25, Math.abs(Math.cos(t * 1.4))), 1); ddShape(ddEll(0, 0, 0.75, 0.75, 16), ic.c); ddLine(ddEll(0, 0, 0.55, 0.55, 14), ddInk(ic.c), 0.06);
    ddLine([[0.18, -0.3], [-0.12, -0.32], [-0.2, -0.12], [0.16, 0.08], [0.1, 0.3], [-0.2, 0.28]], ddInk(ic.c), 0.09); ddLine([[0, -0.45], [0, 0.45]], ddInk(ic.c), 0.06); ctx.restore(); },
  envelope(ic) { ddShape([[-0.85, -0.5], [0.85, -0.5], [0.85, 0.55], [-0.85, 0.55]], ic.c); ddLine([[-0.85, -0.5], [0, 0.12], [0.85, -0.5]], ddInk(ic.c), 0.08); ddShape(ddEll(0, 0.12, 0.12, 0.12, 8), '#c0392b'); },
  tie(ic, t) { ctx.save(); ctx.rotate(Math.sin(t * 2) * 0.08); ddShape([[-0.22, -0.85], [0.22, -0.85], [0.12, -0.55], [-0.12, -0.55]], ic.c); ddShape([[-0.12, -0.55], [0.12, -0.55], [0.32, 0.55], [0, 0.9], [-0.32, 0.55]], ic.c);
    for (let y = -0.3; y < 0.6; y += 0.28) ddLine([[-0.18, y + 0.1], [0.18, y - 0.06]], ddInk(ic.c), 0.05); ctx.restore(); },
  helmet(ic) { ddShape([...ddEll(0, 0, 0.78, 0.7, 14, Math.PI, Math.PI * 2.1), [0.7, 0.45], [-0.55, 0.5], [-0.78, 0.1]], ic.c); ddLine([[0.25, 0.05], [0.95, 0.05], [0.95, 0.5], [0.45, 0.5]], '#d6d6d6', 0.09);
    ddLine([[0.6, 0.05], [0.6, 0.5]], '#d6d6d6', 0.07); ddLine([[-0.6, -0.45], [0.1, -0.68]], '#ffffff', 0.12); },
  megaphone(ic, t) { const k = 1 + Math.sin(t * 6) * 0.04; ctx.save(); ctx.scale(k, k); ddShape([[-0.75, -0.18], [0.55, -0.62], [0.55, 0.62], [-0.75, 0.18]], ic.c); ddShape([[-0.95, -0.2], [-0.75, -0.2], [-0.75, 0.2], [-0.95, 0.2]], '#555555');
    ddLine([[-0.45, 0.15], [-0.4, 0.6]], ddInk(ic.c), 0.1); for (const a of [-0.5, 0, 0.5]) ddLine([[0.72, a * 0.8], [0.95, a * 1.1]], ddInk(ic.c), 0.07); ctx.restore(); },
  phone(ic, t) { ctx.save(); ctx.rotate(Math.sin(t * 40) * 0.06 * (Math.sin(t * 3) > 0 ? 1 : 0)); ddShape([[-0.75, 0.05], [0.75, 0.05], [0.9, 0.75], [-0.9, 0.75]], ic.c);
    ddShape([[-0.85, -0.55], [0.85, -0.55], [0.85, -0.3], [0.55, -0.3], [0.45, -0.05], [-0.45, -0.05], [-0.55, -0.3], [-0.85, -0.3]], ic.c); ddLine(ddEll(0, 0.42, 0.22, 0.22, 10), ddInk(ic.c), 0.07); ctx.restore(); },
  dice(ic, t) { ctx.save(); ctx.rotate(Math.sin(t * 3) * 0.15); ddShape([[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]], ic.c); for (const [x, y] of [[-0.3, -0.3], [0.3, 0.3], [0, 0], [0.3, -0.3], [-0.3, 0.3]]) ddShape(ddEll(x, y, 0.08, 0.08, 6), '#222222'); ctx.restore(); },
  briefcase(ic) { ddShape([[-0.85, -0.3], [0.85, -0.3], [0.85, 0.65], [-0.85, 0.65]], ic.c); ddLine([[-0.25, -0.3], [-0.25, -0.55], [0.25, -0.55], [0.25, -0.3]], ddInk(ic.c), 0.1); ddLine([[-0.85, 0.1], [0.85, 0.1]], ddInk(ic.c), 0.06);
    ddShape([[-0.1, 0.02], [0.1, 0.02], [0.1, 0.2], [-0.1, 0.2]], '#ffd23f'); },
  camera(ic, t) { ddShape([[-0.85, -0.35], [-0.35, -0.35], [-0.22, -0.58], [0.22, -0.58], [0.35, -0.35], [0.85, -0.35], [0.85, 0.6], [-0.85, 0.6]], ic.c); ddShape(ddEll(0, 0.1, 0.32, 0.32, 12), '#333333');
    ddLine([[-0.08, 0], [0.04, -0.06]], '#ffffff', 0.06); if (Math.sin(t * 2.5) > 0.9) ddShape(ddEll(0.62, -0.5, 0.14, 0.14, 8), '#fff3a0'); },
  cloud(ic, t) { ctx.save(); ctx.translate(Math.sin(t) * 0.05, 0); ddShape([...ddEll(-0.35, 0, 0.35, 0.32, 8, Math.PI * 0.5, Math.PI * 1.5), ...ddEll(0, -0.25, 0.4, 0.36, 8, Math.PI, Math.PI * 2), ...ddEll(0.42, 0.02, 0.35, 0.3, 8, Math.PI * 1.5, Math.PI * 2.5)], ic.c);
    for (let i = 0; i < 3; i++) { const y = ((t * 1.2 + i * 0.33) % 1) * 0.5; ddLine([[-0.35 + i * 0.35, 0.4 + y], [-0.4 + i * 0.35, 0.52 + y]], '#3d6fb0', 0.07); } ctx.restore(); },
  thermo(ic, t) { ddLine([[0, -0.85], [0, 0.35]], ddInk(ic.c), 0.32); ddLine([[0, -0.85], [0, 0.35]], '#ffffff', 0.18); const lv = 0.2 - 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5));
    ddLine([[0, lv], [0, 0.4]], ic.c, 0.14); ddShape(ddEll(0, 0.55, 0.24, 0.24, 10), ic.c); },
  glass(ic, t) { ctx.save(); ctx.translate(Math.cos(t * 1.6) * 0.06, Math.sin(t * 1.6) * 0.06); ddShape(ddEll(-0.15, -0.15, 0.48, 0.48, 14), '#cfe6f2'); ddLine(ddEll(-0.15, -0.15, 0.48, 0.48, 14), ic.c, 0.12);
    ddLine([[0.2, 0.2], [0.75, 0.75]], ic.c, 0.2); ddLine([[-0.38, -0.32], [-0.22, -0.45]], '#ffffff', 0.07); ctx.restore(); },
  bolt(ic) { ddShape([[0.15, -0.9], [-0.5, 0.1], [-0.05, 0.1], [-0.25, 0.9], [0.5, -0.15], [0.05, -0.15], [0.3, -0.9]], ic.c); },   // (a VS / face-off)
  up(ic, t) { ctx.save(); ctx.translate(0, -0.08 * Math.abs(Math.sin(t * 3))); ddShape([[0, -0.85], [0.7, -0.05], [0.28, -0.05], [0.28, 0.8], [-0.28, 0.8], [-0.28, -0.05], [-0.7, -0.05]], ic.c); ctx.restore(); },   // (an upgrade ready)
  paper(ic) { ddShape([[-0.7, -0.75], [0.7, -0.75], [0.7, 0.75], [-0.7, 0.75]], ic.c); ddShape([[-0.5, -0.55], [0.5, -0.55], [0.5, -0.25], [-0.5, -0.25]], '#555555'); for (let y = -0.05; y < 0.6; y += 0.18) ddLine([[-0.5, y], [0.5, y]], ddInk(ic.c), 0.05); },
});
// a doodle on a menu screen (the Post's question card, its pages): k = DOODLE key, (x, y) centre, size = px across, col = hex colour; boils with the clock
function drawDoodle(k, x, y, size, col, t = performance.now() / 1000, seed = 7) {
  if (!DOODLE[k]) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 2, size / 2); ctx.lineJoin = ctx.lineCap = 'round';
  ddSeed = (seed * 131 + Math.floor(t * (typeof POST_UI !== 'undefined' ? POST_UI.boil : 6)) * 7919) % 2147483646 + 1;
  try { DOODLE[k]({ k, c: col, seed, one: true }, t, 1); } catch (e) {}
  ctx.restore();
}
function drawIcon(pp) {
  if (!pp.p && ICON.at[pp.ico.k] !== 'spot') return;   // (an icon with nobody to sit on)
  const ic = pp.ico, p = pp.p || {}, k = pp.t / POPUP_LIFE, z = p.z || 0, at = ICON.at[ic.k];
  let x = p.x, y = at === 'head' ? p.y - z - 70 * S - k * 0.5 * YD : at === 'hand' ? p.y - z - 60 * S : at === 'feet' ? p.y - 3 * S : p.y - z - 44 * S;   // (body icons, the jam thud included, sit at the chest, not up at the helmet)
  if (at === 'hand') x += (p.face || 1) * 8 * S;
  if (at === 'spot') { x = ic.sx; y = ic.sy - ic.sz; }
  if (at === 'around' || at === 'ears') y = p.y - z - ICON[at] * S;
  if (ic.k === 'wings') y = p.y - z - ICON.wingsY * S;
  if (at === 'over') {   // (the bag sits over his helmet, and follows him down to the turf)
    const dn = p.action === 'down' && p.act ? Math.min(1, (p.act.t || 0) / (p.act.fallTime || 0.4)) : lyingDown(p) ? 1 : 0;
    y = p.y - z - (ICON.over + (ICON.overDown - ICON.over) * dn) * S;
  }
  const bg = ICON.big[ic.k] || 1, bx = Array.isArray(bg) ? bg[0] : bg, by = Array.isArray(bg) ? bg[1] : bg;
  const sc = ICON.size * YD * (at === 'feet' ? 0.75 : 1) * (ic.small ? 0.6 : 1) * (0.55 + 0.45 * Math.min(1, pp.t / ICON.popT));
  ctx.save();
  ctx.globalAlpha = Math.min(1, 2.5 * (1 - k));
  ctx.translate(x, y);
  ctx.scale(MIRROR * sc * bx, sc * by);   // (undo the world mirror: +x = screen right)
  ctx.lineJoin = ctx.lineCap = 'round';
  ddSeed = (ic.seed + Math.floor(pp.t * ICON.boil) * 7919) % 2147483646 + 1;
  DOODLE[ic.k](ic, pp.t, (p.face || 1) * MIRROR);
  ctx.restore();
}

// --- announcers (v0.68): the cold open's two booth voices (same faces, seeds 1207 / 3391; same handwriting) call real games, top left under the pause
// icon, and the halftime reel. Tunables ANN (01), lines ANN_LINES (00: event -> { A: play-by-play, B: colour }). annSay(key, o) = one event, o = { pri,
// add (waits its turn: a result after the call), vars ({gain} {yd} {num}), hold (stays up until the next line: "going deep..."), who ('A' / 'B' only),
// odds }. ONE line on screen at a time: a higher pri cuts in, a lower / equal one is dropped while a line is up, B answers after A's line + ANN.gap.
// Real time (annNow), so slow motion / hit-stop never freezes a line. Picker = a shuffle bag per event + speaker, the last ANN.recent lines never again.
// Drawing (annDraw): the face card and each line's bubble + text are baked once (ctxBake) and blitted; write-on = the baked text clipped to the written
// width. Event-driven only: update() does one `if (ANN_S.cur)` check. Online: the host picks and sends { t: 'ann' } (annNet); the guest never picks.
const ANN_S = { cur: null, q: [], who: null, was: null, sw: -9, popAt: -9, bags: {}, recent: new Set(), pl: { br: 0 }, faces: null, fc: [null, null], fcDark: null, card: null, rect: null, y: null, yT: 0 };
const annNow = () => performance.now() / 1000;
const pcrQuiet = () => typeof pcrHush === 'function' && pcrHush();   // (17 loads later: crowd code runs at load too)
const crowdOff = () => (typeof indoorOn === 'function' && indoorOn()) || pcrQuiet();   // ONE gate: no crowd at all in practice (the gym: practice, camps, the tutorial; a Career rep or drill). Every crowd sound checks it
const annLive = () => SETTINGS.announcers !== false && !tut && !CO && !(ONL.on && ONL.guest) && !pcrQuiet();
const annGate = () => annLive() && !(rec && (rec.replaying || rec.hl)) && !LG_SAND && !pracLive() && !stSimming && !xfSimming && state !== 'sim';
const annFill = (t, v) => postFill(t.replace(ANN_NEED_RX, ''), v || {}).replace(/ {2,}/g, ' ').trim();   // (the Post's grammar: 'number 24' -> 'Number 24', 1 yard, an 11-7 win)
// precomputed at load: the tokens each line needs (ANN_TK[key.who][i], null = none) and ANN_MORE (00: 'line|line' strings) merged in; recents = a Set of 'key.who#i' in hearing order
for (const k in (typeof ANN_PAIRS !== 'undefined' ? ANN_PAIRS : {})) ANN_LINES[k] = { A: ANN_PAIRS[k].map(r => r[0]), B: ANN_PAIRS[k].map(r => r[1]) };   // (A[i] / B[i] = one pair)
for (const k in (typeof ANN_ANSWER !== 'undefined' ? ANN_ANSWER : {})) if (ANN_ANSWER[k].B) { const L = ANN_LINES[k] || (ANN_LINES[k] = {}); L.B = (L.B || []).concat(ANN_ANSWER[k].B); }   // (B answering A)
for (const k in (typeof ANN_CELEB !== 'undefined' ? ANN_CELEB : {})) { const c = ANN_CELEB[k]; ANN_LINES['cm_' + k] = { A: c.A.split('|'), B: c.B ? c.B.split('|') : [] }; }   // (the exact celebration's own set: annCelebKey)
for (const k in (typeof ANN_MORE !== 'undefined' ? ANN_MORE : {})) for (const w of ['A', 'B']) { const m = ANN_MORE[k][w]; if (m) { const L = ANN_LINES[k] || (ANN_LINES[k] = {}); L[w] = (L[w] || []).concat(typeof m === 'string' ? m.split('|') : m); } }
// the booth's own random numbers: everything added (name swaps, the new calls, the reel's named line) draws from annRnd, never
// Math.random, so the game's random stream (and T-SAME) is untouched; the old calls keep their exact draws (annR = Math.random while they run)
let annSeed = 0x2f6b1d, annR = Math.random;
const annRnd = () => { annSeed = (annSeed * 1103515245 + 12345) >>> 0; return ((annSeed >>> 8) & 0xffffff) / 0x1000000; };
function annOwn(f) { const r0 = annR; annR = annRnd; try { return f(); } finally { annR = r0; } }
function annSayOwn(key, o) { return annOwn(() => annSay(key, o)); }
const ANN_SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv|v)$/i;
function annName(p) {   // the man's name for a line: his surname, or "number 24" when he has no real name
  const n = p && p.src && p.src.name; if (n) { const w = String(n).split(' ').filter(Boolean); let k = w.length - 1; while (k > 0 && ANN_SUFFIX.test(w[k])) k--; return w[k] || n; }
  return p && p.num != null ? 'number ' + p.num : null;
}
function annWho(t, d) {   // { p: the man with the ball / the event's man on offense, d: the defender } for the name slots
  const v = {}, carrier = runner || (playCatcher && playCatcher.hasBall ? playCatcher : null);
  if (t && t.team === 'def' && !t.hasBall) { v.d = annName(t); if (carrier) v.p = annName(carrier); }
  else { if (t) v.p = annName(t); const hit = !d && t && lastTkl && lastTkl.team !== t.team && Math.hypot(lastTkl.x - t.x, lastTkl.y - t.y) < ANN.hitYd * YD ? lastTkl : null;   // (the man who just hit him: he may be on the turf, which the nearest-standing pick skips)
    const o = d || hit || (t && allPlayers().filter(q => q.team !== t.team && q.action !== 'down').sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0]); if (o && o !== t) v.d = annName(o); }
  if (v.p == null) delete v.p; if (v.d == null) delete v.d;
  return v;
}
if (typeof ANN_NAMED !== 'undefined' && typeof ANN_TEAM_NAMED !== 'undefined') for (const k in ANN_TEAM_NAMED) for (const w of ['A', 'B']) { const t = ANN_TEAM_NAMED[k][w]; if (!t) continue; const m = ANN_NAMED[k] || (ANN_NAMED[k] = {}); m[w] = m[w] ? (typeof m[w] === 'string' ? m[w] : m[w].join('|')) + '|' + t : t; }   // (team-name variants join the name variants)
const annTc = s => String(s).toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());   // ('NEW YORK' -> 'New York', '49ERS' -> '49ers')
function annTeamV(v) {   // the team tokens ({off} {def} {offC} {defC} {lead}) on top of a line's own vars; nothing for a team with no NFL entry
  const o = annOffT(), d = o === 'blue' ? 'red' : 'blue', K = { blue: MATCH.you, red: MATCH.opp }, out = {};
  const put = (n, k) => { const t = NFL[K[k]]; if (t) { out[n] = annTc(t.nick); out[n + 'C'] = annTc(t.city); } };
  put('off', o); put('def', d); if (game.blue !== game.red) { const t = NFL[K[game.blue > game.red ? 'blue' : 'red']]; if (t) out.lead = annTc(t.nick); }
  return v ? Object.assign(out, v) : out;
}
const ANN_NT = {};   // (the name variants' tokens, like ANN_TK)
for (const k in (typeof ANN_NAMED !== 'undefined' ? ANN_NAMED : {})) for (const w of ['A', 'B']) { const m = ANN_NAMED[k][w]; if (m) { const L = ANN_NAMED[k][w] = typeof m === 'string' ? m.split('|') : m; ANN_NT[k + '.' + w] = L.map(t => { const x = t.match(/\{(\??\w+)\}/g); return x ? x.map(y => y.slice(1, -1)) : null; }); } }
function annNamed(key, who, v) {   // a name variant for this line now and then (annRnd only): its index, or -1
  const L = typeof ANN_NAMED !== 'undefined' && ANN_NAMED[key] && ANN_NAMED[key][who]; if (!L || !v || annRnd() >= ANN.nameOdds) return -1;
  const tk = ANN_NT[key + '.' + who], ok = []; for (let i = 0; i < L.length; i++) if (annOk(tk[i], v)) ok.push(i);
  return ok.length ? ok[Math.floor(annRnd() * ok.length)] : -1;
}
const ANN_TK = {};
for (const k in ANN_LINES) for (const w of ['A', 'B']) { const set = ANN_LINES[k][w]; if (set) ANN_TK[k + '.' + w] = set.map(t => { const m = t.match(/\{(\??\w+)\}/g); return m ? m.map(x => x.slice(1, -1)) : null; }); }
const annOk = (tk, v) => !tk || tk.every(k => k.charCodeAt(0) === 63 ? !!ANN_FACT[k.slice(1)] : !!v && v[k] != null);   // ('{?x}' = a need: the play's fact sheet must say x)
function annPick(key, who, v) {   // a line no one has heard lately: the bag is used up before any line repeats
  const set = (ANN_LINES[key] || {})[who]; if (!set || !set.length) return -1;
  const S = ANN_S, bk = key + '.' + who, tk = ANN_TK[bk] || [], R = S.recent;
  let bag = S.bags[bk];
  if (!bag || !bag.length) { bag = S.bags[bk] = set.map((_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(annR() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  let j = bag.findIndex(i => annOk(tk[i], v) && !R.has(bk + '#' + i));
  if (j < 0) j = bag.findIndex(i => annOk(tk[i], v));
  if (j < 0) { for (let i = 0; i < set.length; i++) if (annOk(tk[i], v)) return i; return -1; }
  const i = bag.splice(j, 1)[0];
  R.add(bk + '#' + i); if (R.size > ANN.recent) R.delete(R.values().next().value);
  return i;
}
function annSay(key, o = {}) { if (annGate()) annPut(key, o); }
function annPut(key, o = {}) {
  const L = ANN_LINES[key]; if (!L || (o.odds != null && annR() > o.odds)) return;
  const S = ANN_S, now = annNow(), pri = o.pri != null ? o.pri : 1, v = annTeamV(o.vars || null), lines = [];
  if (o.who !== 'B' && L.A) { const i = annPick(key, 'A', v); if (i >= 0) lines.push({ who: 'A', key, i }); }
  const cOdds = pri >= ANN.crazy ? 1 : ANN.colorOdds[Math.max(0, Math.min(3, Math.floor(pri)))];
  if (o.who !== 'A' && L.B && (o.who === 'B' || !lines.length || annR() < cOdds)) { const i = annPick(key, 'B', v); if (i >= 0) lines.push({ who: 'B', key, i }); }
  if (!lines.length) return;
  for (const l of lines) { l.pri = pri; l.v = v; l.hold = !!o.hold && l.who === 'A'; const n = annNamed(key, l.who, v); if (n >= 0) l.n = n; }   // (l.n = a name variant replaces the line)
  const c = S.cur;
  if (c && c.hold) { c.hold = false; c.end = Math.max(c.end, now); if (pri >= c.pri || now >= c.end) { S.q = lines.slice(1); return annStart(lines[0], now); } }   // (the held line's result replaces it)
  const busy = c && now < annDone(c) + ANN.gap;
  const cut = !!c && pri > c.pri && !o.wait && (now >= c.end || pri >= ANN.cutPri);   // (a line still being written is never cut mid-word by a small priority gap: only a clearly bigger call)
  if (!busy || cut) { S.q = lines.slice(1); return annStart(lines[0], now); }   // (o.wait: never cut the line that is up, queue behind it or drop)
  if (pri > c.pri && !o.wait) { S.q = lines.concat(S.q.filter(q => q.pri >= pri)).slice(0, ANN.maxQ); return; }   // (bigger, but not big enough to cut: next up)
  if (!o.add) return;
  S.q = S.q.filter(q => q.talk || (q.who === 'A' && q.pri >= pri)).concat(lines).slice(0, ANN.maxQ);   // (a talk's queued answer is kept: the A line it answers is already up)
}
function annStart(l, now) {
  const S = ANN_S, set = (ANN_LINES[l.key] || {})[l.who]; if (!set || set[l.i] == null) return;
  const nm = l.n != null && typeof ANN_NAMED !== 'undefined' && ANN_NAMED[l.key] && ANN_NAMED[l.key][l.who] && ANN_NAMED[l.key][l.who][l.n];
  l.text = annFill(nm || set[l.i], l.v); if (!l.text.trim()) return;   // (never a bare bubble)
  l.at = now; l.end = now + (annLite() ? 0 : l.text.length / (annSlow() ? ANN.reelCps : ANN.cps)); l.read = annSlow() ? now + l.text.split(' ').length * ANN.reelWord : 0; l.big = l.pri >= ANN.crazy; l.bub = null;
  const old = S.cur;
  if (!old || annGone(old, now)) { S.popAt = now; S.sw = -9; S.was = null; }
  else if (old.who !== l.who) { S.sw = now; S.was = old.who; }
  if (old) annFreeLine(old);
  S.who = l.who; S.cur = l;
  if (ONL.on && ONL.host) { try { NET.send({ t: 'ann', w: l.who, k: l.key, i: l.i, n: l.n != null ? l.n : -1, v: l.v || 0, p: l.pri, h: l.hold ? 1 : 0 }); } catch (e) {} }
}
const annLite = () => liteOn() || touchLite();
const annDone = c => Math.max(c.end, c.read || 0);   // (the line is written AND read: a reel line's minimum time up)
const annGone = (c, now) => !c.hold && now > annDone(c) + ANN.hold + ANN.fade;
function annTick() {   // the queue (from update(), only while a line is up, and from annDraw)
  const S = ANN_S, c = S.cur; if (!c) return; const now = annNow();
  if (c.hold) { if (now > c.at + ANN.holdMax) { c.hold = false; c.end = Math.max(c.end, now); } else return; }
  if (S.q.length) { if (now >= annDone(c) + ANN.gap) annStart(S.q.shift(), now); }
  else if (annGone(c, now)) { annFreeLine(c); S.cur = null; S.qt = now; }   // (S.qt = quiet since: annLull)
}
function annLull() {   // (update(), while no line is up) season talk: after ANN.lull s of quiet before the snap with nothing queued, B may say one season line (once a drive, franchise games only, never in the last two minutes, only facts the data has)
  const S = ANN_S, now = annNow();
  if (state !== 'pre' || S.q.length || S.qt == null) { S.qt = now; return; }
  if (S.tdue && now - S.qt >= ANN.talk.gap) { const t = S.tdue; S.tdue = null; S.qt = now; if (now - t.t < ANN.talk.stale && annTalkOk()) annOwn(() => annTalk(t.key, { vars: t.v })); return; }   // (a due exchange: after a big play, a timeout, a break)
  if (now - S.qt < ANN.lull) return;
  S.qt = now;
  if (!annGate() || !season || exhibition || tut || season.offseason || game.over || patMode !== null || game.quarter >= 5 || (game.quarter >= 4 && game.secs <= lateS(ANN_SIT.lateS))) return;
  const d = annG().dr; if (!d || d.ssn) return; d.ssn = 1;
  if (MATCH.playoff) { const G = annG(); if (G.poR || typeof po === 'undefined' || !po || !PO_ROUNDS[po.round]) return; G.poR = 1; return annSayOwn('po_round', { pri: 0.5, wait: true, vars: { round: annTc(PO_ROUNDS[po.round]) } }); }   // (playoff games: win or go home, once)
  if (annRnd() < ANN.talk.lull && annTalkOk()) { const sg = annSagaNext(null); if (sg) return annSagaSay(sg); if (annRnd() < 0.5) { const p = annPoLine(false); if (p) return annSayOwn(p[0], { pri: 0.5, wait: true, vars: p[1] }); } return void annOwn(() => annTalk('talk_lull')); }   // (an exchange instead: a saga, the playoff picture, or plain booth talk)
  const me = season.team, nk = k => NFL[k] ? annTc(NFL[k].nick) : null, team = nk(me); if (!team) return;
  const T = seasonTable(), r = T[me], opts = [], gp = r ? r.w + r.l + r.t : 0;
  if (gp > 0) opts.push(['ssn_rec', { rec: recStr(r) }]);
  const st = LEAGUE.streak || 0; if (Math.abs(st) >= ANN.lullStreak) opts.push([st > 0 ? 'ssn_winStreak' : 'ssn_loseStreak', { n: Math.abs(st) }]);
  if (gp >= ANN.lullDivGp) { const cf = NFL[me].conf, div = standSort(Object.keys(T).filter(k => NFL[k] && NFL[k].conf === cf).map(k => T[k]), T, 'div'), i = div.indexOf(r);
    if (i === 0) opts.push(['ssn_divTop', {}]); else if (i > 0) opts.push(['ssn_divBack', { place: i === div.length - 1 ? 'last' : ANN.ordinal[i] }]); }
  if (season.week > SEASON_WEEKS - ANN.lullPoWeeks) { const seeds = playoffSeeds(NFL[me].conf.slice(0, 3), T); opts.push([seeds.includes(r) ? 'ssn_poIn' : 'ssn_poOut', {}]); }
  const lg = season.last && season.last < season.week ? gameOf(season.last) : null;
  if (lg && lg.hs != null) { const mine = lg.h === me ? lg.hs : lg.as, them = lg.h === me ? lg.as : lg.hs; if (mine !== them) opts.push([mine > them ? 'ssn_lastW' : 'ssn_lastL', { sc: `${Math.max(mine, them)}-${Math.min(mine, them)}` }]); }
  const ng = gameOf(season.week + 1), opp = ng && (ng.h === me ? ng.a : ng.h); if (opp && NFL[opp]) opts.push(['ssn_next', { opp: nk(opp) }]);
  if (!opts.length) return;
  const [k, v] = opts[Math.floor(annRnd() * opts.length)]; v.team = team;
  annSayOwn(k, { who: 'B', pri: 0.5, vars: v, wait: true });   // (own random stream: the game's Math.random untouched)
}
// --- announcers: the booth talks (v0.87). annTalk = ONE index, A's line then B's answer (ANN_PAIRS in 00); only into quiet (never behind a call,
// never cuts one); a real call arriving before B drops B (annPut rebuilds the queue). annTalkDue = queued until the next quiet pre-snap (annLull).
// Budget ANN.talk (per drive / per quarter). Every roll here is annRnd (T-SAME). Online: the host picks, each line goes out as { t: 'ann', k, i } (no new format).
function annTalkOk() { const G = annG(), d = G.dr; if (G.tkQ !== game.quarter) { G.tkQ = game.quarter; G.tkN = 0; } return !(d && (d.tk || 0) >= ANN.talk.perDrive) && (G.tkN || 0) < ANN.talk.perQuarter; }
function annTalk(key, o = {}) {
  const L = ANN_LINES[key]; if (!(o.now ? annReelOn() || annGate() : annGate()) || !L || !L.A || !L.B) return false;   // (o.now: the halftime reel's set-up, which clears the corner itself)
  const S = ANN_S, v = annTeamV(o.vars || null), n = Math.min(L.A.length, L.B.length), ta = ANN_TK[key + '.A'] || [], tb = ANN_TK[key + '.B'] || [], bk = 'talk.' + key, now = annNow(), c = S.cur;
  if (!o.now && (S.q.length || (c && (c.hold || now < annDone(c) + ANN.gap)))) return false;   // (only into quiet)
  let bag = S.bags[bk];
  if (!bag || !bag.length) { bag = S.bags[bk] = []; for (let i = 0; i < n; i++) bag.push(i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(annRnd() * (i + 1)), t = bag[i]; bag[i] = bag[j]; bag[j] = t; } }
  const j = bag.findIndex(i => annOk(ta[i], v) && annOk(tb[i], v)); if (j < 0) return false;
  const i = bag.splice(j, 1)[0], pri = o.pri != null ? o.pri : ANN.talk.pri, G = annG();
  if (G.dr) G.dr.tk = (G.dr.tk || 0) + 1; if (G.tkQ !== game.quarter) { G.tkQ = game.quarter; G.tkN = 0; } G.tkN = (G.tkN || 0) + 1;
  if (o.now) annClear();
  S.q = [{ who: 'B', key, i, pri, v, hold: false, talk: true }]; annStart({ who: 'A', key, i, pri, v, hold: false }, now);
  return true;
}
function annTalkDue(key, v) { if (annGate() && !ANN_S.tdue) ANN_S.tdue = { key, v: v || null, t: annNow() }; }
// sagas: the Post's running ones (LEAGUE.post.arcs) whose subject is on either team today, built once a game (annG().sg); one tone of lines per saga type
const ANN_SAGA_TONE = { fall: 'trouble', scandal: 'trouble', bust: 'trouble', slump: 'trouble', yips: 'trouble', washed: 'trouble',
  comeback: 'comeback', injury: 'comeback', redemption: 'comeback', second: 'comeback', holdout: 'contract',
  feud: 'feud', rivalry: 'feud', qbrace: 'feud', board: 'feud', critic: 'feud', leak: 'feud',
  viral: 'hot', chase: 'hot', gem: 'hot', hometown: 'hot', kid: 'hot', mentor: 'hot', charity: 'hot', hofmoment: 'hot', legacy: 'hot', lastride: 'hot', grind: 'hot',
  owner: 'team', luck: 'team', run: 'team', tank: 'team', snow: 'team', staffer: 'team' };
function annSagaList() {
  const G = annG(); if (G.sg) return G.sg; G.sg = [];
  if (!season || exhibition || tut || ONL.on || season.offseason || !LEAGUE.post || (typeof postOn === 'function' && !postOn())) return G.sg;
  const me = season.team, g = gameOf(season.week), opp = g ? (g.h === me ? g.a : g.h) : MATCH.opp, teams = [me, opp], nick = k => NFL[k] ? annTc(NFL[k].nick) : null;
  for (const a of LEAGUE.post.arcs || []) {
    const def = a && !a.end && a.p && ARCS[a.t], tone = def && ANN_SAGA_TONE[a.t]; if (!tone) continue;
    if (def.who === 'team') { const k = teams.includes(a.p.n) ? a.p.n : me; if (nick(k)) G.sg.push({ a, tone: 'team', team: nick(k), saga: def.name }); continue; }
    for (const n of [a.p.n, a.o && a.o.n]) { if (!n) continue; for (const k of teams) if ((ROSTER[k] || []).some(q => q.name === n)) G.sg.push({ a, tone, n, p: annName({ src: { name: n } }), team: nick(k), saga: def.name }); }
  }
  return G.sg;
}
function annSagaNext(name) {   // a saga not yet told this game (name: only that man's), under ANN.saga.max a game
  const G = annG(), L = annSagaList(); if ((G.sgN || 0) >= ANN.saga.max) return null;
  for (const x of L) if (!x.done && !(G.sgDone && G.sgDone[x.a.id]) && (!name || x.n === name)) return x;
  return null;
}
function annSagaSay(x) {
  const G = annG(), ok = annOwn(() => annTalk('saga_' + x.tone, { vars: { p: x.p, team: x.team, saga: x.saga } }));
  if (ok) { x.done = true; (G.sgDone || (G.sgDone = {}))[x.a.id] = 1; G.sgN = (G.sgN || 0) + 1; }
  return ok;
}
// the playoff picture for one team (pre-game / once a quarter, never per play): seed or gap to the last spot, division place and games back, games left,
// and only flags the simple maths proves (playoffStatus' rule): clinched, out, winIn (a win today clinches), loseOut (a loss today eliminates)
function annPoPic(team, T) {
  if (!season || !NFL[team] || season.week > SEASON_WEEKS) return null;
  T = T || seasonTable(); const me = T[team]; if (!me) return null;
  const conf = NFL[team].conf.slice(0, 3), wins = r => r.w + 0.5 * r.t, gb = (a, b) => ((a.w - b.w) + (b.l - a.l)) / 2;
  const left = k => { let n = 0; for (let w = 1; w <= SEASON_WEEKS; w++) { const g = gameOf(w, k); if (g && g.hs == null) n++; } return n; };
  const all = Object.values(T).filter(r => NFL[r.k] && NFL[r.k].conf.startsWith(conf)), others = all.filter(r => r.k !== team), L = {};
  for (const r of others) L[r.k] = left(r.k);
  const myL = left(team), g = gameOf(season.week, team), opp = g && g.hs == null ? (g.h === team ? g.a : g.h) : null;
  const seeds = playoffSeeds(conf, T), N = seeds.length, si = seeds.indexOf(me), firstOut = standSort(all.filter(r => !seeds.includes(r)), T, 'wc')[0];
  const cl = (w, adj) => others.filter(r => wins(r) + L[r.k] - (adj && r.k === opp ? 1 : 0) >= w).length <= N - 1;
  const el = (mx, adj) => others.filter(r => wins(r) + (adj && r.k === opp ? 1 : 0) > mx).length >= N;
  const clinched = cl(wins(me), false), out = !clinched && el(wins(me) + myL, false);
  const div = standSort(all.filter(r => NFL[r.k].conf === NFL[team].conf), T, 'div'), dp = div.indexOf(me);
  const gap = si >= 0 ? (firstOut ? gb(me, firstOut) : 9) : gb(seeds[N - 1], me);
  return { team, w: wins(me), left: myL, seed: si >= 0 ? si + 1 : 0, gap, div: dp + 1, gb: dp > 0 ? gb(div[0], me) : 0, clinched, out,
    winIn: !clinched && !out && myL > 0 && cl(wins(me) + 1, true), loseOut: !clinched && !out && myL > 0 && el(wins(me) + myL - 1, true), near: Math.abs(gap) <= 1 };
}
function annPoNow() {   // both teams' pictures + is it worth saying (cached on annG().po for the quarter)
  const G = annG(); if (G.po && G.po.q === game.quarter) return G.po;
  const o = G.po = { q: game.quarter, by: {}, list: [], rel: false, h2h: false };
  if (!season || exhibition || tut || MATCH.playoff || season.offseason || season.week > SEASON_WEEKS) return o;
  try {
    const T = seasonTable(), me = season.team, g = gameOf(season.week), op = g ? (g.h === me ? g.a : g.h) : MATCH.opp;
    for (const k of [me, op]) { const p = annPoPic(k, T); if (p) { o.by[k] = p; o.list.push(p); } }
    const a = o.by[me], b = o.by[op];
    o.h2h = !!(a && b && NFL[me].conf.slice(0, 3) === NFL[op].conf.slice(0, 3) && Math.abs(a.w - b.w) <= 1 && !a.clinched && !b.clinched && !a.out && !b.out && (NFL[me].conf === NFL[op].conf || (a.near && b.near)));
    o.rel = season.week > SEASON_WEEKS - ANN.lullPoWeeks || o.h2h || o.list.some(p => p.winIn || p.loseOut);
  } catch (e) {}
  return o;
}
const annGbTxt = x => x === 0.5 ? 'half a game' : x === 1 ? 'one game' : (Number.isInteger(x) ? x : x.toFixed(1)) + ' games';
function annPoLine(any) {   // [key, vars] for one team's picture, or null when nothing is relevant (any: also the plain seed / gap lines outside the late weeks)
  const o = annPoNow(); if (!o.rel || !o.list.length) return null;
  const nk = k => NFL[k] ? annTc(NFL[k].nick) : null, opts = [];
  if (o.h2h && o.list.length === 2) opts.push(['po_headToHead', { team: nk(o.list[0].team), opp: nk(o.list[1].team) }]);
  const late = season.week > SEASON_WEEKS - ANN.lullPoWeeks;
  for (const p of o.list) {
    const team = nk(p.team); if (!team) continue;
    if (p.clinched) opts.push(['po_clinched', { team }]); else if (p.out) opts.push(['po_elim', { team }]); else if (p.winIn) opts.push(['po_winIn', { team }]);
    else if (late || any) { if (p.seed) opts.push(['po_seed', { team, seed: ANN.ordinal[p.seed - 1] }]); else if (p.gap > 0) opts.push(['po_out', { team, gb: annGbTxt(p.gap) }]); if (p.gb > 0 && p.gb <= 3) opts.push(['po_gamesBack', { team, gb: annGbTxt(p.gb) }]); }
  }
  return opts.length ? opts[Math.floor(annRnd() * opts.length)] : null;
}
function annPoSwing() {   // once, late in Q4: the score as it stands clinches a spot for the team ahead
  const G = annG(); if (G.poSw || game.blue === game.red) return; const o = annPoNow(); if (!o.rel) return;
  const k = game.blue > game.red ? MATCH.you : MATCH.opp, p = o.by[k]; if (!p || !p.winIn || !NFL[k]) return;
  G.poSw = 1; annSayOwn('stk_poSwing', { pri: 1.5, add: true, wait: true, vars: { team: annTc(NFL[k].nick) } });
}
function annFreeLine(c) { if (c && c.bub) { freeCanvas(c.bub.b); freeCanvas(c.bub.t); c.bub = null; } }
function annClear(free) {
  const S = ANN_S; annFreeLine(S.cur); S.cur = null; S.q = []; S.rect = null;
  if (free) { for (let i = 0; i < 2; i++) { freeCanvas(S.fc[i]); S.fc[i] = null; } if (S.card) { freeCanvas(S.card.b); freeCanvas(S.card.f); S.card = null; } S.bags = {}; S.recent = new Set(); S.g = null; }
}
function annReset() { const S = ANN_S; S.pl = annPl(); if (S.cur && !S.cur.hold && annNow() >= S.cur.end + ANN.gap && !S.q.length) annClear(); annSetup(); }   // (reset(): a result line still being written runs into the pre-snap)
const ANN_PRE_RX = /^(sit_|ssn_|po_|show_|pre_)/;   // (queued pre-snap facts: stale once the ball is snapped)
function annSnap() { const S = ANN_S; S.pl = annPl(); annFactsClear(); if (S.q.length) S.q = S.q.filter(q => !ANN_PRE_RX.test(q.key)); }   // (the snap: the line being said finishes over the play; online the guest's copy finishes on its own)
function annNet(d) {   // the guest: the host's exact line
  if (SETTINGS.announcers === false || CO) return;
  ANN_S.q = []; annStart({ who: d.w, key: d.k, i: d.i, n: d.n >= 0 ? d.n : null, v: d.v || null, pri: d.p || 1, hold: !!d.h }, annNow());
}
// --- announcers: the live hooks (each event site makes one call; lines are neutral, both teams)
const ANN_POP = { 'HURDLE': ['hurdle', 2], 'BOOM!': ['bigHit', 3], 'KNOCKOUT': ['bigHit', 3], 'KNOCKED OUT OF BOUNDS': ['bigHit', 3], 'PANCAKE': ['pancake', 0.5],
  'ONE-HANDED GRAB': ['oneHand', 3, 1], 'ONE-HANDED STAB': ['oneHand', 3, 1], 'SNAGGED IN STRIDE': ['oneHand', 2, 1], 'MOSSED': ['moss', 3, 1], 'TOE-TAP MOSS': ['moss', 3, 1], 'RIPPED AWAY!': ['moss', 3, 1],
  'TOE TAP': ['toeTap', 2, 1], 'TOE DRAG': ['toeTap', 2, 1], 'FEET IN!': ['toeTap', 2, 1], 'HELMET CATCH!': ['spectacular', 3, 1], 'SPECTACULAR!': ['spectacular', 3, 1],
  'LAYOUT GRAB!': ['diveCatch', 3, 1], 'SHOESTRING GRAB': ['diveCatch', 3, 1], 'CAUGHT IN TRAFFIC': ['traffic', 2],
  'BROKEN UP': ['pbu', 1.5], 'BATTED DOWN': ['batted', 1.5], 'TIPPED': ['tip', 1.5], 'DROPPED': ['drop', 1.5],
  'INTERCEPTED': ['pick', 4], 'DIVING PICK': ['pickBig', 4.5], 'ONE-HANDED PICK': ['pickBig', 4.5], 'SPECTACULAR PICK!': ['pickBig', 4.5],
  'PUNCHED OUT': ['strip', 3.5], 'STRIPPED': ['strip', 3.5], 'BLOCKED': ['blocked', 4.5], 'NEW RECORD!': ['record', 5], 'BROKE FREE': ['breakFree', 2.5, 0, 1] };   // ([key, pri, catch, new: annRnd only])
// a play's tallies (ANN_S.pl): br = broken tackles, hu = hurdles, mv = moves by kind, live calls said once a play (free / race / last)
const annPl = () => ({ br: 0, hu: 0, mv: null, free: false, race: false, last: false, col: false, spin: false, cross: false });
function annPopup(p, text) {   // (popup(): every callout's text, drawn or not)
  const e = ANN_POP[text]; if (!e || !annGate()) return;
  const P = ANN_S.pl;
  if (e[2]) P.one = true;
  if (e[0] === 'tip') P.tip = true;
  if (e[0] === 'hurdle' && p) P.hurdleX = p.x;
  const v = Object.assign(p && p.num != null ? { num: p.num } : {}, annWho(p));
  if (e[3]) { if (e[0] === 'breakFree') { if (P.free) return; P.free = true; } return annSayOwn(e[0], { pri: e[1], vars: v }); }
  annSay(annBig(e[0], p), { pri: e[1], add: e[0] === 'record', vars: v });
  if (e[0] === 'hurdle' && ++P.hu >= 2) annSayOwn('hurdle2', { pri: e[1] + 1, vars: v });   // (a second hurdle on one run: cuts in over the first call)
}
function annMiss(c, kind, ico, d) {   // (missReel: a tackler beaten by a move; ico = iconic; d = the man beaten)
  if (!c || !annGate()) return;
  const v = annWho(c, d), P = ANN_S.pl;
  if (c === qb && (state === 'drop' || state === 'pocket')) { annSay('escape', { pri: ico ? 3 : 2, vars: v }); if (kind === 'spin' && !P.spin) { P.spin = true; annSayOwn('sackSpin', { pri: ico ? 3.5 : 2.5, vars: v }); } return; }   // (spinning off the sack: its own call over the escape)
  if (!(c.hasBall || c === runner)) return;
  P.br++; if (ico) P.ico = true; if (kind !== 'plain') (P.mv || (P.mv = {}))[kind] = (P.mv[kind] || 0) + 1;
  if (ico) return annSay('ico_' + kind, { pri: 4, vars: v });
  if (P.br >= 3) { annSay('break3', { pri: P.br > 3 ? 3.5 : 3, vars: v }); if (P.mv && Object.keys(P.mv).length >= 2) annSayOwn('movesMany', { pri: P.br > 3 ? 4 : 3.5, vars: { ...v, n: P.br } }); return; }   // (moves of two or more kinds on one run: named)
  if (P.br === 2) return annSay('break2', { pri: 2, vars: v });
  annSay(kind === 'plain' ? 'break' : kind, { pri: kind === 'truck' ? 2 : 1, vars: v });
}
// live calls while the ball is live, once a play each (annRnd only): two defenders colliding (separatePlayers' overlap branch), and from
// updateCarrier: a footrace (open field, nobody ahead, a chaser close behind) / the last man to beat (one defender left between him and the goal line)
function annCollide(a, b, dx, dy, d) {
  const P = ANN_S.pl; if (P.col || !annGate() || !(state === 'run' || state === 'flight' || state === 'loose' || state === 'picked')) return;
  const cl = ((a.vx || 0) - (b.vx || 0)) * dx / d + ((a.vy || 0) - (b.vy || 0)) * dy / d;   // (closing speed along the line between them)
  if (cl < ANN.colSpd * YD || a.engaged || b.engaged) return;
  const at = state === 'flight' ? { x: ball.tx, y: ball.ty } : runner || ball;   // (only a collision that matters: by the pass's landing spot or the man with the ball)
  if (Math.hypot(a.x - at.x, a.y - at.y) > ANN.colNearYd * YD) return;
  P.col = true; if (annRnd() < ANN.colOdds) annSayOwn('collide', { pri: 2.5, vars: { d: annName(a) } });
}
function annRunTick(c) {
  const P = ANN_S.pl; if ((P.race && P.last) || !c.hasBall || c.team !== 'off' || state !== 'run' || !annGate()) return;
  const past = (c.x - los) / YL; if (past < ANN.lastYd) return;
  let ahead = 0, man = null, near = false;
  for (const d of allPlayers()) { if (d.team === c.team || d.action === 'down') continue; if (d.x > c.x) { ahead++; man = d; } else if (c.x - d.x < ANN.raceGap * YD && Math.abs(d.y - c.y) < ANN.raceGap * YD) near = true; }
  if (!P.last && ahead === 1) { P.last = true; return annSayOwn('lastMan', { pri: 2.5, vars: { p: annName(c), d: annName(man) } }); }
  if (!P.race && ahead === 0 && near && past >= ANN.raceYd) { P.race = true; annSayOwn('footrace', { pri: 2.5, vars: { p: annName(c) } }); }
}
function annThrow(P, t) {   // (throwBall: the release)
  if (!annGate() || !P || !t) return;
  ANN_S.pl.thr = { x: P.x, y: P.y };   // (where it was thrown from: an incompletion is judged along this line)
  if ((t.x - P.x) / YL >= ANN.deepYd) { ANN_S.pl.deep = true; annSay('deep', { pri: 1.5, hold: true, who: 'A' }); }
  else annSay('throw', { pri: 0, who: 'A', odds: 0.45 });
  if (!ANN_S.pl.cross && ((P.act && P.act.cross) || handLat(P) < -THROW_LOOK.cross)) { ANN_S.pl.cross = true; annSayOwn('crossBody', { pri: 1.6, vars: annWho(P) }); }   // (thrown across his body)
}
const annQbOk = () => !!ANN_S.pl.thr && !!qb && !!playCatcher && playCatcher !== qb && playCatcher.team === qb.team;   // (the play was a completion his QB threw)
function annCatch(r) {   // (catchBall, in bounds)
  if (!annGate()) return;
  const v = annWho(r);
  if (ball.tipped) return annSay('tipCatch', { pri: 6, vars: v });
  const st = r && r.catchFx && ANN_CST[r.catchFx.style]; if (st) return annSay(annBig(st, r), { pri: 2.5, vars: v });   // (the catch looks with no callout of their own; a popup's call (pri 3) still wins)
  if (ANN_S.pl.deep && qb && r !== qb && annRnd() < ANN.qbOdds) return annSay('qbDeep', { pri: 2, who: 'A', vars: annWho(qb) });   // (a deep ball: the throw gets the credit now and then)
  annSay(ANN_S.pl.deep ? 'deepCatch' : 'catch', { pri: ANN_S.pl.deep ? 2 : 0.5, who: 'A', vars: v });
}
function annPlayBase(text, next, kind, ko, pen) {   // (annPlayEnd: the base result line, or a crazy play's)
  const P = ANN_S.pl, T = String(text || ''), g = Number.isFinite(next) ? Math.round((next - los) / YL) : 0, o = { add: true, vars: { gain: Math.abs(g) } };
  if (pen) { const pv = { yd: pen.yds || 0, num: pen.num || null }; return annSay(pen.off2 ? 'penOffset' : pen.dead ? (pen.key || 'flag') : pen.first ? 'penFirst' : 'penAccepted', { ...o, pri: 2, vars: pv }); }   // (a dead-ball foul's own call; a live one was called in penTick, this is the accept)
  if (game.penDeclined) return annSay('penDeclined', { ...o, pri: 2 });
  if (patMode === 'kick') return annSay(kind === 'fg' ? 'patGood' : /BLOCK/i.test(T) ? 'blocked' : 'patMiss', { ...o, pri: 2 });
  if (patMode === 'two') return annSay(kind === 'td' ? 'twoGood' : 'twoFail', { ...o, pri: 3 });
  const pick6 = /PICK SIX/.test(T), scoop = /SCOOP/.test(T), retTd = /RETURN TD/.test(T), blk = /BLOCK/i.test(T);
  const td = kind === 'td' || /TOUCHDOWN/.test(T) || pick6 || scoop || retTd, tdYd = Math.max(1, Math.round((FIELD - los) / YL));
  const add = td ? 6 : kind === 'fg' ? 3 : 0, late = game.quarter >= 4 && game.secs <= lateS(120), zero = game.quarter >= 4 && game.secs <= 0;
  const swing = late && add && !pick6 && !scoop && game.blue <= game.red && game.blue + add >= game.red;
  { const st = annStakes(T, next, kind, ko, td, pick6, scoop, blk); if (st) { if (rec && rec.hs && !rec.replaying) { rec.hs.stk = st.k; rec.hs.stv = st.v; } return annSayOwn(st.k, { ...o, pri: 6, vars: st.v }); } }   // (the stakes come first, at crazy priority: the big bubble)
  let crazy = null;
  if (td) crazy = pick6 ? 'pickSix' : scoop && blk ? 'blockTd' : scoop ? 'scoopScore' : P.br >= 3 ? 'breaksTd' : P.ico ? 'icoTd' : P.hurdleX != null && FIELD - P.hurdleX < 6 * YL ? 'hurdleTd'
    : P.one ? 'oneTd' : zero ? 'buzzer' : swing ? 'clutch' : retTd ? 'retTd' : !ko && tdYd >= ANN.longTd ? 'longTd' : null;
  else if (kind === 'fg' && (zero || swing)) crazy = zero ? 'buzzer' : 'clutch';
  else if (!kind && !ko && P.fumOff && g > 0) crazy = 'fumGain';
  else if (!kind && !ko && down === 4 && next > los && next + BALL_TIP >= lineToGain) crazy = 'fourthConv';
  if (crazy) return annSay(crazy, { ...o, pri: 6, vars: { gain: Math.abs(g), yd: tdYd } });
  if (td && annQbOk() && annRnd() < ANN.qbOdds) return annSay('qbTd', { ...o, pri: 4, vars: annWho(qb) });   // (a TD pass: now and then the thrower gets the call)
  if (td) return annSay('td', { ...o, pri: 4, vars: { yd: tdYd } });
  if (kind === 'fg') return annSay('fgGood', { ...o, pri: 3 });
  if (kind === 'fgmiss') return annSay(blk ? 'blocked' : 'fgMiss', { ...o, pri: 3 });
  if (/ONSIDE/i.test(T)) return annSay(/^ONSIDE KICK RECOVERED/.test(T) ? 'onsideGot' : 'onsideLost', { ...o, pri: 3 });   // (an onside kick is never called a punt / a return)
  if (kind === 'punt' && blk) return annSay('blocked', { ...o, pri: 3 });   // (a blocked punt is not "punt is away")
  if (/TOUCHBACK/i.test(T) && kind !== 'turnover') return annSay('touchback', { ...o, pri: 1, vars: { tb: Number.isFinite(next) ? Math.round(Math.min(next, FIELD - next) / YL) : 25 } });   // (a touchback is never "tackled on the return")
  if (kind === 'punt') return annSay('punt', { ...o, pri: 1 });
  if (kind === 'turnover') return annSay('turnover', { ...o, pri: 2, who: 'B' });
  if (ko) return annSay('retDown', { ...o, pri: 1 });
  if (/SACKED/.test(T)) return;   // (sackCall said it)
  if (Number.isFinite(next) && next <= 0) return annSay('safety', { ...o, pri: 4 });
  if (/incomplete/i.test(T)) return annSay(annIncKey(T), { ...o, pri: 1 });
  if (g >= 15 && annQbOk() && annRnd() < ANN.qbOdds) return annSay('qbBig', { ...o, pri: 1.5, vars: annWho(qb) });   // (a big completion: the thrower's call now and then)
  if (next > los && next + BALL_TIP >= lineToGain) return annSay(g >= 15 ? 'bigGain' : 'first', { ...o, pri: 1.5 });
  if (down >= 4) return annSay('downs', { ...o, pri: 3 });
  annSay(g >= 15 ? 'bigGain' : g >= 4 ? 'gain' : g >= 1 ? 'short' : g === 0 ? 'noGain' : 'loss', { ...o, pri: 1 });
}
// the stakes: a late, close play's own call (ANN_LINES stk_*), from the snap's situation (ANN_S.sit) and the score now. Booth randoms only (annRnd).
const ANN_STK_BIG = ['stk_turnSave', 'stk_walkoff', 'stk_otWin', 'stk_goAhead', 'stk_kickWin', 'stk_4thStop', 'stk_comeback', 'stk_pick6Flip'];   // (deciding moments: a playoff / Paper Bowl version now and then)
const ANN_DN = ['', 'first', 'second', 'third', 'fourth'];
function annClockTxt() { const t = Math.max(0, Math.ceil(game.secs - 1e-6)); return t >= 60 ? clockStr(t) : t === 1 ? '1 second' : t + ' seconds'; }
function annStakes(T, next, kind, ko, td, pick6, scoop, blk) {
  const s = ANN_S.sit; if (!s || ko || patMode !== null) return null;
  const off = annOffT(), def = off === 'blue' ? 'red' : 'blue', was = s.mar, now = game[off] - game[def], late = s.late || s.ot, close = Math.abs(was) <= 8;
  const turn = kind === 'turnover' || pick6 || (scoop && td), first = Number.isFinite(next) && next > los && next + BALL_TIP >= lineToGain;
  let k = null;
  if (turn) { if (pick6 && was > 0 && now < 0 && s.q >= 3) k = 'stk_pick6Flip'; else if (late && close) k = was <= 0 ? 'stk_turnSave' : 'stk_turnLife'; }
  else if (td || kind === 'fg') {
    const fg = kind === 'fg';
    if (late) {
      if (s.ot && now > 0) k = 'stk_otWin';
      else if (game.quarter >= 4 && game.secs <= 0 && now > 0 && was <= 0) k = fg ? 'stk_kickWin' : 'stk_walkoff';
      else if (was <= 0 && now > 0) k = s.come ? 'stk_comeback' : fg ? 'stk_kickWin' : 'stk_goAhead';
      else if (was < 0 && now === 0) k = fg ? 'stk_kickTie' : 'stk_tie';
    } else if (was < 0 && now > 0 && s.come && s.q >= 3) k = 'stk_comeback';
  }
  else if (kind === 'fgmiss' && late && was <= 0 && was >= -3 && !blk) k = 'stk_kickMiss';
  else if (late && was <= 0 && was >= -8 && !kind) { if (/SACKED/.test(T) && down >= 3) k = 'stk_sackSave'; else if (down >= 4 && !first) k = 'stk_4thStop'; }
  if (!k) return null;
  if (ANN_STK_BIG.includes(k) && s.po && annRnd() < 0.5) k = MATCH.playoff && po && po.round >= PO_ROUNDS.length - 1 ? 'stk_bowl' : 'stk_po';
  const man = kind === 'fg' ? rb : runner || playCatcher || qb, dm = turn ? (xfPicker || xfHit) : xfHit;
  const v = { clock: game.secs > 0.5 ? annClockTxt() : null, sc: Math.max(game.blue, game.red) + ' to ' + Math.min(game.blue, game.red), lead: Math.abs(turn ? was : now) || 1, dn: ANN_DN[Math.min(4, down)] + ' and ' + Math.max(1, s.dist) };
  const pn = annName(man), dn = dm && dm.team !== (man && man.team) ? annName(dm) : null; if (pn) v.p = pn; if (dn) v.d = dn;
  return { k, v };
}
// FAREWELL TOUR: his last home game of the regular season (p.fw = this year), said once a game the first time he makes a play
function annLastHome(p) {
  const s = p && p.src; if (!s || s.fw !== LEAGUE.year || !season || exhibition || MATCH.playoff || season.week > SEASON_WEEKS) return false;
  const k = xfTeam(s); if (!k) return false;
  const g = gameOf(season.week, k); if (!g || g.h !== k) return false;
  for (let w = season.week + 1; w <= SEASON_WEEKS; w++) { const n = gameOf(w, k); if (n && n.h === k) return false; }
  return true;
}
function annFarewell() {
  const G = annG(); if (G.fw) return;
  for (const p of [runner, playCatcher, xfHit, qb]) if (p && annLastHome(p)) { G.fw = 1; try { crowdOvation(p.team === 'off' ? crowdOffFav() : crowdDefFav()); } catch (e) {} return annSayOwn('stk_farewell', { who: 'A', pri: 2, add: true, wait: true, vars: { p: annName(p) } }); }
}
function annIncKey(T) {   // over / under / wide: the ball's landing spot vs the intended man, along the throw's own line (world coords, so a mirrored or flipped drive reads the same)
  const P = ANN_S.pl, r = tgt, A = ANN;
  if (!P.thr || !r || ball.tipped || ball.pbu || /batted|broken|tipped|drop|deflect|thrown away/i.test(T) || r.hasBall) return 'inc';
  const dx = ball.x - P.thr.x, dy = ball.y - P.thr.y, L = Math.hypot(dx, dy); if (L < YD) return 'inc';
  const ux = dx / L, uy = dy / L, ex = ball.x - r.x, ey = ball.y - r.y, along = (ex * ux + ey * uy) / YD, across = Math.abs(ex * uy - ey * ux) / YD;
  if (across > A.wideYd && across > Math.abs(along)) return 'incWide';
  return along > A.overYd ? 'incOver' : along < -A.overYd ? 'incShort' : 'inc';
}
function annInjury(p, s, out) {   // (slExit / a mild one kept in: one line per injury, neutral, never a joke; waits for the play's call, never cuts it)
  if (!annGate() || !s || !s.inj) return;
  const k = !out ? 'injStay' : s.inj.season ? 'injSeason' : s.inj.re || s.inj.sev >= 2 ? 'injCart' : s.inj.sev === 1 ? 'injHelp' : 'injWalk';
  annSay(k, { pri: 2, add: true, wait: true, vars: { name: s.short || s.name || (p && p.num ? '#' + p.num : 'he') } });
}
function annCleared(s) { if (annGate() && s) annSay('injClear', { pri: 1, add: true, wait: true, vars: { name: s.short || s.name || 'he' } }); }   // (the trainers cleared a benched man: waits its turn, never cuts a call)
// --- announcers: the situation (v0.74). ONE object a play (ANN_S.sit), built pre-snap in annReset and refreshed in annPlayEnd: never per frame. Per-game
// tallies on ANN_S.g (drive, streaks, flags, reviews; cleared by annClear(true) = newGame). Tunables ANN.sit / ANN.ref (01). Both teams, neutral lines.
function annG() { const S = ANN_S; return S.g || (S.g = { dr: null, newDr: true, sc: '', fd3: 0, sk: 0, ds: [], min: { blue: 0, red: 0 }, fl: { blue: 0, red: 0 }, rev: 0, rx: 0, bad: 0, good: 0, show: '', refSaid: false, truth: null, two: 0, red: 0, goal: 0 }); }
const annOffT = () => (tut && tut.defOn ? 'red' : 'blue');   // (flipSides swaps game.blue / red with the ball, so blue is the offense on the field; only the tutorial's defense is not flipped)
const annClock = () => (Math.min(game.quarter, 5) - 1) * QUARTER_SECS + (QUARTER_SECS - game.secs);
const annSecsLeft = () => Math.max(0, game.quarter > 4 ? game.secs : (4 - game.quarter) * QUARTER_SECS + game.secs);
function annPossLeft() {   // possessions left for EACH team: time left / this game's average drive (blended toward ANN.sit.drive x QUARTER_SECS until drives are in)
  const d = annG().ds, W = ANN.sit, avg = (W.drive * QUARTER_SECS * W.driveW + d.reduce((a, b) => a + b, 0)) / (W.driveW + d.length);
  return annSecsLeft() / Math.max(1, avg) / 2;
}
function annSit() {
  const G = annG(), W = ANN.sit, off = annOffT(), def = off === 'blue' ? 'red' : 'blue', mar = game[off] - game[def], q = game.quarter, secs = game.secs;
  const sc = game.blue + ',' + game.red + ',' + (q > 2 ? 2 : 1);
  if (!G.dr || G.newDr || G.sc !== sc) { G.dr = { t0: annClock(), n: 0, yd: 0, fd: 0, off }; G.newDr = false; G.fd3 = 0; G.red = G.goal = 0; }
  G.sc = sc;
  for (const t of ['blue', 'red']) G.min[t] = Math.min(G.min[t], game[t] - game[t === 'blue' ? 'red' : 'blue']);
  const dist = Math.max(0, Math.round((lineToGain - los) / YL)), toGo = Math.max(0, Math.round((FIELD - los) / YL)), goal = lineToGain >= FIELD - BALL_TIP;
  const late = q >= 4 && secs <= lateS(W.lateS), need = -mar;
  return ANN_S.sit = { down, dist, db: dist <= W.short ? 's' : dist >= W.long ? 'l' : 'm', toGo, zone: goal ? 'goal' : toGo <= 20 ? 'red' : toGo >= 90 ? 'deep' : toGo > 60 ? 'own' : 'mid',
    mar, q, secs, late, two: (q === 2 || q === 4) && secs <= lateS(W.lateS), last: (q === 2 || q >= 4) && secs <= lateS(W.lastS), ot: q >= 5,
    poss: annPossLeft(), gw: (late || q >= 5) && need >= 0 && need <= 8 ? (need <= 6 ? 'win' : 'tie') : late && mar > 0 && mar <= 8 ? 'hold' : null,
    blow: Math.abs(mar) >= W.blow, shut: q >= 3 && (game.blue === 0 || game.red === 0), come: G.min[off] <= -W.comeback && mar >= -8,
    po: typeof MATCH !== 'undefined' && !!MATCH.playoff, wx: game.wx && game.wx.ext || null, dr: G.dr, fd3: G.fd3, sk2: G.sk >= 2 };
}
function annSetup() {   // reset(): a line before the snap on the downs that matter (it waits behind a result line still up)
  if (typeof CO === 'undefined' || !annGate() || patMode !== null || game.over || state !== 'pre') return;   // (reset() also runs at load, before 15 defines CO)
  const s = annSit(), G = annG(), n = s.dr.n;
  const k = s.last ? 'sit_last' : s.ot && !n ? 'sit_ot' : (s.gw === 'win' || s.gw === 'tie') && !n ? (s.gw === 'win' ? 'sit_gwdWin' : 'sit_gwdTie')
    : s.two && G.two !== s.q ? 'sit_two' : s.down === 4 ? (s.db === 's' ? 'sit_4s' : 'sit_4l') : s.zone === 'goal' && !G.goal ? 'sit_goal'
    : s.down === 3 ? 'sit_3' + s.db : s.zone === 'red' && !G.red ? 'sit_red' : null;
  if (!k && !G.poOpen && game.quarter === 1) { G.poOpen = 1; const p = annPoLine(false); if (p) annSayOwn(p[0], { pri: 1, add: true, wait: true, vars: p[1] }); return; }   // (the playoff picture, once, on the opening drive)
  if (!k || (k === 'sit_last' && annOnce(s.dr, k))) return;   // (the last-play setup line once a drive)
  if (k === 'sit_two') G.two = s.q; if (k === 'sit_goal') G.goal = 1; if (k === 'sit_red') G.red = 1;
  annSay(k, { pri: 1, add: true, wait: true, odds: ANN.sit.always.includes(k) ? 1 : ANN.sit.setOdds });
}
// the play's fact sheet: filled once at the whistle from endPlay's own data (annPlayEnd), cleared at the snap; a line that claims a fact carries a need
// token '{?key}' (00) and is only drawn while ANN_FACT[key] is true (annOk). One reused object, fixed keys: no garbage a play
const ANN_FACT = { sideline: false, numbers: false, hash: false, middle: false, sideCatch: false, rz: false, gl: false, own: false, midfield: false,
  air: 0, yac: 0, behind: false, inside: false, outside: false,
  tackled: false, oob: false, slid: false, kneel: false, sacked: false, spiked: false, td: false, inc: false, drop: false, pbu: false, away: false, over: false, to: false,
  conv: false, short: false, twoMin: false, close: false, lead: false };
const ANN_NEED_RX = /\{\?\w+\}/g;
const ANN_LANE = { sideline: 5, numbers: 12, hash: 20 };   // yd from the nearer sideline: up to sideline = the sideline, numbers, hash; past it = the middle
function annFactsClear() { const F = ANN_FACT; for (const k in F) F[k] = typeof F[k] === 'number' ? 0 : false; }
function annFacts(text, next, kind, ko, pen) {
  annFactsClear();
  const F = ANN_FACT, T = String(text || ''), lane = y => { const d = Math.min(y - Y_MIN, Y_MAX - y) / YD; return d <= ANN_LANE.sideline ? 0 : d <= ANN_LANE.numbers ? 1 : d <= ANN_LANE.hash ? 2 : 3; };
  const c = playCatcher && playCatcher.catchFrom, end = lane(ball.y);
  F.sideline = end === 0; F.numbers = end === 1; F.hash = end === 2; F.middle = end === 3; F.sideCatch = !!c && lane(c.y) === 0;
  F.rz = los >= FIELD - 20 * YL; F.gl = los >= FIELD - 5 * YL; F.own = los < 50 * YL; F.midfield = Math.abs(los - 50 * YL) <= 5 * YL;
  if (c && Number.isFinite(next)) { F.air = Math.round((c.x - los) / YL); F.yac = Math.round((next - c.x) / YL); }
  F.behind = Number.isFinite(next) && next < los; F.inside = !c && end >= 2; F.outside = !c && end <= 1;
  F.td = kind === 'td' || /TOUCHDOWN|PICK SIX|RETURN TD/.test(T); F.to = kind === 'turnover'; F.sacked = /SACKED/.test(T); F.kneel = /KNEEL|TAKES A KNEE/i.test(T);
  F.spiked = /SPIKE/i.test(T); F.inc = /incomplete/i.test(T); F.drop = F.inc && /DROP/i.test(T); F.pbu = F.inc && /BROKEN UP|BATTED|KNOCKED AWAY/i.test(T);
  F.away = /THROWN AWAY|THROWS IT AWAY/i.test(T); F.over = F.inc && /OVERTHROWN|OVER HIS HEAD/i.test(T);
  F.oob = /OUT OF BOUNDS|PUSHED OUT|RAN OUT|RUNS OUT|STEPS OUT|STEPPED OUT/i.test(T) && !F.inc; F.slid = /SLID|SLIDES/i.test(T);
  F.tackled = !pen && !F.td && !F.oob && !F.slid && !F.kneel && !F.inc && !F.spiked && !F.away && !F.to && kind !== 'fg' && kind !== 'fgmiss' && kind !== 'punt' && !/TOUCHBACK|SAFETY|FAIR CATCH/i.test(T);
  F.conv = !kind && !ko && Number.isFinite(next) && next > los && next + BALL_TIP >= lineToGain; F.short = !kind && !ko && !F.conv && Number.isFinite(next) && next < lineToGain;
  F.twoMin = (game.quarter === 2 || game.quarter >= 4) && game.secs <= 120; F.close = Math.abs(game.blue - game.red) <= 8; F.lead = game.blue !== game.red;
}
function annPlayEnd(text, next, kind, ko, pen) {   // (endPlay) the base call, then the drive / streak tallies, the officials' spot, a context colour line
  annFacts(text, next, kind, ko, pen);
  if (!annGate()) return;
  const G = annG(), s0 = ANN_S.sit || annSit(), T = String(text || ''), g = Number.isFinite(next) ? Math.round((next - los) / YL) : 0;
  const offT = annOffT(), was = s0.mar;   // (the margin at the snap: endPlay runs after the points are added)
  annPlayBase(text, next, kind, ko, pen);
  if (pen) { annFlagCount(pen); if (pen.others) annSay('penMore', { who: 'B', pri: 2, add: true, wait: true }); return; }
  if (patMode === null && !ko) try { annFarewell(); } catch (e) {}   // (LAST HOME GAME, queued behind the play's call)
  if (patMode === null && !ko) try {   // an exchange once the call and result are done: after a big play, or about a saga's man who just made the play; the playoff swing late in Q4
    const big = kind === 'td' || kind === 'turnover' || Math.abs(g) >= 20, c = runner || playCatcher, tk = celebFlags && celebFlags.tk, tn = tk && ((tk.p && tk.p.src && tk.p.src.name) || (tk.src && tk.src.name));
    const sg = annSagaList().length ? (annSagaNext(c && c.src && c.src.name) || (tn ? annSagaNext(tn) : null)) : null;
    if (sg && annRnd() < ANN.saga.play && annTalkOk()) { sg.done = true; (G.sgDone || (G.sgDone = {}))[sg.a.id] = 1; G.sgN = (G.sgN || 0) + 1; annTalkDue('saga_' + sg.tone, { p: sg.p, team: sg.team, saga: sg.saga }); }
    else if (big && annRnd() < ANN.talk.afterBig && annTalkOk()) annTalkDue('talk_big');
    if (s0.late && game.quarter === 4) annPoSwing();
  } catch (e) {}
  if (patMode !== null || (ANN_S.cur && ANN_S.cur.pri >= ANN.crazy)) { if (patMode === null) annDriveEnd(kind, T, ko); return; }
  const sack = /SACKED/.test(T), first = !kind && !ko && Number.isFinite(next) && next > los && next + BALL_TIP >= lineToGain, d = G.dr;
  if (d && !ko) { d.n++; d.yd += g; if (first) { d.fd++; G.fd3++; } else G.fd3 = 0; G.sk = sack ? G.sk + 1 : 0; }
  const end = annDriveEnd(kind, T, ko);
  if (annRefSpot()) return;
  if (ANN_S.q.some(l => l.who === 'B')) return;
  const s = annSit(), now = game[offT] - game[offT === 'blue' ? 'red' : 'blue'], C = ANN.sit.ctx;
  let k = s0.late && was <= 0 && now > 0 ? 'ctx_lead' : kind === 'turnover' && s0.late && Math.abs(was) <= 8 ? 'ctx_turnLate'
    : kind === 'punt' && !/ONSIDE/i.test(T) && d && d.n <= 3 && !d.fd ? 'ctx_3out' : G.sk >= 2 ? 'ctx_sack2' : G.fd3 === 3 ? 'ctx_fd3' : first && d && d.n >= C.longN ? 'ctx_longDrive'
    : !end && s.gw === 'win' ? 'ctx_gwd' : !end && s.gw === 'tie' ? 'ctx_tie' : !end && s.gw === 'hold' ? 'ctx_hold'
    : s.q === 4 && s.poss <= C.one ? 'ctx_poss1' : s.q === 4 && s.poss <= C.two ? 'ctx_poss2' : s.two && !end ? 'ctx_clock'
    : s.come && end ? 'ctx_come' : s.blow ? 'ctx_blow' : s.shut ? 'ctx_shut' : s.wx ? 'ctx_wx' : s.po ? 'ctx_po' : null;
  if (k && annOnce(d, k)) k = null;
  if (k) annSay(k, { who: 'B', pri: 1.2, add: true, wait: true, odds: C.big.includes(k) ? C.bigOdds : C.odds });
}
function annOnce(d, k) { if (!d || ANN.sit.ctx.every.includes(k)) return false; const m = d.said || (d.said = {}); if (m[k]) return true; m[k] = 1; return false; }   // true = this drive already had line k (ANN.sit.ctx.every = keys allowed each time)
function annDriveEnd(kind, T, ko) {   // true = the drive is over (its time goes into the average)
  const G = annG(); if (ko) return false;
  const over = kind === 'td' || kind === 'fg' || kind === 'fgmiss' || kind === 'punt' || kind === 'turnover' || /TOUCHDOWN|SAFETY|PICK SIX|DOWNS/i.test(T);
  if (over && G.dr && !G.newDr) { G.ds.push(Math.max(10, annClock() - G.dr.t0)); G.newDr = true; }
  return over;
}
const ANN_CST = { overShoulder: 'overShoulder', highPoint: 'highPoint', undercut: 'highPoint', oneSideline: 'sideline', sideOneLeap: 'sideline', mossOver: 'moss', mossKnee: 'moss', mossBack: 'moss' };
function annBig(k, r) {   // a bigger variant of a great catch: in the end zone, on 3rd / 4th down, or late in a close game
  if (!ANN_LINES[k + 'Big']) return k;
  const s = ANN_S.sit, ez = r && r.x >= FIELD;
  return ez || down >= 3 || (s && s.late && Math.abs(s.mar) <= 8) ? k + 'Big' : k;
}
// --- announcers: the officials (v0.74): bad / good spots, reviews, agree / doubt colour on flags, tallies for the halftime recap. No missed-call detection.
function annRefSpot() {
  const G = annG(), t = game.truth; if (!t || t === G.truth) return false; G.truth = t;
  const o = { who: 'B', pri: 2.2, add: true, wait: true };
  if (t.bad) { G.bad++; annSay(t.td ? 'ref_tdShort' : 'ref_badSpot', o); return true; }
  const near = t.td ? t.close : Number.isFinite(t.spot) && t.tk && Math.abs(t.spot - t.line) <= ANN.ref.near * YL;
  if (near && Math.random() < ANN.ref.goodOdds) { G.good++; annSay(t.td ? 'ref_tdClose' : 'ref_goodSpot', o); return true; }
  return false;
}
function annRefRev(res) {   // (refRevApply) after the ruling's own call: did they get it right in the end
  const G = annG(); G.rev++; if (res === 'REVERSED') G.rx++;
  annSay(res === 'REVERSED' ? 'ref_fixed' : game.truth && game.truth.bad ? 'ref_missed' : 'ref_right', { who: 'B', pri: 3, add: true, wait: true });
}
function annFlagCount(pen) {
  if (!pen || pen.off2 || pen.counted) return; pen.counted = true;
  const off = annOffT(), def = /defense/i.test(String(pen.text || '').split(':')[0]); annG().fl[def ? (off === 'blue' ? 'red' : 'blue') : off]++;
}
function annFlag(pen) {   // (penAsk, after the foul's own call) agree or doubt it, now and then
  if (!annGate() || !pen) return; annFlagCount(pen);
  if (ANN_S.q.some(l => l.who === 'B') || Math.random() > ANN.ref.flagOdds) return;
  const doubt = Math.random() < (ANN.ref.doubt[pen.key] || ANN.ref.doubt.d);
  annSay(!doubt ? 'flagAgree' : pen.key === 'penDpi' || pen.key === 'penOpi' ? 'flagPiDoubt' : pen.key === 'penRough' ? 'flagRoughDoubt' : 'flagDoubt', { who: 'B', pri: 3, add: true, wait: true });
}
// --- announcers: dead time (v0.74): timeouts, quarter breaks, challenges, the halftime / pregame show's cards (one A + one B a card, from its own segment)
function annTimeout(left) { annSay(left ? 'timeout' : 'timeoutLast', { pri: 2, add: true }); if (annRnd() < ANN.talk.dead && annTalkOk()) annTalkDue('talk_dead'); }
function annPeriod() { const q = game.quarter; annSay(q >= 5 ? 'otStart' : q === 3 ? 'half2' : q === 4 ? 'q4' : 'qBreak', { pri: 2, add: true }); if (q < 5 && annRnd() < ANN.talk.dead && annTalkOk()) annTalkDue('talk_dead'); }
function annQ(key, who, v) { const i = annPick(key, who, v); if (i >= 0 && ANN_S.q.length <= ANN.maxQ) ANN_S.q.push({ who, key, i, pri: 1, v, hold: false }); }
function annShow(s) {   // (drawHalfShow) a new card: its lines; the first halftime card adds the officiating recap. One compare a frame while the show is up.
  const G = annG(), id = (HT.pre ? 'p' : 'h') + HT.i; if (G.show === id) return; G.show = id;
  if (!s || s.k === 'clips' || !annShowOn() || (ONL.on && ONL.guest)) return;
  const pre = HT.pre ? 'pre_' : 'show_', k = ANN_LINES[pre + s.k] ? pre + s.k : pre + 'gen', v = { sc: Math.max(game.blue, game.red) + ' to ' + Math.min(game.blue, game.red) };
  annClear(); annPut(k, { who: 'A', pri: 1, vars: v });
  if (s.k === 'league' && !HT.pre && s.data && s.data.length) annLgScores(s.data); else annQ(k, 'B', v);   // (the league card: the booth reads its scores)
  if (!HT.pre && !G.refSaid) { G.refSaid = true; const n = G.fl.blue + G.fl.red; annQ(G.rx ? 'show_refRev' : !n ? 'show_refNone' : n >= ANN.ref.many ? 'show_refMany' : 'show_ref', 'B', { fl: n }); }
}
// the AROUND THE LEAGUE card read out: its first ANN.lgSay games' scores (a game still going / tied / a final), one A line each, queued after the intro
function annLgScores(list) {
  const nk = k => NFL[k] ? annTc(NFL[k].nick) : null;
  for (let i = 0; i < list.length && i < ANN.lgSay; i++) {
    const c = list[i], home = nk(c.h), away = nk(c.a); if (!home || !away || c.hs == null || c.as == null) continue;
    const up = c.hs >= c.as, v = { home, away, lead: up ? home : away, trail: up ? away : home, hi: Math.max(c.hs, c.as), lo: Math.min(c.hs, c.as) };
    annQ(c.hs === c.as ? 'show_lgTie' : /FINAL/.test(c.tag || '') ? 'show_lgWon' : 'show_lgLead', 'A', v);
  }
}
// --- announcers: the halftime reel (hl.mode 'half', never the end-of-game reel behind the result screen, hl.bg): A sets each clip up (hlPlay), reacts
// to each apex moment as its tape time goes by (beside hsPops), B comments at the clip's end or on its second run (hl.again). Skipping = a new clip clears it.
const annSlow = () => annReelOn() || annShowOn();   // (the reel and the show's cards: slow handwriting, read time)
const annShowOn = () => !!HT && !hl && SETTINGS.announcers !== false && !tut && !CO;
const annReelOn = () => !!hl && hl.mode === 'half' && !hl.bg && SETTINGS.announcers !== false && !tut && !CO;
const ANN_REEL_K = { pick: 'pick', pickTd: 'pick', fumble: 'fumble', fg: 'fg', hit: 'hit', iconic: 'run', move: 'run', broken: 'run', spectacular: 'catch', moss: 'catch', tipcatch: 'catch', pbu: 'def', block: 'def' };
function annReelColor(c) {   // B's colour line from what the clip's record really holds: air time, men beaten, the pancake that sprang it, the defense, his name
  const A = ANN, ap = c.apex || [], n = ap.filter(e => e.k === 'move' || e.k === 'broken').length, air = c.air ? c.air[1] - c.air[0] : 0, opts = [];
  if (air > 0 && air <= A.reelAirQuick) opts.push({ k: 'reel_quick', v: { t: air.toFixed(1) } });
  if (air >= A.reelAirHang) opts.push({ k: 'reel_hang', v: { t: air.toFixed(1) } });
  if (n >= 2) opts.push({ k: 'reel_shed', v: { n } }); else if (n === 1) opts.push({ k: 'reel_shed1' });
  if (ap.some(e => e.k === 'block')) opts.push({ k: 'reel_block' });
  if (c.def) opts.push({ k: 'reel_dfx' });
  if (c.who) opts.push({ k: 'reel_who', v: { who: String(c.who).split(' ').slice(-1)[0] } });
  { const mw = c.who && !c.lg ? hsMoveWord(c) : null; if (mw) opts.push({ k: 'reel_named', v: { who: String(c.who).split(' ').filter(w => !ANN_SUFFIX.test(w)).slice(-1)[0], move: mw } }); }   // (B on the man and his move)
  return opts.length && Math.random() < 0.8 ? opts[Math.floor(Math.random() * opts.length)] : null;   // (now and then the old general line, so the mix stays fresh)
}
function annReelClip(c) {
  if (!annReelOn() || !c) return;
  const S = ANN_S, cur = S.cur, wait = cur && !cur.hold && annNow() < annDone(cur);   // (a line still being read finishes first: the new clip's line waits behind it)
  S.q = []; if (!wait) annClear();
  const o = { pri: 1, add: true, wait: true };
  if (hl.again) return annPut('reel_again', { ...o, who: 'B' });
  if (c.lg && c.lgG && NFL[c.lgG.h] && NFL[c.lgG.a] && annOwn(() => annTalk('reel_lgTalk', { now: true, pri: 1, vars: { home: annTc(NFL[c.lgG.h].nick), away: annTc(NFL[c.lgG.a].nick) } }))) return;   // (the two teams by name, B answers)
  const k = c.lg ? 'lg' : /TOUCHDOWN|PICK SIX|SCOOP|RETURN TD/.test(c.title || '') ? 'td' : ANN_REEL_K[c.kind] || 'gain';
  const who = !c.lg && c.who ? String(c.who).split(' ').filter(w => !ANN_SUFFIX.test(w)).slice(-1)[0] : null, move = who ? hsMoveWord(c) : null;
  if (c.stk && ANN_LINES[c.stk]) return annOwn(() => annPut(c.stk, { ...o, who: 'A', vars: c.stv || null }));   // (a late, close moment keeps its stakes call)
  if (who && move) return annOwn(() => annPut('reel_named', { ...o, who: 'A', vars: { who, move } }));   // (the man and the move, by name: the booth's own random numbers)
  annPut('reel_' + k, { ...o, who: 'A' });
}
function annReelTick(t0, t1, fr) {
  if (!annReelOn() || !rec || rec.paused) return;
  const c = hl.list[hl.i]; if (!c || !fr || !fr.length) return;
  for (const e of c.apex || []) if (e.t > t0 && e.t <= t1 && ANN_LINES['rx_' + e.k]) annPut('rx_' + e.k, { who: 'A', pri: 3, wait: true });   // (a reaction never talks over a line: dropped if one is up)
  const last = (c.apex || []).reduce((a, e) => Math.max(a, e.t), -1e9), fe = fr[fr.length - 1].t, end = Math.min(fe - 0.3, Math.max(last + ANN.reelGap, fe - ANN.reelEnd));   // (B's comment ends the clip with time to read it)
  if (!hl.again && t0 < end && t1 >= end) { const cl = c.lg ? null : annReelColor(c); annPut(cl ? cl.k : c.lg ? 'reel_lgEnd' : 'reel_end', { who: 'B', pri: 2, add: true, wait: true, vars: cl && cl.v }); }
}
// --- announcers: drawing (screen space, top left under PAUSE_BTN). The face card, the speaker's face (swaps with a slide), the bubble with its tail at him.
function annFace(i) {
  const S = ANN_S;
  if (S.fc[i]) return S.fc[i];
  if (S.faces == null) { try { S.faces = [makeFace(cRnd(1207), true), makeFace(cRnd(3391), true)]; } catch (e) { S.faces = false; console.warn('annFace: makeFace failed', e); } }
  const b = ANN.face * 2.5;
  return S.fc[i] = ctxBake(0, 0, b, b, () => coldAnnouncer(i, b / 2, b / 2, ANN.face, S.faces));
}
function annCard() {
  const S = ANN_S, n = ANN.card; if (S.card) return S.card;
  const shape = cRound(3, 3, n, n, 10);
  const b = ctxBake(0, 0, n + 6, n + 6, () => { cShape(shape, '#243352', 1201, { ink: null }); const g = ctx.createLinearGradient(0, 3, 0, n + 3); g.addColorStop(0, 'rgba(120,150,200,0.3)'); g.addColorStop(1, 'rgba(20,30,50,0.1)'); ctx.fillStyle = g; cPath(shape); ctx.fill(); });
  const f = ctxBake(0, 0, n + 6, n + 6, () => cLine(shape, '#e9e5d6', 2.4, 1202, 1, true));
  return S.card = { b, f };
}
function annBubble(c) {
  if (c.bub) return c.bub;
  const size = c.big ? ANN.bigSize : ANN.size, lines = [''];
  for (const wd of c.text.split(' ')) { const L = lines.length - 1, t = (lines[L] + ' ' + wd).trim(); if (lines[L] && cTextW(t, size) > ANN.maxW - 10) lines.push(wd); else lines[L] = t; }   // (wrapped by measured width)
  const w = Math.max(96, Math.max(...lines.map(l => cTextW(l, size))) + 10);
  const tl = 16, h = lines.length * size * 1.3 + 20, BW = w + 28 + tl + 6, BH = h + 6, fill = darkOn() ? '#3a3d45' : RES.bright, seed = 1206 + (c.text.length % 7);
  const b = ctxBake(0, 0, BW, BH, () => { cShape([[tl + 12, BH / 2 - 9], [2, BH / 2 + 2], [tl + 12, BH / 2 + 8]], fill, seed + 41, { w: 2.2 }); cShape(cRound(tl + 3, 3, w + 28, h, 14), fill, seed + 40, { w: 2.2 }); });
  const x0 = tl + 3 + 14, ys = lines.map((_, i) => 3 + 10 + size * 0.65 + i * size * 1.3);
  // (the text is baked apart from the bubble: it notes the bubble as its background, so the ink fixer never fixes it for the page behind the box, the desk's wood)
  const t = ctxBake(0, 0, BW, BH, () => { dmBgNote(fill, fill); lines.forEach((ln, i) => cText(ln, x0, ys[i], size, darkOn() ? '#ecebe4' : cInk(), { messy: c.big ? 0.6 : 0.3, seed: seed + i, max: w })); });
  return c.bub = { b, t, lines, ys, x0, size, w, BW, BH };
}
// the corner box's drawn height: eased toward y (ANN.slideY 1/s); a box that just popped up (nothing drawn last paint) starts where it belongs
function annSlideY(y, now) {
  const S = ANN_S, dt = now - (S.yT || 0); S.yT = now;
  if (S.y == null || !S.rect || dt > 0.25) return S.y = y;
  S.y += (y - S.y) * (1 - Math.exp(-ANN.slideY * Math.max(0, dt)));
  if (Math.abs(y - S.y) < 0.5) S.y = y;
  return S.y;
}
function annDraw(showBot) {   // showBot = a show (HT): the box's bottom edge (card or bubble, the taller) sits there; no banner / key-tips / two-player shifts
  const S = ANN_S;
  if (!S.cur) { S.rect = null; return; }
  annTick(); const c = S.cur; if (!c) { S.rect = null; return; }
  const now = annNow(), lite = annLite(), n = ANN.card, dk = darkOn();
  if (S.fcDark !== dk) { for (let j = 0; j < 2; j++) { freeCanvas(S.fc[j]); S.fc[j] = null; } if (S.card) { freeCanvas(S.card.b); freeCanvas(S.card.f); S.card = null; } annFreeLine(c); S.fcDark = dk; }   // (dark mode flipped: everything is baked again)
  const out = c.hold ? 1 : 1 - cClamp((now - (c.end + ANN.hold)) / ANN.fade); if (out <= 0) { S.rect = null; return; }
  let x = PAUSE_BTN.x, y = Math.max(bannerUp() ? TOP_BAR + ANN.bannerY : 0, rec && rec.replaying ? REPLAY_BADGE.y + REPLAY_BADGE.h + ANN.pad : 0, (LEFT_HUD_DREW ? LEFT_TO_BTN.y + LEFT_TO_BTN.h + ANN.pvpGap : TOP_BAR + ANN.pad)),   /* (a banner up / the replay badge and REWIND label: the box sits under them) */   /* (under the left two-player timeout / audible buttons, while the last paint drew one) */ pc = lite ? 1 : cBack((now - S.popAt) / ANN.pop);
  // bake the faces / card / bubble HERE, at the screen's own scale: baked inside the pop-in's scale (tiny on its first frames) they came out blurry and stayed so
  { const m = DM_P.getTransform.call(ctx), s0 = sprK(Math.hypot(m.a, m.b)) || 1, stale = cv => cv && cv._s < s0 - 0.01;   // (ROOT CAUSE: s0 in ctxBake's own steps (1/8 of RK): absolute 1/8 steps called every bake stale at an RK like 1.1, a re-bake of the faces / card / bubble every frame)
    for (let j = 0; j < 2; j++) if (stale(S.fc[j])) { freeCanvas(S.fc[j]); S.fc[j] = null; }
    if (S.card && stale(S.card.b)) { freeCanvas(S.card.b); freeCanvas(S.card.f); S.card = null; }
    if (c.bub && stale(c.bub.t)) annFreeLine(c);
    annFace(0); annFace(1); annCard(); annBubble(c); }
  if (showBot != null) y = showBot - Math.max(n + 6, n / 2 + 3 + annBubble(c).BH / 2);   // (the taller of the card and a two-line bubble)
  else y = annSlideY(y, now);   // (a banner / the replay badge moving the box: it slides there, never jumps)
  ctx.save(); ctx.globalAlpha *= out * (lite ? cClamp((now - S.popAt) / ANN.pop) : 1);
  // the card + the speaker (the faces swap with a quick slide)
  const cd = annCard(), cx = x + n / 2 + 3, cy = y + n / 2 + 3;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(pc, pc); ctx.translate(-cx, -cy);
  ctx.drawImage(cd.b, x, y, cd.b._w, cd.b._h);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, n - 2, n - 2); ctx.clip();
  let u = lite ? 1 : cOut((now - S.sw) / ANN.slide); if (!Number.isFinite(u)) u = 1;   /* (a bad number never blanks the face) */ const F = (who, dy) => { const f = annFace(who === 'A' ? 0 : 1); ctx.drawImage(f, cx - f._w / 2, cy + n * 0.1 - f._h / 2 + dy, f._w, f._h); };
  if (u < 1 && S.was) F(S.was, u * n);
  F(c.who, (1 - u) * n);
  ctx.restore();
  ctx.drawImage(cd.f, x, y, cd.f._w, cd.f._h);
  ctx.restore();
  // the bubble, its tail at him; the text written on (the baked text clipped to what is written so far)
  const B = annBubble(c), bx = x + n + 10, by = cy - B.BH / 2, pb = lite ? 1 : cBack((now - c.at) / ANN.pop);
  ctx.save(); ctx.translate(bx, cy); ctx.scale(pb, pb); ctx.translate(-bx, -cy);
  ctx.drawImage(B.b, bx, by, B.BW, B.BH);
  const sh = c.big && !lite ? ANN.shake : 0, jx = sh ? (Math.random() - 0.5) * 2 * sh : 0, jy = sh ? (Math.random() - 0.5) * 2 * sh : 0;
  const sp = B.lines[0].indexOf(' ');   // (the bubble pops in with its first word already written: never an empty one)
  let left = lite ? 1e9 : Math.max(sp < 0 ? B.lines[0].length : sp, (now - c.at) * ANN.cps); const s = B.t._s, lh = B.size * 1.3;
  for (let i = 0; i < B.lines.length && left > 0; i++) {
    const ln = B.lines[i], k = Math.min(ln.length, Math.floor(left)); left -= ln.length;
    const full = cTextW(ln, B.size), sq = full > B.w ? B.w / full : 1, ww = (k >= ln.length ? full + 6 : cTextW(ln.slice(0, k), B.size)) * sq;
    const sy = Math.max(0, B.ys[i] - lh / 2), sw = Math.min(B.BW - B.x0, ww + 2);
    if (sw > 0) ctx.drawImage(B.t, (B.x0 - 2) * s, sy * s, sw * s, lh * s, bx + B.x0 - 2 + jx, by + sy + jy, sw, lh);
  }
  ctx.restore();
  ctx.restore();
  const m = DM_P.getTransform.call(ctx), top = Math.min(y, by) - 4, bot = Math.max(y + n + 6, by + B.BH) + 4;
  S.rect = [m.a * (x - 4) + m.e, m.d * top + m.f, m.a * (n + 18 + B.BW), m.d * (bot - top)];   // (device px: reelSnap's copy leaves this corner out)
}

// --- sound ---------------------------------------------------------------------------
// audio/whistle.mp3 after every play; on big plays the home crowd cheers (CHEERS) or boos (BOOS).
// The crowd's hum (crowd_bed) loops underneath the whole game. All fade rather than cut off.
// (Browsers only start audio after the first click or key press.)
// settings (the SETTINGS overlay, from the start screen, the home screen and the pause menu), saved in localStorage
const SETTINGS_KEY = 'pocketPasser.settings';
const REPLAY_MODES = ['EVERY PLAY', 'BIG PLAYS', 'TOUCHDOWNS', 'NONE'];   // (a red REPLAY button after every play replays it on request)
// --- The Paper Passer Post: data tables (franchise mode only; engine + screen are in the `// --- the Paper Passer Post` block before GAME_VERSION) ---
// POST = tunables. NEWS = headline / body templates per story kind ({p} player, {pos}, {team}, {opp}, {sc} score, {n}, {rec}, ...: 3-5 variants each, a repeat penalty
// keeps the paper fresh). ARCS = random story arcs (state machines: stage -> weighted next stages; text only, they never touch ratings or gameplay).
// EVENTS = midweek decisions (small effects on credits / morale / mood / fans). Nothing here is read from the network: no AI at runtime.
const POST = {
  gwSecs: 300, hugeYds: 35,   // a close game's winning score counts as a story when it came inside this many game-clock seconds; a play of this many yards or more can be a story
  keep: 20, full: 5, scrap: 30, wireKeep: 40, alumniKeep: 80, histKeep: 80,   // issues kept (the newest `full` keep every panel), clipped stories, wire lines, alumni snapshots, remembered template picks
  repeat: 0.3,            // weight x this for each time a template was used in the last `histKeep` picks
  storyMax: 7,            // stories per issue (banner included)
  arcMax: 5, arcExtra: 0.25, arcMine: 2, arcCool: 2,   // active arcs league-wide, max touching your team (your players, former players, team-level sagas), seasons a player rests after an arc ends
  qbBad: { py: 160, ic: 2 }, lastAge: 33, vetAge: 29, kidOdds: 9, ownerPat: 1, runWk: 7, snowCodes: [6, 8, 9],   // QB controversy (QB1 game under py or ic picks), LAST RIDE (retireAge), mentor veteran age, 1 in kidOdds prospects can be a HOMETOWN KID, owner patience pips, CINDERELLA from week, forecasts (WX_LABELS) for the WEATHER GAME
  mineBias: 3,            // a saga type that can be about YOUR team weighs x this when none of yours is running (so one is usually alive)
  arcEvery: [3, 5],       // weeks between new arcs
  arcOff: [1, 2],         // stages an arc jumps in the offseason
  bridge: 0.125,          // chance an arc stage spawns a midweek event
  eventOdds: 0.3, eventGap: 2,   // chance a week brings an event; at least this many weeks apart
  starW: 0.67,            // arc start weight per star above 2 (5 stars = 1 + 3 x this = 3x a 2-star)
  formerW: 1.6, hofW: 1.5, retireYrW: 0.5, retireYrMax: 3,   // x for a former player of yours / a Hall of Famer; second acts: +this per year retired, up to x retireYrMax
  bigMargin: 17, upsetGap: 1.2, streakMin: 3, injMin: 2,     // blowout margin, rating gap for an upset, win/loss streak that makes news, injury weeks
  moodHi: 80, moodLo: 35,  // team morale that makes the locker-room story
  mile: { py: [1000, 2000, 3000, 4000], cy: [500, 1000, 1500], ry: [500, 1000, 1500], sk: [5, 10, 15], ic: [3, 5, 8], pt: [10, 20, 30], rt: [5, 10, 15], ct: [5, 10, 15] },
  mileName: { py: 'passing yards', cy: 'rushing yards', ry: 'receiving yards', sk: 'sacks', ic: 'interceptions', pt: 'touchdown passes', rt: 'receiving touchdowns', ct: 'rushing touchdowns' },
  mileBlank: ['py', 'cy', 'ry', 'sk', 'ic', 'pt', 'rt', 'ct'],
};
// the Post's question card (event / saga ask; drawn by postCard* in 13): laterK = roll odds x this when ASK ME LATER runs out; pinMax = sagas you can pin;
// writeMs = the pencil writing the outcome; anim = ms of each verb's pick flourish; card = the popup's card; chip = stake chip size; lite = no flourishes in performance mode
const POST_UI = { laterK: 0.75, pinMax: 3, writeMs: 1400, anim: { tab: 650, stamp: 520, press: 450, circle: 700, headline: 520, phone: 450, letter: 600, marker: 560, scratch: 300, caption: 450 },
  card: { x: 220, y: 54, w: 840, h: 630 }, chip: 22, boil: 6, typeMs: 900, devMs: 1300, stopMs: 1600, quoteMax: 120,
  promise: [0, 0.01, 0.02, 0.03], promiseMor: [0, 1, 2, 3],   // a FILL THE HEADLINE word of size 1-3: fans and team morale won (or lost) after the next game
  cat: { media: ['mic', '#c0392b'], medical: ['bandaid', '#e0a060'], money: ['coin', '#e3b23c'], fans: ['envelope', '#5b8fd1'], owner: ['tie', '#8e44ad'], locker: ['helmet', '#2e7d4f'], league: ['megaphone', '#d35400'],
    phone: ['phone', '#3a3a3a'], dice: ['dice', '#f2f2f2'], agent: ['briefcase', '#8b5a2b'], camera: ['camera', '#555555'], weather: ['cloud', '#9fb4c8'], thermo: ['thermo', '#c0392b'], scout: ['glass', '#2c4a6e'], leak: ['glass', '#2c4a6e'], news: ['paper', '#d8d2c0'] },   // category -> [DOODLE, colour]
  grade: [[17, 'A+'], [10, 'A'], [4, 'B+'], [1, 'B'], [0, 'C'], [-6, 'C-'], [-13, 'D'], [-99, 'F']] };   // the critic's grade by your margin (first row it beats)
// the Post's photos (13, `// ---- photos from real plays`): perGame = pictures taken from your game's best tapes; w x w/ar = the stored picture (px), q = JPEG quality;
// wide = yards across the shot by framing kind (leap = a catch / pick at the top of his leap, hit, goal = the goal-line cross, fg = off the foot, run); grow = most the shot widens
// to fit his man + the ball, pad = room around them; lead = share of the width the shot sits ahead of where he is going (the action faces into the picture);
// off = s after the moment the frame aims at, win = [from, to] s round it that are searched; occl = cost of a man in front of him; oppYd / ballYd = in the shot within this far;
// lgMax = league pictures added to one issue
const POST_PHOTO = { perGame: 3, w: 400, ar: 1.8, q: 0.55,   // (about a quarter smaller in storage)
  wide: { leap: 12, hit: 11.5, goal: 13, fg: 15, run: 12.5 }, grow: 1.6, pad: 1.4, lead: 0.12,
  off: { leap: -0.04, hit: 0.1, goal: 0, fg: 0.06, run: 0 }, win: { leap: [-0.4, 0.04], hit: [0, 0.45], goal: [-0.2, 0.3], fg: [0, 0.2], run: [-0.25, 0.25] },
  occl: 1.6, oppYd: 6, ballYd: 7, head: 34, feet: 16, half: 14, lgMax: 2,   // (head / feet / half = sprite units a figure reaches above / below his spot and to each side)
  budgetMs: 160, perGameTouch: 2, storyK: 1.35, minH: 52,   // (minH = smallest a story's photo prints, px tall)   // (storyK = your game's story weight x this when there are pictures of it)
  lv: [0.02, 0.985, 0.9] };   // (auto levels: the darkest / lightest shares clipped to black / white, then a gamma)   // (no new picture is started once the game's took budgetMs; phones take perGameTouch)
const POST_POS = { QB: 'quarterback', RB: 'running back', WR: 'receiver', TE: 'tight end', OL: 'lineman', DL: 'defensive lineman', LB: 'linebacker', CB: 'cornerback', S: 'safety', K: 'kicker' };
// (NEWS, NEWS_WIRE, RUMORS, LETTERS, LETTERS_MOOD, ADS, EDITS, POST_NAMES: text tables in js/00-text.js)
// (ARCS = the story arcs: a text table in js/00-text.js)
// what each saga stage really does (applied once, when the stage prints): mood / cond (0-100), attr = attribute points, tv = x trade value,
// susp = games suspended, inj = weeks added to an injury, cut = released, retire = leaves football, teamMood = your whole team, fans; 'o' = the second man
const ARC_FX = {
  'fall.incident': [['mood', -10], ['tv', 0.9]], 'fall.jailed': [['susp', 3], ['tv', 0.8]], 'fall.release': [['cut']],
  'fall.redeem': [['mood', 15], ['tv', 1.2]], 'fall.relapse': [['attr', -2], ['tv', 0.6]], 'fall.quiet': [['retire']],
  'injury.hurt': [['mood', -5]], 'injury.rehab': [['cond', 10]], 'injury.returns': [['inj', -1], ['mood', 10]], 'injury.setback': [['inj', 2], ['attr', -1]],
  'feud.jabs': [['teamMood', -1]], 'feud.reconcile': [['teamMood', 2]], 'feud.escalate': [['teamMood', -2], ['mood', 6]],
  'charity.donation': [['mood', 5]], 'charity.foundation': [['mood', 5]], 'charity.award': [['mood', 10], ['tv', 1.05], ['fans', 0.02]], 'charity.scandal': [['mood', -10], ['tv', 0.85]],
  'bust.label': [['mood', -8], ['tv', 0.9]], 'bust.work': [['cond', -5], ['attr', 1]], 'bust.breakout': [['attr', 3], ['mood', 12], ['tv', 1.25]], 'bust.stays': [['tv', 0.85], ['mood', -5]],
  'rivalry.game': [['cond', -5], ['cond', -5, 'o']], 'rivalry.wonA': [['mood', 10], ['attr', 1], ['mood', -6, 'o']], 'rivalry.wonB': [['mood', 10, 'o'], ['attr', 1, 'o'], ['mood', -6]],
  'scandal.rumor': [['mood', -6]], 'scandal.probe': [['tv', 0.85]], 'scandal.cleared': [['mood', 8], ['tv', 1.15]], 'scandal.suspended': [['susp', 3], ['mood', -8]], 'scandal.cut': [['cut']],
  'holdout.demand': [['mood', -8]], 'holdout.talks': [['mood', -4], ['cond', -6]], 'holdout.extend': [['mood', 14], ['tv', 1.05]], 'holdout.holdsout': [['susp', 2], ['mood', -10], ['tv', 0.85]], 'holdout.shopped': [['tv', 0.8], ['mood', -12]],
  'slump.cold': [['mood', -10], ['attr', -1]], 'slump.snap': [['attr', 2], ['mood', 12], ['tv', 1.1]], 'slump.deeper': [['mood', -8], ['tv', 0.85]],
  'viral.clip': [['mood', 6]], 'viral.deals': [['mood', 10], ['tv', 1.05], ['fans', 0.01]], 'viral.backlash': [['mood', -10]],
  'grind.camp': [['cond', -4]], 'grind.payoff': [['attr', 2], ['tv', 1.1]], 'grind.tweak': [['cond', -15], ['inj', 1]],
  'hometown.visit': [['mood', 6]], 'hometown.honor': [['mood', 10], ['fans', 0.02], ['tv', 1.03]],
  'yips.cold': [['mood', -8]], 'yips.snap': [['mood', 12]], 'yips.deeper': [['mood', -6]], 'qbrace.keeps': [['mood', 6]], 'qbrace.swap': [['mood', -6], ['mood', 6, 'o']],   // (your team's sagas: mood / team mood / fans only)
  'mentor.bond': [['mood', 6], ['mood', 6, 'o']], 'mentor.feud': [['mood', -5], ['mood', -5, 'o']], 'lastride.mile': [['mood', 8]], 'chase.record': [['mood', 8], ['fans', 0.02]], 'chase.near': [['mood', -4]],
  'washed.talk': [['mood', -6], ['tv', 0.92]], 'washed.reborn': [['mood', 12], ['tv', 1.1]], 'washed.done': [['mood', -6], ['tv', 0.85]], 'redemption.low': [['mood', -5]], 'redemption.back': [['mood', 12], ['tv', 1.1]], 'redemption.gone': [['mood', -6]],   // (the stat sagas)
  'luck.back': [['teamMood', 1]], 'luck.gone': [['teamMood', -1]], 'kid.home': [['fans', 0.02]], 'run.ball': [['teamMood', 2]], 'tank.fight': [['teamMood', 1]], 'tank.fold': [['teamMood', -2]], 'critic.sorry': [['teamMood', 1]],
};
function arcFx(arc, stage) {
  const L = ARC_FX[`${arc.t}.${stage}`]; if (!L) return;
  const out = arc.fx || (arc.fx = []), cl = v => Math.max(0, Math.min(100, Math.round(v)));
  for (const f of L) {
    const [k, v] = f, who = f[2] === 'o' ? arc.o : arc.p;
    if (k === 'teamMood') { moraleShiftAll(v); out.push(v >= 0 ? 'Your locker room is in better spirits' : 'Tension in your locker room'); continue; }
    if (k === 'fans') { if (who && who.mine || (findPlayer(who.n) || {}).team === season.team) { LEAGUE.fans = Math.max(0, Math.min(1, (LEAGUE.fans || 0) + v)); out.push('Your fans are warming up'); } continue; }
    if (!who) continue;
    const fp = findPlayer(who.n); if (!fp) continue;
    const q = fp.p, team = fp.team, nm = q.short || q.name;
    if (k === 'mood') { q.morale = cl(moraleRaw(q) + v); if (team === season.team) moraleSync(); out.push(`${nm}: ${v >= 0 ? 'in better spirits' : 'mood took a hit'}`); }
    else if (k === 'cond') { q.cond = cl(condOf(q) + v); out.push(`${nm}: ${v >= 0 ? 'feeling fresher' : 'looking worn down'}`); }
    else if (k === 'attr') { if (q.raw && q.at && ATTRS[q.group]) { shiftAttrs(q, v * SCORE_K); rate(q); out.push(`${nm}: ${v >= 0 ? 'his game took a step up' : 'his game slipped'}`); } }
    else if (k === 'tv') { q.sagaTV = Math.max(0.5, Math.min(1.5, (q.sagaTV || 1) * v)); out.push(`${nm}: ${v > 1 ? 'stock rising around the league' : 'stock falling around the league'}`); }
    else if (k === 'susp') { q.susp = Math.max(q.susp || 0, v); out.push(`${nm}: facing a suspension`); }
    else if (k === 'inj') { if (q.inj && q.inj.weeks != null && !q.inj.season) { q.inj.weeks = Math.max(0, q.inj.weeks + v); out.push(`${nm}: ${v < 0 ? 'return moved up' : 'return pushed back'}`); } else if (v > 0 && team) { q.inj = { sev: 0, weeks: v }; out.push(`${nm}: banged up for a while`); } }
    else if (k === 'cut') { if (team) { faRelease(q, team); vacate(team, q); } }
    else if (k === 'retire') { if (team) vacate(team, q); else { const i = FA_POOL.indexOf(q); if (i >= 0) FA_POOL.splice(i, 1); } out.push(`${nm}: walked away from football`); }
  }
  if (out.length > 14) out.splice(0, out.length - 14);
  try { recalcTeamStars(); } catch (e) {}
}
// SAGA WATCH: a click on a saga = its story so far and what it changed
function sagaPop(a) {
  const def = arcDef(a), lines = [], dots = [];
  for (const h of a.hist) { dots.push(lines.length); lines.push(...wrapLines(`${h.wk >= 30 ? 'OFFSEASON' : 'WEEK ' + h.wk}, ${pstYear(h.yr)}: ${h.h}`, 54)); if (h.c) lines.push(...wrapLines(`   YOUR CALL: ${h.c}`, 54)); else if (h.auto) lines.push('   (it decided itself: nobody answered)'); }
  lines.push('', a.end ? 'THIS SAGA IS OVER.' : 'STILL DEVELOPING: more to come.');
  if (a.fx && a.fx.length && showOutcomes()) { lines.push('', 'WHAT IT CHANGED:'); for (const t of a.fx) lines.push(...wrapLines('- ' + t, 54)); }
  return scrollPop({ title: sagaTitle(def.name), lines, saga: { dots, end: !!a.end }, btns: [{ label: 'OK' }] });   // (saga = the pencil timeline down the left: a dot per entry)
}
// (EVENTS = the midweek decisions: a text table in js/00-text.js)

const SETTINGS = { weather: true, simDefense: false, scouts: true, contracts: true, deadline: true, vol: { players: 1, crowd: 1, sfx: 1, menu: 1, music: 1 }, autoSwitch: false, defHints: true, injuries: true, pracInjuries: true, difficulty: 'NORMAL', diffMode: 'preset', volume: 1, replays: 'BIG PLAYS', starHud: true, hideNames: false, hitboxes: false, hideTools: true, morale: true, quarterMin: 2, halftime: true, ht: { highlights: true, league: true, historic: true, qb: true, def: true, match: true }, pregame: true, pg: { historic: true, qb: true, def: true, match: true }, binds: {}, darkMode: false, cinema: false, simST: false, perfHud: false, netSim: 'OFF' };   // perfHud = the frame-time readout (DEBUG > FRAME TIMES, see PERF_HUD)   // cinema = CINEMATIC highlight reels (no UI over the field)   // simST = SIM SPECIAL TEAMS: your kickoffs, punts, field goals and kick returns are simulated (off = you play them)   // darkMode = grey menus (see `// --- dark mode`)   // quarterMin = minutes per quarter (1-8); binds = { action: key code } overrides (see BIND_ACTIONS)   // starHud = the Star Factor tips panel (H toggles; stays hidden in every game until H)
const SETTINGS_FACTORY = JSON.parse(JSON.stringify(SETTINGS));   // (the defaults, before the saved settings load: settings' RESET TO DEFAULTS)
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}); } catch (e) {}
SETTINGS.hitboxes = false; COLLIDE.show = false;   // (debug only: never saved or loaded, so it can't come back on by itself; the settings button / ` key flip it for this session)
if (SETTINGS.dynV !== 1) { SETTINGS.diffMode = 'dynamic'; SETTINGS.dynV = 1; }   // (new franchises default to dynamic difficulty: older saved settings get that once; existing saves keep their own level)
if (SETTINGS.namesV !== 1) { SETTINGS.hideNames = false; SETTINGS.namesV = 1; }   // (names are shown by default: a name setting saved before this goes back to shown)
if (SETTINGS.ktipsV !== 1) { SETTINGS.hideKeyTips = true; SETTINGS.ktipsV = 1; }   // (key tips are off by default: older saved settings get that once)
SETTINGS.difficulty = 'NORMAL';   // (every launch starts on NORMAL, whatever was saved last)
if (!SETTINGS.v) { SETTINGS.injuries = true; SETTINGS.v = 2; }   // (injuries now default on: older saved settings get them turned on once)
if (SETTINGS.v < 4) { SETTINGS.replays = 'BIG PLAYS'; SETTINGS.v = 4; }   // (replays now default to big plays: older saved settings get that once)
if (!REPLAY_MODES.includes(SETTINGS.replays)) SETTINGS.replays = 'BIG PLAYS';   // (the old ON REQUEST option is gone: the button is always there)
if (SETTINGS.liteMode === 'ON') SETTINGS.liteMode = 'PERFORMANCE'; else if (SETTINGS.liteMode === 'OFF') SETTINGS.liteMode = 'QUALITY';   // (the old performance-mode values; see gfxMode)
// Settings scopes: SETTINGS_DEF = the defaults (main menu / exhibitions / a new franchise, kept in localStorage); SETTINGS = the working copy.
// Inside a franchise save (inSave) the working copy is that save's own (stored in its world.settings); only GLOBAL_SET (volume, replays) is shared by all.
const GLOBAL_SET = ['volume', 'vol', 'replays', 'hideTools', 'darkMode', 'cinema', 'liteMode', 'fps', 'sideline', 'taunts', 'perfHud', 'netSim', 'netRelay', 'flashes', 'announcers', 'hideKeyTips', 'keyTipsShut', 'coachNotes', 'notesOff', 'shows'];
const showOutcomes = () => !SETTINGS.hideTools;   // (a decision's numbers / stakes / what it changed only show with the extra tools on, for debug; the story text always prints)
const devOn = () => typeof DEV === 'object' && !!DEV && !SETTINGS.hideTools;
const devOff = () => { if (typeof DEV === 'object' && DEV && DEV.off) DEV.off(); };   // (leaving a test: the dev tools drop every pin they set, tools shown or not)   // (dev build: js/16-dev.js defines DEV and is never copied to the site by make-site.ps1; call only from code that runs after load)
// per-device settings: their own key, never in SETTINGS / franchise saves, and cloud sync skips it. mobile = the MOBILE MODE override (unset = on for phones / tablets, off for PCs)
const DEVICE_KEY = 'pocketPasser.device';
const DEVICE = (() => { try { return JSON.parse(localStorage.getItem(DEVICE_KEY) || '{}') || {}; } catch (e) { return {}; } })();
const saveDevice = () => { try { localStorage.setItem(DEVICE_KEY, JSON.stringify(DEVICE)); } catch (e) {} };
delete SETTINGS.mobile;   // (older settings kept it here, where it synced to every device)
const SETTINGS_DEF = JSON.parse(JSON.stringify(SETTINGS));
const inSave = () => !!season && !exhibition && !(results && ['start', 'franchise', 'coach', 'test'].includes(results.screen));
const useDefaults = () => { for (const k of Object.keys(SETTINGS_DEF)) if (k !== 'difficulty' && k !== 'hitboxes') SETTINGS[k] = JSON.parse(JSON.stringify(SETTINGS_DEF[k])); };   // (a franchise's own settings out, the defaults back)
const saveSettings = () => {
  const mine = inSave();
  for (const k of Object.keys(SETTINGS)) if (!mine || GLOBAL_SET.includes(k)) SETTINGS_DEF[k] = JSON.parse(JSON.stringify(SETTINGS[k]));   // (menu: all of them are the defaults; in a save only the global ones leave it)
  SETTINGS_DEF.difficulty = 'NORMAL'; SETTINGS_DEF.hitboxes = false;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS_DEF)); } catch (e) {}
  if (mine) try { autosaveSoon(); } catch (e) {}   // (a changed setting also saves the franchise: never from the menu, where it would stamp the defaults onto the last save)
};
let setScope = false;
let setKeep = null;   // (a scrimmage of the loaded franchise (noCount: the matchup screen's SCRIMMAGE, a practice drill) runs on the menu defaults: the franchise's own settings wait here)
function setScopeMove(s) {   // frame(): inSave() changed to s
  if (!s) { setKeep = season && exhibition && !exhibition.world ? { set: JSON.parse(JSON.stringify(SETTINGS)), qs: QUARTER_SECS, season } : null; useDefaults(); QUARTER_SECS = SETTINGS.quarterMin * 60; return; }
  const K = setKeep; setKeep = null;
  if (!K || K.season !== season || exhibition) return;   // (only the same franchise, the scrimmage over)
  for (const k of Object.keys(SETTINGS)) if (!(k in K.set) && !GLOBAL_SET.includes(k)) delete SETTINGS[k];   // (the scrimmage's own exDiff goes; the global ones changed meanwhile stay)
  for (const k of Object.keys(K.set)) if (!GLOBAL_SET.includes(k)) SETTINGS[k] = K.set[k];
  QUARTER_SECS = K.qs;
}
// difficulty (franchise only; it never touches your team, only the other one):
// def = their defenders' speed / ball skills, rz = spread steps added to every rating of theirs on the field,
// sim = star edge for their simulated drives, hit = their hit stick / knockout odds x, fum = fumbles they force x,
// shed = how long their linemen stay blocked x (lower = they get past sooner), cover = coverage tightness x,
// drop = how often their DBs drop a pick x, stars = every other team shown (and simmed) at this star rating
// run = how well their front stops the run (x on the line's run-stopping), sim also scales how well their simmed
// offense / defense does (both ways: a simmed game of yours gets the same push against you)
// pick = x their DBs' interception tries, pbu = x their pass breakups / balls knocked out on the catch, punch = x their strip / punch-out tries
const DIFFICULTY = {
  BABY:    { def: 0.62, rz: -4,   sim: -5,   hit: 0.12, fum: 0.15, shed: 2.6,  cover: 0.62, drop: 3.5,  run: 0.55, stars: 0.5, brk: 2.6, pick: 0.3, pbu: 0.42, punch: 0.12 },   // (much much easier)
  EASY:    { def: 0.767, rz: -2.35, sim: -3.15, hit: 0.24, fum: 0.305, shed: 1.853, cover: 0.69, drop: 2.329, run: 0.672, brk: 1.921, pick: 0.43, pbu: 0.52, punch: 0.273 },   // (halfway between BABY and NORMAL: geometric, rz / sim arithmetic)
  NORMAL:  { def: 0.95, rz: -0.7, sim: -1.3, hit: 0.48, fum: 0.62, shed: 1.32, cover: 0.76, drop: 1.55,  run: 0.82, brk: 1.42, pick: 0.6, pbu: 0.66, punch: 0.62 },   // (easier again, twice: their defense covers, picks, hits and strips noticeably less)
  HARD:    { def: 1.09, rz: 0.7,  sim: 1.05, hit: 1.3,  fum: 1.1,  shed: 1.22, cover: 1.24, drop: 0.68, run: 1.14, brk: 0.78, pick: 1.25, pbu: 1.15, punch: 1.2 },
  EXTREME: { def: 1.16, rz: 1.5,  sim: 2.2,  hit: 1.8,  fum: 1.2,  shed: 1.15, cover: 1.5,  drop: 0.42, run: 1.26, brk: 0.72, pick: 1.5,  pbu: 1.3,  punch: 1.45 },
  UNFAIR:  { def: 1.42, rz: 4,    sim: 6,    hit: 3,    fum: 1.8,  shed: 1.05, cover: 1.95, drop: 0.14, run: 1.6, stars: 6, brk: 0.55, pick: 2.5, pbu: 2,   punch: 2.3 },   // (PLAYBOOK LEGEND made much harder)
};   // brk = x how often YOUR break-tackle moves (juke, spin, truck, stiff arm) beat a tackle (flipped on defense: their runner's)
// the hard side of the dice rolls (hit / pick / punch / fum / pbu) is capped at x NORMAL, drop floored at x NORMAL: difficulty should feel fair, not lucky
const DIFF_LUCK_CAP = { keys: ['hit', 'pick', 'punch', 'fum', 'pbu'], HARD: 1.2, EXTREME: 1.35, UNFAIR: 1.5, od: 1.6, drop: { HARD: 0.83, EXTREME: 0.74, UNFAIR: 0.65, od: 0.6 } };
for (const L of ['HARD', 'EXTREME', 'UNFAIR']) { const r = DIFFICULTY[L], n = DIFFICULTY.NORMAL; for (const k of DIFF_LUCK_CAP.keys) r[k] = Math.min(r[k], n[k] * DIFF_LUCK_CAP[L]); r.drop = Math.max(r.drop, n.drop * DIFF_LUCK_CAP.drop[L]); }
// (your defense keeps its own easy end for these: the table's softer one is for the passing you face)
const DIFF_DEF_EASY = { BABY: { cover: 0.45, pick: 0.12, pbu: 0.25 }, EASY: { cover: 0.585, pick: 0.268, pbu: 0.406 } };
const DIFF_ONE = { def: 1, rz: 0, sim: 0, hit: 1, fum: 1, shed: 1, cover: 1, drop: 1, run: 1, brk: 1, pick: 1, pbu: 1, punch: 1 };   // (untouched: the tutorial, a user-controlled defender in two-player)
// --- difficulty sliders: one table, one resolver (diffLvl reads it; gameplay never reads the menu state).
// Difficulty never touches ratings, stars or coaches: only margin for error, resources / rules, information and game context.
// Each row: e = value at D=0 (easiest), n = NEUTRAL (D=0.5 = today's NORMAL exactly), h = value at D=1 (hardest), lo/hi = slider range,
// w = weight (how far D pulls it: 1 = full, 0.5 = half as far), side = 'both' (your team and theirs, same multiplier) | 'you' | 'them'.
// legacy rows take their points from DIFFICULTY (BABY..UNFAIR at DIFF_D), so the old levels are slider values at those D's.
const DIFF_SHOW = { BABY: 'DOODLE', EASY: 'ROOKIE', NORMAL: 'PRO', HARD: 'VETERAN', EXTREME: 'ALL-PRO', UNFAIR: 'PLAYBOOK LEGEND' };   // (what each level is CALLED on screen; the keys stay the saved / internal ids)
const dn = k => DIFF_SHOW[k] || k;
const DIFF_D = { BABY: 0, EASY: 0.25, NORMAL: 0.5, HARD: 0.7, EXTREME: 0.85, UNFAIR: 1 };   // (each preset as a difficulty index D)
const DIFF_XS = Object.values(DIFF_D);
const DIFF_NAMES = Object.keys(DIFF_D);
const DIFF_SLIDERS = [
  // pace and rules
  { key: 'speed',    group: 'PACE AND RULES', label: 'GAME SPEED',        side: 'both', e: 1, n: 1,   h: 1, lo: 0.5, hi: 1.5, step: 0.05, w: 1, fmt: 'x', ends: ['EASY', 'HARD'] },
  { key: 'audibles', group: 'PACE AND RULES', label: 'AUDIBLES',          side: 'you',  e: 1.5, n: 1,   h: 0.6,  lo: 0.4, hi: 2,   step: 0.1,  w: 1, fmt: 'x', note: 'x the PLAYER QB awareness limit' },
  // (the old SPEED popup in settings: how fast each side's players run, on top of their ratings)
  { key: 'youSpd',   group: 'PACE AND RULES', label: 'PLAYER SPEED',      side: 'you',  e: 1, n: 1, h: 1, lo: 0.8, hi: 1.5, step: 0.05, w: 1, fmt: 'x', fixed: 1, ends: ['HARD', 'EASY'], note: 'PLAYER team runs faster / slower' },
  { key: 'cpuSpd',   group: 'PACE AND RULES', label: 'CPU SPEED',         side: 'them', e: 0.9, n: 1, h: 1.2, lo: 0.8, hi: 1.5, step: 0.05, w: 1, fmt: 'x', ends: ['EASY', 'HARD'], note: 'CPU players run faster / slower' },
  // blocking (the OL): your line's pass / run blocking, and the CPU's when you play their drives
  { key: 'shed',     group: 'BLOCKING', label: 'PLAYER PASS BLOCK', legacy: 1, side: 'you', lo: 0.5, hi: 1.6, step: 0.05, w: 1, fmt: 'x', note: 'OL holds rushers longer' },
  { key: 'runBlk',   group: 'BLOCKING', label: 'PLAYER RUN BLOCK',  side: 'you',  e: 1.3, n: 1, h: 0.7, lo: 0.5, hi: 1.5, step: 0.05, w: 1, fmt: 'x', note: 'OL opens bigger run holes' },
  { key: 'cpuPass',  group: 'BLOCKING', label: 'CPU PASS BLOCK',    side: 'them', e: 0.7, n: 1, h: 1.3, lo: 0.5, hi: 1.5, step: 0.05, w: 1, fmt: 'x', note: 'CPU OL when the PLAYER is on defense' },
  { key: 'cpuRun',   group: 'BLOCKING', label: 'CPU RUN BLOCK',     side: 'them', e: 0.7, n: 1, h: 1.3, lo: 0.5, hi: 1.5, step: 0.05, w: 1, fmt: 'x', note: 'CPU OL when the PLAYER is on defense' },
  // margin for error (both teams unless noted)
  { key: 'youCatch', group: 'MARGIN FOR ERROR', label: 'PLAYER CATCHING',   side: 'you',  e: 1.35,  n: 1, h: 0.85, o: 0.80, step: 0.05, w: 1, fmt: 'x', note: 'fewer drops (was CATCH TOLERANCE)' },
  { key: 'youCont',  group: 'MARGIN FOR ERROR', label: 'CONTESTED CATCHES', side: 'you',  e: 2,    n: 1, h: 1, o: 1, step: 0.05, w: 1, fmt: 'x', note: 'win more balls with a man on you' },
  { key: 'cpuCatch', group: 'MARGIN FOR ERROR', label: 'CPU CATCHING',      side: 'them', e: 0.92, n: 1, h: 1.08, o: 1.12, step: 0.05, w: 1, fmt: 'x', note: 'CPU receivers drop fewer' },
  { key: 'youAwr',   group: 'MARGIN FOR ERROR', label: 'PLAYER AWARENESS',  side: 'you',  e: 1.15, n: 1, h: 0.9,  o: 0.85, step: 0.05, w: 1, fmt: 'x', note: 'how much AWARENESS pays off' },
  { key: 'cpuAwr',   group: 'MARGIN FOR ERROR', label: 'CPU AWARENESS',     side: 'them', e: 0.85, n: 1, h: 1.12, o: 1.2,  step: 0.05, w: 1, fmt: 'x', note: "CPU QB feel, reads, ball tracking, QB's eyes" },
  { key: 'cpuAcc',   group: 'MARGIN FOR ERROR', label: 'CPU QB ACCURACY',   side: 'them', e: 0.88, n: 1, h: 1.1,  o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'tighter CPU throws' },
  // CPU PASSING / RUNNING = a smarter CPU QB and receivers (behaviour only, never ratings)
  { key: 'cpuArm',   group: 'MARGIN FOR ERROR', label: 'CPU QB ARM',            side: 'them', e: 0.9, n: 1, h: 1.12, step: 0.02, w: 1, fmt: 'x', note: 'x how far the CPU QB can throw' },
  { key: 'cpuInt',   group: 'MARGIN FOR ERROR', label: 'CPU INT AVOIDANCE',     side: 'them', e: 0.7, n: 1, h: 1.35, step: 0.05, w: 1, fmt: 'x', note: 'CPU QB forces fewer throws into coverage' },
  { key: 'cpuRte',   group: 'MARGIN FOR ERROR', label: 'CPU ROUTE RUNNING',     side: 'them', e: 0.7, n: 1, h: 1.3,  step: 0.05, w: 1, fmt: 'x', note: 'CPU receivers run cleaner routes' },
  { key: 'cpuMvTry', group: 'MARGIN FOR ERROR', label: 'CPU MOVE TRIES',        side: 'them', e: 0.7, n: 1, h: 1.35, step: 0.05, w: 1, fmt: 'x', note: 'x how often CPU runners try a move' },
  { key: 'cpuBrk',   group: 'MARGIN FOR ERROR', label: 'CPU BREAK TACKLES', side: 'them', e: 0.9,  n: 1, h: 1.1,  o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU runner moves beat tackles' },
  { key: 'cpuSec',   group: 'MARGIN FOR ERROR', label: 'CPU BALL SECURITY', side: 'them', e: 0.9,  n: 1, h: 1.1,  o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU carriers fumble less' },
  { key: 'kMeter',   group: 'KICKING', label: 'METER SPEED',               side: 'you',  e: 0.9,  n: 1, h: 1.1,  o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER kick meters run faster' },
  { key: 'kSweet',   group: 'KICKING', label: 'SWEET SPOT SIZE',           side: 'you',  e: 1.1,  n: 1, h: 0.9,  o: 0.85, step: 0.05, w: 1, fmt: 'x', note: 'the green window on PLAYER kicks' },
  { key: 'cpuKAcc',  group: 'KICKING', label: 'CPU KICKER ACCURACY',       side: 'them', e: 0.9,  n: 1, h: 1.1,  o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU field goals / extra points' },
  { key: 'tackTol',  group: 'MARGIN FOR ERROR', label: 'TACKLE TOLERANCE',  side: 'both', e: 1.15, n: 1, h: 0.88, lo: 0.7, hi: 1.4, step: 0.05, w: 1, fmt: 'x', note: 'how often a move beats a tackle, both teams' },
  { key: 'fum',      group: 'MARGIN FOR ERROR', label: 'FUMBLES FORCED',    legacy: 1, side: 'them', lo: 0.3, hi: 1.6, step: 0.05, w: 1, fmt: 'x' },
  { key: 'punch',    group: 'MARGIN FOR ERROR', label: 'STRIPS / PUNCH-OUTS', legacy: 1, side: 'them', lo: 0.3, hi: 1.8, step: 0.05, w: 1, fmt: 'x' },
  { key: 'pick',     group: 'MARGIN FOR ERROR', label: 'INTERCEPTION TRIES', legacy: 1, side: 'them', lo: 0.3, hi: 1.9, step: 0.05, w: 1, fmt: 'x' },
  { key: 'pbu',      group: 'MARGIN FOR ERROR', label: 'BREAKUPS / KNOCKOUTS', legacy: 1, side: 'them', lo: 0.4, hi: 1.6, step: 0.05, w: 1, fmt: 'x' },
  { key: 'hit',      group: 'MARGIN FOR ERROR', label: 'BIG HITS',          legacy: 1, side: 'them', lo: 0.3, hi: 2.4, step: 0.05, w: 1, fmt: 'x' },
  { key: 'cover',    group: 'MARGIN FOR ERROR', label: 'COVERAGE TIGHTNESS', legacy: 1, side: 'them', lo: 0.6, hi: 1.7, step: 0.05, w: 1, fmt: 'x' },
  { key: 'qbIQ',     group: 'MARGIN FOR ERROR', label: 'CPU QB DECISIONS',  side: 'them', e: 0.6, n: 1, h: 1.35, lo: 0.5, hi: 1.5, step: 0.05, w: 1, fmt: 'x', note: 'how well the CPU QB reads it: fewer misreads, better targets' },
  { key: 'cpuCov',   group: 'MARGIN FOR ERROR', label: 'CPU COVERAGE',      side: 'them', e: 0.875, n: 1, h: 1.3, lo: 0.5, hi: 1.5, step: 0.05, w: 1, fmt: 'x', note: 'CPU DBs vs speed: cushion, early hip turn, reaction' },
  { key: 'drop',     group: 'MARGIN FOR ERROR', label: 'DB DROPPED PICKS',  legacy: 1, side: 'them', lo: 0.2, hi: 2.1, step: 0.05, w: 1, fmt: 'x' },
  { key: 'brk',      group: 'MARGIN FOR ERROR', label: 'PLAYER BROKEN TACKLES', legacy: 1, side: 'you', lo: 0.4, hi: 1.7, step: 0.05, w: 1, fmt: 'x', note: 'juke / spin / truck / stiff arm' },
  { key: 'sim',      group: 'MARGIN FOR ERROR', label: 'SIMULATED DRIVES',  legacy: 1, side: 'them', lo: -3, hi: 4.2, step: 0.1, w: 1, fmt: 'n', note: 'edge for CPU simmed drives' },
  { key: 'injK',     group: 'MARGIN FOR ERROR', label: 'INJURY FREQUENCY',  side: 'both', e: 0.6, n: 1, h: 1.5, lo: 0.3, hi: 2, step: 0.1, w: 1, fmt: 'x', when: 'injuries', note: 'only with INJURIES on' },
  { key: 'wxK',      group: 'MARGIN FOR ERROR', label: 'WEATHER SEVERITY',  side: 'both', e: 0.6, n: 1, h: 1.4, lo: 0.3, hi: 1.8, step: 0.1, w: 1, fmt: 'x', when: 'weather', note: 'only with WEATHER on' },
  // PLAYER PASSING = the CPU's backers and DBs get smarter (behaviour and timing only, never ratings; CPU men only via cpuDK)
  { key: 'dbReact',  group: 'PASSING', label: 'CPU DB REACTION',        side: 'them', e: 1.15, n: 1, h: 0.65, step: 0.05, w: 1, fmt: 'x', note: 'x CPU cover men reaction time to the throw' },
  { key: 'dbRec',    group: 'PASSING', label: 'CPU DB RECOVERY',        side: 'them', e: 0.9,  n: 1, h: 1.3,  step: 0.05, w: 1, fmt: 'x', note: 'beaten CPU cover men get back on top sooner' },
  { key: 'lbRead',   group: 'PASSING', label: 'CPU LB READS',           side: 'them', e: 0.7,  n: 1, h: 1.3,  step: 0.05, w: 1, fmt: 'x', note: 'CPU backers read run or pass sooner' },
  { key: 'eyesRd',   group: 'PASSING', label: 'CPU READ QB EYES',       side: 'them', e: 0.8,  n: 1, h: 1.2,  step: 0.05, w: 1, fmt: 'x', note: 'CPU cover men read your aim a little better' },
  { key: 'fakeBite', group: 'PASSING', label: 'CPU FAKE BITES',         side: 'them', e: 1.2,  n: 1, h: 0.6,  step: 0.05, w: 1, fmt: 'x', note: 'x how often CPU cover men bite on fakes' },
  { key: 'tkCon',    group: 'PASSING', label: 'CPU TACKLE CONSISTENCY', side: 'them', e: 1.25, n: 1, h: 0.8,  step: 0.05, w: 1, fmt: 'x', note: 'x CPU plain missed tackles (moves untouched)' },
  { key: 'dbStum',   group: 'PASSING', label: 'CPU DEFENDER STUMBLES',  side: 'them', e: 1.15, n: 1, h: 0.6,  step: 0.05, w: 1, fmt: 'x', note: 'x how often CPU defenders stumble on cuts' },
  { key: 'thrWin', group: 'PASSING', label: 'THROW ACCURACY WINDOW', side: 'you', e: 1.15, n: 1, h: 0.9, o: 0.85, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER off-target throws stray less' },
  { key: 'thrPress', group: 'PASSING', label: 'THROW UNDER PRESSURE', side: 'you', e: 0.25, n: 1, h: 1.35, o: 1.5, step: 0.05, w: 1, fmt: 'x', note: 'spray on a rushed / hit PLAYER throw' },
  { key: 'rushSpd',  group: 'PASSING', label: 'CPU PASS RUSH SPEED', side: 'them', e: 0.8, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU rushers on your dropback' },
  { key: 'rushMv', group: 'PASSING', label: 'CPU PASS RUSH MOVES', side: 'them', e: 0.9, n: 1, h: 1.25, o: 1.35, step: 0.05, w: 0.35, fmt: 'x', note: 'CPU rushers win sooner' },
  { key: 'blitz', group: 'PASSING', label: 'CPU BLITZ FREQUENCY', side: 'them', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 0.35, fmt: 'x', note: 'how often the CPU defense blitzes' },
  { key: 'disg', group: 'PASSING', label: 'CPU DISGUISE', side: 'them', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU blitzers show it later' },
  { key: 'mvWin', group: 'RUNNING', label: 'MOVE TIMING WINDOW', side: 'you', e: 2, n: 1, h: 0.65, o: 0.6, step: 0.05, w: 1, fmt: 'x', note: 'wider window for juke / spin / truck / stiff arm / hurdle' },
  { key: 'pursuit', group: 'RUNNING', label: 'CPU PURSUIT ANGLES', side: 'them', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU tacklers take better angles' },
  { key: 'cpuCall', group: 'PASSING', label: 'CPU PLAY-CALLING', side: 'them', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU calls fit down and distance' },
  { key: 'kAim', group: 'KICKING', label: 'KICKOFF AND PUNT AIM', side: 'you', e: 1.1, n: 1, h: 0.9, o: 0.85, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER kicks land nearer the reticle' },
  { key: 'kIce', group: 'KICKING', label: 'ICING STRENGTH', side: 'you', e: 0.8, n: 1, h: 1.2, o: 1.25, step: 0.05, w: 1, fmt: 'x', note: 'nerves on an iced PLAYER kick' },
  { key: 'kProt', group: 'KICKING', label: 'KICK PROTECTION', side: 'you', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'CPU rushers beat PLAYER kick blocks' },
  { key: 'cpuKRng', group: 'KICKING', label: 'CPU KICKER RANGE', side: 'them', e: 0.95, n: 1, h: 1.05, o: 1.06, step: 0.05, w: 1, fmt: 'x', note: 'CPU field goal range' },
  { key: 'cpuPunt', group: 'KICKING', label: 'CPU PUNT DISTANCE', side: 'them', e: 0.95, n: 1, h: 1.05, o: 1.06, step: 0.05, w: 1, fmt: 'x', note: 'CPU punts: longer, so more hang' },
  { key: 'youBlock', group: 'KICKING', label: 'PLAYER BLOCK CHANCES', side: 'you', e: 1.2, n: 1, h: 0.8, o: 0.75, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER rush on CPU kicks' },
  { key: 'youRet', group: 'RETURNS', label: 'PLAYER RETURNS', side: 'you', e: 1.1, n: 1, h: 0.9, o: 0.85, step: 0.05, w: 1, fmt: 'x', note: 'CPU cover men slower on PLAYER returns' },
  { key: 'cpuRet', group: 'RETURNS', label: 'CPU RETURNS', side: 'them', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER cover men slower on CPU returns' },
  { key: 'muff', group: 'RETURNS', label: 'MUFFS AND BOUNCES', side: 'both', e: 0.8, n: 1, h: 1.2, o: 1.25, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER returners muff more, CPU less' },
  { key: 'onside', group: 'RETURNS', label: 'ONSIDE RECOVERIES', side: 'you', e: 1.1, n: 1, h: 0.9, o: 0.85, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER hands on an onside kick' },
  { key: 'stam', group: 'PACE AND RULES', label: 'STAMINA DRAIN', side: 'you', e: 0.9, n: 1, h: 1.1, o: 1.15, step: 0.05, w: 1, fmt: 'x', note: 'PLAYER team tires faster' },
  // penalties (GAME RULES: no master, presets / adaptive never move them; only shown lit while penalties are on, see REF / flagsOn)
  { key: 'flags',   group: 'PACE AND RULES', label: 'PENALTIES: ALL',      side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'x every flag' },
  { key: 'flHold',  group: 'PACE AND RULES', label: 'HOLDING',             side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'run and pass blocking' },
  { key: 'flDpi',   group: 'PACE AND RULES', label: 'DEF. PASS INTERFERENCE', side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'early contact on the target' },
  { key: 'flOpi',   group: 'PACE AND RULES', label: 'OFF. PASS INTERFERENCE', side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'receiver shoves off' },
  { key: 'flRough', group: 'PACE AND RULES', label: 'ROUGHING THE PASSER',  side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'late hits on the QB' },
  { key: 'flOff',   group: 'PACE AND RULES', label: 'OFFSIDE',              side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'jumping early' },
  { key: 'flFalse', group: 'PACE AND RULES', label: 'FALSE START',          side: 'both', e: 1, n: 1, h: 1, lo: 0, hi: 3, step: 0.1, w: 1, fmt: 'x', fixed: 1, when: () => refSet('penalties'), ends: ['FEWER', 'MORE'], note: 'moving before the snap' },
  // X-Factors (both teams)
  { key: 'xfEaseY',  group: 'STAR FACTORS', label: 'PLAYER STAR FACTOR ACTIVATION', side: 'you',  e: 1.3, n: 1, h: 0.7, lo: 0.4, hi: 1.8, step: 0.05, w: 1, fmt: 'x', note: 'higher = your stars get in the zone sooner' },
  { key: 'xfDurY',   group: 'STAR FACTORS', label: 'PLAYER STAR FACTOR DURATION',   side: 'you',  e: 1.3, n: 1, h: 0.7, lo: 0.4, hi: 1.8, step: 0.05, w: 1, fmt: 'x', note: 'higher = harder to knock your stars out' },
  { key: 'xfEaseC',  group: 'STAR FACTORS', label: 'CPU STAR FACTOR ACTIVATION',    side: 'them', e: 0.7, n: 1, h: 1.3, lo: 0.4, hi: 1.8, step: 0.05, w: 1, fmt: 'x', note: 'higher = CPU stars get in the zone sooner' },
  { key: 'xfDurC',   group: 'STAR FACTORS', label: 'CPU STAR FACTOR DURATION',      side: 'them', e: 0.7, n: 1, h: 1.3, lo: 0.4, hi: 1.8, step: 0.05, w: 1, fmt: 'x', note: 'higher = harder to knock CPU stars out' },
  // assists (yours only)
  { key: 'astDef',   group: 'ASSISTS', label: 'DEFENDER ASSIST',  side: 'you', e: 1.5, n: 1, h: 0.5, lo: 0, hi: 2, step: 0.1, w: 1, fmt: 'x', note: 'ball-path, pick magnet, wrap-up help' },
  { key: 'astThrow', group: 'ASSISTS', label: 'THROW ASSIST',     side: 'you', e: 1.5, n: 1, h: 0.5, lo: 0, hi: 2, step: 0.1, w: 1, fmt: 'x', note: 'misses steered away from other receivers' },
  // information (yours only; scales on top of the awareness reveals)
  { key: 'info',     group: 'INFORMATION', label: 'HINTS SHOWN',  side: 'you', e: 1, n: 1, h: 0.5, lo: 0, hi: 1, step: 0.1, w: 1, fmt: 'x', note: 'share of coverage / blitz / OPEN hints shown' },
];
for (const s of DIFF_SLIDERS) if (s.legacy) { s.pts = DIFF_NAMES.map(k => DIFFICULTY[k][s.key] ?? DIFFICULTY.NORMAL[s.key]); s.e = s.pts[0]; s.n = DIFFICULTY.NORMAL[s.key]; s.h = s.pts[s.pts.length - 1]; }
for (const s of DIFF_SLIDERS) if (DIFF_DEF_EASY.BABY[s.key] != null) s.def = { ...s, pts: DIFF_NAMES.map((k, i) => DIFF_DEF_EASY[k] ? DIFF_DEF_EASY[k][s.key] : s.pts[i]) };
// master sliders: one D (0 .. DYN.hi, 0.5 = PRO) per area moves every slider with that `m`; sliders with no master = GAME RULES
const DIFF_MASTERS = [
  { id: 'pp', label: 'PLAYER PASSING', keys: ['shed', 'cover', 'cpuCov', 'pick', 'pbu', 'drop', 'youCatch', 'youCont', 'youAwr', 'thrWin', 'thrPress', 'rushSpd', 'rushMv', 'blitz', 'disg', 'dbReact', 'dbRec', 'lbRead', 'eyesRd', 'fakeBite', 'tkCon', 'dbStum'] },
  { id: 'pr', label: 'PLAYER RUNNING', keys: ['runBlk', 'brk', 'mvWin', 'hit', 'fum', 'punch', 'pursuit'] },
  { id: 'cp', label: 'CPU PASSING', keys: ['qbIQ', 'cpuPass', 'cpuCatch', 'cpuAwr', 'cpuAcc', 'cpuCall', 'cpuArm', 'cpuInt', 'cpuRte'] },
  { id: 'cr', label: 'CPU RUNNING', keys: ['cpuRun', 'cpuBrk', 'cpuSec', 'cpuMvTry'] },
  { id: 'pk', label: 'PLAYER KICKING', keys: ['kMeter', 'kSweet', 'kAim', 'kIce', 'kProt'] },
  { id: 'ck', label: 'CPU KICKING', keys: ['cpuKAcc', 'cpuKRng', 'cpuPunt', 'youBlock'] },
  { id: 'rc', label: 'RETURNS AND COVERAGE', keys: ['youRet', 'cpuRet', 'muff', 'onside'] },
  { id: 'hi', label: 'HELP AND INFORMATION', keys: ['astThrow', 'astDef', 'info', 'audibles'] },
];
const DIFF_MIDS = DIFF_MASTERS.map(M => M.id);
const DYN_IDS = ['pp', 'pr', 'cp', 'cr'];   // (the masters adaptive judges; hi / GAME RULES follow their average)
const DYN_PIN = ['pk', 'ck', 'rc'];         // (special teams: adaptive leaves them at PRO, D 0.5 = a no-op, and never judges kicks)
let DIFF_MENU = false;   // (the difficulty page drawn in the menus: adaptive shows its default start, not a franchise's masters)
for (const M of DIFF_MASTERS) for (const k of M.keys) { const s = DIFF_SLIDERS.find(q => q.key === k); if (s) s.m = M.id; }
// bar range per slider: [lo, hi] as multiples of NORMAL (`sim`: offsets from it); anything not listed runs 0.5x - 1.5x. Wide enough for every preset.
// x how far e / h / o sit from n (applied once at load, before the bar ranges): each master step means more. Not listed = DIFF_GAIN_M on a master
// (thrPress / rushSpd are set by hand: 1), else 1. DIFF_HARD = x the hard side (h / o) only of the behaviour sliders: harder through play, not dice.
const DIFF_GAIN = { cpuAcc: 3.5, cpuBrk: 3.5, cpuSec: 3.5, disg: 3.5, pursuit: 3.5, cpuCall: 3.5, cpuCatch: 3.5, youCatch: 2.6, youCont: 1, youAwr: 2.6, cpuAwr: 2.6, thrWin: 2.6, thrPress: 1, rushSpd: 1 }, DIFF_GAIN_M = 1.6;
const DIFF_HARD = { k: 1.5, keys: ['dbReact', 'dbRec', 'lbRead', 'eyesRd', 'fakeBite', 'tkCon', 'dbStum', 'cpuCov', 'pursuit', 'qbIQ', 'cpuAcc', 'cpuInt', 'cpuRte', 'cpuCall', 'mvWin'] };
for (const s of DIFF_SLIDERS) { const g = DIFF_GAIN[s.key] ?? (s.m ? DIFF_GAIN_M : 1); if (g === 1 || s.legacy || s.fixed) continue; s.e = s.n + (s.e - s.n) * g; s.h = s.n + (s.h - s.n) * g; if (s.o != null) s.o = s.n + (s.o - s.n) * g; }
const DIFF_BAR = { hit: [0.2, 7], pick: [0.1, 5], punch: [0.1, 4.5], fum: [0.2, 3.5], pbu: [0.25, 3.5], cover: [0.5, 3], drop: [0, 2.5], shed: [0.2, 2], brk: [0.1, 2],
  runBlk: [0.5, 1.5], cpuPass: [0.5, 1.5], cpuRun: [0.5, 1.5], qbIQ: [0.5, 1.75], cpuCov: [0.5, 1.5], youCatch: [0.6, 1.5], youCont: [0.7, 2], cpuCatch: [0.6, 1.4], mvWin: [0.5, 2.1], youAwr: [0.5, 1.5], cpuAwr: [0.5, 1.5], thrWin: [0.5, 1.5], cpuAcc: [0.5, 1.5], tackTol: [0.75, 1.25],
  astDef: [0, 2], astThrow: [0, 2], audibles: [0.25, 2], info: [0, 1], xfEaseY: [0.5, 1.5], xfDurY: [0.5, 1.5], xfEaseC: [0.5, 1.5], xfDurC: [0.5, 1.5], injK: [0.25, 2], wxK: [0.25, 2], cpuSpd: [0.8, 1.5], thrPress: [0.25, 1.5], sim: [-4, 9] };
// overdrive: the value at D = DYN.hi (adaptive only; presets stop at D = 1). A slider not listed holds its D = 1 value past 1.
const DIFF_OD = { hit: 0.77, fum: 0.99, punch: 0.99, pick: 0.96, pbu: 1.06, cover: 2.15, drop: 0.93, shed: 0.98, brk: 0.5, sim: 7.5, runBlk: 0.6, cpuPass: 1.45, cpuRun: 1.45,
  qbIQ: 1.55, cpuCov: 1.45, tackTol: 0.84, astDef: 0.25, astThrow: 0.25, info: 0.3, audibles: 0.5 };
for (const s of DIFF_SLIDERS) {
  if (DIFF_OD[s.key] != null) s.o = DIFF_OD[s.key];
  if (s.fixed) continue;
  if (DIFF_HARD.keys.includes(s.key)) { s.h = Math.max(0.02 * s.n, s.n + (s.h - s.n) * DIFF_HARD.k); if (s.o != null) s.o = Math.max(0.02 * s.n, s.n + (s.o - s.n) * DIFF_HARD.k); }   // (a multiplier never reaches 0)
  const b = DIFF_BAR[s.key] || [0.5, 1.5];
  if (s.key === 'sim') { s.lo = s.n + b[0]; s.hi = s.n + b[1]; } else { s.lo = s.n * b[0]; s.hi = s.n * b[1]; }
  if (!s.legacy) for (const f of ['e', 'h', 'o']) if (s[f] != null) { s.lo = Math.min(s.lo, s[f]); s.hi = Math.max(s.hi, s[f]); }   // (the bar widens to every stretched point: no clamp cuts a preset)
}
const diffMastersAt = D => Object.fromEntries(DIFF_MIDS.map(id => [id, D]));
const diffMLim = v => Math.max(0, Math.min(DYN.hi, +v));
const DIFF_X = DIFF_SLIDERS.filter(s => !s.legacy);   // (the sliders diffLvl adds on top of the old fields)
Object.assign(DIFF_ONE, Object.fromEntries(DIFF_X.map(s => [s.key, s.n])));
const lerpPts = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
const DIFF_EASY = { pow: 2.4, m: { pp: 1, cp: 1, cr: 1 } };   // A12: coverage (pp) and CPU offense (cp / cr) sliders stay near their easy end low down: below D 0.5 the slider's own D is (D / 0.5)^pow x 0.5 (D 0 / 0.5 / 1 unchanged, so presets keep their values)
const diffSliderAt = (s, D) => {
  let d = Math.max(0, Math.min(DYN.hi, 0.5 + (D - 0.5) * s.w));
  if (d < 0.5 && DIFF_EASY.m[s.m]) d = 0.5 * Math.pow(d / 0.5, DIFF_EASY.pow);
  const at1 = s.pts ? s.pts[s.pts.length - 1] : s.h;
  if (d > 1) return s.o == null ? at1 : at1 + (s.o - at1) * (d - 1) / (DYN.hi - 1);   // (overdrive: D = 1 .. DYN.hi lerps to the slider's `o`)
  return s.pts ? lerpPts(DIFF_XS, s.pts, d) : lerpPts([0, 0.5, 1], [s.e, s.n, s.h], d);
};
// per-franchise difficulty state (saved in the save's `diff`): mode 'dynamic' | 'preset' (SETTINGS.difficulty) | 'custom' (sliders)
const DIFF_XF_MIG = [['xfEase', 'xfEaseY', 'xfEaseC'], ['xfDur', 'xfDurY', 'xfDurC']];   // (STAR FACTOR sliders split by side: an old value goes into both)
function diffMig(sl) { for (const [o, a, b] of DIFF_XF_MIG) { if (isFinite(sl[o])) for (const k of [a, b]) if (!isFinite(sl[k])) sl[k] = +sl[o]; delete sl[o]; } delete sl.xfMax; if (isFinite(sl.catchTol)) { for (const k of ['youCatch', 'cpuCatch']) if (!isFinite(sl[k])) sl[k] = +sl.catchTol; delete sl.catchTol; } return sl; }   // (CATCH TOLERANCE split in two: an old value goes into both)
const diffNew = () => ({ v: 1, mode: ['dynamic', 'custom'].includes(SETTINGS.diffMode) ? SETTINGS.diffMode : 'preset', preset: 'NORMAL', sliders: diffMig({ ...(SETTINGS.diffSliders || {}) }), masters: { ...diffMastersAt(0.5), ...(SETTINGS.diffMasters || {}) }, dyn: { D: DYN_START, S: 0.5, games: 0, years: 0, lossRun: 0, sD: DYN_START, history: [], M: Object.fromEntries(DYN_IDS.map(id => [id, DYN_START])), P: Object.fromEntries(DYN_IDS.map(id => [id, dynPfresh()])), ev: 0, last: null } });
var DYN_START = 0.1;   // (a new franchise's dynamic difficulty starts this low: lenient)
let DIFFV = diffNew();
// (a scrimmage may be CUSTOM: its own sliders / masters live in SETTINGS.exDiff, set from the settings' difficulty page; no adaptive)
const exDiff = () => SETTINGS.exDiff || (SETTINGS.exDiff = { mode: 'preset', sliders: {}, masters: diffMastersAt(0.5) });
const exCustom = () => !!exhibition && !exhibition.lg && !tut && exDiff().mode === 'custom';   // (online: the host's own sliders; the guest's are never read, the host runs the game)
const diffLive = () => exhibition ? exDiff() : DIFFV;   // (where the custom sliders / masters the game reads come from)
const diffMode = () => exCustom() ? 'custom' : tut || exhibition || !season ? 'preset' : DIFFV.mode;   // (the tutorial, exhibitions and the menus are always a preset: NORMAL; a scrimmage may be CUSTOM)
const diffD = () => exhibition && exhibition.dD != null ? exhibition.dD : diffMode() === 'dynamic' ? dynNow() : diffMode() === 'custom' ? 0.5 : (DIFF_D[curDiff()] ?? 0.5);
const diffNearest = D => DIFF_NAMES.reduce((a, k) => Math.abs(DIFF_D[k] - D) < Math.abs(DIFF_D[a] - D) ? k : a, 'NORMAL');
// the resolved value of every slider right now (custom: the chosen one, else neutral)
const diffLim = (s, v) => Math.max(s.lo, Math.min(s.hi, v));   // (clamped to the slider's range, never rounded: a neutral stays exactly neutral)
// a master's D: preset / dynamic = the mode's one D (splits dynamic), custom = DIFFV.masters (0.5 if unset)
const diffMasterD = (id, m, D, ms) => { const v = diffMasterD0(id, m, D, ms), o = typeof ftMarginD === 'function' ? ftMarginD(id) : 0; return o ? Math.max(0, Math.min(DYN.hi, v + o)) : v; };   // (the rookie's game 1 leans each quarter by the score: ftMarginD)
const diffMasterD0 = (id, m = diffMode(), D = diffD(), ms = diffLive().masters) => m === 'custom' ? (ms && ms[id] != null ? diffMLim(ms[id]) : 0.5) : m === 'dynamic' && !DIFF_MENU && DYN_IDS.includes(id) ? dynMD(id) : m === 'dynamic' && DYN_PIN.includes(id) ? 0.5 : D;   // (adaptive: each judged master its own D, special teams pinned at PRO)
// one slider's value: custom = a hand-set value, else its master's D (GAME RULES: n); preset / dynamic = at the mode's D
const diffValOf = (s, m = diffMode(), D = diffD(), sl = diffLive().sliders, ms = diffLive().masters) => m === 'custom'
  ? (sl[s.key] != null ? diffLim(s, sl[s.key]) : s.m ? diffSliderAt(s, diffMasterD(s.m, m, D, ms)) : s.n) : diffSliderAt(s, s.m ? diffMasterD(s.m, m, D, ms) : D);
const diffVals = (m = diffMode(), D = diffD(), sl = diffLive().sliders, ms = diffLive().masters) => { const o = {}; for (const s of DIFF_SLIDERS) o[s.key] = diffValOf(s, m, D, sl, ms); return o; };   // (an untouched custom slider at a 0.5 master is exactly neutral)
const diffSave = () => ({ v: 1, mode: DIFFV.mode, preset: SETTINGS.difficulty, sliders: { ...DIFFV.sliders }, masters: { ...DIFFV.masters }, dyn: { ...JSON.parse(JSON.stringify(DIFFV.dyn)), sv: SIDE_STRICT_STARS }, ...(DIFFV.cs ? DIFF_CS : null) });
const DIFF_CS = { cs: 1 };   // (a custom set has been made: diffSeedCustom keeps it)
function diffLoad(x) {   // (a save's `diff`: an old one is just the level's name = preset mode)
  DIFFV = diffNew(); DIFFV.mode = 'preset';
  if (!x || typeof x !== 'object') return;
  if (['dynamic', 'preset', 'custom'].includes(x.mode)) DIFFV.mode = x.mode;
  if (DIFF_D[x.preset] != null) DIFFV.preset = x.preset;
  if (x.cs || x.mode === 'custom') DIFFV.cs = 1;
  DIFFV.sliders = {}; DIFFV.masters = diffMastersAt(0.5);
  if (x.masters) for (const id of DIFF_MIDS) if (isFinite(x.masters[id])) DIFFV.masters[id] = diffMLim(x.masters[id]);
  if (x.sliders && isFinite(x.sliders.catchTol)) for (const k of ['youCatch', 'cpuCatch']) if (!isFinite(x.sliders[k])) x.sliders[k] = +x.sliders.catchTol;   // (CATCH TOLERANCE was split in two: an old value goes into both)
  for (const s of DIFF_SLIDERS) if (x.sliders && isFinite(x.sliders[s.key])) DIFFV.sliders[s.key] = diffLim(s, +x.sliders[s.key]);
  if (!x.masters) for (const k in DIFFV.sliders) { const s = DIFF_SLIDERS.find(q => q.key === k); if (s && Math.abs(DIFFV.sliders[k] - s.n) < 1e-9) delete DIFFV.sliders[k]; }   // (an old save: a value equal to its 0.5 master's is not a hand-set one)
  const y = x.dyn || {}, dy = DIFFV.dyn;
  if (isFinite(y.D)) dy.D = Math.max(0.05, Math.min(DYN.hi, +y.D));
  if (isFinite(y.S)) dy.S = Math.max(0, Math.min(1, +y.S));
  if (isFinite(y.games)) dy.games = Math.max(0, y.games | 0);
  if (isFinite(y.years)) dy.years = Math.max(0, y.years | 0);
  if (isFinite(y.sD)) dy.sD = Math.max(0.05, Math.min(DYN.hi, +y.sD));
  if (isFinite(y.lossRun)) dy.lossRun = Math.max(0, y.lossRun | 0);
  if (y.M && typeof y.M === 'object') { dy.M = {}; for (const id of DYN_IDS) if (isFinite(y.M[id])) dy.M[id] = Math.max(DYN.lo, Math.min(DYN.hi, +y.M[id])); } else dy.M = null;   // (an old save: every master starts at its dyn.D, in dynFix)
  dy.P = y.P && typeof y.P === 'object' ? JSON.parse(JSON.stringify(y.P)) : null; dy.ev = isFinite(y.ev) ? Math.max(0, +y.ev) : 0; dy.last = y.last || null;
  if (Array.isArray(y.history)) dy.history = y.history.slice(-20).filter(h => h && isFinite(h.D)).map(h => ({ g: h.g | 0, D: +h.D, S: +h.S || 0, p: isFinite(h.p) ? +h.p : 0.5, x: isFinite(h.x) ? +h.x : 0.5 }));
  { const shift = SIDE_STRICT_STARS - (isFinite(y.sv) ? +y.sv : 0); if (shift && dy.P) for (const id of DYN_IDS) { const P = dy.P[id]; if (P && P.A != null) P.AS -= shift; } }   // (a settled anchor's stars are on the star scale it was saved under; a save without sv predates the shift)
  dynFix(dy);
}
// (the tutorial always plays on NORMAL; an exhibition has its own setting, which starts at the main screen's)
// a new franchise's very first game is always on ROOKIE (EASY), whatever level was picked
const firstGameEasy = () => typeof season !== 'undefined' && !!season && !exhibition && !(typeof tut !== 'undefined' && tut) && LEAGUE.year === 1 && !season.offseason && !LEAGUE.firstPlayed && !(season.played > 0);   // // (until your first game is finished, whatever the team's rating or the week you took over in)
const curDiff = () => firstGameEasy() ? 'BABY' : exhibition ? exhibition.diff || SETTINGS.difficulty : diffMode() !== 'preset' ? diffNearest(diffD()) : SETTINGS.difficulty;
// diffLvl's row in dynamic / custom mode: the old fields from the sliders; def / rz / run stay NORMAL's (ratings are never moved), no stars shift
// the franchise's first game reads how you're playing it: a 0-1 level from your points and the margin (0 = DOODLE, 1 = PRO), eased so it doesn't jump
// play by play; their offense (your defense's live drives) never drops below offFloor, so it still has some bite
const FIRST_DYN = { brkMax: 1.5, base: 0.3, perPt: 0.012, perMargin: 0.02, offFloor: 0.5, ease: 0.6 };
let firstT = null;
function firstLevel() {
  let t = FIRST_DYN.base;
  try { t += game.blue * FIRST_DYN.perPt + (game.blue - game.red) * FIRST_DYN.perMargin; } catch (e) {}
  t = Math.max(0, Math.min(1, t));
  if (firstT == null || firstT.id !== (typeof game !== 'undefined' && game)) firstT = { id: typeof game !== 'undefined' && game, v: t, at: performance.now() };
  const now = performance.now(), k = Math.min(1, (now - firstT.at) / 1000 * FIRST_DYN.ease); firstT.at = now;
  firstT.v += (t - firstT.v) * k;
  return firstT.v;
}
function firstRow() {
  const t = Math.max(firstLevel(), aiOff() ? FIRST_DYN.offFloor : 0), B = DIFFICULTY.BABY, N = DIFFICULTY.NORMAL, r = { ...B };
  for (const key in N) if (typeof N[key] === 'number' && typeof B[key] === 'number') r[key] = B[key] + (N[key] - B[key]) * t;
  const q = DIFF_SLIDERS.find(s => s.key === 'qbIQ'); if (q) r.qbIQ = q.e + (q.n - q.e) * t;   // (and the CPU QB reads it better the better you play)
  r.brk = Math.min(r.brk, FIRST_DYN.brkMax);   // (fewer broken tackles in the first game)
  return r;
}
function diffRow(k) {
  if (firstGameEasy()) return firstRow();
  if (diffMode() === 'preset') return DIFFICULTY[k] || DIFFICULTY.NORMAL;
  const v = diffVals(), r = { ...DIFFICULTY.NORMAL };
  for (const s of DIFF_SLIDERS) if (s.legacy) r[s.key] = v[s.key];
  return r;
}
// --- dynamic difficulty engine (mode 'dynamic'): D eases after each game YOU played (never a simulated one, never mid-game) and at the season rollover.
// Target D = base(years played) + skillK x (skill score - 0.5) + team.k x (your team's side rating - team.mid): a better roster = a harder league.
// The opponent's rating gap is the game's expectation. First `lock` games: D stays at `start`. A loss never raises D; a long losing run eases it further.
const DYN = { start: 0.1, lock: 3, baseMin: 0.1, baseSpan: 0.3, tau: 3, skillK: 0.5, lo: 0.05, hi: 1.25,   // (years played count for less than they did, how you play for more: it is no longer a ramp that only climbs)
  rate: 0.25, perGame: 0.05, perSeason: 1, rollCap: 0.05,   // (perSeason: how far D may move from where a season started)
  lossRun: 3, lossEase: 0.02, recent: 8,
  week: 0.14, expK: 0.12, expLo: 0.25, expHi: 0.75,   // week to week: D moves by week x (how you played - how you were expected to play); expected = 0.5 + expK per star you are better than the opponent (clamped): a big day against a good team raises it, a poor one against a weak team eases it
  stat: { ypp: 5.5, pts: 21, cmp: 0.62 },   // an average day: your yards per play, the points you allow, your completion rate (each scored 0-1 around these)
  mix: { recent: 0.6, win: 0.25, pd: 0.15 },   // skill score = rolling last games (weighted to recent) / season win% / season point differential
  game: { win: 0.3, margin: 0.3, tov: 0.15, stats: 0.25 }, marginPts: 28, tovPts: 6,   // one game's performance: the result, the margin, turnovers, and your own stat line
  playoff: [0.06, 0.09, 0.12, 0.15],   // added to D in the playoffs, by round (wild card .. Paper Bowl)
  team: { k: 0.18, mid: 3 } };   // your roster: target D + k per star your team's average side rating (offense + defense) sits above mid, so a team that gets better plays a harder league
function dynPO() { try { return typeof po !== 'undefined' && po && !po.over && po.round != null && season && !season.offseason ? DYN.playoff[Math.min(po.round, DYN.playoff.length - 1)] || 0 : 0; } catch (e) { return 0; } }
const dynNow = () => Math.max(DYN.lo, Math.min(DYN.hi, DIFFV.dyn.D + dynPO() + dynIGAvg()));   // (the D a game actually uses: the playoffs bite harder, plus the in-game offset)   // one game's performance: result, margin (+-marginPts = full), turnover margin (+-tovPts), opponent rating gap (stars) as expectation
const dynCl = (v, a, b) => Math.max(a, Math.min(b, v));
const dynBase = Y => DYN.baseMin + DYN.baseSpan * (1 - Math.exp(-Y / DYN.tau));
const dynTeam = () => { try { return season && season.team ? DYN.team.k * (dynTS(season.team) - (DYN.team.mid - SIDE_STRICT_STARS)) : 0; } catch (e) { return 0; } };   // (how good your team is: the base side ratings, never the difficulty)
const dynTarget = (Y, S) => dynCl(dynBase(Y) + DYN.skillK * (S - 0.5) + dynTeam(), DYN.lo, DYN.hi);
function dynTurnovers() {   // (this game's turnover margin from the stat lines of your players: takeaways (ic + fr) minus giveaways (pi + fl))
  try { const id = pstGame && pstGame.id; let t = 0; for (const s of ROSTER[MATCH.you] || []) { const e = PST[s.name], g = e && e.games[e.games.length - 1]; if (g && g.id === id) t += (g.ic || 0) + (g.fr || 0) - (g.pi || 0) - (g.fl || 0); } return t; } catch (e) { return 0; }
}
function dynStats(red) {   // how your team actually played this game, 0-1 (0.5 = an average day): yards per play and completion rate from your players' lines, and the points you allowed
  const Q = DYN.stat; let yds = 0, plays = 0, pa = 0, pc = 0;
  try { const id = pstGame && pstGame.id; for (const s of ROSTER[MATCH.you] || []) { const e = PST[s.name], g = e && e.games[e.games.length - 1]; if (g && g.id === id) { yds += (g.py || 0) + (g.cy || 0); plays += (g.pa || 0) + (g.ca || 0) + (g.sq || 0); pa += g.pa || 0; pc += g.pc || 0; } } } catch (e) {}
  const ypp = plays >= 8 ? dynCl(yds / plays / (2 * Q.ypp), 0, 1) : 0.5, cmp = pa >= 6 ? dynCl(0.5 + (pc / pa - Q.cmp) * 1.6, 0, 1) : 0.5, def = dynCl(1 - red / (2 * Q.pts), 0, 1);
  return 0.4 * ypp + 0.2 * cmp + 0.4 * def;
}
const dynTS = k => (teamStars(k).off + teamStars(k).def) / 2;
function dynExpect() {   // how well you were expected to do against this opponent (their quality against yours)
  try { return dynCl(0.5 + DYN.expK * (dynTS(season.team) - dynTS(matchFixed({ ...MATCH }).opp)), DYN.expLo, DYN.expHi); } catch (e) { return 0.5; }
}
function dynPerf(blue, red) {
  const G = DYN.game;
  const win = blue > red ? 1 : blue < red ? 0 : 0.5, m = dynCl(0.5 + (blue - red) / (2 * DYN.marginPts), 0, 1), t = dynCl(0.5 + dynTurnovers() / (2 * DYN.tovPts), 0, 1);
  return dynCl(G.win * win + G.margin * m + G.tov * t + G.stats * dynStats(red), 0, 1);
}
function dynScore(dy) {
  const h = dy.history.slice(-DYN.recent); let sw = 0, s = 0; h.forEach((e, i) => { sw += i + 1; s += (i + 1) * e.p; });
  let win = 0.5, pd = 0.5;
  try { const T = seasonTable()[season.team], gp = T.w + T.l + T.t; if (gp) { win = winPct(T); pd = dynCl(0.5 + (T.pf - T.pa) / gp / (2 * DYN.marginPts), 0, 1); } } catch (e) {}
  return dynCl(DYN.mix.recent * (sw ? s / sw : 0.5) + DYN.mix.win * win + DYN.mix.pd * pd, 0, 1);
}
function dynNews(before) {   // (a preset boundary crossed: said on the home screen)
  const a = diffNearest(DIFFV.dyn.D); if (a === before || DIFF_D[a] > DIFF_D[before]) return;   // (only an easing is said: a rise is never announced)
  (LEAGUE.diffNews || (LEAGUE.diffNews = [])).push(`Adaptive difficulty ${DIFF_D[a] > DIFF_D[before] ? 'rose' : 'eased'} to ${dn(a)} (${Math.round(DIFFV.dyn.D * 100)}%).`);
}
// --- adaptive by area (v0.60): one D per judged master (DYN_IDS) in DIFFV.dyn.M; dyn.D = their average (what diffTag / dynNews / the page print).
// Each played game is judged from its LIVE plays only (game.dynLive, filled by dynLiveNote from pstPlay: never sims, sim kicks or league tapes):
// a rate per master against what was expected from the unit stars and that master's own D, surprise -> tanh -> a step x the sample's weight.
// Phases: year 1 = learning (small steps, never over 0.5), then testing until dyn.ev reaches testGames, then settled (anchor + roster term, small steps).
const DYN_M = {
  year1Cap: 0.05, year1Max: 0.5, testCap: 0.15, testGames: 17, settleCap: 0.03, settlePull: 0.5,
  cpuMax: 0.8, cpuStepK: 0.5, cpuIds: ['cp', 'cr'],   // the CPU offense's masters (= how hard your defense has it): never over cpuMax (no overdrive), each step x cpuStepK
  bigM: 0.6, spread: 0.25, shareSnaps: 30, follow: 0.25,   // follow = share of the gap a never-judged master closes toward the judged ones' average each game; bigM = a big surprise (|tanh|); spread = most a master sits from the average; shareSnaps = PLAYER offense plays of a fully played game
  full: { pp: 25, pr: 15, cp: 8, cr: 8, pk: 3, ck: 3 },   // live sample for a full step: pass plays, runs, CPU drives (cp / cr), kicks
  valve: { m: 0.7, of: 5, need: 4, calm: 0.4, calmN: 3 },   // settled: |m| over m in need of the last `of` judged games = testing-size steps again, until calmN in a row under calm
  ex: {   // expected = base + star x unit-stars edge -/+ perD x (D - 0.5) (about a third of what D really does); surprise / scale -> tanh
    pp: { base: 5.4, star: 1.5, perD: 2.0, scale: 8 },                     // PLAYER net yards a pass play: (yds + 20 TD - 45 INT + sack yds) / (att + sacks)
    pr: { base: 4.4, star: 0.5, perD: 1.0, scale: 3, bt: 3, fl: 20 },      // PLAYER yards a carry, + bt yd a broken tackle, - fl a fumble lost
    cp: { base: 5.4, star: 1.5, perD: 2.0, scale: 8 },                     // the same for the CPU offense (a better CPU day = worse for the PLAYER)
    cr: { base: 4.4, star: 0.5, perD: 1.0, scale: 3, bt: 3, fl: 20 },
    pk: { base: 0.85, perD: 0.06, scale: 0.2 },                            // field goal / extra point make rate (a block is a miss)
    ck: { base: 0.85, perD: 0.06, scale: 0.2 },
    ppd: { base: 2.0, star: 0.35, perD: 0.5, scale: 1.5, w: 0.5, dtd: 7 } } };   // points a drive, added to pp / pr (and cp / cr) by their share of the plays; a defensive TD = -dtd
// a Career: adaptive follows HIS play. share = his own tally's part of each judged surprise (the team's is the rest), step = the step size, mast = x each master's step
// (a master he barely touches barely moves), cpFollow = x DYN_M.follow for the CPU offense's never-judged masters; def = a defender: his tally is the CPU offense's plays at him,
// judged on the CPU masters (cp / cr: a defensive back moves their passing game most)
const DYN_PCR = { share: { QB: 0.8, RB: 0.7, WR: 0.6, TE: 0.6, DB: 0.5 }, step: { QB: 1, RB: 0.8, WR: 0.65, TE: 0.65, DB: 0.8 },
  mast: { QB: { pp: 1, pr: 0.5 }, RB: { pr: 1, pp: 0.5 }, WR: { pp: 1, pr: 0.3 }, TE: { pp: 1, pr: 0.3 }, DB: { cp: 1, cr: 0.3 } }, def: { DB: 1 }, cpFollow: 0.5,
  capK: { learn: 3, test: 1.5, settled: 3 }, lock: 1, settlePull: 0.15, marginW: 0.8 };   // capK = x DYN_M's year1Cap / testCap / settleCap (no year1Max, no doubling); lock = games held at DYN.start; marginW = the final margin's weight in the judge (+-DYN.marginPts = full)
// inside the game (game.dynIG, per master): after each drive the surprise so far x surprise, plus margin while the score is lead points apart (up = harder,
// down = easier), capped at +push / -ease; the offset closes step of the gap at each dead ball; after the game bank of it goes into the master's step
const DYN_IG = { lead: 9, step: 0.6, bank: 0.4, team: { push: 0.08, ease: 0.05, surprise: 0.1, margin: 0.03 }, career: { push: 0.15, ease: 0.1, surprise: 0.2, margin: 0.07 } };
const dynIG = id => { try { return (game && game.dynIG && game.dynIG.o[id]) || 0; } catch (e) { return 0; } };
const dynIGAvg = () => DYN_IDS.reduce((t, id) => t + dynIG(id), 0) / DYN_IDS.length;
function dynInGame() {   // (from pstPlay, after dynLiveNote: a dead ball, so no call ever changes mid-play)
  const L = game && game.dynLive, pos = dynPcrPos();
  if (!L || tut || exhibition || !season || LG_SAND || (typeof stSimming !== 'undefined' && stSimming) || diffMode() !== 'dynamic' || firstGameEasy()) return;
  const dy = dynFix(DIFFV.dyn); if (!pos && (LEAGUE.year || 1) === 1 && dy.games < DYN.lock) return;   // (a new franchise's locked games stay put)
  const C = pos ? DYN_IG.career : DYN_IG.team, was = game.dynIG, o = {}, s = {};
  const J = L.end ? dynJudge(L, dy.M) : null, lead = game.blue - game.red, mt = lead >= DYN_IG.lead ? 1 : lead <= -DYN_IG.lead ? -1 : 0;
  for (const id of DYN_IDS) {
    s[id] = J ? (J[id] ? C.surprise * J[id].m * J[id].w : 0) : was ? was.s[id] : 0;
    const from = was ? was.o[id] : 0; o[id] = from + (dynCl(s[id] + C.margin * mt, -C.ease, C.push) - from) * DYN_IG.step;
  }
  game.dynIG = { o, s };   // (a new object: diffSig sees it)
}
const dynPcrPos = () => pcrOn() && pcr && DYN_PCR.step[pcr.pos] != null ? pcr.pos : null;   // (his position in a Career, else null: the franchise judges the team alone)
let DYN_BT = 0;   // broken tackles this play (missReel), read by dynLiveNote
const dynSide = () => ({ pa: 0, pc: 0, py: 0, ptd: 0, pi: 0, sk: 0, sky: 0, ca: 0, cy: 0, bt: 0, fl: 0, dr: 0, pts: 0, dtd: 0 });
function dynLiveNote(text, next, kind, pp) {   // (from pstPlay: one live play into game.dynLive)
  const bt = DYN_BT; DYN_BT = 0;
  if (tut || exhibition || !season || LG_SAND || (typeof stSimming !== 'undefined' && stSimming) || typeof game === 'undefined' || !game) return;
  const L = game.dynLive || (game.dynLive = { p: dynSide(), c: dynSide(), kp: { t: 0, m: 0, b: 0, pn: 0, py: 0 }, kc: { t: 0, m: 0, b: 0, pn: 0, py: 0 }, side: null, end: true });
  const s = aiOff() ? 'c' : 'p', S = L[s], pos0 = dynPcrPos(), me = pos0 && (s === 'c') === !!DYN_PCR.def[pos0] ? pcrMe() : null;
  if (kind === 'fg' || kind === 'fgmiss') { if (kind === 'fg' && patMode === null) S.pts += 3; if (patMode === null) L.end = true; return; }   // (kicks are not judged: only the points and the drive's end count)
  if (patMode !== null) return;   // (two-point tries are not judged)
  if (kind === 'punt') { L.end = true; return; }
  if (L.side !== s || L.end) S.dr++;
  L.side = s; L.end = false;
  const td = kind === 'td', yds = kind === 'turnover' || !Number.isFinite(td ? FIELD : next) ? 0 : Math.round(((td ? FIELD : next) - los) / YL);
  const defTd = td && !!runner && runner.team === 'def', lost = kind === 'turnover' || defTd;
  const sack = /SACKED/.test(text);
  dynAdd(S, sack, pp, yds, td, lost, defTd, bt);
  if (me) {   // (a Career: the plays HIS man decided go on his own tally too. QB: every dropback and his runs; others: his targets and his carries)
    const cov = DYN_PCR.def[pcr.pos] ? (pp ? !!pp.cov && pp.cov.src === me : !!lastTkl && lastTkl.src === me && lastTklPid === runPid) : false;   // (a defender: throws at the man he covers, runs he tackled)
    const mine = DYN_PCR.def[pcr.pos] ? cov : pcr.pos === 'QB' ? !!qb && qb.src === me && (sack || pp || runner === qb) : pp ? (!!tgt && tgt.src === me) || (!!playCatcher && playCatcher.src === me) : !!runner && runner.src === me;
    if (mine) dynAdd(L.me || (L.me = dynSide()), sack, pp, yds, td, lost, defTd, bt);
  }
  if (defTd) S.dtd++; else if (td) S.pts += 7;
  if (td || lost || (down === 4 && !(next >= lineToGain))) L.end = true;
}
function dynAdd(S, sack, pp, yds, td, lost, defTd, bt) {   // (one play into a tally)
  if (sack) { S.sk++; S.sky += Math.min(0, yds); if (lost) S.fl++; }
  else if (pp) { S.pa++; if (playCatcher && !defTd) { S.pc++; S.py += yds; if (td) S.ptd++; } if (lost) { if (playCatcher) S.fl++; else S.pi++; } }
  else if (runner) { S.ca++; if (!defTd) S.cy += yds; S.bt += bt; if (lost) S.fl++; }
}
function dynPfresh() { return { A: null, AS: 0, h: [], mode: 'test', n: 0 }; }   // (hoisted: diffNew uses it at load)
function dynFix(dy) {   // (old saves / new states: every judged master, its own state)
  if (!dy.M || typeof dy.M !== 'object') dy.M = {};
  for (const id of DYN_PIN) { delete dy.M[id]; if (dy.P) delete dy.P[id]; }   // (old saves judged the kicks: those entries go)
  for (const id of DYN_IDS) if (!isFinite(dy.M[id])) dy.M[id] = isFinite(dy.D) ? dy.D : DYN.start;
  if (!dy.P || typeof dy.P !== 'object') dy.P = {};
  for (const id of DYN_IDS) { const P = dy.P[id]; if (!P || !Array.isArray(P.h)) dy.P[id] = dynPfresh(); }
  if (!isFinite(dy.ev)) dy.ev = 0;
  return dy;
}
const dynMD = id => dynEase(id, dynMD0(id));   // (a rookie's first defense games of year 2 are capped easier: dynEase)
function dynEase(id, v) {   // the CPU passing master held at FIELD_TUT.easeD for the tutorial franchise's first easeGames year-2 games on defense, then eased back over easeBack games
  const F = typeof LEAGUE !== 'undefined' && LEAGUE && LEAGUE.ft, E = FIELD_TUT.ease; if (!F || !E || !E.ids.includes(id) || F.y0 == null || LEAGUE.year !== F.y0 + 1 || !F.eg || exhibition) return v;
  const k = F.eg <= E.games ? 1 : Math.max(0, 1 - (F.eg - E.games) / (E.back + 1)); return k > 0 && v > E.d ? v + (E.d - v) * k : v;
}
const dynMD0 = id => { const M = DIFFV.dyn.M; return Math.max(DYN.lo, Math.min(DYN_M.cpuIds.includes(id) ? Math.min(DYN.hi, DYN_M.cpuMax) : DYN.hi, (M && isFinite(M[id]) ? M[id] : DIFFV.dyn.D) + dynPO() + dynIG(id))); };   // (the CPU offense's masters stop at cpuMax, playoffs included)   // (a master's D right now: the playoffs add to each)
const dynAvg = dy => DYN_IDS.reduce((t, id) => t + dy.M[id], 0) / DYN_IDS.length;
const dynPhase = dy => (LEAGUE.year || 1) === 1 ? 'learn' : (dy.ev || 0) < DYN_M.testGames ? 'test' : 'settled';
function dynUnit(id) {   // unit stars edge: PLAYER offense vs CPU defense (pp / pr), CPU offense vs PLAYER defense (cp / cr); kicking has none
  try { const a = teamStars(season.team), b = teamStars(matchFixed({ ...MATCH }).opp); return id === 'pp' || id === 'pr' ? a.off - b.def : id === 'cp' || id === 'cr' ? b.off - a.def : 0; } catch (e) { return 0; }
}
function dynStarsNow(id) { try { const a = teamStars(season.team); return id === 'pp' || id === 'pr' ? a.off : id === 'cp' || id === 'cr' ? a.def : 0; } catch (e) { return 0; } }
function dynJudge(L, M, edge = dynUnit, mg = 0) {   // (mg = what the final margin adds to every surprise)   // -> { id: { n (sample), w, exp, act, m } } for each master with a live sample
  const X = DYN_M.ex, F = DYN_M.full, out = {};
  const one = (o, id, S, act, n, sgn, share) => {   // sgn -1 = the PLAYER's own unit (higher D = less expected), +1 = the CPU's (higher D = more expected of the CPU)
    if (!(n > 0)) return;
    const x = X[id], D = M[id], exp = x.base + (x.star || 0) * edge(id) + sgn * x.perD * (D - 0.5);
    let z = -sgn * (act - exp) / x.scale + mg;
    if (S && S.dr > 0 && share > 0) { const P = X.ppd, pa = (S.pts - P.dtd * S.dtd) / S.dr, pe = P.base + P.star * edge(id) + sgn * P.perD * (D - 0.5); z += P.w * share * -sgn * (pa - pe) / P.scale; }
    o[id] = { n, w: Math.min(1, n / F[id]), exp, act, m: Math.tanh(z) };
  };
  const ny = S => (S.py + 20 * S.ptd - 45 * S.pi + S.sky) / (S.pa + S.sk), yc = (S, x) => (S.cy + x.bt * S.bt - x.fl * S.fl) / S.ca;
  const p = L.p, c = L.c, pA = p.pa + p.sk, cA = c.pa + c.sk, pP = pA + p.ca || 1, cP = cA + c.ca || 1;
  if (pA) one(out, 'pp', p, ny(p), pA, -1, pA / pP);
  if (p.ca) one(out, 'pr', p, yc(p, X.pr), p.ca, -1, p.ca / pP);
  if (cA) one(out, 'cp', c, ny(c), c.dr, 1, cA / cP);
  if (c.ca) one(out, 'cr', c, yc(c, X.cr), c.dr, 1, c.ca / cP);
  const pos = dynPcrPos(), e = L.me;
  if (pos && e) {   // (a Career: his own surprise blended with the team's by DYN_PCR.share; no points-a-drive term on his tally)
    const me = {}, eA = e.pa + e.sk, sh = DYN_PCR.share[pos], dfn = !!DYN_PCR.def[pos];
    if (eA) one(me, dfn ? 'cp' : 'pp', null, ny(e), eA, dfn ? 1 : -1, 0);
    if (e.ca) one(me, dfn ? 'cr' : 'pr', null, yc(e, X[dfn ? 'cr' : 'pr']), e.ca, dfn ? 1 : -1, 0);
    for (const id in me) { const t = out[id], j = me[id];
      out[id] = t ? { n: t.n, w: Math.max(t.w, j.w), exp: t.exp, act: t.act, m: sh * j.m + (1 - sh) * t.m, mp: j.m, mt: t.m } : { n: j.n, w: j.w, exp: j.exp, act: j.act, m: j.m, mp: j.m, mt: null }; }
  }
  return out;
}
function dynClampM(dy, yr1) {   // spread around the average, the limits, year 1's ceiling; dyn.D = the average
  const Q = DYN_M, a = dynAvg(dy);
  for (const id of DYN_IDS) dy.M[id] = dynCl(dynCl(dy.M[id], a - Q.spread, a + Q.spread), DYN.lo, Math.min(yr1 ? Math.min(DYN.hi, Q.year1Max) : DYN.hi, Q.cpuIds.includes(id) ? Q.cpuMax : DYN.hi));
  dy.D = dynAvg(dy);
}
function dynAfterGame(blue, red, simmed) {
  if (tut || exhibition || !season || DIFFV.mode !== 'dynamic') return;
  const dy = dynFix(DIFFV.dyn), Q = DYN_M, M = dy.M, before = diffNearest(dy.D), loss = blue < red, yr1 = (LEAGUE.year || 1) === 1, phase = dynPhase(dy);
  dy.games++; dy.lossRun = loss ? (dy.lossRun || 0) + 1 : 0; dy.years = Math.max(0, (LEAGUE.year || 1) - 1);
  const L = !simmed && typeof game !== 'undefined' && game && game.dynLive;
  const pcrPos = dynPcrPos(), K = pcrPos ? DYN_PCR.capK : null, ig = !simmed && typeof game !== 'undefined' && game && game.dynIG;
  const J = L ? dynJudge(L, M, dynUnit, pcrPos ? DYN_PCR.marginW * dynCl((blue - red) / DYN.marginPts, -1, 1) : 0) : {}, share = L ? Math.min(1, (L.p.pa + L.p.sk + L.p.ca) / Q.shareSnaps) : 0;
  dy.last = { g: dy.games, phase, share: +share.toFixed(2), sim: !!simmed, J: {} };
  if (simmed) { dy.last.note = 'simmed: loss streak only'; dynNews(before); return; }   // (a fully simmed game moves no master)
  let e = { g: dy.games, D: dy.D, S: dy.S, p: dynPerf(blue, red), x: dynExpect() };   // (kept for the trend and the yearly roll's skill score)
  dy.history.push(e); if (dy.history.length > 20) dy.history.shift();
  dy.S = e.S = dynScore(dy);
  if (yr1 && dy.games <= (pcrPos ? DYN_PCR.lock : DYN.lock)) { for (const id of DYN_IDS) M[id] = DYN.start; dy.D = DYN.start; }
  else {
    const step = {};
    for (const id of DYN_IDS) {
      const j = J[id], P = dy.P[id], testing = !yr1 && (phase === 'test' || P.mode === 'retest');
      let st = 0;
      if (j && j.w > 0) {
        const cap = yr1 ? Q.year1Cap * (K ? K.learn : 1) : testing ? Q.testCap * (K ? K.test : 1) : Q.settleCap * (K ? K.settled : 1), prev = P.h[P.h.length - 1];
        st = cap * j.m * j.w;
        if (testing && !pcrPos && prev != null && Math.abs(prev) > Q.bigM && Math.abs(j.m) > Q.bigM && Math.sign(prev) === Math.sign(j.m)) st *= 2;   // (a second big surprise the same way in a row)
        P.h.push(j.m); if (P.h.length > Q.valve.of) P.h.shift(); P.n++;
      }
      if (phase === 'settled' && P.mode !== 'retest' && P.A != null) st += (P.A + DYN.team.k * (dynStarsNow(id) - P.AS) - M[id]) * (pcrPos ? DYN_PCR.settlePull : Q.settlePull);   // (settled: anchor + roster)
      step[id] = Q.cpuIds.includes(id) && !(pcrPos && DYN_PCR.def[pcrPos]) ? st * Q.cpuStepK : st;   // (the CPU offense moves in smaller steps; not for a Career defender, whose judge it is)
      if (pcrPos && Q.cpuIds.includes(id) === !!DYN_PCR.def[pcrPos]) step[id] *= DYN_PCR.step[pcrPos] * (DYN_PCR.mast[pcrPos][id] ?? 1);   // (a Career: his position's step, x how much this master is his: a defender's are the CPU offense's)
      if (ig) step[id] += ig.o[id] * DYN_IG.bank;
    }
    if (loss) {   // (a loss: single masters may rise, the average may not)
      let pos = 0, neg = 0; for (const id of DYN_IDS) if (step[id] > 0) pos += step[id]; else neg += step[id];
      if (pos + neg > 0) { const k = Math.max(0, -neg / pos); for (const id of DYN_IDS) if (step[id] > 0) step[id] *= k; }
    }
    for (const id of DYN_IDS) M[id] += step[id];
    if (dy.lossRun >= DYN.lossRun) for (const id of DYN_IDS) M[id] -= DYN.lossEase;
    const judged = DYN_IDS.filter(id => dy.P[id].n > 0);
    if (judged.length) { const a = judged.reduce((t, id) => t + M[id], 0) / judged.length; for (const id of DYN_IDS) if (!dy.P[id].n) M[id] += (a - M[id]) * Q.follow * (pcrPos && Q.cpuIds.includes(id) ? DYN_PCR.cpFollow : 1); }   // (never judged, e.g. SIM DEFENSE's cp / cr: drifts after the others)
    dynClampM(dy, yr1 && !pcrPos);
    for (const id of DYN_IDS) { const j = J[id]; dy.last.J[id] = j ? { n: j.n, w: +j.w.toFixed(2), exp: +j.exp.toFixed(2), act: +j.act.toFixed(2), m: +j.m.toFixed(2), step: +step[id].toFixed(3), mp: j.mp == null ? null : +j.mp.toFixed(2), mt: j.mt == null ? null : +j.mt.toFixed(2) } : { step: +step[id].toFixed(3) }; }
  }
  if (phase === 'test') {   // (testing: evidence banks by the played share; at the end each master keeps its anchor)
    dy.ev = (dy.ev || 0) + share;
    if (dy.ev >= Q.testGames) for (const id of DYN_IDS) { const P = dy.P[id]; P.A = M[id]; P.AS = dynStarsNow(id); P.mode = 'settled'; P.h = []; }
  } else if (phase === 'settled') for (const id of DYN_IDS) {   // (safety valve)
    const P = dy.P[id], V = Q.valve, h = P.h;
    if (P.mode !== 'retest' && h.slice(-V.of).filter(m => Math.abs(m) > V.m).length >= V.need) P.mode = 'retest';
    else if (P.mode === 'retest' && h.length >= V.calmN && h.slice(-V.calmN).every(m => Math.abs(m) < V.calm)) { P.mode = 'settled'; P.A = M[id]; P.AS = dynStarsNow(id); P.h = []; }
  }
  if (ig) game.dynIG = null;
  e.D = dy.D; dynNews(before);
}
function dynRoll() {   // (the season rolls over: until testing ends, one more year of experience pulls every master a little; settled masters use the roster term instead)
  if (tut || !DIFFV || DIFFV.mode !== 'dynamic') return;
  const dy = dynFix(DIFFV.dyn), before = diffNearest(dy.D); dy.years = Math.max(0, (LEAGUE.year || 1) - 1);
  if (dy.games > DYN.lock && !((dy.ev || 0) >= DYN_M.testGames)) {
    const t = dynTarget(dy.years, dy.S);
    for (const id of DYN_IDS) dy.M[id] = dynCl(dy.M[id] + dynCl((t - dy.M[id]) * DYN.rate, -DYN.rollCap, DYN.rollCap), DYN.lo, DYN.hi);
    dynClampM(dy, false);
  }
  dy.sD = dy.D; dy.lossRun = 0; dynNews(before);
}
const diffTag = () => tut ? dn('NORMAL') : (diffMode() === 'dynamic' && !exhibition) ? (SETTINGS.hideTools ? 'ADAPTIVE' : `ADAPTIVE: ${Math.round(dynNow() * 100)}%`) : firstGameEasy() ? `FIRST GAME: ${dn(diffNearest(0.5 * (firstT ? firstT.v : FIRST_DYN.base)))}` : diffMode() === 'dynamic' ? `ADAPTIVE: ${dn(diffNearest(DIFFV.dyn.D))} ${Math.round(DIFFV.dyn.D * 100)}%` : diffMode() === 'custom' ? 'CUSTOM' : dn(curDiff());
const gameSpd = () => { try { return diffMode() === 'custom' && !exhibition && !tut ? diffX('speed') : 1; } catch (e) { return 1; } };   // (GAME SPEED: only your own CUSTOM slider moves it; presets, dynamic and the first-game ease never do)
const diffX = (key, def = 1) => { try { return diffLvl()[key] ?? def; } catch (e) { return def; } };
// a CPU-only slider for man p: 1 for the PLAYER's men, a man he steers and two humans; else the resolved value
const cpuDK = (p, key) => (!p || diffMineP(p) || (twoP && !twoP.ai) || udCtl(p) || pcrDiffOff(p)) ? 1 : diffX(key);   // (one resolved slider; safe before the game's state exists)
const diffTO = () => 3;   // (always 3 a half: not tied to QB rating / difficulty)   // (timeouts per half: yours)
const DIFF_X_N = Object.freeze(Object.fromEntries(DIFF_X.map(s => [s.key, s.n])));   // (every newer slider at its neutral value: the first game's)
const diffExtra = () => { const v = diffVals(), o = {}; for (const s of DIFF_X) o[s.key] = v[s.key]; return o; };   // (the new fields diffLvl carries)
// (EASY..EXTREME only change how well the defense covers - cover, drops, hits, the sim - never the players' own attributes:
// speed, ratings, shedding blocks, stopping the run. Only BABY and UNFAIR touch those)
const DIFF_ATTR = { def: 1, rz: 0 };   // (blocking - shed / run - now moves on every level: a bigger difficulty swing)
// two players (exhibition): the difficulty still works, on the CPU players on the field; the defender a user controls is never touched by it
let PCR_DF = -1, PCR_DM = null;   // (pcrDiffOff's man for this DIFF_FRAME)
function pcrDiffOff(p) {   // (diffFor / cpuDK) true = a defender nowhere near your Career receiver / back (17): the difficulty leaves him at PRO, so the other receivers' and backs' plays are the plain game
  if (!p || p.team !== 'def' || typeof pcrWrOn !== 'function' || !pcr) return false;   // (17 loads last: rating reads at load time come before it)
  if (PCR_DF !== DIFF_FRAME) { PCR_DF = DIFF_FRAME; PCR_DM = pcrWrOn() ? pcrMineR() : null; }
  const m = PCR_DM; if (!m) return false;
  return !(p.man === m || p.coverOn === m || Math.hypot(p.x - m.x, p.y - m.y) <= PCR.wr.diffYd * YD);
}
let DIFF_PLAIN = null; const diffPlain = () => DIFF_PLAIN || (DIFF_PLAIN = { ...DIFFICULTY.NORMAL, ...DIFF_ONE });   // (the neutral row, made once: read-only like diffLvl's)
// a Career receiver / back: only the defenders around him play to the difficulty (pcrDiffOff), the rest of the field is neutral
const diffFor = p => (twoP && !twoP.ai && p && (p === ud || defenders()[udIdx] === p)) || pcrDiffOff(p) ? diffPlain() : diffLvl();
const BRK_CAP = 2.2;   // (the most the difficulty can buff your break-tackle moves, even BABY / the first game; a PLAYER-team runner nobody is steering never gets the buff; a CPU carrier on a live CPU drive keeps the flipped value)
const brkK = (c, d) => { if (!(c && c.team === 'off')) return 1; let k = diffFor(d).brk ?? 1; if (k > 1) { let me = null; try { me = controlledPlayer(); } catch (e) {} k = c === me || aiOff() ? Math.min(k, BRK_CAP) : 1; } if (aiOff()) { let me = null; try { me = controlledPlayer(); } catch (e) {} if (c !== me) k *= diffX('cpuBrk'); } return k * styleX('moves'); };   // (CPU BREAK TACKLES: x the CPU runner's odds, same roll)   // difficulty on a break-tackle move by ball carrier c against tackler d (the offense's runner only: a return by the other side is untouched)
// diffLvl is asked hundreds of times a frame (every rating read of a defender: rz -> diffFor), and building the row walks every slider. So the row is built
// once and kept until the next frame / game step (DIFF_FRAME, bumped in frame() and update()) or until anything it reads changes (diffSig). Read-only: callers
// only ever read fields off it, never write to it.
let DIFF_FRAME = 0;
const DIFF_C = { f: -1, k: [], t: [], v: null };
function diffSig(a) {   // every piece of state diffLvlRaw's answer depends on (sliders edited in place are covered by the new frame)
  let i = 0;
  a[i++] = tut; a[i++] = tut && tut.defOn; a[i++] = twoP; a[i++] = twoP && twoP.ai; a[i++] = twoP && twoP.flipped;
  a[i++] = exhibition; a[i++] = exhibition && exhibition.diff; a[i++] = exhibition && exhibition.dD; { const X = SETTINGS.exDiff; a[i++] = X; a[i++] = X && X.mode; a[i++] = X && X.masters; a[i++] = X && X.sliders; } a[i++] = season; a[i++] = season && season.offseason;
  a[i++] = SETTINGS.difficulty; a[i++] = DIFFV; a[i++] = DIFFV.mode; a[i++] = DIFFV.masters; for (const id of DIFF_MIDS) a[i++] = DIFFV.masters && DIFFV.masters[id]; a[i++] = DIFFV.dyn.D; a[i++] = DIFFV.dyn.games; a[i++] = DIFFV.dyn.M; for (const id of DYN_IDS) a[i++] = DIFFV.dyn.M && DIFFV.dyn.M[id];
  a[i++] = LEAGUE.year; a[i++] = LEAGUE.ft && LEAGUE.ft.eg; a[i++] = LEAGUE.firstPlayed; a[i++] = MATCH.opp; a[i++] = MATCH.playoff; a[i++] = career.hcMain; a[i++] = career.rivals;
  a[i++] = game && game.dynIG; a[i++] = game && game.ftMo; a[i++] = game && game.ftMc; a[i++] = po; a[i++] = po && po.round; a[i++] = po && po.playing; a[i++] = po && po.over; a[i++] = game;
  return i;
}
const diffLvl = () => {
  const C = DIFF_C; let n = -1;
  try { n = diffSig(C.t); } catch (e) {}
  if (n < 0) return diffLvlRaw();   // (before the game's state exists: as it always was)
  let same = C.v !== null && C.f === DIFF_FRAME;
  if (same) for (let i = 0; i < n; i++) if (C.k[i] !== C.t[i]) { same = false; break; }
  if (!same) { const t = C.k; C.k = C.t; C.t = t; C.f = DIFF_FRAME; C.v = null; C.v = diffLvlRaw(); }
  return C.v;
};
// your drives against a GOOD defense on the easier levels: ease = 1 at PLAYER PASSING D 0, eased down to 0 at D = to (presets and adaptive slide along it),
// x how good their defense is (0 at def0 stars or fewer, 1 at def1). At full ease: blocks hold x (1 + shed), coverage x 1 / (1 + cover) looser,
// rush moves win x 1 / (1 + rushMv) as often, rushers run x (1 - rushSpd). Weak / average defenses and PRO-and-up difficulties are untouched.
const OFF_EASE = { to: 0.75, def0: 3 - SIDE_STRICT_STARS, def1: 4.5 - SIDE_STRICT_STARS, shed: 0.6, cover: 0.12, rushMv: 0.3, rushSpd: 0.15 };
function offEase(lv) {   // (diffLvlRaw's offense row, a fresh object: scaled in place)
  const E = OFF_EASE, g = Math.max(0, Math.min(1, (teamStars(dcTeam()).def - E.def0) / (E.def1 - E.def0)));
  if (!(g > 0)) return lv;
  const k = g * (1 - smooth01(Math.min(1, Math.max(0, diffMasterD('pp')) / E.to)));
  if (!(k > 0)) return lv;
  if (lv.shed != null) lv.shed *= 1 + E.shed * k;
  if (lv.cover != null) lv.cover /= 1 + E.cover * k;
  if (lv.cpuCov != null) lv.cpuCov /= 1 + E.cover * k;
  if (lv.rushMv != null) lv.rushMv /= 1 + E.rushMv * k;
  if (lv.rushSpd != null) lv.rushSpd *= 1 - E.rushSpd * k;
  return lv;
}
const DIFF_FLIP_M = [['cp', ['cover', 'drop', 'pick', 'pbu', 'shed']], ['cr', ['hit', 'fum', 'punch', 'brk']]];   // (on defense: which CPU master each flipped key follows)
const diffLvlRaw = () => tut ? { ...DIFFICULTY.NORMAL, ...DIFF_ONE } : (() => {
  const k = curDiff(), fg = firstGameEasy(), pre = diffMode() === 'preset' || fg, d = diffRow(k), ex = fg ? DIFF_X_N : diffExtra();   // (the first game: the old fields from its preset row, every newer slider neutral, so no field is ever missing)
  const lv = { ...(pre && (k === 'BABY' || k === 'UNFAIR') ? d : { ...d, ...DIFF_ATTR }), ...ex };
  // on defense (their offense is the live one) the difficulty works the other way: a harder one makes THEIR offense better (your coverage,
  // pressure, tackling and shedding all weaker), so every multiplier is flipped around NORMAL. sim / stars already mean "their offense".
  if (aiOff()) {
    if (!pre) for (const [id, keys] of DIFF_FLIP_M) for (const key of keys) {   // (the flipped keys are the PLAYER's defense against the CPU offense: read at the CPU masters' D, not the PLAYER ones; a hand-set value stays)
      const s = DIFF_SLIDERS.find(q => q.key === key); if (s && !(diffMode() === 'custom' && diffLive().sliders[key] != null)) lv[key] = diffSliderAt(s.def || s, diffMasterD(id));
    }
    if (pre) Object.assign(lv, DIFF_DEF_EASY[k]);
    const n = DIFFICULTY.NORMAL, o = { ...lv, rz: -lv.rz };
    for (const key of ['hit', 'fum', 'cover', 'drop', 'brk']) o[key] = n[key] * n[key] / lv[key];
    for (const key of ['def', 'shed', 'run']) o[key] = 1 / lv[key];   // (attributes: 1 = untouched, so only BABY / UNFAIR move them)
    for (const key of ['pick', 'pbu', 'punch']) o[key] = 1 / lv[key];   // (your defenders: easier = more picks, breakups and strips)
    const sec = lv.cpuSec ?? 1; o.fum /= sec; o.punch /= sec;   // (CPU BALL SECURITY: x the flipped fumble / strip odds on the CPU carrier; CPU BREAK TACKLES is applied in brkK)
    if (k === 'NORMAL' && pre) Object.assign(o, { cover: 1.1, drop: 1.03, hit: 0.95, fum: 0.97 });   // (NORMAL: their offense is a little worse than the flip alone gives)
    return rivalK(hcMainK(o, 'def'));
  }
  return rivalK(hcMainK(offEase(lv), 'off'));
})();
// --- head coach main ability (FRONT OFFICE > head coach page): one equipped at a time, career.hcMain. Franchise games only.
// k = multipliers on the difficulty knobs above, on the side it's for (offense: your drives; defense: their live drives, where the knobs are already flipped to mean your defenders)
const HC_MAIN = [
  { id: 'hands', side: 'off', name: 'SURE HANDS', desc: 'fewer fumbles, strips and breakups, better contested catches', k: { fum: 0.75, punch: 0.8, pbu: 0.85 } },
  { id: 'elusive', side: 'off', name: 'ELUSIVE', desc: 'more broken tackles, fewer big hits', k: { brk: 1.2, hit: 0.85 } },
  { id: 'airraid', side: 'off', name: 'AIR RAID', desc: 'receivers get open, fewer picks', k: { cover: 0.88, pick: 0.8 } },
  { id: 'ballhawk', side: 'def', name: 'BALLHAWK', desc: 'more picks and breakups', k: { pick: 1.3, pbu: 1.15 } },
  { id: 'hitters', side: 'def', name: 'HEAVY HITTERS', desc: 'harder hits, more fumbles', k: { hit: 1.2, punch: 1.25, fum: 1.2 } },
  { id: 'lockdown', side: 'def', name: 'LOCKDOWN', desc: 'tighter coverage, surer tackles', k: { cover: 1.12, brk: 0.85 } },
];
const hcMainOf = () => { try { return season && !exhibition && !tut && career && career.hcMain ? HC_MAIN.find(a => a.id === career.hcMain) : null; } catch (e) { return null; } };
const HC_HANDS = { contested: 1.1 };   // SURE HANDS: x contested-catch odds for your receivers (a defender on him), a little
const HC_HANDS_CONTESTED = () => { const a = hcMainOf(); return a && a.id === 'hands' && !aiOff() ? HC_HANDS.contested : 1; };
function hcMainK(lv, side) {
  const a = hcMainOf();
  if (!a || a.side !== side) return lv;
  const o = { ...lv };
  for (const key in a.k) if (o[key] != null) o[key] *= a.k[key];
  return o;
}
// the sound and crowd code below never draws from the game's Math.random (how many rolls a cheer takes depended on the crowd's level and
// the volume, so sound could move every play after it). One seeded sound-only stream, the pattern of drawRnd (01).
const SND_RNG = { s: 0x51d2c3a7 };
function sndRnd() { let t = SND_RNG.s = (SND_RNG.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
// master volume: HTML audio multiplies by it; synthesized sounds go through one gain node
let sndAudible = true;   // (false while another window has the focus: window blur / focus in 14)
const sndQuietNow = () => !sndAudible || document.hidden;   // the one shared "can't be heard" flag: off the tab or in another window
const VOL = () => sndQuietNow() ? 0 : SETTINGS.volume;   // (off the tab / window: silent)
function sndAudibleSet(on) {   // window blur / focus: the hidden tab's quiet path for SOUND only (the game is not paused here)
  if (sndAudible === on) return; sndAudible = on;
  try {
    if (!on) { if (typeof silenceLoops === 'function') silenceLoops(); for (const k in sfxPlaying) sfxPlaying[k].pause(); crowdHush(); if (actx && actx.state === 'running') actx.suspend(); }
    else if (actx && !document.hidden && !hushed) actx.resume();
  } catch (e) {}
}
// duck = 1 in play, 0 while paused: every sound is multiplied by it, gliding between over DUCK.out / DUCK.in seconds
let duck = 1;
const DUCK = { out: 0.8, in: 0.5 };
// MASTER (SETTINGS.volume) x one of players / crowd / sfx / menu / music (SETTINGS.vol, settings SOUND; music = the menu loops, menuMusicTick)
const VOL_DEF = { music: 0 };   // a channel's level until the player sets it (menu music starts off)
const volCh = ch => { const v = SETTINGS.vol && SETTINGS.vol[ch]; return v == null ? (VOL_DEF[ch] != null ? VOL_DEF[ch] : 1) : v; };
const volOf = ch => VOL() * volCh(ch);
let SFX_CH = null;   // a caller's channel for every sound it starts (btnSndPlay = 'menu'); null = each sound's own
const SND_CH_RE = { crowd: /crowd_|laugh|classroom/, players: /hit_|catch|steps_|ball_|tackle|grunt/, music: /music_/, menu: /crumple|paper|pencil|eraser|tear|flip|swoosh|press|click|tap|tick|upgrade|\/pen\.|scratch|sticker|notes|btn|card|locked|approve/ };
function sndFileCh(src) { const s = String(src); for (const k in SND_CH_RE) if (SND_CH_RE[k].test(s)) return k; return 'sfx'; }   // a recorded file's own channel, by its name
function sndChOf(src) { return SFX_CH || sndFileCh(src); }   // (SFX_CH: a caller's forced channel)
function sfxOut(a, ch = 'sfx') {   // a synthesized sound's output: its channel's gain, into the master
  if (!a.master) { a.master = a.createGain(); a.master.connect(a.destination); }
  a.master.gain.value = SETTINGS.volume * duck;
  const c = SFX_CH || ch, G = a.chG || (a.chG = {});
  let g = G[c]; if (!g) { g = G[c] = a.createGain(); g.connect(a.master); }
  g.gain.value = volCh(c);
  return g;
}
const SFX = { whistle: 'audio/whistle.mp3', cheer: 'audio/crowd_cheer1.mp3', crowd: 'audio/crowd_bed.mp3', endWhistle: 'audio/endwhistle.mp3' };
// --- recorded cues (v0.45): the cold open's recordings, reused in the game where one beats a synthesized sound. Each = [file, gain]: the files
// are loudness-matched by kind (one-shots about -18 LUFS, thunder / riser / cheer louder, beds and foley -24), so the gain is the cue's place in
// the mix next to the whistle (0.8), the ooh (0.6) and the rain bed (0.12). Played by sndRec through playSfx, so the volume setting applies.
const COLD_SND = {
  thunder1: ['audio/thunder1.mp3', 0.6],  thunder2: ['audio/thunder2.mp3', 0.65], thunder3: ['audio/thunder3.mp3', 0.7],   // rolls: 3.5 / 5.6 / 8.6 s
  crack:    ['audio/crack.mp3', 0.75],    // the sharp lightning strike
  heartbeat: ['audio/heartbeat.mp3', 0.9],   // ONE beat (lub-dub): the caller sets the rhythm
  pencil:   ['audio/pencil.mp3', 0.5],    // 9 s of writing: play a stretch (o.at / o.ms)
  eraser:   ['audio/eraser.mp3', 0.6],    // 5.8 s of rubbing (starts at once: no silent head)
  tear:     ['audio/tear.mp3', 0.6],      crumple: ['audio/crumple.mp3', 0.55],  flip: ['audio/flip.mp3', 0.55],
  swoosh:   ['audio/swoosh.mp3', 0.5],    riser:   ['audio/riser.mp3', 0.5],     splash: ['audio/splash.mp3', 0.5],
  cheer:    ['audio/crowd_cheer1.mp3', 0.9],    press:   ['audio/press.mp3', 0.45],    phone: ['audio/phone.mp3', 0.6],
  bell:     ['audio/bell.mp3', 0.55],     classroom: ['audio/classroom.mp3', 0.18],   // (classroom: a 10.9 s seamless loop)
  laugh2:   ['audio/laugh2.mp3', 0.5],    laugh3:  ['audio/laugh3.mp3', 0.5],    // (a bigger room laughing: two more takes)
  laugh:    ['audio/laugh.mp3', 0.5],     tap:     ['audio/tap.mp3', 0.6],       tick: ['audio/tick.mp3', 0.5],   // (tap / tick: ONE hit each)
  dream:    ['audio/dream.mp3', 0.5],     click:   ['audio/click.mp3', 0.4],
  stamp:    ['audio/stamp.mp3', 0.4],     register: ['audio/register.mp3', 0.45],   // (celebration cues: a rubber stamp, a cash register drawer)
  yell:     ['audio/yell.mp3', 0.45],     gasp:    ['audio/crowd_gasp1.mp3', 0.6],   // (a player's shout / the stadium's gasp)
  // sound pass (replacing synthesized sounds): throws, the goal post, hands, shushes, hits, the chant, the boos, the wind loop
  whoosh1:  ['audio/whoosh1.mp3', 0.45],  whoosh2: ['audio/whoosh2.mp3', 0.6],   // (lob: the softer, longer one / bullet: short and sharp)
  clang:    ['audio/clang.mp3', 0.55],    // (the goal post: 2.7 s with its ring; small hits cut it short)
  highfive: ['audio/highfive.mp3', 0.6],  smack:   ['audio/smack.mp3', 0.6],     // (ONE hit each: a high five / a hand slap)
  shush:    ['audio/shush.mp3', 0.6],     shush2:  ['audio/shush2.mp3', 0.55],   // (short / long: 2.4 s)
  hitcrack: ['audio/hitcrack.mp3', 0.75], boulder: ['audio/boulder.mp3', 0.8],   // (a sharp pad crack / a deep heavy thud)
  ground:   ['audio/ground.mp3', 0.7],    thud:    ['audio/thud.mp3', 0.6],      // (a stomp on the turf / a soft foam thunk)
  chant:    ['audio/crowd_chant.mp3', 0.8], chantRise: ['audio/crowd_chant_rise.mp3', 0.8],   // (100 bpm chants, 2.4 s bars: crowdChant plays whole bars; the rising one on a big celebration)
  wind:     ['audio/wind.mp3', 1],        // (a 16 s seamless loop: wxAudio, 12, plays it like the rain)
  // menu + snap cues (ONE hit each): the plain button tap (the most heard: quietest), card / folder / locked presses, credits landing, approval rising,
  // the ball snap, and the celebrations' finger snap / camera / marker
  btn:      ['audio/btn.mp3', 0.25],     card:    ['audio/card.mp3', 0.27],     folder: ['audio/folder.mp3', 0.4],   locked: ['audio/locked.mp3', 0.24],
  coin:     ['audio/coin.mp3', 0.5],     approve: ['audio/approve.mp3', 0.7],
  // menu: a settings pen click, one pencil stroke, a crumpled page opened back up (two takes), an achievement's sticker peel and its three notes
  pen:      ['audio/pen.mp3', 0.5],      scratch: ['audio/scratch.mp3', 0.3],   uncrumple1: ['audio/uncrumple1.mp3', 0.5], uncrumple2: ['audio/uncrumple2.mp3', 0.5],
  sticker:  ['audio/sticker.mp3', 0.5],  notes:   ['audio/notes.mp3', 0.45],
  // on the field (played through fieldSfx: the gain here x fieldVol): hit sticks, the crack on top, knockouts, wrap-ups, glances, blocks, line clashes, pancakes,
  // cut blocks, trucks, stiff arms, punch-outs, dive landings / slides, body catches. One-shots matched by kind (contact -18, hit sticks -14), hit 10 ms in
  hit_stick1: ['audio/hit_stick1.mp3', 1], hit_stick2: ['audio/hit_stick2.mp3', 1], hit_stick3: ['audio/hit_stick3.mp3', 1], hit_stick4: ['audio/hit_stick4.mp3', 1],
  hit_stick5: ['audio/hit_stick5.mp3', 1], hit_stick6: ['audio/hit_stick6.mp3', 1], hit_stick7: ['audio/hit_stick7.mp3', 1], hit_crack: ['audio/hit_crack.mp3', 0.8],
  hit_ko1:  ['audio/hit_ko1.mp3', 1],    hit_ko2: ['audio/hit_ko2.mp3', 1],    hit_reg1: ['audio/hit_reg1.mp3', 1], hit_reg2: ['audio/hit_reg2.mp3', 1],
  hit_glance1: ['audio/hit_glance1.mp3', 1], hit_glance2: ['audio/hit_glance2.mp3', 1], hit_block1: ['audio/hit_block1.mp3', 1], hit_block2: ['audio/hit_block2.mp3', 1],
  hit_block3: ['audio/hit_block3.mp3', 1], hit_line1: ['audio/hit_line1.mp3', 1], hit_line2: ['audio/hit_line2.mp3', 1],
  hit_pancake_a: ['audio/hit_pancake_a.mp3', 1], hit_pancake_b: ['audio/hit_pancake_b.mp3', 1], hit_cut1: ['audio/hit_cut1.mp3', 1], hit_cut2: ['audio/hit_cut2.mp3', 1],
  hit_truck1: ['audio/hit_truck1.mp3', 1], hit_truck2: ['audio/hit_truck2.mp3', 1], hit_stiff1: ['audio/hit_stiff1.mp3', 1], hit_stiff2: ['audio/hit_stiff2.mp3', 1],
  hit_punch1: ['audio/hit_punch1.mp3', 1], hit_punch2: ['audio/hit_punch2.mp3', 1], hit_dive: ['audio/hit_dive.mp3', 1], hit_slide: ['audio/hit_slide.mp3', 1],
  catch_body1: ['audio/catch_body1.mp3', 1], catch_body2: ['audio/catch_body2.mp3', 1],
  ballsnap: ['audio/ballsnap.mp3', 0.45], fingersnap: ['audio/fingersnap.mp3', 0.5], shutter: ['audio/shutter.mp3', 0.45], marker: ['audio/marker.mp3', 0.45],
};
const SND_USE = { penAt: 8,   // (penAt: s of the pencil recording a writing stretch may start in)
  signMs: 700, tickMs: 220, crumpleMs: 480, crumpleFade: 170, crumpleAt: [0, 0.4, 0.85, 1.3, 1.65], pressMs: 1500, pressVol: 0.12,   // stretches the game's own uses play (ms; at = s into the clip)
  wetFrom: 0.55, wetGap: 2500, wetBig: 0.33, wetHit: 0.2, wetDive: 0.25, wetTap: 0.15,   // wet impacts: from this rain (WXI, 0-1: light rain never squelches), ms between two, levels (big hit / tackle / dive landing / toe tap)
  wetOdds: { hit: 0.25, big: 0.45, dive: 0.4, tap: 0.25 },   // (the chance one plays at all, by kind)
  // throw = whoosh levels (lob / bullet); clang = ms of ring for the smallest / biggest post hit; hand = the high five / slap level jitter (+-);
  // stiff = the stiff arm's soft pad thump level (the thud recording); shushBig = a hush beat this strong gets the long shush; chantIn = ms after the pop the chant
  // starts, chantK = its level x CELEB.crowd.chantVol, chantBar = s of a chant's bar (all four chants: 100 bpm, 4 beats); koCrack = the knockout's crack level
  // whoosh = celebration whooshes: rate (playback speed, pitch follows) and level ranges, odds of the softer whoosh1, never the same pick twice running;
  // throwRate = +- playback-rate jitter on a throw's whoosh
  whoosh: { rate: [0.82, 1.22], vol: [0.6, 1], soft: 0.35, steps: 5 }, throwRate: 0.06,
  throw: { lob: 0.6, bullet: 0.95 }, clang: [700, 2700], hand: 0.12, stiff: 0.4, shushBig: 1.6, chantIn: 600, chantK: 2.2, chantBar: 2.4, koCrack: 0.9,
  warm: [['whoosh1', 'th'], ['whoosh2', 'th'], ['hit_crack', 'tc'], ['hit_crack', 'kc']] };   // (fast cues loaded when audio starts, so the first one isn't late)
// plays cue k at level v (x its table gain). o: ms (stop after), fade (out, ms), in (fade in, ms), at (s into the clip), tag (its own copy, so it can overlap itself),
// rate (playback speed, pitch not preserved)
// SND_ONCE = cue -> ms: a one-stroke recording asked for again inside that stretch is dropped (one stroke per event, whoever asks)
const SND_ONCE = { marker: 540 }, sndOnceT = {};
function sndRec(k, v = 1, o = {}) {
  const c = COLD_SND[k]; if (!c) return null;
  if (SND_ONCE[k]) { const t = performance.now(); if (t - (sndOnceT[k] || -1e9) < SND_ONCE[k]) return null; sndOnceT[k] = t; }
  const src = c[0] + (o.tag ? '#' + o.tag : '');
  return playSfx(src, Math.min(1, c[1] * v), o.ms || 60000, o.fade == null ? 250 : o.fade, o.in || 0, o.at || 0, o.rate || 1);
}
// a celebration whoosh: whoosh2 or now and then the softer whoosh1, at a rate (pitch) and level picked from SND_USE.whoosh, never the same pick twice running
let whooshLast = -1;
function celebWhoosh(v = 1) {
  const W_ = SND_USE.whoosh, n = W_.steps * 2; let i = Math.floor(sndRnd() * n);
  if (i === whooshLast) i = (i + 1 + Math.floor(sndRnd() * (n - 1))) % n;
  whooshLast = i;
  const soft = sndRnd() < W_.soft, step = i % W_.steps, rate = W_.rate[0] + (W_.rate[1] - W_.rate[0]) * (step + sndRnd()) / W_.steps;
  return sndRec(soft ? 'whoosh1' : 'whoosh2', 0.8 * v * (W_.vol[0] + sndRnd() * (W_.vol[1] - W_.vol[0])), { fade: 60, tag: 'w', rate });
}
function sndWarm() {   // (SND_USE.warm: the element each fast cue will play through, made and loading before its first use)
  try { for (const [k, tag] of SND_USE.warm) { const src = COLD_SND[k][0] + (tag ? '#' + tag : ''); if (!sfxPlaying[src]) { const a = sfxPlaying[src] = auNew(src); a.preload = 'auto'; a.load(); } } } catch (e) {}
}
// the paper crumple, everywhere it is used (page changes, popups, the cold open's torn page): a short slice of the 2.2 s recording, a different one each
// time (SND_USE.crumpleAt = where the slices start, crumpleMs / crumpleFade = how long one plays and fades), never the same slice twice running
let crumpleLast = -1;
// a crumpled page opened back up: one of the two uncrumple takes, never the same twice running
const UNCRUMPLE = { takes: ['uncrumple1', 'uncrumple2'], last: 0 };
const uncrumpleSfx = (v = 1) => { UNCRUMPLE.last = 1 - UNCRUMPLE.last; return sndRec(UNCRUMPLE.takes[UNCRUMPLE.last], v, { fade: 40 }); };
function crumpleSfx(v = 1) {
  const A = SND_USE.crumpleAt; let i = Math.floor(sndRnd() * A.length);
  if (A.length > 1 && i === crumpleLast) i = (i + 1 + Math.floor(sndRnd() * (A.length - 1))) % A.length;
  crumpleLast = i;
  return sndRec('crumple', v * (0.9 + sndRnd() * 0.2), { ms: SND_USE.crumpleMs, fade: SND_USE.crumpleFade, at: A[i] });
}
let wetSfxAt = 0;
function wetSfx(v = 1, kind = 'hit') {   // a body hitting soaked turf: tackles, dive landings and slides in rain games (now and then: SND_USE.wetOdds)
  if (typeof WXI === 'undefined' || !game || !game.wx || game.over || !wxLive() || !sndOn() || WXI.rain < SND_USE.wetFrom || performance.now() - wetSfxAt < SND_USE.wetGap) return;
  if (sndRnd() >= (SND_USE.wetOdds[kind] || SND_USE.wetOdds.hit)) return;
  wetSfxAt = performance.now(); sndRec('splash', v * Math.min(1, 0.5 + 0.5 * WXI.rain) * fieldVol('wet'), { fade: 200 });
}
// popups that are the defense's good play (the rest are yours)
const OPP_POPUPS = new Set(['BOOM!', 'SACKED', 'INTERCEPTED', 'KNOCKOUT', 'KNOCKED OUT OF BOUNDS', 'BLOCKED', 'PUNCHED OUT']);
// ambient crowd: volumes 0..1 (quiet = the home crowd hushed by the road team's big play), xfade = loop seam
// crossfade (s), rise / fall = volume change per second, run = yards past the line for a full-hype run
// scramble = s of the QB extending the play for full scramble hype (capped at scrambleMax)
// tense = extra hum in a close, late game (full at max tension), red = extra hum in the red zone (full at the goal line), redZone = yards out it starts
const CROWD_SFX = { tense: 0.07, red: 0.05, redZone: 20, base: 0.16, peak: 0.8, quiet: 0.17, xfade: 2.5, rise: 0.55, fall: 0.15, run: 20, deep: 35, scramble: 4, scrambleMax: 0.7, turn: 0.6, turnClose: 40, free: 0.6 };   // turn / turnClose = a returned turnover's swell; free = the swell for a carrier in open field
// cut = s the
// layers take to drop at the snap; release = crowdCheer / crowdGroan level x (1 + release x the snap's tension); lag = ms a reaction waits [min, max], bigAt = a
// reaction this big gets a second layer stagger ms later; wallAt / hushAt / restAt = tension / restless a scene starts at; buzzPlays = plays of a home drive for
// the buzz; blow = points for party / exodus; waveS = s between waves; stunMs / lullMs = how long a stunned / lull lasts; carryS = s of
// carry a full-size home play leaves, carryLvl = the hum it holds (share of peak); bigGain = yd of a big gain; victoryS / exodusPoS = NFL s left for the victory
// roar / a playoff exodus; ten = tension (adds; late / two / last / ot / close / blow multiply; x (stakes0 + stakes x the game's stakes)); mom = momentum pushes
// (decay = share lost a play); rest = restless per failure; energy = start (base + mood + stakes), eased by ease / s toward + mom x momentum, + late, + come, -
// exodus; eBed0 + eBed x energy = the bed in a normal scene; ctx = the game's context (stakes0 neutral, po0 the first playoff round, late from week lateFrom,
// rec = the records' pull, div, mood from win% / streak, road0 + roadRival + roadBowl = the visiting fans' share); ev* = a reaction's level x stakes / momentum /
// a comeback; the rest = scene levels.
// tailS = [small, big] s a level takes to settle after a reaction / scene exit (bigger moments, higher stakes = longer); fallMin = the shortest s a
// full peak-to-base drop may take (only the deliberate hushes are faster); live = the in-play rules (crowdLiveTick): pressYd / pressNear = a free rusher
// this close starts / maxes the pressure, pressLp = the home QB's anxious murmur, escOoh = the deflating ooh,
// airMin / airFull = air yards with no / the full held breath, airDip / airLp (nothing rises before the play is decided), puntSigh, nervLp = the murmur while the visitors break one, fumDip / fumLp = the hold over a loose ball,
// breakPeak = a breakaway that was caught (sigh / relief), oneYd = tackled this close to the goal line = a near miss
const CROWD_AI = { minLoopS: 10, stunV: 0.6,   // (minLoopS 10: three of the crowd loops are 10-12 s, all the steady material their recordings have; stunV = crowd_stunned's level)
  osGap: [7, 16], tailS: [8, 15], fallMin: 5.5,
  live: { pressYd: 3, pressNear: 1, pressLp: 2600, escOoh: 0.4, airMin: 12, airFull: 30, airDip: 0.3, airLp: 1600,
    puntSigh: 0.18, nervLp: 2400, fumDip: 0.7, fumLp: 1400, breakPeak: 0.8, oneYd: 1.5, missMax: 3 },
  fade: 4.5, cut: 4.2, release: 1.2, lag: [80, 250], bigAt: 0.7, stagger: 300, wallAt: 0.2, hushAt: 0.22, restAt: 0.6, buzzPlays: 6, blow: 17,
  waveS: 25, stunMs: 6000, lullMs: 6000, carryS: 7, carryLvl: 0.45, bigGain: 20, victoryS: 40, exodusPoS: 120, booGap: 20000,
  jeerAdd: 0.3, rivalBoo: 1.15, wallUp: 0.5, hushDip: 0.55, kickBig: 0.9, kickTen: 0.55, injuryLvl: 0.06, victoryLvl: 0.6,
  eBed0: 0.75, eBed: 0.5, split: 0.6, murMs: 2500, failLullMs: 4000, garbage: 31, ovFade: 3000, ovV: 0.7, ovShortMs: 2200, ovShortV: 0.3, evStakes0: 0.85, evStakes: 0.3, evMom: 0.25, comeK: 1.25,
  ten: { base: 0.1, d3: 0.25, d4: 0.4, short: 0.1, long: -0.08, goal: 0.15, goalDown: 0.05, red: 0.15, gw: 0.15, late: 1.35, two: 1.15, last: 1.5, ot: 1.5, close: 1.25, blow: 0.1, stakes0: 0.8, stakes: 0.5 },
  mom: { decay: 0.15, score: 0.35, take: 0.4, sack: 0.15, stop: 0.3, out3: 0.2, big: 0.2 },
  rest: { fail: 0.3, sack: 0.15 },
  energy: { base: 0.35, mood: 0.25, stakes: 0.3, ease: 0.05, mom: 0.2, late: 0.2, come: 0.25, exodus: 0.4 },
  ctx: { stakes0: 0.3, po0: 0.6, late: 0.4, lateFrom: 10, rec: 0.4, div: 0.15, moodWp: 0.3, moodSk: 0.04, road0: 0.15, roadRival: 0.1, roadBowl: 0.35 } };
// reactions scale min..max with how much the moment matters (gameImpact); stack = louder per back-to-back big play;
// hype = how built-up a play has to get before its end earns a cheer or a groan; road = the road team's fans
// (and the buzz for the road team's big plays) x the home crowd's volume
// stackLevel = extra volume per back-to-back cheer, x its level; handoff = s left in a clip when the other one takes over
// (fading in over handoffFade s) so a long moment keeps roaring
// fadeOut = ms a cheer / boo takes to die away into the ambience
// hugeLong = x the length of a touchdown / pick reaction, hugeLayer = its second clip's volume (x the first's)
// boos (the home crowd at a road team's play, crowdCheer): minLevel = a boo only at this level or more (after gameImpact; a huge play, touchdown / pick, always
// qualifies); gapMs = no new boo for this long after one ends; perDrive = most boos a drive (drive = whose ball + the score); decay = each boo in a run (boos less than
// runMs apart) multiplies the odds of the next by this. A boo plays ONCE and fades: never extended or handed off (a huge play may still layer the second copy once).
const BOO = { minLevel: 0.6, gapMs: 7000, perDrive: 3, decay: 0.6, runMs: 45000 };
let booEnd = 0, booLast = 0, booRun = 0, booDrive = 0, booKey = '';
const CROWD_IMPACT = { stackCap: 0.9, hugeLong: 1.4, hugeLayer: 1, fadeOut: 3500, fadeIn: 60, menuFade: 900, min: 0.7, max: 1.25, stack: 0.08, stackLevel: 0.08, handoff: 1.3, handoffFade: 900, hype: 0.4, road: 0.75 };
const SACK_CROWD = 0.8;   // crowd level of a sack (a big play for the defense: see sackCall)
const CHEER_POPUPS = { 'HURDLE': 0.6, 'BROKEN TACKLE': 0.45, 'JUKED': 0.5, 'SPIN MOVE': 0.55, 'TRUCKED': 0.7, 'BOOM!': 0.8,
                       'SACKED': 0.8, 'TOUCHDOWN': 1, 'INTERCEPTED': 0.9, 'KNOCKOUT': 0.8, 'KNOCKED OUT OF BOUNDS': 0.8, 'PUNCHED OUT': 0.7, 'BLOCKED': 0.8,
                       'MOSSED': 0.85, 'ONE-HANDER': 0.65 };   // (ONE-HANDED GRAB: 0.85 in 07's Object.assign)
let cheerUntil = 0, cheerLevel = 0;
const crowdFx = { until: 0, level: 0, boo: 0, wave: -1e9 };   // (boo / wave: the handmade stands' tilt and wave, draw only: see HANDMADE)   // drives the fans' arms-up bounce (performance.now() ms)

// Plays a clip for at most maxMs, fading the last fadeMs of it.
// (one copy of each clip at a time: a new one cuts off the one still playing)
const sfxPlaying = {};
// returns a handle { a, vol, maxMs, t0 }: raising vol / maxMs while it plays makes it louder / longer
const sfxCtl = {};
const SFX_TOUCH = { layers: 2, re: /#(big|road|climax)/ };   // at most this many extra crowd layers (#big / #road / #climax copies) play at once (a busy touchdown had ~11 media elements live)
const SFX_SLEW = { up: 0.45, down: 0.8 };   // how fast (volume per second) a playing clip's loudness glides to a new level
function playSfx(src, vol, maxMs, fadeMs, fadeInMs = 0, startAt = 0, rate = 1) {   // startAt: seconds into the clip to begin (a different stretch of it each time); rate: playback speed (pitch follows it)
  if (LG_SAND) return null;   // (a league tape's sandbox play is silent: nothing starts)
  vol = (vol == null ? 1 : vol) * volCh(sndChOf(src));   // (its channel's slider)
  if (celebSndOn) CELEB_SRC.add(src);   // (any clip a celebration starts, media element or decoded buffer: celebHush fades it)
  if (TOUCH && SFX_TOUCH.re.test(src)) { let n = 0; for (const c of sfxLive) if (c.src && SFX_TOUCH.re.test(c.src) && !c.a.paused) n++; if (n >= SFX_TOUCH.layers) return; }   // (phones: many media elements at once stutter on iOS)
  const tr = crowdTrim(src);   // (the crowd clip's level trim, CROWD_CLIP; 1 for everything else)
  if (sbufOn()) { const bc = sbufStart(src, vol, maxMs, fadeMs, fadeInMs, startAt, rate, tr); if (bc) return bc;   // (decoded buffer; else the element below)
    if (TOUCH && !SBUF.skip.test(src) && (liveNow() || results || sndFileCh(src) === 'menu')) { perfNote('sfx skipped ' + src.split('#')[0].replace('audio/', '')); return null; } }   // (a phone mid-play or on a menu, or any page / button cue: one not decoded yet is skipped (it is decoding for next time), a media element's start cost 33-200 ms; throwSfx falls back to its synthesized whoosh)
  try {
    // one audio element per clip, reused (a new Audio every play left hundreds of media players waiting on GC in Chrome); a re-trigger while it still plays
    // takes the clip's second element and fades the old one out over SFX_FIX.retrig ms (a pause() cut it dead: the cheers)
    let a = sfxPlaying[src];
    if (!a) a = sfxPlaying[src] = auNew(src);
    else if (!a.paused && !a.ended) {
      const old = a._ctl; if (old && !old.fadeAt) { old.fadeAt = performance.now(); old.fadeMs2 = sfxRetrig(src); }
      const b = a._twin || (a._twin = Object.assign(auNew(src), { _twin: a }));
      if (!b.paused) b.pause();
      a = sfxPlaying[src] = b;
    }
    else a.pause();
    try { a.currentTime = startAt > 0 ? startAt : 0; } catch (e) {}
    try { a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = false; a.playbackRate = rate; } catch (e) {}   // (always set: the element is reused)
    sfxGain(a, fadeInMs ? 0 : Math.min(1, vol * tr * VOL()));
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
    const ctl = sfxCtl[src] = a._ctl = { src, a, vol, maxMs, t0: performance.now(), fadeMs: fadeMs, fadeIn: fadeInMs, startAt, rate, tr, sh: 0 };
    sfxLive.add(ctl);
    return ctl;
  } catch (e) { /* no audio available */ }
}
// every playing clip's fades / slew in ONE pass a frame (frame() calls sfxTick)
const sfxLive = new Set();
const SND_MENU = { fadeMs: 400, ch: { crowd: 1, players: 1, sfx: 1 } };   // a menu taking the screen fades the game's live clips (these channels) over fadeMs, once
let sndMenuWas = false;
function sndMenuHush() {   // (menu-channel clips play on)
  const now = performance.now();
  for (const c of sfxLive) if (SND_MENU.ch[sndChOf(c.src)] && !c.a.paused && !c.a.ended && !c.fadeAt) { c.fadeAt = now; c.fadeMs2 = SND_MENU.fadeMs; }
}
function sfxTick() {
  const menu = !!(results && !reelLoud()); if (menu && !sndMenuWas) sndMenuHush(); sndMenuWas = menu;   // (the change to a menu: the end-of-game reel's own sound, reelLoud, keeps going)
  if (sbufQ.length && !sbufBusy) sbufPump();   // (decodes waiting for the dead ball)
  if (sbufRaw.length && !liveNow()) { const f = sbufRaw.shift(), b = sbufRaw.shift(); sbufReady(f, b); }   // (one raw decode shaped a frame, never mid-play)
  if (bedQ.length) bedTick();
  if (!sfxLive.size) return;
  const nowT = performance.now();
  for (const ctl of sfxLive) {
    const a = ctl.a;
    if (a._ctl !== ctl) { sfxLive.delete(ctl); continue; }   // (the element was reused for a newer play of this clip)
    if ((a.ended || a.paused) && !ctl.sh) sndShortChk(ctl, nowT, a.ended ? 'end' : 'stop');
    if (a.ended || a.paused && nowT - ctl.t0 > 400) { sfxLive.delete(ctl); continue; }
    const end = Math.min(ctl.maxMs, isFinite(a.duration) && a.duration > 0 ? (a.duration - ctl.startAt) * 1000 / ctl.rate : ctl.maxMs);
    const e = nowT - ctl.t0;
    if (e >= end) { sndShortChk(ctl, nowT, 'max'); a.pause(); sfxLive.delete(ctl); continue; }
    const fin = ctl.fadeIn ? Math.min(1, e / ctl.fadeIn) : 1;          // fade in...
    const fo = Math.min(ctl.fadeMs, end * 0.6);   // (a short clip's fade is never longer than most of it)
    const fout = e > end - fo ? Math.max(0, (end - e) / fo) : 1;   // ...and out
    // (fadeSfx / a re-trigger: told to bow out early, it fades from wherever it is)
    const early = ctl.fadeAt ? Math.max(0, 1 - (nowT - ctl.fadeAt) / ctl.fadeMs2) : 1;
    if (!early) { sndShortChk(ctl, nowT, 'fade'); a.pause(); sfxLive.delete(ctl); continue; }
    // (a louder target is glided up to, never jumped to)
    const dtS = Math.min(0.1, (nowT - (ctl.lastT || nowT)) / 1000);
    ctl.lastT = nowT;
    ctl.cur = ctl.cur == null ? ctl.vol : ctl.cur + Math.max(-SFX_SLEW.down * dtS, Math.min(SFX_SLEW.up * dtS, ctl.vol - ctl.cur));
    sfxGain(a, ctl.cur * (ctl.tr || 1) * fin * fout * early * VOL() * duck);
  }
}

// crowd sounds that stop within SND_SHORT.ms of starting (the online guest's short crowd pops, not reproduced headless): counted on this device with the file,
// how long it sounded, how it ended and the audio state then, shown on the CROWD line of the FRAME TIMES copy (log = the last few)
const SND_SHORT = { ms: 250, n: 0, log: [] };
function sndShortChk(ctl, nowT, why) { ctl.sh = 1; if (nowT - ctl.t0 < SND_SHORT.ms) sndShortNote(ctl.src, nowT - ctl.t0, why); }
function sndShortNote(src, ms, why) {
  if (sndChOf(src) !== 'crowd') return;
  const S = SND_SHORT; S.n++;
  S.log.push(String(src).replace('audio/', '') + ' ' + Math.round(ms) + 'ms ' + why + ' ' + state + (paused ? ' pz' : '') + (hushed ? ' hush' : '') + (sndQuietNow() ? ' quiet' : '') + (actx ? ' ' + actx.state : '') + (ONL.on ? (ONL.guest ? ' guest' : ' host') : ''));
  if (S.log.length > 6) S.log.shift();
}
// one blast at the end of a play; a play that ends the half or the game gets the long end whistle instead
let endWhistleAt = -1e9;
function whistle() { if (performance.now() - endWhistleAt > 5000) playSfx(SFX.whistle, 0.8, 1600, 600, 150); }
// a sound due a moment later is decided when it is asked for: a league tape's sandbox play (LG_SAND) is over by the time a timer fires, so playSfx's own check can't see it
function sndLater(f, ms) { if (!LG_SAND) setTimeout(f, ms); }

// fade a clip that's still playing out over ms (instead of cutting it off)
function fadeSfx(src, ms = 600) {
  const c = sfxCtl[src];
  if (c && !c.a.paused && !c.a.ended && !c.fadeAt) { c.fadeAt = performance.now(); c.fadeMs2 = ms; }
}

// Small synthesized impact sounds (no asset files): the thwap of a catch and the thud of a tackle.
let actx = null, noiseBuf = null;
function ac() {
  try {
    if (document.hidden || LG_SAND) return null;   // (LG_SAND: no synthesized or decoded sound starts inside a league tape's sandbox play)
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { actx = new (window.AudioContext || window.webkitAudioContext)(); }
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = sndRnd() * 2 - 1;
      loadClips(actx); sndWarm(); sbufWarm();
    }
    if (actx.state !== 'running' && actx.state !== 'closed') { const r = actx.resume(); if (r && r.catch) r.catch(() => {}); }   // (iOS also leaves it 'interrupted' after a call / app switch)
    return actx.state === 'running' ? actx : null;
  } catch (e) { return null; }
}
// phones suspend / "interrupt" the audio context (a call, the screen locking, switching apps) and only a touch wakes it again: sounds were dropped until the next page load.
// Every touch / key / the page coming back resumes it, so nothing cuts out for good.
const SND_HIDE_S = 0.15;   // seconds the master gain takes to fade out when the tab is left (and back in when it returns)
const audioFade = () => { try { if (document.hidden && musicH) { musicH.pause(); musicV = 0; }   // (menu music is a bed straight to the destination, not through master, and its tick stops with the frame loop off the tab: paused here, faded back in by menuMusicTick)
  if (actx && actx.master) { const g = actx.master.gain, t = actx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(document.hidden ? 0 : SETTINGS.volume * duck, t + SND_HIDE_S); } } catch (e) {} };
const audioWake = () => { try { if (actx && actx.state !== 'running' && !sndQuietNow() && !hushed) actx.resume().catch(() => {}); } catch (e) {} };
// browsers start audio only inside a real gesture (iOS: a touchend / pointerup, not the press): the first one builds the context, every later one wakes it.
// Window CAPTURE, so a layer that stops the real event (the menu tap layer replays it later, untrusted) never takes the gesture away.
const sndGesture = e => { if (!e.isTrusted) return; if (!actx) ac(); else audioWake(); };
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(ev, sndGesture, { capture: true, passive: true });
document.addEventListener('visibilitychange', audioFade);
document.addEventListener('visibilitychange', audioWake);
window.addEventListener('pageshow', audioWake);
// --- sound volume on phones (v0.60). iOS Safari ignores HTMLMediaElement.volume (it always reads 1): no fades, no ducking, every clip at full level, each one
// stopping dead at pause(). Checked once at load (set 0.5, read it back); where it can't be set, the volume property of every media element is replaced by one
// that routes the element (once, the first time its volume is set) through the audio context: element -> its own GainNode -> destination, and sets gain.value.
// Every existing `el.volume = v` / read of el.volume keeps working unchanged. Not from file:// (a media element source is silent there). SFX_FIX.force = test it
// on a laptop; retrig = ms a re-triggered clip's old play fades out over (a crowd pop's: CROWD_POP_O.xfade, it dies out under the new one).
const SFX_FIX = { force: false, retrig: 60 };
const SFX_POP_RE = /#(pop|apex)$/, sfxRetrig = src => SFX_POP_RE.test(src) ? CROWD_POP_O.xfade : SFX_FIX.retrig;
let sfxVolRO = null;
// iOS / iPadOS are routed whatever the read-back says (newer Safari keeps the number it was given but still plays at full level, so the check alone missed them)
const sfxIOS = () => { try { const n = navigator; return /iP(hone|ad|od)/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); } catch (e) { return false; } };
function sfxVolCheck() {
  if (sfxVolRO !== null) return sfxVolRO;
  try { const t = new Audio(); t.volume = 0.5; sfxVolRO = SFX_FIX.force || sfxIOS() || Math.abs(t.volume - 0.5) > 0.01; } catch (e) { sfxVolRO = false; }
  if (sfxVolRO && /^https?:$/.test(location.protocol)) sfxVolShim();
  return sfxVolRO;
}
function sfxVolShim() {
  const D = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume'); if (!D || !D.set || D.get._pp) return;
  const route = el => {
    if (el._g !== undefined) return el._g;
    const c = ac() || actx; if (!c) return null;   // (no context yet: plain volume for now, routed on a later set)
    try { D.set.call(el, 1); const src = c.createMediaElementSource(el), g = c.createGain(); src.connect(g); g.connect(c.destination); el._g = g; } catch (e) { el._g = null; }
    return el._g;
  };
  const get = function () { return this._sv != null ? this._sv : D.get.call(this); }; get._pp = true;
  Object.defineProperty(HTMLMediaElement.prototype, 'volume', { configurable: true, enumerable: D.enumerable, get,
    set(v) { v = Math.max(0, Math.min(1, +v || 0)); this._sv = v; const g = route(this); if (g) sfxGainSet(g, v); else D.set.call(this, v); } });
  sfxRoute = route;
}
// sfxGain(a, v): THE way to set a media element's loudness (fades, ducks, re-trigger fades, weather loops, footsteps). Routed elements (phones, sfxVolShim) get
// their own GainNode's gain eased there (no zipper clicks from a per-frame step); everything else = a.volume. An element made before the audio context existed
// is hooked up on its first sfxGain after it does (route retries).
let sfxRoute = null;
const SFX_GAIN = { tc: 0.012 };   // s: the GainNode's ease toward each new level
function sfxGainSet(g, v) { try { const c = g.context; if (Math.abs(g.gain.value - v) < 0.002) return; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(v, c.currentTime, SFX_GAIN.tc); } catch (e) { g.gain.value = v; } }
function sfxGain(a, v) { if (!a) return; v = Math.max(0, +v || 0); if (!a._bed) v = Math.min(a._cap || 1, v); a.volume = v; }   // (_cap: a decoded crowd clip whose CROWD_CLIP trim is above 1)   // (a bed loop's handle takes a gain above 1)   // (the volume setter routes + eases when the shim is on)
sfxVolCheck();
// --- sound buffers (v0.70 phones): starting a media element (pause, seek, play, routed through createMediaElementSource) stalled iOS 300+ ms when a touchdown
// started several. playSfx plays short recordings from AudioBuffers decoded once (a BufferSource per play, like clipSfx); the returned "element" is a stand-in
// with paused / ended / duration / currentTime / volume / playbackRate / pause(), so sfxTick, the crowd code and hsPitch work unchanged.
// on: 'auto' = touch + iOS, true / false = forced. sr = decode rate (hi = files kept at 48 kHz), monoS = longer files are mixed to mono, cap = s kept of a long bed
// (a start past half of it wraps into the first half), skip = loops / beds that stay on media elements, warm = decoded when audio starts (the rest on first use:
// that play still goes through the element). Decoding never starts during a live play (sbufPump waits). sbufReport() = decoded sizes.
const SBUF = { sr: 32000, hi: /\/(whistle|endwhistle|upgrade)\.mp3$/, monoS: 5, cap: { 'audio/eraser.mp3': 3, 'audio/pencil.mp3': 3 },
  skip: /\/(crowd_(bed|tense|wall|restless2?|thin2?|happy|chant2|chant_surge)|rain|wind|classroom|steps_\w+|music_\w+)\./, attack: 0.006, stop: 0.008,
  warm: ['whoosh1', 'whoosh2', 'whistle', 'endwhistle', 'hit_stick1', 'hit_stick2', 'hit_stick3', 'hit_stick4', 'hit_stick5', 'hit_stick6', 'hit_stick7', 'hit_crack',   // (the in-play cues first)
    'hit_ko1', 'hit_ko2', 'hit_reg1', 'hit_reg2', 'hit_glance1', 'hit_glance2', 'hit_block1', 'hit_block2', 'hit_block3', 'hit_line1', 'hit_line2', 'hit_pancake_a', 'hit_pancake_b',
    'hit_truck1', 'hit_truck2', 'hit_stiff1', 'hit_stiff2', 'hit_punch1', 'hit_punch2', 'hit_dive', 'hit_slide', 'hit_cut1', 'hit_cut2', 'catch_body1', 'catch_body2',
    'crowd_cheer1', 'crowd_cheer2', 'crowd_cheer3', 'crowd_td', 'crowd_pop', 'crowd_road', 'crowd_applause', 'crowd_ohh', 'crowd_gasp1', 'crowd_gasp2', 'crowd_stunned',
    'crowd_groan1', 'crowd_groan2', 'crowd_boo1', 'crowd_boo2', 'crowd_boo_long', 'crowd_chant', 'crowd_chant_rise',
    'clang', 'highfive', 'shush', 'shush2', 'stamp', 'register', 'yell', 'splash', 'thud', 'ground', 'hitcrack', 'smack', 'boulder', 'ballsnap', 'fingersnap'],
  warmUi: ['flip', 'crumple', 'btn', 'click', 'tap', 'tick', 'press', 'card', 'folder', 'locked', 'coin', 'approve', 'upgrade', 'swoosh', 'tear', 'uncrumple1', 'uncrumple2',
    'pen', 'scratch', 'sticker', 'notes', 'marker', 'shutter', 'eraser', 'pencil'] };   // (warmUi = the menus' page / button cues, decoded first: menus are on screen from the start; eraser / pencil kept to 3 s, their slices wrap)
const sbuf = {}, sbufSz = {}, sbufQ = []; let sbufBusy = false;
const sbufOn = () => true;   // (every device plays decoded buffers: a media element seeked into a long mp3 started its cheer late on laptops)
function sbufWant(f) { if (sbuf[f] !== undefined || SBUF.skip.test(f)) return; sbuf[f] = 0; sbufQ.push(f); sbufPump(); }
function sbufWarm() { if (!sbufOn()) return; for (const L of [SBUF.warmUi, SBUF.warm]) for (const n of L) sbufWant('audio/' + (n.includes('.') ? n : n + '.mp3')); }   // (one file at a time, decoded off the main thread; the shaping is a sliced chore, sbufReady)
function sbufPump() {
  if (sbufBusy || !sbufQ.length || !actx || liveNow() || window.BENCH && window.BENCH.sbufHold) return;   // (BENCH.sbufHold: the bench holds the decoder back, T-SND)
  sbufBusy = true; const f = sbufQ.shift();
  const done = () => { sbufBusy = false; sbufPump(); };
  fetch(f).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(ab => sbufDecode(ab, f)).then(b => { if (liveNow()) sbufRaw.push(f, b); else sbufReady(f, b); done(); }, () => { sbuf[f] = null; done(); });
}
// a decode that lands during a live play is kept raw and shaped at the next dead ball (sbufShape copies / mixes the whole file); one a frame (sfxTick)
const sbufRaw = [];
function sbufReady(f, b) {   // (the shaping (a copy / a mono mix of a long file, 17-49 ms) runs as a sliced chore; the cue stays undecoded (0) until it is done)
  const J = sbufShapeJob(b, f);
  if (!J) { sbufSz[f] = b.length * b.numberOfChannels * 4; sbuf[f] = b; bedFire(f); return; }
  chore('sbuf ' + f, until => { if (sbufShapeStep(J, until)) return true; const o = J.o; sbufSz[f] = o.length * o.numberOfChannels * 4; sbuf[f] = o; bedFire(f); return false; }, { key: 'sbuf:' + f });
}
const SBUF_CHUNK = 65536;   // (samples between clock checks in the sliced copies)
function sbufShapeJob(b, f) {   // null = nothing to shape; else the job sbufShapeStep runs: same sums in the same order as sbufShape
  const cap = SBUF.cap[f], len = cap ? Math.min(b.length, Math.round(cap * b.sampleRate)) : b.length, mono = b.numberOfChannels > 1 && b.duration > SBUF.monoS && (sbufOn() || !bedFiles.has(f));
  if (!(len < b.length || mono)) return null;
  const n = mono ? 1 : b.numberOfChannels;
  return { b, len, mono, n, o: actx.createBuffer(n, len, b.sampleRate), ch: 0, j: 0, i: 0 };
}
function sbufShapeStep(J, until) {   // true = more to do
  const b = J.b, len = J.len;
  while (J.ch < J.n) {
    const d = J.o.getChannelData(J.ch);
    if (J.mono) {
      const k = 1 / b.numberOfChannels;
      while (J.j < b.numberOfChannels) { const s = b.getChannelData(J.j); while (J.i < len) { const e = Math.min(len, J.i + SBUF_CHUNK); for (let i = J.i; i < e; i++) d[i] += s[i] * k; J.i = e; if (performance.now() >= until && J.i < len) return true; } J.i = 0; J.j++; }
    } else { const s = b.getChannelData(J.ch); while (J.i < len) { const e = Math.min(len, J.i + SBUF_CHUNK * 4); d.set(s.subarray(J.i, e), J.i); J.i = e; if (performance.now() >= until && J.i < len) return true; } J.i = 0; }
    J.ch++; J.j = 0;
  }
  return false;
}
function sbufDecode(ab, f) {
  let c = actx; if (sbufOn() || !bedFiles.has(f)) try { const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; c = new OC(1, 1, SBUF.hi.test(f) ? 48000 : SBUF.sr); } catch (e) {}   // (a bed loop on a laptop keeps its quality: decoded at the context's own rate)
  perfDecN++; perfBlk.dec = 1; const done = () => { perfDecN--; perfBlk.dec = 1; };   // (FRAME TIMES: a decode in flight is tagged on the spike line)
  const pr = new Promise((res, rej) => { const p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); pr.then(done, done); return pr;
}
function sbufStart(src, vol, maxMs, fadeMs, fadeInMs, startAt, rate, trim = 1) {   // (null = not decoded yet / no running context: playSfx uses the element)
  const f = src.split('#')[0], b = sbuf[f];
  if (!b) { if (b === undefined) sbufWant(f); return null; }
  const c = ac(); if (!c) return null;
  const old = sfxCtl[src]; if (old && !old.a.paused && !old.a.ended && !old.fadeAt) { old.fadeAt = performance.now(); old.fadeMs2 = sfxRetrig(src); }
  const D = b.duration; if (SBUF.cap[f] && startAt > D * 0.5) startAt %= D * 0.5;
  startAt = Math.max(0, Math.min(startAt, D - 0.02));
  const s = c.createBufferSource(), g = c.createGain(), cap = Math.max(1, trim), v0 = fadeInMs ? 0 : Math.min(cap, vol * trim * VOL()), t0 = c.currentTime;
  s.buffer = b; s.playbackRate.value = rate; s.connect(g); g.connect(c.destination);
  g.gain.setValueAtTime(0, t0); if (v0) g.gain.linearRampToValueAtTime(v0, t0 + SBUF.attack);
  s.start(t0, startAt);
  let r = rate, tr = t0, pos = startAt;
  const a = { duration: D, paused: false, ended: false, _sv: v0, _sb: 1, _cap: cap,
    get currentTime() { return pos + (c.currentTime - tr) * r; },
    get playbackRate() { return r; }, set playbackRate(v) { pos = this.currentTime; tr = c.currentTime; r = v; try { s.playbackRate.value = v; } catch (e) {} },
    get volume() { return this._sv; }, set volume(v) { this._sv = v; sfxGainSet(g, v); },
    pause() { if (this.paused) return; this.paused = true; try { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, SBUF.stop); s.stop(t + SBUF.stop * 4); } catch (e) {} } };
  s.onended = () => { a.ended = a.paused = true; try { g.disconnect(); } catch (e) {} };
  sfxPlaying[src] = a;
  const ctl = sfxCtl[src] = a._ctl = { src, a, vol, maxMs, t0: performance.now(), fadeMs, fadeIn: fadeInMs, startAt, rate, tr: trim, sh: 0 };
  sfxLive.add(ctl);
  return ctl;
}

// --- bed loops (v0.79): the rain, the wind and the crowd's hum beds play from AudioBuffers decoded once (they were media elements on every device, each routed
// through createMediaElementSource on iOS), through ONE helper: h = bedLoop(file, o)
//   o.xfade = s of the tail cross-faded (equal power) into the head so the loop has no seam (BED.xfade; 0 = the file already loops, e.g. wind.mp3);
//   o.from / o.to = loop only that stretch of the file (a layer: a copy of the stretch is made, baked with its own cross-fade); o.once = play to the end, no loop
//   (the crowd's two alternating beds); o.at = s into the loop (or the file, once) it starts from; o.vol = starting volume; o.lp = starting low-pass in Hz.
// The handle is a stand-in for a media element: volume (may go above 1 on a buffer), paused, ended, play(at), pause(), currentTime, duration (NaN until decoded),
// startAt, rate, lp(hz, tc) (eased low-pass; no argument = wide open), drop() (stop + forget). Chain: BufferSource (loop) -> BiquadFilter (lowpass) -> Gain ->
// destination; the caller's volume is absolute (multiply volOf(channel) yourself, as with an element). Fetched + decoded once per file through sbufPump's queue
// (never during a live play); phones decode at SBUF.sr in mono (sbufShape), laptops at the context's rate in stereo. Until the buffer exists the handle waits
// silent and starts itself (bedTick).
// Never started through playSfx (the online wrapper would forward it): each device runs its own beds.
const BED = { xfade: 1.5, rainXf: 2, lpTc: 0.25, open: 22000, q: 0.707 };
const bedFiles = new Set(), bedBaked = {}, bedQ = [], BED_OK = Promise.resolve();
function bedWant(f) { bedFiles.add(f); if (sbuf[f] === undefined) { sbuf[f] = 0; sbufQ.push(f); sbufPump(); } }
function bedXf(d, s, j, X) { for (let i = 0; i < X; i++) { const k = i / X * Math.PI / 2; d[i] = d[i] * Math.sin(k) + s[j + i] * Math.cos(k); } }   // (d's head blended with s's tail from j: equal power)
function bedBuf(h) {   // the buffer this handle plays (null = not ready); a stretch / the cross-fade is baked once, at a dead ball
  if (h.buf) return h.buf;
  const f = h.file, b = sbuf[f], o = h.o; if (!b || !actx) return null;
  const sr = b.sampleRate, xf = o.xfade == null ? BED.xfade : o.xfade;
  if (o.from != null || o.to != null) {
    if (liveNow() || h._job) return null;
    const i0 = Math.max(0, Math.round((o.from || 0) * sr)), i1 = Math.max(i0 + 2, Math.min(b.length, Math.round((o.to == null ? b.duration : o.to) * sr)));
    const X = h.once ? 0 : Math.min(Math.round(xf * sr), (i1 - i0) >> 1), n = i1 - i0 - X;
    // (the stretch's copy + cross-fade (13-22 ms) is a sliced chore; the handle waits silent in bedQ meanwhile, bedTick starts it once h.buf is there)
    const J = h._job = { nb: null, ch: 0, i: 0 };
    chore('bedBuf', until => {
      if (h._job !== J) return false;
      if (!J.nb) { J.nb = actx.createBuffer(b.numberOfChannels, n, sr); if (performance.now() >= until) return true; }
      while (J.ch < b.numberOfChannels) {
        const src = b.getChannelData(J.ch), d = J.nb.getChannelData(J.ch);
        while (J.i < n) { const e = Math.min(n, J.i + SBUF_CHUNK * 4); d.set(src.subarray(i0 + J.i, i0 + e), J.i); J.i = e; if (performance.now() >= until && J.i < n) return true; }
        if (X) bedXf(d, src, i0 + n, X);
        J.ch++; J.i = 0; if (J.ch < b.numberOfChannels && performance.now() >= until) return true;
      }
      h.buf = J.nb; h.len = n / sr; h._job = null; return false;
    });
    return null;
  } else {
    if (!h.once && xf > 0 && bedBaked[f] == null) {   // (baked in place, once: the file is only ever a bed)
      if (liveNow()) return null;
      const X = Math.min(Math.round(xf * sr), b.length >> 2); for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); bedXf(d, d, b.length - X, X); } bedBaked[f] = X;
    }
    h.buf = b; h.len = h.once ? b.duration : (b.length - (bedBaked[f] || 0)) / sr;
  }
  return h.buf;
}
function bedGo(h) {   // start the handle's sound if it should be playing and can (false = it waits in bedQ)
  if (h._p || h.src || h.el) return true;
  const f = h.file;
  if (sbuf[f] === null || !actx && location.protocol === 'file:') return bedEl(h);   // (no fetch: the old element)
  if (sbuf[f] === undefined && actx) bedWant(f);
  const c = actx, b = bedBuf(h); if (!b || !c) return false;
  const s = c.createBufferSource(), lf = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = b; s.loop = !h.once; s.loopStart = 0; s.loopEnd = h.len; s.playbackRate.value = h._r;
  lf.type = 'lowpass'; lf.frequency.value = h._lp; lf.Q.value = BED.q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(h._v, t + SBUF.attack);
  s.connect(lf); lf.connect(g); g.connect(c.destination);
  const at = Math.max(0, h.once ? Math.min(h.pos, h.len - 0.02) : h.pos % h.len);
  s.start(t, at); h.src = s; h.lf = lf; h.g = g; h.t0 = t; h.p0 = at; h._end = false;
  s.onended = () => { if (h.src === s) { h.src = null; h._end = true; h._p = true; } try { g.disconnect(); } catch (e) {} };
  return true;
}
function bedEl(h) {
  try {
    const el = h.el = auNew(h.file), o = h.o; el.loop = !h.once && o.to == null; el.preload = 'auto'; el.onerror = () => { h._bad = true; };
    if (o.to != null && !h.once) el.addEventListener('timeupdate', () => { if (el.currentTime >= o.to) el.currentTime = o.from || 0; });
    const at = (o.from || 0) + h.pos; if (at > 0) el.addEventListener('loadedmetadata', () => { try { el.currentTime = at; } catch (e) {} }, { once: true });
    sfxGain(el, Math.min(1, h._v)); if (!h._p) { const r = el.play(); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { h._bad = true; }
  return true;
}
function bedStop(h) {
  const s = h.src, g = h.g; h.src = null;
  if (s && actx) { const ms = (actx.currentTime - h.t0) * 1000; if (ms < SND_SHORT.ms) sndShortNote(h.file, ms, 'bed'); }
  if (s) try { const t = actx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, SBUF.stop); s.stop(t + SBUF.stop * 4); } catch (e) {}
}
function bedTick() { for (let i = bedQ.length - 1; i >= 0; i--) { const h = bedQ[i]; if (h._p || bedGo(h)) { bedQ[i] = bedQ[bedQ.length - 1]; bedQ.pop(); } } }   // (sfxTick, only while one waits)
function bedFire(f) { if (bedFiles.has(f) && bedQ.length) bedTick(); }
function bedLoop(file, o = {}) {
  bedFiles.add(file); if (actx) bedWant(file);
  const h = { file, o, once: !!o.once, _bed: true, buf: null, len: NaN, src: null, lf: null, g: null, el: null, t0: 0, p0: 0, pos: o.at || 0, startAt: o.at || 0,
    _v: o.vol || 0, _r: 1, _lp: o.lp || BED.open, _p: true, _end: false, _bad: false,
    get volume() { return this._v; },
    set volume(v) { v = Math.max(0, +v || 0); this._v = v; if (this.g) sfxGainSet(this.g, v); else if (this.el) sfxGain(this.el, Math.min(1, v)); },
    get rate() { return this._r; },
    set rate(v) { if (this.src) { this.pos = this.currentTime; this.p0 = this.pos; this.t0 = actx.currentTime; try { this.src.playbackRate.value = v; } catch (e) {} } else if (this.el) try { this.el.playbackRate = v; } catch (e) {} this._r = v; },
    get paused() { return this.el ? this.el.paused : this._p; },
    get ended() { return this.el ? this.el.ended : this._end; },
    get duration() { return this.el ? this.el.duration : this.len; },
    get currentTime() {
      if (this.el) return this.el.currentTime - (this.o.from || 0);
      if (!this.src) return this.pos;
      const t = this.p0 + (actx.currentTime - this.t0) * this._r; return this.once ? Math.min(t, this.len) : t % this.len;
    },
    set currentTime(v) { if (this.el) { try { this.el.currentTime = v + (this.o.from || 0); } catch (e) {} return; } this.pos = v; if (this.src) { bedStop(this); bedGo(this); } },
    lp(hz, tc) { this._lp = hz == null ? BED.open : Math.max(20, hz); if (this.lf) try { this.lf.frequency.setTargetAtTime(this._lp, actx.currentTime, tc == null ? BED.lpTc : tc); } catch (e) {} },
    play(at) {
      if (at != null) { this.pos = at; if (this.src) bedStop(this); if (this.el) try { this.el.currentTime = at + (this.o.from || 0); } catch (e) {} }
      else if (this._end) this.pos = 0;
      this._p = false; this._end = false;
      if (this.el) { const r = this.el.play(); return r && r.catch ? r.catch(() => {}) : BED_OK; }
      if (!bedGo(this) && !bedQ.includes(this)) bedQ.push(this);
      return BED_OK;   // (a promise, as an element's play() gives: callers chain .catch)
    },
    pause() { if (this.el) { if (!this.el.paused) this.el.pause(); this._p = true; return; } if (this._p) return; this.pos = this.currentTime; this._p = true; bedStop(this); },
    drop() { this.pause(); const i = bedQ.indexOf(this); if (i >= 0) bedQ.splice(i, 1); } };
  return h;
}

const sfxLast = {};   // the same synthesized sound won't stack on itself: skipped until the last one has rung out
function impactSfx({ noiseDur, noiseFreq, noiseQ, noiseVol, thumpHz, thumpDur, thumpVol }) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime, key = noiseFreq + '/' + thumpHz;
  if (t < (sfxLast[key] || 0)) return;
  sfxLast[key] = t + Math.max(noiseDur, thumpDur) * 0.8;
  const src = a.createBufferSource(), band = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noiseBuf;
  band.type = 'bandpass'; band.frequency.value = noiseFreq; band.Q.value = noiseQ;
  ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(noiseVol, t + 0.004);   // (a few ms of attack: a gain that jumps straight to full clicks on phones)
  ng.gain.exponentialRampToValueAtTime(0.0001, t + noiseDur);
  src.connect(band); band.connect(ng); ng.connect(sfxOut(a, 'players'));
  src.start(t, sndRnd() * 0.5); src.stop(t + noiseDur + 0.02);
  const o = a.createOscillator(), og = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(thumpHz, t);
  o.frequency.exponentialRampToValueAtTime(thumpHz * 0.45, t + thumpDur);
  og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(thumpVol, t + 0.004);
  og.gain.exponentialRampToValueAtTime(0.0001, t + thumpDur);
  o.connect(og); og.connect(sfxOut(a, 'players'));
  o.start(t); o.stop(t + thumpDur + 0.02);
}
// recorded clips for catches, tackles and the ball hitting the turf: a random [kind, start, end] (seconds into the
// one strip of audio in audio/clips.js) per play, for variety. They're embedded in that script (not fetched) so they
// work when index.html is opened from a file. The tackles are cut to just the impact: the grunts after it are left out.
const CLIP_TABLE = (window.CLIP_DATA || { table: {} }).table;
const withKind = (kind, list) => (list || []).map(([s, e]) => [kind, s, e]);
const CATCH_CLIPS = withKind('catch', CLIP_TABLE.catch);
const TACKLE_CLIPS = { big: withKind('tackle', CLIP_TABLE.big), reg: withKind('tackle', CLIP_TABLE.reg) };
const HIT_CLIPS = withKind('hit', CLIP_TABLE.hit);
const CLIP_VOL = { catch: 0.6, reg: 0.6 };
// --- the field mix: the camera is high above the field, so every on-field cue is quiet next to the crowd. Its level = fieldVol(kind, x, y) x the cue's own:
// field = the whole field bus (about 8 dB under the old mix); zoom = x camZ() / zoomRef (0.47 = the median live-play shot, measured), clamped zMin..zMax (a wide shot quieter, a replay or celebration
// close-up louder); off = a cue whose spot (x, y given) is outside the view; duck = x (1 - duck x the crowd's level now, 0-1: a touchdown roar buries the
// field); k = per kind (the hit stick / knockout the only field sound meant to cut through a normal crowd). Whistles, announcers and menus are not on it.
const SND_MIX = { field: 0.4, zoomRef: 0.47, zMin: 0.6, zMax: 1.6, off: 0.5, duck: 0.5, viewX: 0.55, viewY: 0.6,
  k: { stick: 2.4, ko: 2.4, reg: 1.5, truck: 1.35, block: 0.9, stiff: 0.9, punch: 0.9, pancake: 0.9, cut: 0.9, line: 0.75, catch: 0.6, dive: 0.75, glance: 0.6, steps: 0.3, kick: 1, snap: 0.7, wet: 1, celeb: 3, post: 1.5 } };   // (contact kinds stick .. glance: loud enough to be heard over a cheering crowd; celeb x CELEB.sfxVol 0.5 = a regular tackle's level)
const crowdLevelNow = () => Math.min(1, Math.max(crowdVol / CROWD_SFX.peak, performance.now() / 1000 < cheerUntil ? cheerLevel : 0));
function fieldVol(kind, x, y) {   // (no garbage: called from the hot paths' sounds)
  const M = SND_MIX, z = typeof game !== 'undefined' && game && typeof camZ === 'function' ? camZ() : M.zoomRef;
  let v = M.field * (M.k[kind] || 1) * Math.max(M.zMin, Math.min(M.zMax, z / M.zoomRef));
  if (x != null && (Math.abs(x - camX) * z > M.viewX * W || Math.abs(y - camY) * z > M.viewY * H)) v *= M.off;
  return v * (1 - M.duck * crowdLevelNow());
}
// one recorded field cue of a list (never the same one twice running), at fieldVol x its level spread, from its spot when known
function fieldSfx(list, kind, at, v = 1, tag = '') {
  return sndRec(tackPick(list, kind), v * fieldVol(kind, at ? at.x : null, at ? at.y : null) * tackSpread(TACKLE_SND.vol), tag ? { fade: 40, tag, rate: tackSpread(TACKLE_SND.rate) } : FIELD_O);
}
const FIELD_O = { fade: 40 };
// rate / vol = +- spread (playback rate, pitch follows / level); bigLayer = odds of hit_crack on top of a hit stick at bigLayerVol; noRepeat = never the same clip
// twice running; slapReg = indexes into TACKLE_CLIPS.reg that sound like a hand slap (left out of the pool; clips.js is never edited: reg 1-4 are bright with
// under 5% low energy; 3-4 pass under a layer); regRec = recordings that join the regular pool as entries of their own; layer = the takes a tackle sometimes gets on top
// (odds regLayer / stickLayer at layerVol, a different take than the hit itself); big = the hit sticks; the rest = each contact's takes
const TACKLE_SND = { rate: 0.09, vol: 0.15, bigLayer: 0.6, bigLayerVol: 0.55, noRepeat: true, slapReg: [1, 2], regRec: ['hit_reg1', 'hit_reg2', 'hit_line1', 'hit_line2', 'hit_pancake_b', 'thud'],
  layer: ['hit_cut1', 'hit_cut2', 'smack', 'thud', 'ground', 'hit_pancake_a'], regLayer: 0.35, stickLayer: 0.4, layerVol: 0.45,
  big: ['hit_stick1', 'hit_stick2', 'hit_stick3', 'hit_stick4', 'hit_stick5', 'hit_stick6', 'hit_stick7'], ko: ['hit_ko1', 'hit_ko2'], glance: ['hit_glance1', 'hit_glance2'],
  block: ['hit_block1', 'hit_block2', 'hit_block3'], truck: ['hit_truck1', 'hit_truck2'], stiff: ['hit_stiff1', 'hit_stiff2'], punch: ['hit_punch1', 'hit_punch2'],
  line: ['hit_line1', 'hit_line2'], body: ['catch_body1', 'catch_body2'] };
const TACKLE_POOL = { reg: [...TACKLE_CLIPS.reg.filter((c, i) => !TACKLE_SND.slapReg.includes(i)), ...TACKLE_SND.regRec], big: TACKLE_SND.big };
const CLIP_FADE = { catch: 0.06, hit: 0.06, tackle: 0.22 };   // seconds faded off the end of each kind of clip (a tackle rings out)
// the strip is turned into an audio buffer once (when audio starts), so a clip plays the instant it's asked for and stops exactly on time
// done as a chore in slices (the whole strip in one go was an atob of 838 KB + a loop over every sample on the first touch); clipSfx's synthesized
// stand-ins play until clipBuf exists. CLIP_SLICE = base64 characters decoded a step (a multiple of 8: whole 16-bit samples, never split)
let clipBuf = null;
const CLIP_SLICE = 65536;
function loadClips(a) {
  try {
    const d = window.CLIP_DATA; if (!d || clipBuf || loadClips.on) return;
    const B = d.b64, L = B.length, pad = B.endsWith('==') ? 2 : B.endsWith('=') ? 1 : 0, n = (L / 4 * 3 - pad) >> 1, buf = a.createBuffer(1, n, d.sr), ch = buf.getChannelData(0);
    let pos = 0, i = 0; loadClips.on = true;
    chore('loadClips', until => {
      do {
        const bin = atob(B.slice(pos, pos + CLIP_SLICE)); pos += CLIP_SLICE;
        for (let k = 0; k + 1 < bin.length && i < n; k += 2, i++) { const v = bin.charCodeAt(k) | (bin.charCodeAt(k + 1) << 8); ch[i] = (v > 32767 ? v - 65536 : v) / 32768; }
      } while (pos < L && performance.now() < until);
      if (pos < L) return true;
      clipBuf = buf; return false;
    }, { keep: true });
  } catch (e) { /* no clips: the synthesized sounds stand in */ }
}
const clipLast = {};
function clipSfx([kind, s, e], vol, rate = 1) {   // rate = playback speed (pitch follows): one clip gives several sounds
  const a = ac(), buf = clipBuf;
  if (!a || !buf || !kind) return false;   // (not loaded, or no audio: the synthesized sound stands in)
  const t = a.currentTime;
  if (t - (clipLast[kind] || -1) < 0.05) return true;   // (one sound per event, even if two hooks fire together)
  clipLast[kind] = t;
  const src_ = a.createBufferSource(), g = a.createGain();
  src_.buffer = buf; src_.playbackRate.value = rate;
  const len = (e - s) / rate;   // (real seconds it plays)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);   // (a clip cut from a longer strip starts mid-wave: a short fade-in stops the click)
  const fade = Math.min(CLIP_FADE[kind] || 0.06, len * 0.6);
  g.gain.setValueAtTime(vol, t + len - fade);
  g.gain.linearRampToValueAtTime(0, t + len);
  src_.connect(g); g.connect(sfxOut(a, kind === 'catch' || kind === 'tackle' ? 'players' : 'sfx'));
  src_.start(t, s, e - s);
  return true;
}
const pickOf = list => list[Math.floor(Math.random() * list.length)];
const sndPick = list => list[Math.floor(sndRnd() * list.length)];   // (pickOf on the sound stream: pickOf itself is shared with gameplay looks)
const catchSfx = (at, body) => { if (body || !clipSfx(sndPick(CATCH_CLIPS), CLIP_VOL.catch * fieldVol('catch', at ? at.x : null, at ? at.y : null))) fieldSfx(TACKLE_SND.body, 'catch', at); };   // (the strip not decoded yet: a body catch's take stands in)   // (body = taken into the pads: the chest catches)
// big hits are much louder and heavier than a regular wrap-up
// the crowd's "ooh": big hits, picks, and a touchdown against the home team (not twice within a couple of seconds)
let oohAt = -1e9;
const OOH_GAP = 7000, GROAN_GAP = 5000;   // ms before the crowd's ooh / groan can sound again
function oohSfx(vol = 0.6) {
  if (crowdOff() || (results && !reelLoud()) || hsHalfQuiet() || performance.now() - oohAt < OOH_GAP) return;   // (once per moment: the clip itself is 2.6 s)
  oohAt = performance.now();
  playSfx(CROWD_F.ohh, vol, crowdMs(CROWD_F.ohh, vol, true), 1200, 0, 0);
}
// a clip that isn't the last one, at a random rate / level inside TACKLE_SND's spread; a hit stick sometimes gets hit_crack on top
const tackLast = {};
function tackPick(pool, key) {   // an entry of this pool that isn't the last one picked from it
  if (!pool.length) return null;
  let i = Math.floor(sndRnd() * pool.length);
  if (TACKLE_SND.noRepeat && pool.length > 1 && i === tackLast[key]) i = (i + 1 + Math.floor(sndRnd() * (pool.length - 1))) % pool.length;
  tackLast[key] = i; return pool[i];
}
const tackSpread = r => 1 - r + 2 * r * sndRnd();
// the crowd's gasp at a big hit: CROWD_AI.lag + 100 ms after the contact, never with it
function crowdHitGasp() {
  sndLater(() => { if (crowdOff() || crowdQuiet() || performance.now() - oohAt < OOH_GAP) return; oohAt = performance.now(); playSfx(CROWD_F.gasp[0], 0.5, crowdMs(CROWD_F.gasp[0], 0.5, true), 1500, 0, 0); },
    CROWD_AI.lag[0] + sndRnd() * (CROWD_AI.lag[1] - CROWD_AI.lag[0]) + 100);
}
const tackleSfx = (big, at) => {
  if (big) crowdHitGasp();
  wetSfx(big ? SND_USE.wetBig : SND_USE.wetHit, big ? 'big' : 'hit');
  const T = TACKLE_SND, c = tackPick(big ? TACKLE_POOL.big : TACKLE_POOL.reg, big ? 'big' : 'reg'); if (!c) return;
  const v = fieldVol(big ? 'stick' : 'reg', at ? at.x : null, at ? at.y : null);
  if (typeof c === 'string') sndRec(c, v * tackSpread(T.vol), { fade: 40, tag: big ? 'tb' : 'tr', rate: tackSpread(T.rate) });   // (a recording entry)
  else if (!clipSfx(c, CLIP_VOL.reg * v * tackSpread(T.vol), tackSpread(T.rate))) regHitRec(v * tackSpread(T.vol));
  if (big && sndRnd() < T.bigLayer) sndRec('hit_crack', v * T.bigLayerVol * tackSpread(T.vol), { fade: 20, tag: 'tc' });
  if (sndRnd() < (big ? T.stickLayer : T.regLayer)) { const l = tackPick(T.layer, 'lay'); if (l && l !== c) sndRec(l, v * T.layerVol * tackSpread(T.vol), { fade: 40, tag: 'tl', rate: tackSpread(T.rate) }); }   // (a second take under it: no two tackles sound alike)
};
// a regular hit from the recordings: the clip strip is decoded as a chore that waits for dead balls (loadClips), so until it is there a clip entry
// plays one of TACKLE_SND.regRec instead of nothing (tackles, celebration landings)
const regHitRec = (v, tag = 'tr') => sndRec(tackPick(TACKLE_SND.regRec, 'regf'), v, { fade: 40, tag, rate: tackSpread(TACKLE_SND.rate) });
// a broken tackle: a glancing pad hit; one per event (the 0.05 s guard)
let glanceAt = -1;
function glanceSfx(at) {
  const a = ac(); if (!a || a.currentTime - glanceAt < 0.05) return;
  glanceAt = a.currentTime;
  fieldSfx(TACKLE_SND.glance, 'glance', at, 1, 'gl');
}
const blockSfx = (v = 1, at) => fieldSfx(TACKLE_SND.block, 'block', at, v, 'bk');   // a block engaging
// a knockout (the big hit that jars the ball out as he catches it, KNOCKOUT / KNOCKED OUT OF BOUNDS): a knockout take with hit_crack on top at the same instant
const knockoutSfx = at => { crowdHitGasp(); wetSfx(SND_USE.wetBig, 'big'); const v = fieldVol('ko', at ? at.x : null, at ? at.y : null); sndRec(tackPick(TACKLE_SND.ko, 'ko'), v * tackSpread(TACKLE_SND.vol), { fade: 40, tag: 'ko' }); sndRec('hit_crack', v * SND_USE.koCrack, { fade: 20, tag: 'kc' }); };
const matchBumpSfx = () => { const ch = SFX_CH; SFX_CH = 'menu'; sndRec('hit_ko1', MATCH_BUMP_V, { fade: 40, tag: 'mb' }); SFX_CH = ch; };   // the matchup screens' helmet bump (franchise helmets landing, scrimmage PLAY bump): a knockout's hit, on the menu channel
const MATCH_BUMP_V = 0.8;
const truckSfx = at => fieldSfx(TACKLE_SND.truck, 'truck', at);
const stiffSfx = at => fieldSfx(TACKLE_SND.stiff, 'stiff', at);
const punchSfx = at => fieldSfx(TACKLE_SND.punch, 'punch', at);   // (the fist meeting the ball: PUNCHED OUT)
// a pancake: the pad pop on the contact, the body reaching the turf landMs later
const pancakeSfx = (d, landMs) => { fieldSfx(['hit_pancake_a'], 'pancake', d, 1, 'pa'); sndLater(() => fieldSfx(['hit_pancake_b'], 'pancake', d, 1, 'pb'), landMs); };
// the lines meeting: once a play (RESET_N), on the first offense-defense engage after the snap, never at the snap itself or a kneel
let lineSndN = -1;
const LINE_SND = { minT: 0.12 };
function lineClashSfx(at) { if (lineSndN === RESET_N || clock < LINE_SND.minT || (qb && qb.action === 'kneel')) return; lineSndN = RESET_N; fieldSfx(TACKLE_SND.line, 'line', at, 1, 'ln'); }
// a dive landing: the thud, or the thud with its slide (belly / a slide out of bounds)
const diveLandSfx = (p, slide) => fieldSfx([slide ? 'hit_slide' : 'hit_dive'], 'dive', p, 1, 'dv');
// the end of the half / game: the referee's triple whistle in audio/endwhistle.mp3 ([start, end] seconds). the file is cut to that one whistle with no
// re-encode (the old 19.5 s file's 15.0-19.45 s; old 15.0 s = new 0.492 s in Chrome's decode, measured with tools/bench/snd/cut-check.js: 0 samples differ)
const END_WHISTLES = [[0.492, 4.942]];
// (the end of a quarter has no whistle of its own, just the normal one after the play; the half and the end of the game always get the triple whistle: endWhistle(true))
function endWhistle(triple) {
  if (!triple || performance.now() - endWhistleAt < 4000) return;
  endWhistleAt = performance.now();
  fadeSfx(SFX.whistle, SFX_FIX.retrig);   // (never on top of the end-of-play blast)
  const W_ = END_WHISTLES[0];
  playSfx(SFX.endWhistle, 0.8, (W_[1] - W_[0]) * 1000, 40, 0, W_[0]);   // (one reused element / a decoded buffer on phones, never a new Audio a call)
}
// the center's snap: a soft leather hit, one of the catch clips played low and slowed (SNAP_SND); before the clips are decoded, the old snap at half level
const SNAP_SND = { clip: 0, vol: 0.65, rate: 0.8, rec: 0.9 };   // (vol x fieldVol: about the line hit right after it, heard in a quiet drill as well as a game)
const snapSfx = () => { const c = CATCH_CLIPS[SNAP_SND.clip], k = fieldVol('snap'); if (!(c && clipSfx(c, SNAP_SND.vol * k, SNAP_SND.rate))) sndRec('ballsnap', SNAP_SND.rec * k, { fade: 40, tag: 'bs' }); };
// a kick (kickoff, field goal, extra point): the deep thump of the foot through the ball
// (one of the recorded ball-on-turf hits, loud)
const kickSfx = () => { if (!clipSfx(sndPick(HIT_CLIPS), fieldVol('kick'))) sndRec('ground', fieldVol('kick'), { fade: 80, tag: 'kk' }); };   // (the strip not decoded yet: the turf stomp stands in)
// a throw: the ball leaving the hand with a whoosh (recorded: whoosh1 lob / whoosh2 bullet, sharper and louder; also kicks); the synthesized
// band-passed sweep only if the recording can't play
const THROW_REL = { noiseDur: 0.04, noiseFreq: 2200, noiseQ: 1.2, noiseVol: 0.25, thumpHz: 260, thumpDur: 0.05, thumpVol: 0.2 };   // (the release's tiny tick)
function throwSfx(bullet) {
  if (sndRec(bullet ? 'whoosh2' : 'whoosh1', bullet ? SND_USE.throw.bullet : SND_USE.throw.lob, { fade: 60, tag: 'th', rate: 1 + (sndRnd() * 2 - 1) * SND_USE.throwRate })) { impactSfx(THROW_REL); return; }
  const a = ac();
  if (!a) return;
  const t = a.currentTime, dur = bullet ? 0.28 : 0.4;
  if (t < (sfxLast.throw || 0)) return;
  sfxLast.throw = t + dur * 0.8;
  const src = a.createBufferSource(), band = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf; src.loop = true;
  band.type = 'bandpass'; band.Q.value = 1.4;
  band.frequency.setValueAtTime(bullet ? 1400 : 900, t);
  band.frequency.exponentialRampToValueAtTime(bullet ? 3200 : 2200, t + dur * 0.4);
  band.frequency.exponentialRampToValueAtTime(bullet ? 900 : 600, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(bullet ? 0.5 : 0.3, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(band); band.connect(g); g.connect(sfxOut(a, 'sfx'));
  src.start(t); src.stop(t + dur + 0.02);
  impactSfx(THROW_REL);   // release
}
const HAND_HIT_VOL = 0.32;   // the ball off a man's hands (drop, bobble, tip): a soft recorded hit
const handSfx = () => clipSfx(sndPick(HIT_CLIPS), HAND_HIT_VOL * fieldVol('catch'));
// a ball hitting the turf: harder bounces are louder and deeper
// (one clip per hit: harder hits are louder)
const bounceSfx = v => {
  const k = Math.min(1, v / (260 * S));
  if (clipSfx(sndPick(HIT_CLIPS), (0.4 + 0.5 * k) * fieldVol('kick'))) return;
  impactSfx({ noiseDur: 0.08, noiseFreq: 900, noiseQ: 0.9, noiseVol: 0.1 + 0.3 * k, thumpHz: 150 - 40 * k, thumpDur: 0.1 + 0.08 * k, thumpVol: 0.15 + 0.4 * k });
};

// level 0..1; fav = whose good it is ('you' / 'opp'); bad = it came from the other side's mistake (a miss, a drop).
// The home crowd: their team's good play, or the road team's mistake, gets a cheer; the road team's good play
// gets booed; their own team's mistake gets nothing. A louder reaction replaces a quieter one still going.
// How much the moment matters: later in the game and a closer score make every reaction bigger.
function gameImpact() {
  if (!game) return 1;
  const margin = Math.abs(game.blue - game.red), q = game.quarter || 1;
  const late = q >= 5 ? 1 : q === 4 ? 0.7 + 0.3 * (1 - Math.min(1, game.secs / QUARTER_SECS)) : q === 2 ? 0.3 : q === 3 ? 0.4 : 0.15;
  const close = margin <= 3 ? 1 : margin <= 8 ? 0.75 : margin <= 16 ? 0.4 : 0.1;
  return CROWD_IMPACT.min + (CROWD_IMPACT.max - CROWD_IMPACT.min) * (0.5 * late + 0.5 * close) * (0.5 + 0.5 * close);
}
// the crowd's clips: CHEERS = the home cheer (never the same twice running; one still going is the one a back-to-back play builds on), BOOS = the boos
// (the last, crowd_boo_long, only for a huge boo, the half and the final), CROWD_F = the rest by use
const CHEERS = ['audio/crowd_cheer1.mp3', 'audio/crowd_cheer2.mp3'], BOOS = ['audio/crowd_boo1.mp3', 'audio/crowd_boo2.mp3', 'audio/crowd_boo_long.mp3'], BOO_SHORT = BOOS.slice(0, 2);
const CROWD_F = { big: 'audio/crowd_cheer3.mp3', td: 'audio/crowd_td.mp3', pop: 'audio/crowd_pop.mp3', road: 'audio/crowd_road.mp3', ov: 'audio/crowd_applause.mp3',
  ohh: 'audio/crowd_ohh.mp3', gasp: ['audio/crowd_gasp1.mp3', 'audio/crowd_gasp2.mp3'], stunned: 'audio/crowd_stunned.mp3', groan: 'audio/crowd_groan1.mp3',
  groan2: 'audio/crowd_groan2.mp3', booLong: BOOS[2] };
// ONE table for the crowd's clips, measured on the cut files (ffmpeg, mono, 250 ms RMS windows): len = s. A reaction always starts at its at (each has a designed
// attack): full = s after at to within 6 dB of its apex, apex = s after at to its loudest point (crowd_pop: calm until calm, then the rise). trim = x on every
// play of the file (playSfx; the files are matched by kind, reactions -16 / loops -24 dB, so 1). env (loops) = the level every s seconds, evened out to ref
// (the hum bed: CROWD_BED.ref; a layer: LOOP_REF, its own file level, so the layer's k is its mix)
const LOOP_REF = -24;
const CROWD_CLIP = {
  'audio/crowd_cheer1.mp3':   { len: 14.5,  at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_cheer2.mp3':   { len: 14.25, at: 0, full: 0.25, apex: 0.75, trim: 1 },   // (a second swell 6-8 s in)
  'audio/crowd_cheer3.mp3':   { len: 14.5,  at: 0, full: 0.5,  apex: 3,    trim: 1 },   // (builds to a surge 3 s in)
  'audio/crowd_td.mp3':       { len: 13.25, at: 0, full: 0.25, apex: 1,    trim: 1 },
  'audio/crowd_pop.mp3':      { len: 27,    at: 0, full: 7.5,  apex: 8.75, calm: 7.25, trim: 1 },
  'audio/crowd_road.mp3':     { len: 2.85,  at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_applause.mp3': { len: 6.5,   at: 0, full: 0.25, apex: 1.25, trim: 1 },
  'audio/crowd_ohh.mp3':      { len: 2.9,   at: 0, full: 0.75, apex: 1,    trim: 1 },
  'audio/crowd_gasp1.mp3':    { len: 4.5,   at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_gasp2.mp3':    { len: 4.2,   at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_stunned.mp3':  { len: 4.4,   at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_groan1.mp3':   { len: 6.75,  at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_groan2.mp3':   { len: 9.25,  at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_boo1.mp3':     { len: 2.85,  at: 0, full: 0.25, apex: 0.75, trim: 1 },
  'audio/crowd_boo2.mp3':     { len: 2.46,  at: 0, full: 0.25, apex: 0.5,  trim: 1 },
  'audio/crowd_boo_long.mp3': { len: 10.75, at: 0, full: 0.5,  apex: 1.25, trim: 1 },
  'audio/crowd_chant_rise.mp3': { len: 11.1, at: 0, full: 8, apex: 8, trim: 1 },   // (played from its start: it builds)
  'audio/crowd_bed.mp3':      { len: 16.5, trim: 1, env: { s: 3, db: [-24, -23, -24, -25, -24, -25] } },
  'audio/crowd_tense.mp3':    { len: 18,   trim: 1, env: { s: 3, ref: LOOP_REF, db: [-24, -26, -22, -23, -25, -26] } },
  'audio/crowd_wall.mp3':     { len: 11,   trim: 1, env: { s: 3, ref: LOOP_REF, db: [-22, -24, -25, -27] } },
  'audio/crowd_restless.mp3': { len: 17.5, trim: 1, env: { s: 3, ref: LOOP_REF, db: [-22, -22, -24, -27, -27, -25] } },
  'audio/crowd_restless2.mp3': { len: 18,  trim: 1, env: { s: 3, ref: LOOP_REF, db: [-20, -24, -25, -26, -27, -26] } },
  'audio/crowd_thin.mp3':     { len: 16,   trim: 1, env: { s: 3, ref: LOOP_REF, db: [-23, -24, -24, -24, -24] } },
  'audio/crowd_thin2.mp3':    { len: 10.3, trim: 1, env: { s: 3, ref: LOOP_REF, db: [-24, -24, -24] } },
  'audio/crowd_happy.mp3':    { len: 12,   trim: 1, env: { s: 3, ref: LOOP_REF, db: [-22, -25, -24, -27] } },
  'audio/crowd_chant.mp3':    { len: 12.3, trim: 1, env: { s: 3, ref: LOOP_REF, db: [-23, -24, -23, -25] } },   // (chants: whole 2.4 s bars + the 0.3 s their loop's cross-fade eats)
  'audio/crowd_chant2.mp3':   { len: 9.9,  trim: 1, env: { s: 3, ref: LOOP_REF, db: [-24, -23, -25] } },
  'audio/crowd_chant_surge.mp3': { len: 12.3, trim: 1, env: { s: 3, ref: LOOP_REF, db: [-24, -24, -24, -24] } },
};
const CROWD_BED = { ref: -18 };   // dB the hum bed is evened out to: at the base level (CROWD_SFX.base) the calm hum sits about where a regular tackle peaks, a hit stick ~11 dB over it
for (const k in CROWD_CLIP) { const e = CROWD_CLIP[k].env; if (e) e.g = e.db.map(d => Math.pow(10, ((e.ref == null ? CROWD_BED.ref : e.ref) - d) / 20)); }   // (gains, worked out once)
const crowdClipOf = src => { const i = src.indexOf('#'); return CROWD_CLIP[i < 0 ? src : src.slice(0, i)]; };
const crowdTrim = src => { const c = typeof src === 'string' && crowdClipOf(src); return c ? c.trim : 1; };
function crowdEnv(file, t) {   // a loop's level correction at t s into the file (the step levels taken at each step's middle, eased between; no garbage: called every frame)
  const c = CROWD_CLIP[file], e = c && c.env; if (!e) return 1;
  const g = e.g, x = Math.max(0, Math.min(g.length - 1, t / e.s - 0.5)), i = Math.floor(x), f = x - i;
  return i + 1 < g.length ? g[i] + (g[i + 1] - g[i]) * f : g[i];
}
const crowdLast = {};   // the last clip each pool played: never the same one twice in a row
const crowdPick = (pool, tag) => { const base = c => c.replace(/#.*/, ''), opts = pool.filter(c => base(c) !== crowdLast[tag]), c = sndPick(opts.length ? opts : pool); crowdLast[tag] = base(c); return c; };
const crowdStart = src => { const c = crowdClipOf(src); return c && c.at || 0; };   // (a reaction starts at its designed attack, never a random stretch)
// how long a reaction plays: full + hold + release, hold and release growing with its level (hold / rel = [small, level 1] s); a huge one (a touchdown) = the
// whole clip with its natural decay; under = ms after crowd_td the cheer under it starts (touchdown)
const CROWD_REACT = { hold: [1.5, 5], rel: [2, 4.5], hugeFade: 3000, under: 150 };
function crowdMs(src, level, huge) {
  const c = crowdClipOf(src), R = CROWD_REACT, L = Math.max(0, Math.min(1, level)); if (!c) return 4000;
  return (huge ? c.len : Math.min(c.len, (c.full || 0) + R.hold[0] + (R.hold[1] - R.hold[0]) * L + R.rel[0] + (R.rel[1] - R.rel[0]) * L)) * 1000;
}
const crowdFade = (level, huge) => huge ? CROWD_REACT.hugeFade : 1000 * (CROWD_REACT.rel[0] + (CROWD_REACT.rel[1] - CROWD_REACT.rel[0]) * Math.max(0, Math.min(1, level)));   // (never under 2 s)
const crowdLiveC = c => !!c && !c.a.paused && !c.a.ended;
function pickCheer(huge) {   // (a touchdown's cheer under crowd_td is crowd_cheer1)
  const live = CHEERS.find(c => crowdLiveC(sfxCtl[c]));
  return live || (huge ? CHEERS[0] : crowdPick(CHEERS, 'cheer'));
}
const CHEER_GATE ={ floor: 0.2, span: 0.55 };   // a reaction at this level or lower never plays; at floor + span or more it always does, between: the odds
// the boo gate: true = this road-team play gets ONE boo (it is booked here: gap, drive count, run decay); a huge play while a boo is still going only layers the second
// copy once and is never a new boo
function booGate(level, huge) {
  const B = BOO, now = performance.now(), live = c => !!c && !c.a.paused && !c.a.ended;
  if (BOOS.some(c => live(sfxCtl[c]))) {
    if (huge && !live(sfxCtl[CROWD_F.booLong]) && !live(sfxCtl[CROWD_F.booLong + '#big'])) playSfx(CROWD_F.booLong + '#big', CROWD_IMPACT.hugeLayer, crowdMs(CROWD_F.booLong, 1, true), CROWD_REACT.hugeFade, CROWD_IMPACT.fadeIn, 0);
    return false;
  }
  if (!huge && level < B.minLevel) return false;
  if (now < booEnd + B.gapMs) return false;
  const key = (typeof aiOff === 'function' && aiOff() ? 'd' : 'o') + (game ? game.blue + ':' + game.red : '');
  if (key !== booKey) { booKey = key; booDrive = 0; }
  if (booDrive >= B.perDrive) return false;
  if (now - booLast > B.runMs) booRun = 0;
  if (sndRnd() > Math.pow(B.decay, booRun)) return false;
  booDrive++; booRun++; booLast = now;
  booEnd = now + (1500 + level * 3500) * (huge ? CROWD_IMPACT.hugeLong : 1);
  return true;
}
// whose crowd a play belongs to, in MATCH's terms (what crowdCheer's fav === MATCH.home reads): flipSides swaps MATCH.you / home with the ball, so
// 'you' is always the offense on the field, except the tutorial's defense lesson (tut.defOn: never flipped, you are the defense)
const crowdDefFav = () => (tut && tut.defOn ? 'you' : 'opp');
const crowdOffFav = () => (tut && tut.defOn ? 'opp' : 'you');
function crowdCheer(level, fav = 'you', bad = false, sure = false, huge = false) {   // sure = skip the gate (a moment the crowd is already building to); huge = a touchdown / pick: a second layer, the whole clip
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  let home = fav === MATCH.home;
  if ((!home && bad) || (results && !reelLoud()) || hsHalfQuiet()) return;
  if (!home && crowdSplitOn()) { home = true; level *= CROWD_AI.split; crowdGroan(level * 0.6, false); }   // (the Paper Bowl's split house: a cheer from one half, the other half's groan under it)   // (no crowd in the menus, but for the reel behind the result screen)
  playCheered = true;
  level = Math.min(1, level * gameImpact() * crowdRel());   // (crowdRel: x 1 + CROWD_AI.release x the snap's tension; 1 when the crowd logic is off)
  if (!sure && sndRnd() > Math.min(1, (level - CHEER_GATE.floor) / CHEER_GATE.span)) { playCheered = false; return; }   // small plays pass in near silence: only the bigger ones bring the crowd in
  const now = performance.now() / 1000;
  if (home) {
    crowdFx.until = Math.max(crowdFx.until, animNow() + 1400 + level * 3000);
    crowdFx.level = Math.max(crowdFx.level * (crowdFx.until > animNow() ? 1 : 0), level);
  }
  if (!home && !booGate(level, huge)) { playCheered = false; return; }   // (boos are rare, once, never looped: BOO)
  if (!home) crowdFx.boo = Math.max(crowdFx.boo, animNow() + 1200 + level * 1800);   // (the home strips tilt while they boo)
  const src = home ? pickCheer(huge) : pickBoo(huge), ms = crowdMs(src, level, huge), fo = crowdFade(level, huge), vol = huge ? 1 : 0.35 + 0.5 * level;   // (ordinary reactions top out under full so a touchdown / pick, at full with a second layer, stands clearly above them)
  // one already going (back-to-back big plays): it just gets louder and runs longer instead of starting over
  const ctl = sfxCtl[src];
  if (home && now < cheerUntil && crowdLiveC(ctl)) {   // (boos never get here: booGate)
    ctl.vol = Math.min(huge ? 1 : CROWD_IMPACT.stackCap, Math.max(ctl.vol, vol) + CROWD_IMPACT.stack + CROWD_IMPACT.stackLevel * level);   // (louder every time)
    if (huge) crowdBigLayer(ms, fo);
    ctl.maxMs = Math.max(ctl.maxMs, performance.now() - ctl.t0 + ms);
    cheerUntil = Math.max(cheerUntil, now + ms / 1000); cheerLevel = Math.max(cheerLevel, level);
    // the clip is about to run out but the moment isn't over: the other cheer takes over under it so the roar carries on
    const other = CHEERS.find(c => c !== src);
    if (other && isFinite(ctl.a.duration) && ctl.a.duration - ctl.a.currentTime < CROWD_IMPACT.handoff && !crowdLiveC(sfxCtl[other])) {
      fadeSfx(src, CROWD_IMPACT.handoffFade);
      playSfx(other, ctl.vol, ms, fo, CROWD_IMPACT.handoffFade, crowdStart(other));
    }
    return;
  }
  const going = (home ? CHEERS : BOOS).some(c => crowdLiveC(sfxCtl[c]));
  if (going && now < cheerUntil - 0.6 && level <= cheerLevel) return;   // (a clip that ran out mid-moment doesn't block the next cheer)
  cheerUntil = now + ms / 1000; cheerLevel = level;
  // the other reaction still going fades out under this one rather than both playing at full (or a hard cut)
  if (home) { for (const c of BOOS) { fadeSfx(c, CROWD_SWAP_MS); fadeSfx(c + '#big', CROWD_SWAP_MS); } fadeSfx(CROWD_F.road + '#road', CROWD_SWAP_MS); }
  else { for (const c of CHEERS) fadeSfx(c, CROWD_SWAP_MS); fadeSfx(CROWD_F.big + '#big', CROWD_SWAP_MS); fadeSfx(CROWD_F.big + '#spike', CROWD_SWAP_MS); fadeSfx(CROWD_F.ov + '#clap', CROWD_SWAP_MS); fadeSfx(CROWD_F.td + '#td', CROWD_SWAP_MS); }
  fadeGroan();
  playSfx(src, vol, ms, fo, CROWD_IMPACT.fadeIn, crowdStart(src));
  if (huge && home) crowdBigLayer(ms, fo);
  else if (home) crowdVariant(level, vol, ms, fo);
  // the road team's fans in the corner cheer along under the boos
  if (!home) playSfx(CROWD_F.road + '#road', vol * CROWD_IMPACT.road, crowdMs(CROWD_F.road, level, true), 1500, CROWD_IMPACT.fadeIn, crowdStart(CROWD_F.road));
}
// a home cheer's variant now and then, under it: clapping, or on a big play a spike (crowd_cheer3 from just before its surge), so no two cheers sound alike
const CROWD_VAR = { clap: 0.35, clapV: 0.7, spike: 0.35, spikeAt: 0.55, spikeV: 0.6, spikeLead: 0.4 };
function crowdVariant(level, vol, ms, fo) {
  const V = CROWD_VAR, r = sndRnd();
  if (r < V.clap) playSfx(CROWD_F.ov + '#clap', vol * V.clapV, Math.min(ms, crowdMs(CROWD_F.ov, level)), fo, CROWD_IMPACT.fadeIn, crowdStart(CROWD_F.ov));
  else if (level >= V.spikeAt && r < V.clap + V.spike) playSfx(CROWD_F.big + '#spike', vol * V.spikeV, ms, fo, CROWD_IMPACT.fadeIn, Math.max(0, CROWD_CLIP[CROWD_F.big].apex - V.spikeLead));
}
// a huge home moment's second layer: crowd_cheer3 (its surge lands 3 s in, under the first clip's decay); a touchdown's crowd_td is that layer already
let crowdTdAt = -1e9;
function crowdBigLayer(ms, fo) {
  crowdFx.level = 1; crowdFx.until = Math.max(crowdFx.until, animNow() + 2500 + ms);
  if (performance.now() - crowdTdAt < 2500 || crowdLiveC(sfxCtl[CROWD_F.big + '#big'])) return;
  playSfx(CROWD_F.big + '#big', CROWD_IMPACT.hugeLayer, ms, fo, CROWD_IMPACT.fadeIn, crowdStart(CROWD_F.big));
}
// (touchdown, the frame the ball crosses the line) the home crowd's touchdown roar starts on the line; touchdown starts the cheer under it CROWD_REACT.under
// ms later (a breakaway already roaring: that clip is raised, crowd_td joins it). false = not the home crowd's (the road team's score keeps its boos)
function crowdTd(fav) {
  if (crowdOff() || crowdQuiet() || hsHalfQuiet() || fav !== MATCH.home) return false;
  crowdTdAt = performance.now();
  playSfx(CROWD_F.td + '#td', 1, crowdMs(CROWD_F.td, 1, true), CROWD_REACT.hugeFade, 0, crowdStart(CROWD_F.td));
  return true;
}
// A crowd's groan when its team's big play comes up empty.
// hush = it's the home crowd: the whole place goes quiet for a beat
// (one groan at a time: another bad play while one's still going just makes it louder, like a cheer)
// (crowd_groan1 = a big let-down, level 0.6+, crowd_groan2 = a softer one and the visiting fans' groan; the road team's good plays get BOOS)
const pickBoo = huge => huge ? CROWD_F.booLong : BOO_SHORT.find(c => crowdLiveC(sfxCtl[c])) || crowdPick(BOO_SHORT, 'boo');
const CROWD_SWAP_MS = 700;   // a cheer / boo / groan still going fades out over this when the other one starts
function fadeGroan() { for (const c of [CROWD_F.groan, CROWD_F.groan2]) { fadeSfx(c, CROWD_SWAP_MS); fadeSfx(c + '#road', CROWD_SWAP_MS); } }
// every crowd reaction still going fades (a hush, back to the menus)
const CROWD_REACTS = [...CHEERS, ...BOOS, CROWD_F.groan, CROWD_F.groan2, CROWD_F.big, CROWD_F.td, CROWD_F.pop, CROWD_F.road, CROWD_F.ov], CROWD_TAGS = ['', '#big', '#road', '#pop', '#td', '#clap', '#spike', '#ov', '#os', '#ai'];
function crowdReactFade(ms) { for (const c of CROWD_REACTS) for (const k of CROWD_TAGS) fadeSfx(c + k, ms); }
let groanAt = -1e9;
// --- the crowd at the plays that decide a game: far past a normal big-play cheer. crowdMoment (top of endPlay, from celebWhistle) = a turnover or a
// fourth-down stop that seals it, or a late go-ahead score; crowdFinal (endGame) = the final whistle of a close game or any overtime win (a walk-off
// score, a fourth-down knockout in overtime). The home crowd erupts for its own team (every cheer clip layered in, the stands shaking); for the road
// team it is the long boo with the let-down under it and the road fans' cheer.
const CLIMAX = { margin: 8, lateS: 120, scoreS: 60, gap: 350, ms: 9000, shake: 12 };   // a one-score game / NFL seconds left in the 4th for a sealing stop or turnover / for a go-ahead score / ms between the layered clips / how long it lasts / screen shake
let climaxAt = -1e9;
const CLIMAX_HOME = [CROWD_F.td, CROWD_F.big], CLIMAX_ROAD = [CROWD_F.booLong, CROWD_F.groan2];   // (layered on the climax's own reaction: the touchdown roar and the surge / the long boo and the let-down)
function crowdClimax(fav) {   // fav = 'you' | 'opp': whose moment it is
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (tut || (typeof simGame !== 'undefined' && simGame) || (results && !reelLoud()) || performance.now() - climaxAt < 4000) return;
  climaxAt = performance.now();
  try {
    const home = fav === MATCH.home;
    crowdCheer(1, fav, false, true, true);
    (home ? CLIMAX_HOME : CLIMAX_ROAD).forEach((src, i) => sndLater(() => { try { if (!results || reelLoud()) playSfx(src + '#climax' + i, 1, CLIMAX.ms, CROWD_IMPACT.fadeOut * 2, CROWD_IMPACT.fadeIn, crowdStart(src)); } catch (e) {} }, CLIMAX.gap * (i + 1)));
    cheerUntil = Math.max(cheerUntil, performance.now() / 1000 + CLIMAX.ms / 1000); cheerLevel = 1;
    if (home) { crowdFx.wave = animNow(); crowdFx.level = 1; crowdFx.until = Math.max(crowdFx.until, animNow() + CLIMAX.ms); shakeKick = Math.max(typeof shakeKick === 'number' ? shakeKick : 0, CLIMAX.shake); }
  } catch (e) {}
}
function crowdMoment(text, kind) {   // (BLUE is always the side with the ball; the points of this play are not on the board yet)
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (tut || game.over || patMode !== null) return;
  const q = game.quarter, off = crowdOffFav(), def = crowdDefFav(), lead = game.red - game.blue;   // (lead: the defense's)
  const stop = kind === 'turnover' || /INTERCEPT|PICK SIX|TURNOVER|on downs/i.test(String(text));
  if (stop && (q >= 5 || (q === 4 && game.secs <= lateS(CLIMAX.lateS))) && lead >= 0 && lead <= CLIMAX.margin) return crowdClimax(def);
  const add = kind === 'td' ? 6 : kind === 'fg' ? 3 : 0;
  if (add && (q >= 5 || (q === 4 && game.secs <= lateS(CLIMAX.scoreS))) && lead >= 0 && add > lead) crowdClimax(off);
}
function crowdFinal() {
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  const d = game.blue - game.red;
  if (!d || (game.quarter < 5 && Math.abs(d) > CLIMAX.margin)) { if (d) crowdAiFinal(d); return; }   // (a final that is not close)
  climaxAt = -1e9; crowdClimax(d > 0 ? 'you' : 'opp');   // (blue is MATCH.you's score, flipped or not)
}
// --- celebration sounds (synthesized: no audio files). A move's keys name them: [second, ease, pose, 'clap'] (or a list; 'name:x' = x times as loud).
// celebSfx plays one: clap, snap, slap, thud (the ball-on-turf clip), stomp, clang, whoosh, scrape, hit / bighit (pads, with a camera jolt), boom
// (a firework), shutter, pop (the crowd: crowdPop). Fired by celebFxTick (07) off the celebration's own clock, so a replay plays them too.
function sweepSfx(f0, f1, f2, dur, vol, q = 1.4, key) {   // band-passed noise sliding f0 -> f1 -> f2 (Hz)
  const a = ac(); if (!a || !noiseBuf) return;
  const t = a.currentTime, k = key || 'sw' + f0;
  if (t < (sfxLast[k] || 0)) return;
  sfxLast[k] = t + dur * 0.5;
  const src = a.createBufferSource(), band = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf; src.loop = true; band.type = 'bandpass'; band.Q.value = q;
  band.frequency.setValueAtTime(f0, t); band.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.4); band.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(band); band.connect(g); g.connect(sfxOut(a, 'players'));
  src.start(t, sndRnd() * 0.5); src.stop(t + dur + 0.02);
}
function toneSfx(type, parts, dur, vol, key) {   // parts: [Hz, level, Hz at the end (a slide)]
  const a = ac(); if (!a) return;
  const t = a.currentTime;
  if (t < (sfxLast[key] || 0)) return;
  sfxLast[key] = t + Math.min(dur, 0.12);
  for (const [hz, lv, end] of parts) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.001, vol * lv), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * (0.5 + 0.5 * lv));
    o.connect(g); g.connect(sfxOut(a, 'players')); o.start(t); o.stop(t + dur + 0.02);
  }
}
const handK = () => 1 - SND_USE.hand + 2 * SND_USE.hand * sndRnd();   // (a hand hit's level (clap / slap), a little different each time)
const CELEB_SFX = {
  clap:    v => sndRec('highfive', v * handK(), { fade: 60, tag: 'hf' }),
  snap:    v => sndRec('fingersnap', v, { fade: 30, tag: 'fs' }),
  tap:     v => sndRec('tap', v, { fade: 60, tag: 'tp' }),   // (the showboat helmet tap)
  slap:    v => sndRec('smack', v * handK(), { fade: 60, tag: 'sl' }),
  thud:    v => bounceSfx(Math.min(1, 0.7 * v) * 260 * S),
  stomp:   v => sndRec('ground', CELEB.sfxHeavy * v, { fade: 150, tag: 'gr' }),
  clang:   (v, fav, fl, ring = v) => sndRec('clang', v, { ms: SND_USE.clang[0] + (SND_USE.clang[1] - SND_USE.clang[0]) * Math.max(0, Math.min(1, (ring - 0.6) / 0.8)), fade: 450, tag: 'cl' }),   // (ring = how hard it was hit: the ring's length, apart from the mixed level)
  whoosh:  v => celebWhoosh(v),   // (the whoosh recordings, varied: celebWhoosh)
  scrape:  v => sweepSfx(900, 650, 500, 0.3, 0.16 * v, 0.7),
  hit:     v => { shakeKick = Math.max(shakeKick || 0, CELEB.bumpShake * 0.5); sndRec('smack', 0.9 * v * handK(), { fade: 60, tag: 'ch1' }); },   // (men bumping in a celebration: a slap of hands, never a pad hit; with the camera jolt)
  bighit:  v => { shakeKick = Math.max(shakeKick || 0, CELEB.bumpShake); sndRec('ground', 0.8 * CELEB.sfxHeavy * v, { fade: 150, tag: 'ch2' }); },   // (a full-speed bump in a celebration: a heavy stomp, never a truck's tackle hit)
  scream:  v => sndRec('yell', v, { fade: 200, tag: 'ye' }),   // (the scream / shout moves: the recorded shout)
  smash:   v => { shakeKick = Math.max(shakeKick || 0, CELEB.bumpShake * (0.6 + v / CELEB.sfxVol)); sndRec('boulder', CELEB.sfxHeavy * v, { fade: 200, tag: 'sm' }); },   // (two men meeting at full speed; celebFxMen adds the impact ring)
  boom:    v => { const g = celebGen; sndRec('boulder', 0.9 * CELEB.sfxHeavy * v, { fade: 250, tag: 'bm' }); setTimeout(() => g === celebGen && sweepSfx(3200, 5200, 2400, 0.55, 0.14 * v, 0.6, 'crackle'), 120); },
  shutter: v => sndRec('shutter', v, { fade: 40, tag: 'sh' }),
  flash:   v => sndRec('shutter', 0.6 * v, { fade: 40, tag: 'sh' }),
  marker:  v => sndRec('marker', v, { fade: 60, tag: 'mk' }),
  boing:   v => toneSfx('sine', [[260, 1, 620], [520, 0.4, 1240]], 0.32, 0.22 * v, 'boing'),   // (a spring: a rising sine pair, synthesized)
  squeak:  v => sndRec('marker', 0.8 * v, { fade: 60, tag: 'mk' }),
  foam:    v => sndRec('thud', 0.6 * v, { fade: 80, tag: 'fm' }) || CELEB_SFX.thud(0.7 * v),   // (the soft thud recording; the ball thump if it can't play)
  stamp:   v => sndRec('stamp', v, { fade: 80, tag: 'st' }),
  register: v => sndRec('register', v, { fade: 120 }),
  jeer:    (v, fav) => { if (crowdQuiet() || crowdOff()) return; if (fav && fav !== MATCH.home) { if (booGate(Math.min(1, v * gameImpact()), false)) crowdBooOne(v); } else crowdCheer(Math.min(1, 0.6 * v), fav, false, true); },   // (a taunt at the stand: the home crowd boos a road player; a home player's own fans cheer it)
  gasp:    v => { if (!crowdQuiet() && !crowdOff()) sndRec('gasp', v, { fade: 500 }); },
  swell:   (v, fav) => { crowdCheer(Math.min(1, v), fav, false, true); if (v >= 1) crowdChant(2); },   // (the home crowd turned up, louder each time)
  pop:     (v, fav) => crowdPop(v, fav),
  post:    (v, fav) => postShake(v, fav),
  pencil:  v => sndRec('scratch', v, { fade: 60, tag: 'pc' }),   // (one pencil stroke on paper)
  bell:    v => sndRec('bell', 0.8 * v, { ms: 1400, fade: 500, tag: 'cb' }),   // (a bell rung: the recorded school bell)
  click:   v => sndRec('click', v, { tag: 'cc' }),   // (a key turned in a lock: the recorded click)
  chop:    v => { sndRec('whoosh2', 0.5 * v, { ms: 160, fade: 60, tag: 'ch' }); const g = celebGen; setTimeout(() => g === celebGen && impactSfx({ noiseDur: 0.06, noiseFreq: 900, noiseQ: 1.2, noiseVol: 0.55 * v, thumpHz: 140, thumpDur: 0.1, thumpVol: 0.6 * v }), 90); },   // (an axe biting wood)
  hush:    (v, fav, f) => { if ((fav !== MATCH.home || f === 'home') && !crowdQuiet() && !crowdOff()) { crowdReactFade(600); hushUntil = animNow() + Math.min(6000, 2500 * v); sndRec(v >= SND_USE.shushBig ? 'shush2' : 'shush', 1, { fade: 200, tag: 'sh' }); } },   // (v = how long it stays quiet; a road player shushes the home crowd: it dies away)   // ('post:amp': the goal post is hit; the same beat is what drawGoalPostTop's spring reads: postShakeAt, 07)
};
// the goal post takes a hit (a dunk, a hug, a ball off the bar): the metal clang and the crowd's ooh-pop, by how hard (amp, about 0.3-1.7: CELEB.post)
function postShake(amp = 1, fav, doink) {   // (doink = a kick off the post: the crowd's gasp on the clang instead of the ooh-pop)
  { const h = 0.45 + 0.55 * amp; CELEB_SFX.clang(h * fieldVol('post'), fav, null, h); }   // (the post is on the field: the field mix)
  if (doink) { if (!crowdQuiet() && !crowdOff()) playSfx(CROWD_F.gasp[0] + '#dk', 0.6, crowdMs(CROWD_F.gasp[0], 1, true), 1500, 0, 0); return; }
  if (amp >= CELEB.post.oohFrom) oohSfx(0.25 + 0.2 * amp);
  crowdPop(CELEB.post.popK * amp, fav);
}
const celebDbg = { sfx: '', at: 0 };   // (the last one fired: the celebration test panel's readout)
function celebSfx(spec, fav) {
  const [n, x, fl] = String(spec).split(':'), f = CELEB_SFX[n];
  if (n === 'slflash') { if (SL.on && typeof slFlash === 'function') slFlash(x ? +x : 3); return; }   // (the sideline cameras flash on the beat; host only: slFlash checks, the event reaches replays and the guest)
  if (!f || (typeof VOL === 'function' && VOL() <= 0)) return;
  celebDbg.sfx = n; celebDbg.at = performance.now();
  celebSndOn = true; try { f((x ? +x : 1) * (CELEB.sfxRaw.has(n) ? 1 : CELEB.sfxVol * fieldVol('celeb')), fav, fl, (x ? +x : 1) * CELEB.sfxVol); } catch (e) {} celebSndOn = false;   // (the players' own sounds are on the field mix like every tackle and catch; the crowd's are not)
}
// --- the crowd at a celebration (celebFxTick, 07): it rises while he builds up, pops on the move's peak (not the whistle), and chants on the biggest
// ones. All of it goes through crowdCheer / crowdClimax (home cheers, the road team gets the boos with its own fans under them). Tunables: CELEB.crowd.
let crowdDuckUntil = 0, chantUntil = 0;
let celebSndOn = false, celebGen = 0, celebHushed = false; const CELEB_SRC = new Set();   // (celebHushed, set by celebHush, cleared by celebBegin / celebReset: celebFxMen fires nothing while set; CELEB_SRC = sounds a celebration started, celebGen = a counter its timeouts check)
const crowdDuck = () => performance.now() < crowdDuckUntil ? CELEB.crowd.duck : 1;   // (the weather loops drop under the pop)
const crowdQuiet = () => tut || pcrQuiet() || (results && !reelLoud()) || (typeof simGame !== 'undefined' && simGame);
function crowdPop(k = 1, fav) {   // a short burst on top of whatever is going: the first CROWD_POP_O.ms of a cheer (the road team's: an ooh)
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (crowdQuiet()) return;
  const lv = Math.min(1, k * CELEB.crowdK);
  if (fav && fav !== MATCH.home) { oohSfx(0.35 + 0.3 * lv); return; }
  { const now = performance.now(), L = CROWD_POP_L, v = Math.min(1, 0.25 + 0.5 * lv);   // (a pop right after a pop (two spins back to back): the one still going swells a little, never a second start)
    if (L.ctl && now - L.at < CROWD_POP_O.again && !L.ctl.fadeAt) L.ctl.vol = Math.min(1, Math.max(L.ctl.vol, v) + CROWD_POP_O.bump);
    else { const c = crowdPick(CHEERS, 'pop'); L.at = now; L.ctl = playSfx(c + '#pop', v, CROWD_POP_O.ms, CROWD_POP_O.fade, CROWD_POP_O.fadeIn, crowdStart(c)) || null; } }
  crowdFx.level = Math.max(crowdFx.level, lv); crowdFx.until = Math.max(crowdFx.until, animNow() + 900 + 1200 * lv);
  crowdDuckUntil = performance.now() + CELEB.crowd.duckMs;
}
const CROWD_POP_O = { ms: 3500, fade: 2200, fadeIn: 450, again: 1500, bump: 0.12, xfade: 1200 };   // xfade = ms a pop still going fades out under a new one of the same clip; fadeIn = a pop builds over this many ms, not all at once; again = ms a new pop only swells the playing one (by bump)
const CROWD_POP_L = { ctl: null, at: -1e9 };   // (the last pop started and when)
// --- apex pops: the moment a play peaks (a reel moment recorded live: hsEv, or a live moment: crowdMoments) the home crowd pops on top of the running cheer:
// crowd_cheer3 from just before its surge, a short layer (ms by size), sure (no CHEER_GATE), the game's impact floored at impMin. size 0-1 from the moment's
// weight (k: HLREEL.ev / 45), the open yards in front of him (openYd for the full share) and the stakes (CROWD_CTX.stakes): small = lo, big = hi (bigAt);
// the road team's = an ooh of the same size. The bed ducks duckMs under it, then swells back swell above where it was over swellMs (crowdLiveTick)
const CROWD_POP_K = 1;   // x every apex pop
const CROWD_APEX = { k: { iconic: 1, spectacular: 0.9, moss: 0.8, tipcatch: 0.75, hit: 0.7, pbu: 0.35, move: 0.3, broken: 0.25 }, lo: [0.6, 0.75], hi: [0.85, 1], bigAt: 0.6,
  ms: [1800, 2800], fade: 1500, lead: 0.4, impMin: 0.9, openYd: 20, openW: 0.35, stakesW: 0.15, gap: 600, duckMs: 150, duck: 0.8, swell: 0.25, swellMs: 1500, ooh: 0.8 };
const CROWD_APX = { at: -1e9 };
function crowdApex(k, p, size) {
  const A = CROWD_APEX;
  if (size == null) { const w = A.k[k]; if (!w) return; size = w; }
  if (!p || crowdOff() || crowdQuiet() || !crowdHost() || !crowdAiLive() || !game || state === 'pre' || state === 'done') return;
  const now = performance.now(); if (now - CROWD_APX.at < A.gap) return;
  const op = p.hasBall ? Math.min(1, crowdOpenYd(p) / A.openYd) : 0;
  size = Math.min(1, size + A.openW * op + A.stakesW * (CROWD_CTX.stakes || 0));
  const big = size >= A.bigAt, r = big ? A.hi : A.lo, u = big ? (size - A.bigAt) / (1 - A.bigAt) : size / A.bigAt;
  const vol = Math.min(1, (r[0] + (r[1] - r[0]) * u) * CROWD_POP_K * Math.max(A.impMin, gameImpact()));
  const fav = p.team === 'off' ? crowdOffFav() : crowdDefFav();
  if (crowdRideOn(fav, size)) { crowdRide(fav); return; }   // (the play already spiked for this side: an expected moment rides the level, no second pop)
  CROWD_APX.at = now;
  crowdRideSet(fav, size);
  if (fav !== MATCH.home) { oohAt = -1e9; oohSfx(vol * A.ooh); return; }
  const c = CROWD_F.big; playSfx(c + '#apex', vol, A.ms[0] + (A.ms[1] - A.ms[0]) * size, A.fade, CROWD_POP_O.fadeIn, Math.max(0, CROWD_CLIP[c].apex - A.lead));
  crowdFx.level = Math.max(crowdFx.level, size); crowdFx.until = Math.max(crowdFx.until, animNow() + 900 + 1500 * size);
}
// yd of open field in front of a carrier (to the nearest man of the other side ahead of him, or beside him within the lane)
function crowdOpenYd(c) {
  const dir = c.team === 'off' ? 1 : -1, ps = allPlayers(); let best = 99 * YD;
  for (let i = 0; i < ps.length; i++) { const d = ps[i]; if (d.team === c.team || grounded(d)) continue; const ax = (d.x - c.x) * dir; if (ax < -YD) continue; const dd = Math.hypot(d.x - c.x, d.y - c.y); if (dd < best) best = dd; }
  return best / YD;
}
// --- the ride: a play's crowd spikes ONCE, on its first unexpected moment (an apex pop: crowdApex / crowdMo), then holds that level through the moments that
// follow from it (a broken tackle, the open field, the touchdown a breakaway was always going to be: crowdRide keeps the cheer going at the level the spike
// left, no new pop). A moment clearly bigger than the spike (up = size above it) spikes again. Per play (playAnt.ride, cleared at the snap), per side.
// holdMs = how long each ride call keeps the cheer going at least; tdMs = an expected touchdown's hold (its roar is the cheer already going)
const CROWD_RIDE = { up: 0.25, holdMs: 4000, tdMs: 9000 };
const crowdRideOn = (fav, size) => { const R = playAnt.ride; return !!R && R.fav === fav && size <= R.size + CROWD_RIDE.up; };
function crowdRideSet(fav, size) { const R = playAnt.ride; if (R && R.fav === fav) { R.size = Math.max(R.size, size); return; } playAnt.ride = { fav, size, vol: 0 }; }
function crowdRide(fav, ms = CROWD_RIDE.holdMs) {   // the home cheer going keeps (at least) the level it had right after the spike, ms longer; the road side's moments stay quiet
  const R = playAnt.ride; if (!R || fav !== MATCH.home || crowdOff() || crowdQuiet()) return;
  const now = performance.now(), src = CHEERS.find(c => crowdLiveC(sfxCtl[c]));
  if (!src) { crowdCheer(Math.max(R.vol, 0.5), fav, false, true); const c = CHEERS.find(c => crowdLiveC(sfxCtl[c])); if (c) R.vol = Math.max(R.vol, sfxCtl[c].vol); return; }
  const ctl = sfxCtl[src];
  R.vol = Math.max(R.vol, ctl.vol); ctl.vol = R.vol;
  ctl.maxMs = Math.max(ctl.maxMs, now - ctl.t0 + ms);
  cheerUntil = Math.max(cheerUntil, now / 1000 + ms / 1000); cheerLevel = Math.max(cheerLevel, Math.min(1, R.size));
  crowdFx.until = Math.max(crowdFx.until, animNow() + ms);
  const other = CHEERS.find(c => c !== src);   // (the clip running out mid-ride: the other cheer takes over under it, as crowdCheer's stack does)
  if (other && isFinite(ctl.a.duration) && ctl.a.duration - ctl.a.currentTime < CROWD_IMPACT.handoff + ms / 1000 && !crowdLiveC(sfxCtl[other])) {
    fadeSfx(src, CROWD_IMPACT.handoffFade);
    playSfx(other, ctl.vol, ms + CROWD_IMPACT.handoffFade, crowdFade(R.size), CROWD_IMPACT.handoffFade, crowdStart(other));
  }
}
// a touchdown the play already rode to (a breakaway: nobody left in front of him, after its spike): the cheer going carries it, no roar on top. false = a
// touchdown nobody saw coming: crowdTd + the huge cheer as before
function crowdTdRide(fav) {
  const R = playAnt.ride; if (!R || R.fav !== fav || fav !== MATCH.home || !playAnt.brk || !CHEERS.some(c => crowdLiveC(sfxCtl[c]))) return false;
  crowdRide(fav, CROWD_RIDE.tdMs); crowdFx.level = 1; return true;
}
// --- live moments (the host's crowd, once each a play): a catch in space, a broken tackle into space, a breakaway (past the last man), the home QB out of a
// sure sack, a return through the first wave. Each = a rising cheer that stacks on the last + an apex pop; a home breakaway lifts the bed to the whistle
// (crowdLiveTick, lift eased at liftRate / s); a road one keeps the nervous low-pass. space = the nearest man of the other side this far (yd) and behind him;
// missS = s after a broken tackle the open field still counts; sack = sackThreat that made it a sure sack; wave = return yd before freePath counts
const CROWD_MO = { space: 4, missS: 0.5, sack: 0.6, wave: 5, deep: 15, lift: 0.6, liftRate: 1.5, cheer: [0.45, 0.5] };
function crowdMo(key, size, p) {
  if (playAnt[key]) return; playAnt[key] = true;
  const M = CROWD_MO, fav = p.team === 'off' ? crowdOffFav() : crowdDefFav();
  playHype = Math.max(playHype, size);
  if (crowdRideOn(fav, size)) { crowdRide(fav); return; }   // (an expected moment of a play that already spiked: the cheer holds its level)
  crowdCheer(Math.min(1, M.cheer[0] + M.cheer[1] * size), fav, false, true);
  CROWD_APX.at = -1e9; crowdApex(key, p, size);
}
function crowdMoments() {
  const M = CROWD_MO;
  if (!playAnt.mr0) { playAnt.mr0 = 1; playAnt.missRef = typeof celebFlags !== 'undefined' ? celebFlags.miss : null; }
  if (state === 'flight') { playAnt.fl = 1; playAnt.air = Math.max(0.01, (ball.tx - los) / YL); }
  const th = sackThreat(); if (th > (playAnt.pr || 0)) playAnt.pr = th;
  if ((playAnt.pr || 0) >= M.sack && qb && !qb.action && crowdOffFav() === MATCH.home && (state === 'flight' || (state === 'run' && runner === qb && qb.x > los))) crowdMo('esc', 0.6, qb);
  const c = runner && runner.hasBall && (state === 'run' || state === 'kickoff' || state === 'picked') ? runner : null;
  if (!c) return;
  const dir = c.team === 'off' ? 1 : -1, ps = allPlayers(); let ahead = 0, near = 99 * YD, nearAhead = false;
  for (let i = 0; i < ps.length; i++) {
    const d = ps[i]; if (d.team === c.team || grounded(d)) continue;
    const ax = (d.x - c.x) * dir, dd = Math.hypot(d.x - c.x, d.y - c.y);
    if (ax > -0.5 * YD) ahead++;
    if (dd < near) { near = dd; nearAhead = ax > 0; }
  }
  const free = freePath(c);
  if (playAnt.fl === 1 && c !== qb) { playAnt.fl = 2; if (free || (near > M.space * YD && !nearAhead)) crowdMo('space', (playAnt.air || 0) >= M.deep ? 0.85 : 0.65, c); }   // (the catch: in space)
  if (typeof celebFlags !== 'undefined' && celebFlags.miss && celebFlags.miss !== playAnt.missRef) { playAnt.missRef = celebFlags.miss; playAnt.missT = clock; }
  if (playAnt.missT != null && clock - playAnt.missT <= M.missS && free) crowdMo('broke', 0.75, c);
  if (state === 'kickoff' && free && Math.abs(c.x - (playAnt.rx0 ?? (playAnt.rx0 = c.x))) > M.wave * YL) crowdMo('wave', 0.6, c);
  if (!ahead && (state !== 'kickoff' || kickBigOk(c))) { playAnt.brk = c.team; crowdMo('brkMo', 0.9, c); }
}
// a gasp (gasp1 / gasp2, never the same twice running): a sack, a big hit, a fumble
function crowdOhh(v = 1) {
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (crowdQuiet()) return;
  if (performance.now() - oohAt < 2500) return; oohAt = performance.now();   // (shares the ooh's gap so the two never stack)
  const c = crowdPick(CROWD_F.gasp, 'gasp'); playSfx(c, COLD_SND.gasp[1] * (0.6 + 0.4 * v), crowdMs(c, v, true), 1500, 0, crowdStart(c));
}
// one short boo at a road player or the officials (the jeers: a taunt, a flag on the home team, a review against it, a scene's one-shots)
function crowdBooOne(v, tag = '') { if (crowdOff()) return null; const c = crowdPick(BOO_SHORT, 'boo1'); return playSfx(c + tag, Math.min(1, v), crowdMs(c, v, true), 1500, CROWD_IMPACT.fadeIn, crowdStart(c)); }
function crowdChant(bars, big) {   // the recorded chant, whole 2.4 s bars of it (n bars, never stretched to PULSE.beat), fading out; big = the rising chant from its start
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  const C = CELEB.crowd, now = performance.now(), cue = big ? 'chantRise' : 'chant', cc = CROWD_CLIP[COLD_SND[cue][0]], all = Math.floor(cc.len / SND_USE.chantBar);
  const n = Math.max(1, Math.min(all, bars)), ms = big ? cc.len * 1000 : n * SND_USE.chantBar * 1000, fade = big ? (cc.len - cc.apex) * 1000 : Math.min(1500, ms * 0.4);   // (the rising chant plays whole: its surge, then its own fall from the apex)
  if (now < chantUntil) return;
  chantUntil = now + ms; const g = celebGen;
  setTimeout(() => {
    if (paused || crowdQuiet() || g !== celebGen) return;   // (celebHush since: never starts)
    crowdFx.until = Math.max(crowdFx.until, animNow() + ms);   // (the stands move the whole stretch)
    celebSndOn = true; sndRec(cue, C.chantVol * SND_USE.chantK, { ms, fade, in: 60, at: big ? 0 : SND_USE.chantBar * Math.floor(sndRnd() * (all - n + 1)) }); celebSndOn = false;
  }, SND_USE.chantIn);
}
// phase 'build' (it starts) / 'peak'; hy = its hype 0-1; fav = whose moment; ev = its event ('pick6' = a defensive score)
function crowdCeleb(phase, hy, fav, ev) {
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (crowdQuiet()) return;
  const C = CELEB.crowd, K = CELEB.crowdK, home = fav === MATCH.home, turn = ev === 'pick' || ev === 'pick6' || ev === 'fumRec';
  if (phase === 'build') {
    if (ev === 'sack') crowdOhh(0.5 + 0.5 * hy);
    else if (turn) oohSfx(0.5 + 0.3 * hy);   // (the gasp, then the explosion at the peak)
    if (hy >= C.swellAt) crowdCheer(Math.min(1, C.swell * (0.5 + hy) * K), fav, false, true);
    return;
  }
  if (hy < C.popAt) return;   // (a small moment: the whistle's own reaction was enough)
  crowdDuckUntil = performance.now() + C.duckMs;
  if (hy >= C.climaxAt) crowdClimax(fav);
  else crowdCheer(Math.min(1, (C.pop0 + C.pop1 * hy) * K), fav, false, true, turn || hy >= C.layerAt);
  if (!home) oohSfx(0.4 + 0.3 * hy);   // (the road team's score: boos, the ooh, and its own fans' cheer under them: crowdCheer)
  else if (hy >= C.chantAt) crowdChant(Math.round(C.chantBars * (0.6 + hy)), hy >= C.layerAt);
  if (ev === 'poWin' || ev === 'bowlWin') { const g = celebGen; for (let i = 0; i < C.fireworks; i++) setTimeout(() => { if (!crowdQuiet() && g === celebGen) celebSfx('boom:' + (0.6 + 0.4 * sndRnd())); }, 300 + i * 420 + 300 * sndRnd()); }
}
// a celebration was clicked past / a new play / a replay: its own sounds fade (the chant, the move's recorded beats, timed fireworks / synth chant
// never start). The whistle's crowd reaction (CHEERS / BOOS) is not a celebration sound and keeps going.
function celebHush(ms = CELEB.hushMs) {
  celebGen++; chantUntil = 0; celebHushed = true;
  if (!CELEB_SRC.size) return;
  for (const src of CELEB_SRC) fadeSfx(src, ms);
  CELEB_SRC.clear();
}
function crowdGroan(level, hush = true) {
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (results) return;
  if (hush) { if (performance.now() - groanAt < GROAN_GAP) return; groanAt = performance.now(); }   // (not over and over)
  if (hush) hushUntil = animNow() + 2500;
  level = Math.min(1, level * gameImpact() * crowdRel());
  if (hush) crowdFx.boo = Math.max(crowdFx.boo, animNow() + 1500 + 1500 * level);
  const key = !hush ? CROWD_F.groan2 + '#road' : level >= 0.6 ? CROWD_F.groan : CROWD_F.groan2, ms = crowdMs(key, level), vol = (0.55 + 0.4 * level) * (hush ? 1 : CROWD_IMPACT.road);
  const ctl = sfxCtl[hush ? (crowdLiveC(sfxCtl[CROWD_F.groan]) ? CROWD_F.groan : CROWD_F.groan2) : key];
  if (crowdLiveC(ctl)) {   // still going: louder and longer, not a second crowd on top
    ctl.vol = Math.min(1, Math.max(ctl.vol, vol) + CROWD_IMPACT.stack * 0.5);
    ctl.maxMs = Math.max(ctl.maxMs, performance.now() - ctl.t0 + ms);
    return;
  }
  // (a cheer or boo still going fades out under the home crowd's groan; the road fans' groan goes under the home cheer)
  if (hush) { for (const c of CHEERS) fadeSfx(c, CROWD_SWAP_MS); for (const c of BOOS) fadeSfx(c, CROWD_SWAP_MS); }
  playSfx(key, vol, ms, crowdFade(level), CROWD_IMPACT.fadeIn, crowdStart(key));
}
const ST_BIG = { ret: 30, fgYd: 48 };   // special teams on the BIG PLAYS replays setting: a return of ret+ yd, a field goal from fgYd+ yd (blocks, turnovers, return TDs, clutch kicks always)
const BIG_PLAY = 15, CROWD_OK_GAIN = 4;   // a big play is a gain over BIG_PLAY yards; a gain of CROWD_OK_GAIN+ yards never disappoints the crowd
let playHype = 0, playCheered = false, hushUntil = 0;  // this play's peak hype / whether the crowd's reacted yet
let playReact = false;   // the crowd already reacted mid-play (the catch, the drop): the whistle doesn't repeat it
const playAnt = {};      // anticipation cheers already given this play (air / path)
const ANTICIPATE = { sackAfter: 0.8, sackRange: 4, deep: 18, freeYd: 2, pathMin: 2, pathMax: 70, every: 1100, lane: 2.5 * YD, cone: 0.35 };   // sackRange = yd a free rusher starts the gasp; deep = air yards that make a break-up a big moment (04); path* = yd to the goal line runnerCloseness reads; every = ms between mid-play reactions; lane / cone = the width of a runner's open lane (at him / widening per yard ahead: freePath)
// the moment a hyped play is decided in the air or on the ground: a catch brings the roar, a drop or a break-up the groan
// (your plays: at home the place erupts or sighs; on the road the boos / the home fans' cheers come from crowdCheer)
function crowdReact(success, bonus = 0) {
  if (crowdOff()) return;   // (no crowd in practice: the gym, drills, reps, camps)
  if (playReact || results || playHype < CROWD_IMPACT.hype) return;
  playReact = true;
  const hype = playHype;
  if (success) crowdCheer(Math.min(1, 0.3 + 0.5 * hype + bonus / 60), 'you', false, true);
  else crowdMiss(hype);
}
function crowdMiss(hype) {
  if (MATCH.home === 'you') crowdGroan(0.4 + 0.6 * hype);
  else { crowdCheer(0.3 + 0.5 * hype, 'opp', false, true); crowdGroan((0.4 + 0.6 * hype) * CROWD_IMPACT.road, false); }   // home cheers, your few fans groan
}
// at the whistle: a play that built up the crowd ends in a cheer (it worked) or a groan (it didn't)
function crowdPayoff(gain, success) {
  const hype = playHype;
  playHype = 0;
  if (hype < CROWD_IMPACT.hype) return;
  if (success) { if (!playReact || gain > BIG_PLAY) crowdCheer(Math.min(1, 0.3 + 0.5 * hype + gain / 60)); }
  else if (!playCheered && !playReact) crowdMiss(hype);
}
// is the ball carrier running free: nobody in the lane between him and the goal he's headed for?
function freePath(c) {
  const dir = c.team === 'off' ? 1 : -1;
  return !allPlayers().some(d => d.team !== c.team && !d.action && (d.x - c.x) * dir > -YD &&
    Math.abs(d.y - c.y) < ANTICIPATE.lane + (d.x - c.x) * dir * ANTICIPATE.cone);
}
// during a play: the crowd reacts to what happens, never swells ahead of it (no rise for a ball in the air or a runner in the open: crowdReact /
// crowdPayoff answer the catch or the whistle). Only a free rusher closing on the QB gets a gasp, and a turnover return keeps them on their feet.
function crowdAnticipate() {
  if (results || playAnt.done) return;
  if (crowdAiLive()) crowdMoments();
  const now = performance.now();
  const th = sackThreat();
  if (th > 0 && now - (playAnt.sackAt || 0) > ANTICIPATE.every) {
    playAnt.sackAt = now;
    if (MATCH.home === 'you' && th > 0.3) crowdOhh(0.4);   // (a gasp only: pressure on the QB never gets a cheer)
  }
  const tc = turnCarrier();
  if (tc && now - (playAnt.at || 0) > ANTICIPATE.every) { playAnt.at = now; crowdCheer(Math.min(1, turnHype(tc) + 0.1), 'opp', false, true, !playAnt.turn); playAnt.turn = true; }   // (a pick / fumble return: each cheer stacking on the last)
}
// 0..1: how close the nearest free pass rusher is to the QB (0 beyond ANTICIPATE.sackRange yards), while he still has the ball behind the line
function sackThreat() {
  if (!qb || !(state === 'drop' || state === 'pocket' || (state === 'run' && runner === qb && qb.x <= los + YL))) return 0;
  let best = 0;
  for (const d of allPlayers()) {
    if (d.team !== 'def' || d.action || d.engaged || d.x > los - YD || clock < ANTICIPATE.sackAfter) continue;   // (only a rusher who's got past the line, not the line set up at the snap)
    const dd = dist(d, qb) / YD;
    if (dd < ANTICIPATE.sackRange) best = Math.max(best, 1 - dd / ANTICIPATE.sackRange);
  }
  return best;
}
// a kick return only becomes a big play once the returner is past his own 40 (at yards from his goal line) with nobody in his lane
const KICK_BIG = { at: 40 };
const kickBigOk = c => !kickoffPlay || (c.x >= KICK_BIG.at * YL && freePath(c));
// 0..1: how close the ball carrier is to the goal line he's running at (0 beyond pathMax yards out)
function runnerCloseness(c) {
  const left = (FIELD - c.x) / YL;
  return left < ANTICIPATE.pathMin || left > ANTICIPATE.pathMax ? 0 : 1 - left / ANTICIPATE.pathMax;
}

// The ambient crowd: two copies of the clip, the next one fading in as the last one fades out, so the loop has
// no seam. It swells while the home team has a big play going and hushes while the road team does.
// a simmed touchdown (or defensive score) against the home team: the home crowd's let-down
function simOoh() {
  if (!sim || (sim.type !== 'td' && sim.type !== 'deftd')) return;
  const youScored = (sim.type === 'td') === (sim.team === 'BLUE');
  if ((youScored ? 'you' : 'opp') !== MATCH.home) oohSfx(0.6);
}
let crowdAmb = null, crowdVol = 0;
const AMBIENTS = [SFX.crowd];   // (each time the loop comes round, the next bed starts from a random point)
const crowdBed = f => bedLoop(f, { once: true, xfade: 0 });   // (the two alternating beds are bed loops played once through: their own cross-fade below makes the seam)
// a play that drags on (the QB keeps it alive, a long return, a scramble drill) keeps building the noise: past `at` s after the snap the hum
// rises over `ramp` s up to `max`, then the crowd cheers (home) or boos (away) once
const CROWD_LONG = { at: 4, ramp: 8, max: 0.65, burst: 0.55 };
const longPlayHype = () => ['pocket', 'run', 'flight', 'loose', 'fumble', 'picked'].includes(state) && !kickoffPlay && patMode === null ? CROWD_LONG.max * Math.max(0, Math.min(1, (clock - CROWD_LONG.at) / CROWD_LONG.ramp)) : 0;
// a turnover being returned (a pick, a scooped fumble): the defense carries it, so the moment is the OTHER side's ('opp' in MATCH's terms). It builds
// from the instant he has it and is held to the whistle, louder the nearer he gets (CROWD_SFX.turn = where it starts, turnClose = yd out it starts rising)
const turnCarrier = () => patMode === null && !kickoffPlay && ['picked', 'run', 'loose', 'fumble'].includes(state) ? allPlayers().find(p => p.hasBall && p.team === 'def') || null : null;
const turnHype = c => Math.min(1, CROWD_SFX.turn + (1 - CROWD_SFX.turn) * Math.max(0, Math.min(1, 1 - c.x / (CROWD_SFX.turnClose * YL))));
let liveFav = 'you';   // whose moment the live swell is (read by updateCrowd)
function liveHype() {
  const tc = turnCarrier(); liveFav = tc ? 'opp' : 'you';
  if (tc) return turnHype(tc);
  const long = longPlayHype();
  return Math.max(long, liveHype0());
}
function liveHype0() {
  // the QB extending the play (scrambling around, out of the pocket): it builds the longer he keeps it alive
  // (only once he's actually run it past the line: a QB scrambling around behind it under pressure gets no swell)
  const scr = qb && qb.scrambleAt != null && state === 'run' && runner === qb && qb.x > los + 2 * YL
    ? Math.min(CROWD_SFX.scrambleMax, 0.15 + (clock - qb.scrambleAt) / CROWD_SFX.scramble) : 0;
  if (state === 'run' && runner && runner.team === 'off') {
    const close = runnerCloseness(runner);   // (near the goal line, and more so with a clear lane, the place rises with him)
    const past = kickBigOk(runner);   // (a kick return builds nothing until it's past the 40 with room to run)
    return Math.max(scr, past ? Math.min(1, (runner.x - los) / (CROWD_SFX.run * YL)) : 0, close > 0.3 && past ? close * (freePath(runner) ? 1 : 0.6) : 0, past && runner.x > los + ANTICIPATE.freeYd * YL && freePath(runner) ? CROWD_SFX.free : 0);
  }
  // a pass in the air: the deeper it's thrown, the more the crowd rises with it
  if (state === 'flight' && ball) return Math.max(0.2, Math.min(1, (ball.tx - los) / (CROWD_SFX.deep * YL) * (0.4 + 0.6 * ball.p)));
  return scr;
}
// --- menu music: music_menu1 loops on every menu (the start screen, franchise, career; a bed loop, channel music, level v). Fades out over fade s going into a
// game, a show (halftime / reels / the cold open) or a league tape's sandbox, and back in after; paused off the tab. Each pass of the loop fades out over its
// last loopFade s and the next fades in from 0, so the seam isn't abrupt. Audio only: nothing here makes a menu paint (frame() calls it outside the paint)
const MUSIC = { file: 'audio/music_menu1.mp3', v: 0.25, fade: 1.5, loopFade: 0.8 };
let musicH = null, musicV = 0;
function menuMusicTick(dt) {
  const quiet = sndQuietNow() || hushed, show = !!hl || !!HT || (typeof CO !== 'undefined' && !!CO) || LG_SAND, menu = !!results && !show && !quiet;
  musicV = Math.max(0, Math.min(MUSIC.v, musicV + (menu ? MUSIC.v : -MUSIC.v) / MUSIC.fade * dt));
  let h = musicH;
  if (musicV <= 0) { if (h && !h.paused) h.pause(); return; }
  if (!h) h = musicH = bedLoop(MUSIC.file, { xfade: 0, vol: 0 });   // (no cross-fade baked: the seam is faded here)
  if (h.paused && !quiet) h.play();
  const len = h.duration, t = h.currentTime, seam = len > 0 ? Math.max(0, Math.min(1, t / MUSIC.loopFade, (len - t) / MUSIC.loopFade)) : 0;
  sfxGain(h, musicV * seam * volOf('music') * duck);
}
function updateCrowd(dt) {
  try {
    const on = !results && !showKeys && !crowdOff(), inGame = on;   // (the gym is quiet)   // (the ambience plays only during the game: it fades out on the menu screens)
    // leaving the game for a menu: any cheer or boo still going stops with it
    if (!results !== updateCrowd.inGame) {
      updateCrowd.inGame = !results;
      if (results) { crowdReactFade(CROWD_IMPACT.menuFade); cheerUntil = 0; crowdFx.until = 0; }   // (faded, never cut)
    }
    // (paused / key sheet / off the tab / another window = silent at once and nothing restarts; back = a fade in from 0)
    if (paused || showKeys || sndQuietNow() || hushed) { if (!updateCrowd.q) { updateCrowd.q = true; crowdHush(); } return; }
    updateCrowd.q = false;
    if (!crowdAmb) {
      if (!on) return;
      crowdAmb = [crowdBed(SFX.crowd), crowdBed(SFX.crowd)]; crowdAmb.cur = 0;
      for (const f of AMBIENTS) { bedFiles.add(f); if (actx) bedWant(f); }   // (every bed decoded ahead, ready for when the loop comes round)
    }
    const youHome = MATCH.home === 'you', fx = animNow() < crowdFx.until ? crowdFx.level : 0;
    const live = inGame ? liveHype() : 0;   // (how big the play is getting: gates the reaction at its end, crowdReact / crowdPayoff)
    if (state === 'pre') { playHype = 0; playCheered = false; playReact = false; for (const k in playAnt) delete playAnt[k]; }
    else { playHype = Math.max(playHype, live); if (inGame && !(ONL.guest && ONL.on)) crowdAnticipate(); }   // (online guest: the host's crowd cheers arrive as events)
    // (the road team's big play still gets the place buzzing, just road x as loud)
    // (the background hum itself is higher when the game is close and late, and when the offense is in the red zone)
    const spot = state === 'run' && runner ? runner.x : los, tense = (gameImpact() - CROWD_IMPACT.min) / (CROWD_IMPACT.max - CROWD_IMPACT.min);
    const red = kickoffPlay || state === 'sim' || spot == null ? 0 : Math.max(0, Math.min(1, (spot - (FIELD - CROWD_SFX.redZone * YL)) / (CROWD_SFX.redZone * YL)));
    const base = CROWD_SFX.base + CROWD_SFX.tense * Math.max(0, tense) + CROWD_SFX.red * red;
    let target = base + (CROWD_SFX.peak - base) * fx;   // (the hum follows reactions only: no swell while a play is still being decided)
    if (animNow() < hushUntil) target = CROWD_SFX.quiet;   // the groan: the place goes quiet for a beat
    target = crowdAiTick(dt, target, on, base);   // (the crowd logic's scene, layers and snap latch; off = untouched)
    if (hsHalfQuiet()) target = HALF_CROWD;   // (the idle crowd, very quiet)
    if (!on) target = 0;
    crowdVol += Math.max(-CROWD_SFX.fall * dt * (on ? 1 : 3), Math.min(CROWD_SFX.rise * dt, target - crowdVol));
    const a = crowdAmb[crowdAmb.cur], xf = CROWD_SFX.xfade; let b = crowdAmb[1 - crowdAmb.cur];
    if (crowdVol <= 0.001 && !on) { a.pause(); b.pause(); return; }
    if (a.paused) a.play();   // (an ended bed starts again from the top)
    const dur = a.duration;
    if (isFinite(dur) && dur > 2 * xf && a.currentTime >= dur - xf && b.paused) {
      const s = sndPick(AMBIENTS), L = sbuf[s] ? sbuf[s].duration : 0;
      if (b.file !== s) { b.drop(); b = crowdAmb[1 - crowdAmb.cur] = crowdBed(s); }
      b.startAt = sndRnd() * Math.max(0, L - 3 * xf - 2); b.play(b.startAt); crowdAmb.cur = 1 - crowdAmb.cur;
    }
    for (const e of crowdAmb) {
      if (e.paused) continue;
      const d = isFinite(e.duration) ? e.duration : Infinity, t = e.currentTime;
      sfxGain(e, Math.max(0, Math.min(1, crowdVol * volOf('crowd') * duck * Math.sqrt(Math.max(0, Math.min(1, (t - (e.startAt || 0)) / xf, (d - t) / xf))))) * crowdEnv(e.file, t));   // (both beds evened out to CROWD_BED.ref; a decoded bed takes > 1, an element stops at 1)
    }
  } catch (e) { /* no audio available */ }
}
function crowdHush() {   // the beds and the layers paused at once, gain 0, waiting reactions dropped; updateCrowd fades them back in from 0
  crowdVol = 0;
  if (crowdAmb) for (let i = 0; i < crowdAmb.length; i++) { const e = crowdAmb[i]; if (e) try { sfxGain(e, 0); e.pause(); } catch (er) {} }
  for (let i = 0; i < CROWD_LAY_K.length; i++) { const L = CROWD_LAY[CROWD_LAY_K[i]]; L.v = 0; if (L.h) try { sfxGain(L.h, 0); L.h.pause(); } catch (er) {} }
  for (let i = 0; i < CROWD_Q.length; i++) CROWD_Q[i].at = 0;
}
// --- crowd logic (sound job part E): a crowd that behaves like a real one, from the sounds the game already has. Three tables: the game's context
// (CROWD_CTX, once a game: stakes, rival, mood, the Paper Bowl's split house, visiting fans), the snap's situation (CROWD_SIT, at each new snap and after
// each play; annSit's formulas lifted, never called) and the state carried between plays (CROWD_ST: energy, momentum, restless, carry, tension). Scenes
// (CROWD_SCENE) shape the hum between reactions (bed level x, low-pass, up to two looping layers cut from existing clips through bedLoop, never playSfx);
// reactions (CROWD_EV) go through the existing crowd functions, CROWD_AI.lag ms late. Home / road in MATCH's terms only (crowdOffFav / crowdDefFav).
// Sound and the stands' looks only: it reads the game, never writes it. Rolls: sndRnd only
// CROWD_SFX). Online: scenes run on each device from the snapshot's state; one-shot reactions only on the host (they reach the guest as crowdCheer /
// playSfx events). Off: tutorial, sims, the gym, menus, the muted reel, the cold open, league tapes, practice drills (crowdAiLive).
const CROWD_CTX = { hk: '', ak: '', dirty: true, real: false, stakes: 0.3, rival: false, mood0: 0.5, split: false, road: 0.15, e0: 0.5 };
const CROWD_SIT = { down: 1, dist: 10, db: 'm', toGo: 75, zone: 'mid', mar: 0, q: 1, secs: 0, late: false, two: false, last: false, ot: false, gw: '', blow: false,
  shut: false, come: false, hOff: false, dSide: false, dPlays: 0, dYd: 0, dFd: 0, sk: 0 };
const CROWD_ST = { energy: 0.5, momentum: 0, restless: 0, carry: 0, tension: 0, playTension: 0, scene: 'normal', bedK: 1, lp: 22000, st: '', hOffSnap: false, peak: 0,
  stunUntil: 0, lullUntil: 0, minMar: 0, drought: false, cameBack: false, osAt: 0, osLast: '', waveAt: 0, booAt: 0, nr: 0, nrAt: 0, layOn: false,
  koG: null, koK: null, koQ: 0, koBig: false, tailV: 0, injOn: false, murUntil: 0, lastScore: '', t: 0, lastFire: '', lastFav: '' };
// layers: one crowd loop file each (a window under CROWD_AI.minLoopS warns), level-flattened by its env (crowdEnv), started at a random spot (sndRnd; a chant
// on a bar) and shaped by level k, low-pass lp and playback rate r (h = its bedLoop handle, made on first use; v = level now, t = this frame's target).
// alt = takes picked one a game (crowdNewGame, sndPick); xf = the loop's baked cross-fade (s); bar = a chant's bar (s: the loop seam lands on the beat).
// Booing is a one-shot (a scene's os), never a loop.
const CROWD_LAY = {
  wall:  { f: 'audio/crowd_wall.mp3',     alt: null, k: 2.3,  lp: 0,    r: 1,    xf: 2,   bar: 0,   h: null, v: 0, t: 0 },   // the wall of noise (the away crowd's third-down distraction)
  chant: { f: 'audio/crowd_chant.mp3',    alt: ['audio/crowd_chant.mp3', 'audio/crowd_chant2.mp3', 'audio/crowd_chant_surge.mp3'], k: 1.4, lp: 0, r: 1, xf: 0.3, bar: 2.4, h: null, v: 0, t: 0 },
  roar:  { f: 'audio/crowd_tense.mp3',    alt: null, k: 0.8,  lp: 0,    r: 1,    xf: 2,   bar: 0,   h: null, v: 0, t: 0 },   // the tense buzz: buzz / carry / kicks
  rest:  { f: 'audio/crowd_restless.mp3', alt: ['audio/crowd_restless.mp3', 'audio/crowd_restless2.mp3'], k: 1.8, lp: 1100, r: 0.94, xf: 2, bar: 0, h: null, v: 0, t: 0 },   // restless: annoyed / unhappy, low-passed, slowed
  road:  { f: 'audio/crowd_thin.mp3',     alt: null, k: 0.18, lp: 0,    r: 1.06, xf: 2,   bar: 0,   h: null, v: 0, t: 0 },   // the visiting fans / a thinned-out house
  happy: { f: 'audio/crowd_happy.mp3',    alt: null, k: 1.4,  lp: 0,    r: 1,    xf: 2,   bar: 0,   h: null, v: 0, t: 0 },   // a party / the victory roar
  mur:   { f: 'audio/crowd_thin2.mp3',    alt: null, k: 0.18, lp: 0,    r: 1,    xf: 2,   bar: 0,   h: null, v: 0, t: 0 },   // the murmur under an injury / a lull
};
// one-shots a scene fires now and then (os = 'boo' / 'jeer', ov = level; crowdOsFire): human gaps CROWD_AI.osGap, never the same clip twice running, random start
function crowdOsFire(kind, v) { CROWD_ST.osLast = kind; crowdBooOne(v, '#os'); }   // (both kinds, 'boo' / 'jeer', are a short boo)
const CROWD_LAY_K = Object.keys(CROWD_LAY);
// scenes: bed = x the hum's target, lp = low-pass Hz (22000 = open), a / b = layers with their levels, hop = the stands bounce (not in performance mode).
// The dynamic parts (tension, energy, the visiting fans' share) are applied in crowdAiTick by name.
const CROWD_SCENE = {
  normal:    { bed: 1,    lp: 22000, a: '',     av: 0,    b: '',      bv: 0,    hop: 0 },
  lull:      { bed: 0.55, lp: 900,   a: 'mur',  av: 0.05, b: '',      bv: 0,    hop: 0 },
  defWall:   { bed: 1,    lp: 22000, a: 'wall', av: 0.1,  b: 'chant', bv: 0.12, hop: 0.25 },
  offHush:   { bed: 1,    lp: 4500,  a: '',     av: 0,    b: '',      bv: 0,    hop: 0 },
  carry:     { bed: 1,    lp: 22000, a: 'roar', av: 0.05, b: '',      bv: 0,    hop: 0.2 },
  buzz:      { bed: 1,    lp: 22000, a: 'roar', av: 0.03, b: '',      bv: 0,    hop: 0 },
  party:     { bed: 1.05, lp: 22000, a: 'happy', av: 0.07, b: '',     bv: 0,    hop: 0.2 },
  restless:  { bed: 0.9,  lp: 2500,  a: 'rest', av: 0.07, b: '',      bv: 0,    hop: 0, os: 'boo', ov: 0.3 },
  exodus:    { bed: 0.6,  lp: 1500,  a: 'road', av: 0.1,  b: '',      bv: 0,    hop: 0 },
  stunned:   { bed: 0,    lp: 700,   a: 'road', av: 0.14, b: '',      bv: 0,    hop: 0 },
  injury:    { bed: 0,    lp: 600,   a: 'mur',  av: 0.06, b: '',      bv: 0,    hop: 0 },
  review:    { bed: 0.7,  lp: 1200,  a: '',     av: 0,    b: '',      bv: 0,    hop: 0 },
  kickBuild: { bed: 1,    lp: 22000, a: 'roar', av: 0.03, b: '',      bv: 0,    hop: 0.2 },
  iceKick:   { bed: 1,    lp: 22000, a: 'wall', av: 0.1,  b: '',      bv: 0,    hop: 0.25, os: 'jeer', ov: 0.35 },
  kickHush:  { bed: 1,    lp: 3000,  a: '',     av: 0,    b: '',      bv: 0,    hop: 0 },
  victory:   { bed: 1.2,  lp: 22000, a: 'happy', av: 0.18, b: '',     bv: 0,    hop: 0.35 },
};
// reactions: event -> [the event's team is home, it is the road team], each [kind, level, whom the crowd backs: 'h' home / 'a' the visiting fans] or null.
// Kinds (crowdAiFire): cheer, sarc (the sarcastic cheer: crowdCheer's bad flag), pop, groan, ooh (a murmur), boo (at its own team, low; booL = the long boo), jeer (at the officials:
// through booGate). Only what the old crowd did not already do: sacks, kicks, stops, takeaways and touchdowns keep their own reactions (endPlay, sackCall, ...).
const CROWD_EV = {
  sack:    [['pop', 0.45, 'h'],   ['groan', 0.45, 'h']],   // home defense's sack / the home QB sacked
  sack2:   [null,                 ['boo', 0.35, 'h']],     // the home QB sacked twice running: boos at its own team (sk2)
  flag:    [['jeer', 0.6, 'h'],   ['cheer', 0.5, 'h']],    // the flag is ON the home team: boos at the officials / on the visitors: a cheer
  offset:  [['ooh', 0.3, 'h'],    ['ooh', 0.3, 'h']],      // offsetting: a murmur
  kick:    [['pop', 0.4, 'h'],    ['groan', 0.3, 'h']],    // a field goal / PAT made (the old cheer stays: this is on top)
  kickMiss:[['groan', 0.5, 'h'],  null],                   // (the visitors' miss already gets the sarcastic cheer)
  conv3l:  [null,                 ['groan', 0.5, 'h']],    // the visitors convert a third and long: the deflated groan
  conv:    [['pop', 0.45, 'h'],   ['groan', 0.35, 'h']],   // any other third / fourth down converted
  stop3:   [['cheer', 0.45, 'h'], null],                   // a third-down stop by the home defense
  swing:   [['pop', 0.8, 'h'],    null],                   // a takeaway / score that flips the momentum to the home team: one tier more
  fail:    [['boo', 0.3, 'h'],    null],                   // a home failure in a restless building
  sarc1:   [['sarc', 0.4, 'h'],   null],                   // the first home first down after long futility
  rev:     [['cheer', 0.75, 'h'], ['jeer', 0.6, 'h']],     // the review goes the home team's way / the visitors'
  half:    [['cheer', 0.5, 'h'],  ['booL', 0.4, 'h']],     // off at the half ahead / behind by two scores (the long boo)
  final:   [['cheer', 0.45, 'h'], ['jeer', 0.6, 'h']],     // a final that is not close: a polite cheer / boos (crowdFinal keeps the close ones)
};
const CROWD_Q = [{ at: 0, k: '', v: 0, f: '' }, { at: 0, k: '', v: 0, f: '' }, { at: 0, k: '', v: 0, f: '' }, { at: 0, k: '', v: 0, f: '' }, { at: 0, k: '', v: 0, f: '' }, { at: 0, k: '', v: 0, f: '' }];
const crowdAwayKey = () => (MATCH.home === 'you' ? MATCH.opp : MATCH.you);
const crowdHomeMar = () => (MATCH.home === 'you' ? game.blue - game.red : game.red - game.blue);
const crowdHost = () => !(typeof ONL !== 'undefined' && ONL.on && ONL.guest);
function crowdAiLive() {   // the crowd logic runs (a game on the field with its crowd)
  return !!game && !tut && !results && !hsHalfQuiet() && !showKeys && !crowdOff() && !crowdQuiet() && !LG_SAND && !(typeof CO !== 'undefined' && CO)
    && !(typeof pracLive === 'function' && pracLive()) && state !== 'sim';
}
const crowdRel = () => (crowdAiLive() ? 1 + CROWD_AI.release * CROWD_ST.playTension : 1);   // (crowdCheer / crowdGroan: the play lands harder on a tense snap)
const crowdSplitOn = () => CROWD_CTX.split && crowdAiLive();
function crowdNewGame() {   // (newGame) a new game (or a save resumed: loadFromSlot runs newGame first): the context is rebuilt on the next frame, the state starts over
  const S = CROWD_ST; CROWD_CTX.dirty = true;
  S.momentum = 0; S.restless = 0; S.carry = 0; S.tension = 0; S.playTension = 0; S.peak = 0; S.stunUntil = 0; S.lullUntil = 0; S.minMar = 0; S.drought = false; S.cameBack = false;
  S.st = ''; CROWD_SIT.dPlays = CROWD_SIT.dYd = CROWD_SIT.dFd = CROWD_SIT.sk = 0;
  for (let i = 0; i < CROWD_Q.length; i++) CROWD_Q[i].at = 0;
  for (let i = 0; i < CROWD_LAY_K.length; i++) { const L = CROWD_LAY[CROWD_LAY_K[i]]; if (!L.alt) continue; const f = sndPick(L.alt); if (f !== L.f) { if (L.h) L.h.drop(); L.h = null; L.f = f; } }   // (this game's take of each layer)
}
function crowdCtxBuild() {   // once a game: keyed by the home team and the other team, never flipped
  const C = CROWD_CTX, A = CROWD_AI.ctx; C.dirty = false; C.hk = homeKey(); C.ak = crowdAwayKey();
  C.real = !!(typeof season !== 'undefined' && season && !(typeof exhibition !== 'undefined' && exhibition) && !(typeof ONL !== 'undefined' && ONL.on) && NFL[C.hk] && NFL[C.ak]);
  C.stakes = A.stakes0; C.rival = false; C.mood0 = 0.5; C.split = false; C.road = A.road0;
  if (C.real) try {
    C.rival = NFL[C.hk].conf === NFL[C.ak].conf;
    const T = seasonTable(), h = T[C.hk], a = T[C.ak], wp = r => r ? (r.w + r.t / 2) / Math.max(1, r.w + r.l + r.t) : 0.5;
    if (MATCH.playoff && typeof po !== 'undefined' && po) { C.stakes = A.po0 + (1 - A.po0) * Math.min(1, (po.round || 0) / Math.max(1, PO_ROUNDS.length - 1)); C.split = po.round === PO_ROUNDS.length - 1; }
    else C.stakes = Math.min(1, A.stakes0 * 0.5 + A.late * Math.max(0, Math.min(1, (season.week - A.lateFrom) / (SEASON_WEEKS - A.lateFrom))) + A.rec * Math.max(0, (wp(h) + wp(a)) / 2 - 0.4) + (C.rival ? A.div : 0));
    const sk = Math.max(-5, Math.min(5, teamStreak(C.hk, Math.max(0, season.week - 1))));
    C.mood0 = Math.max(0, Math.min(1, 0.5 + A.moodWp * (wp(h) - 0.5) * 2 + A.moodSk * sk));
    C.road = A.road0 + (C.rival ? A.roadRival : 0) + (C.split ? A.roadBowl : 0);
  } catch (e) {}
  const E = CROWD_AI.energy; C.e0 = Math.max(0, Math.min(1, E.base + E.mood * C.mood0 + E.stakes * C.stakes));
  CROWD_ST.energy = C.e0;
}
function crowdTension(S) {   // 0-1 for the coming snap
  const W = CROWD_AI.ten, C = CROWD_CTX; let t = W.base;
  if (S.down === 3) t += W.d3 + (S.db === 's' ? W.short : S.db === 'l' ? W.long : 0);
  else if (S.down === 4) t += W.d4 + (S.db === 's' ? W.short : 0);
  if (S.zone === 'goal') t += W.goal + W.goalDown * S.down;
  else if (S.zone === 'red') t += W.red * (1 - S.toGo / 20);
  if (S.gw) t += W.gw;
  if (S.late) t *= W.late; if (S.two) t *= W.two; if (S.last) t *= W.last; if (S.ot) t *= W.ot;
  if (S.q >= 4 && Math.abs(S.mar) <= 8) t *= W.close;
  if (S.blow) t *= W.blow;
  return Math.max(0, Math.min(1, t * (W.stakes0 + W.stakes * C.stakes)));
}
function crowdSitFill() {   // the snap's situation (annSit's formulas, in the home team's terms; no tallies of the announcers')
  if (!game || los == null) return;
  const S = CROWD_SIT, W = ANN_SIT, q = game.quarter, secs = game.secs, mar = crowdHomeMar(), hOff = crowdOffFav() === MATCH.home;
  const dist = Math.max(0, Math.round((lineToGain - los) / YL)), toGo = Math.max(0, Math.round((FIELD - los) / YL)), goal = lineToGain >= FIELD - BALL_TIP;
  const late = q >= 4 && secs <= lateS(W.lateS), om = hOff ? mar : -mar, need = -om;   // (om: the offense's margin)
  CROWD_ST.minMar = Math.min(CROWD_ST.minMar, mar);
  S.down = down; S.dist = dist; S.db = dist <= W.short ? 's' : dist >= W.long ? 'l' : 'm'; S.toGo = toGo;
  S.zone = goal ? 'goal' : toGo <= 20 ? 'red' : toGo >= 90 ? 'deep' : toGo > 60 ? 'own' : 'mid';
  S.mar = mar; S.q = q; S.secs = secs; S.late = late; S.two = (q === 2 || q === 4) && secs <= lateS(W.lateS); S.last = (q === 2 || q >= 4) && secs <= lateS(W.lastS); S.ot = q >= 5;
  S.gw = (late || q >= 5) && need >= 0 && need <= 8 ? (need <= 6 ? 'win' : 'tie') : late && om > 0 && om <= 8 ? 'hold' : '';
  S.blow = Math.abs(mar) >= W.blow; S.shut = q >= 3 && (game.blue === 0 || game.red === 0); S.come = CROWD_ST.minMar <= -W.comeback && mar >= -8;
  S.hOff = hOff;
  CROWD_ST.tension = crowdTension(S);
}
function crowdQ(k, v, fav) {   // a reaction, CROWD_AI.lag ms late (people, not a trigger); a big one gets a second, smaller layer CROWD_AI.stagger ms later
  if (!crowdHost() || !k) return;
  const A = CROWD_AI, t = performance.now() + A.lag[0] + sndRnd() * (A.lag[1] - A.lag[0]);
  CROWD_ST.lastFire = k; CROWD_ST.lastFav = fav;
  crowdQPut(t, k, v, fav); if (v >= A.bigAt) crowdQPut(t + A.stagger * (0.7 + 0.6 * sndRnd()), 'pop', v * 0.6, fav);
}
function crowdQPut(at, k, v, f) { for (let i = 0; i < CROWD_Q.length; i++) { const e = CROWD_Q[i]; if (e.at) continue; e.at = at; e.k = k; e.v = v; e.f = f; return; } }
function crowdEv(name, teamHome, k = 1) {   // CROWD_EV[name] for the event's team (home or road), scaled by stakes, momentum and a comeback
  const row = CROWD_EV[name], r = row && row[teamHome ? 0 : 1]; if (!r) return;
  const S = CROWD_ST, C = CROWD_CTX, A = CROWD_AI, fav = r[2] === 'h' ? MATCH.home : (MATCH.home === 'you' ? 'opp' : 'you');
  const lv = r[1] * k * (A.evStakes0 + A.evStakes * C.stakes) * (1 + A.evMom * Math.max(0, S.momentum)) * (CROWD_SIT.come ? A.comeK : 1);
  crowdQ(r[0], Math.min(1, lv), fav);
}
function crowdAiFire(e) {
  const k = e.k, v = e.v, f = e.f; e.at = 0;
  if (k === 'cheer') crowdCheer(v, f, false, true);
  else if (k === 'sarc') crowdCheer(v, f, true, true);
  else if (k === 'pop') crowdPop(v, f);
  else if (k === 'groan') crowdGroan(v);
  else if (k === 'ooh') oohSfx(v);
  else if (k === 'gasp') crowdOhh(v);
  else if (k === 'ov') { const c = CROWD_F.ov, A = CROWD_AI, home = f === MATCH.home; playSfx(c + '#ov', home ? A.ovV : A.ovShortV, home ? crowdMs(c, 1, true) : A.ovShortMs, home ? A.ovFade : 900, CROWD_IMPACT.fadeIn, crowdStart(c)); }   // (the ovation: the whole applause, long fade; a visitor's = a short polite one)
  else if (k === 'boo' || k === 'booL') { const now = performance.now(); if (now - CROWD_ST.booAt < CROWD_AI.booGap) return; CROWD_ST.booAt = now; if (k === 'booL') playSfx(CROWD_F.booLong + '#ai', Math.min(1, v), crowdMs(CROWD_F.booLong, v, true), CROWD_REACT.hugeFade, CROWD_IMPACT.fadeIn, 0); else crowdBooOne(v, '#ai'); }
  else if (k === 'jeer') { if (booGate(Math.min(1, (v + CROWD_AI.jeerAdd) * (CROWD_CTX.rival ? CROWD_AI.rivalBoo : 1)), false)) crowdBooOne(v); }
}
// (endPlay, right after annPlayEnd) the play's result: momentum, restless, carry, the drive, and the reactions the old crowd did not have
function crowdPlayEnd(text, next, kind, ko, pen) {
  if (!crowdAiLive()) return;
  const S = CROWD_SIT, ST = CROWD_ST, A = CROWD_AI, M = A.mom, T = String(text || ''), hOff = ST.hOffSnap, was = S.mar, hm = crowdHomeMar(), pts = hm - was;
  if (pen) { if (!pen.fouled) crowdEv('offset', true); else { const onH = (pen.fouled === 'off') !== hOff; crowdEv('flag', onH, onH ? 1 + 0.5 * ST.peak : 1); } return; }   // (a flag that wipes out a home big play: bigger boos)   // (fouled 'off' = the foul is on the defense)
  if (ko || patMode !== null) {   // (a kickoff / punt return, a PAT: just its kick and the points)
    if (patMode !== null && kind === 'fgmiss') crowdEv('kickMiss', hOff, 0.6);
    if (ko) crowdKickEnd(T, next, kind === 'td');
    if (pts) { ST.momentum = Math.max(-1, Math.min(1, ST.momentum + (pts > 0 ? M.score : -M.score) * 0.3)); ST.lastScore = pts > 0 ? 'h' : 'a'; }
    return;
  }
  const gain = Number.isFinite(next) ? (next - los) / YL : 0, sack = /SACKED/.test(T), take = kind === 'turnover' || /PICK SIX/i.test(T), downs = /DOWNS/i.test(T);
  const td = kind === 'td' || /TOUCHDOWN/.test(T), first = !kind && Number.isFinite(next) && next + BALL_TIP >= lineToGain, big = !kind && gain >= A.bigGain;
  const m0 = ST.momentum, sg = hOff ? 1 : -1;   // (sg: + = the offense is the home team)
  let m = m0 * (1 - M.decay);
  if (pts) m += pts > 0 ? M.score : -M.score;
  if (take) m -= sg * M.take;
  if (sack) m -= sg * M.sack;
  if (kind === 'punt' || downs) { m -= sg * M.stop; if (S.dPlays <= 2 && !S.dFd) m -= sg * M.out3; }
  if (big) m += sg * M.big;
  ST.momentum = m = Math.max(-1, Math.min(1, m));
  if ((take || pts) && m > 0 && m0 <= 0 && (take ? !hOff : pts > 0)) crowdEv('swing', true);   // (the swing to the home team: one tier more)
  // the home team's failures in a row: restless; a home first down or score clears it (the first one after long futility gets a sarcastic cheer)
  if (hOff) {
    const fail = sack ? A.rest.sack : take || downs || kind === 'fgmiss' || (kind === 'punt' && (S.dPlays <= 2 || hm < 0)) ? A.rest.fail : 0;
    if (fail) { ST.restless = Math.min(1, ST.restless + fail); if (ST.restless >= A.restAt) ST.drought = true; ST.lullUntil = Math.max(ST.lullUntil, performance.now() + A.failLullMs); }   // (a home failure: the building dips to a lull)
    if (first || td || pts > 0) { if (ST.drought && first && !td) crowdEv('sarc1', true); ST.restless = 0; ST.drought = false; }
    S.sk = sack ? S.sk + 1 : 0;
  }
  // near misses for the home team: a dropped pick by its defense, a deep home ball off the fingertips / dropped, a home kick off the post; then a murmur
  const doink = /UPRIGHT|CROSSBAR/.test(T), nearM = !hOff && /Dropped the pick/.test(T) ? 'gasp' : hOff && !kind && ST.peak >= CROWD_IMPACT.hype && /^(Dropped!|Got a fingertip|Tipped)/.test(T) ? 'ooh' : hOff && doink ? (kind === 'fg' ? 'pop' : 'gasp') : '';
  if (nearM) { crowdQ(nearM, nearM === 'pop' ? 0.6 : 0.7, MATCH.home); ST.murUntil = performance.now() + CROWD_AI.murMs; }
  if (pts) ST.lastScore = pts > 0 ? 'h' : 'a';
  // reactions the old crowd did not have
  if (sack) { if (hOff && S.sk >= 2) crowdEv('sack2', false); else crowdEv('sack', !hOff); }
  else if (hOff && ST.restless > A.restAt && (take || downs || kind === 'punt')) crowdEv('fail', true);
  if (kind === 'fg') crowdEv('kick', hOff, Math.min(1, (0.6 + 0.4 * ST.playTension) * (0.6 + 0.4 * Math.min(1, ((FIELD - los) / YL + 17) / 50))));   // (x the distance)
  if (kind === 'fgmiss' && hOff) crowdEv('kickMiss', true);
  if (!hOff && first && S.down === 3 && S.db === 'l') crowdEv('conv3l', false);
  else if (first && S.down >= 3 && !td) crowdEv('conv', hOff);   // (a third / fourth down converted)
  if (S.down === 3 && !first && !td && !take && !sack && !kind) crowdEv('stop3', !hOff);   // (a third-down stop: the home defense's roar)
  { const P = CROWD_PL, L = A.live, home = MATCH.home;
    if (!kind && !sack && P.air >= L.airMin && gain === 0 && !first && !nearM) { if (hOff) crowdQ('ooh', 0.3 + 0.2 * Math.min(1, P.air / L.airFull), home); else crowdQ('cheer', 0.35, home); }   // (an incompletion after a real throw)
    else if (P.press >= 0.6 && P.esc && hOff && gain >= 10) crowdQ('cheer', 0.35, home);   // (the home QB got out of it and made something)
    if (!td && !take && !kind && ST.peak >= L.breakPeak && gain >= 15) crowdQ(hOff ? 'ooh' : 'cheer', 0.35, home);   // (a breakaway caught from behind: the sigh / the relief)
    if (P.fum && !take && !td) crowdQ(hOff ? 'cheer' : 'groan', 0.3, home);   // (the offense fell on its own fumble)
    if (hOff && !td && !kind && Number.isFinite(next) && FIELD - next > 0 && FIELD - next < L.oneYd * YL) { crowdQ('ooh', 0.5, home); ST.murUntil = performance.now() + CROWD_AI.murMs; }   // (stopped at the 1)
  }
  // carry (the last home roar still going at the next snap) and the visitors' big play (stunned)
  const now = performance.now(), hGood = hOff ? td || big || (first && S.down >= 3) : take || downs || (sack && S.down >= 3), size = td || take ? 1 : big ? Math.min(1, gain / 40) : 0.5;
  if (hGood) ST.carry = Math.max(ST.carry, A.carryS * size);
  if (hOff ? take : td || big) ST.stunUntil = now + A.stunMs * (hOff || td ? 1 : 0.6);
  if (S.come && !ST.cameBack) { ST.cameBack = true; ST.energy = Math.min(1, ST.energy + A.energy.come); }
  // the drive so far (whose ball at the snap; over on a score, a turnover, a punt, a kick)
  if (S.dSide !== hOff) { S.dSide = hOff; S.dPlays = S.dYd = S.dFd = 0; }
  S.dPlays++; S.dYd += gain; if (first) S.dFd++;
  if (td || take || downs || kind === 'punt' || kind === 'fg' || kind === 'fgmiss') S.dPlays = S.dYd = S.dFd = 0;
  crowdSitFill();
}
function crowdOvation(fav) { if (crowdAiLive()) crowdQ('ov', fav === MATCH.home ? 1 : 0.5, fav); }   // (recLive / xfShowOn / annFarewell) a record, a STAR FACTOR, a farewell: fav = whose man, in MATCH's terms
function crowdTimeout() { if (crowdAiLive()) CROWD_ST.lullUntil = performance.now() + CROWD_AI.lullMs; }   // (callTimeout) dead time: the lull
function crowdPeriod() {   // (nextPeriod, the quarter already moved on) a break: the lull; at the half the home team walks off to a cheer or boos
  if (!crowdAiLive()) return;
  CROWD_ST.lullUntil = performance.now() + CROWD_AI.lullMs * 1.5;
  if (game.quarter === 3) { const hm = crowdHomeMar(); if (hm > 0) crowdEv('half', true); else if (hm <= -9) crowdEv('half', false); }
}
function crowdRev(r) {   // (refRevTick, at the stamp) the ruling: the home team's way = a roar, against = boos at the officials (sides at the snap)
  if (!crowdAiLive() || !r) return;
  const offWay = r.kind === 'td' ? r.res !== 'REVERSED' : r.res === 'REVERSED' ? r.x > r.rx : null;
  if (offWay === null) return crowdEv('offset', true);
  crowdEv('rev', offWay === CROWD_ST.hOffSnap);
}
function crowdAiFinal(d) {   // (crowdFinal, a final that is not close) d = blue - red: a win = a polite cheer, a loss by 17+ = boos, else quiet
  if (!crowdAiLive() || !crowdHost()) return;
  const hm = MATCH.home === 'you' ? d : -d, f = MATCH.home;
  if (hm > 0) crowdCheer(CROWD_EV.final[0][1], f, false, true);
  else if (hm <= -CROWD_AI.blow && booGate(Math.min(1, CROWD_EV.final[1][1] + CROWD_AI.jeerAdd), false)) playSfx(CROWD_F.booLong, CROWD_EV.final[1][1], crowdMs(CROWD_F.booLong, 1, true), CROWD_REACT.hugeFade, CROWD_IMPACT.fadeIn, 0);   // (the final's boos: the long one)
}
const crowdLayCnt = c => { if (c.src && SFX_TOUCH.re.test(c.src) && !c.a.paused) CROWD_ST.nr++; };   // (phones: reaction layers playing now)
// --- in-play crowd (v0.79): one reaction per kind per play (a broken tackle each, up to live.missMax), the human lag of crowdQ; bed / lp = this frame's shaping
const CROWD_PL = { brk: 0, press: 0, esc: false, air: 0, fum: false, kick: 0, punt: false, kickHome: false, miss: 0, missRef: null, bed: 1, lp: 22000 };
function crowdPlReset() { const P = CROWD_PL; P.brk = 0; P.press = 0; P.esc = false; P.air = 0; P.fum = false; P.kick = 0; P.punt = false; P.kickHome = false; P.miss = 0; P.missRef = typeof celebFlags !== 'undefined' ? celebFlags.miss : null; P.bed = 1; P.lp = 22000; }
function crowdLiveTick(S, dt) {
  const P = CROWD_PL, L = CROWD_AI.live, host = crowdHost(), home = MATCH.home, offHome = crowdOffFav() === home, carHome = (liveFav === 'you') === (home === 'you');
  let bed = 1, lp = 22000;
  // the pass rush closing: the home QB's crowd gets anxious
  if ((state === 'drop' || state === 'pocket') && qb) {
    let dm = 99; const ps = allPlayers();
    for (let i = 0; i < ps.length; i++) { const d = ps[i]; if (d.team !== 'def' || d.engaged) continue; const dd = Math.hypot(d.x - qb.x, d.y - qb.y) / YD; if (dd < dm) dm = dd; }
    const p = Math.max(0, Math.min(1, (L.pressYd - dm) / (L.pressYd - L.pressNear))); if (p > P.press) P.press = p;
    if (offHome) lp = 22000 - (22000 - L.pressLp) * p;   // (the home QB's crowd gets anxious: muffled, never louder)
  } else if (P.press >= 0.6 && !P.esc && (state === 'flight' || state === 'run' && runner === qb)) { P.esc = true; if (host && !offHome) crowdQ('ooh', L.escOoh * P.press, home); }   // (he got away / got it off: the home defense deflates)
  // the ball in the air: a held breath, deeper the longer the throw
  if (state === 'flight' && ball && !kickoffPlay) {
    if (!P.air) P.air = Math.max(0.01, (ball.tx - los) / YL);
    const k = Math.max(0, Math.min(1, (P.air - L.airMin) / (L.airFull - L.airMin)));
    if (k > 0) { bed = 1 - L.airDip * k; lp = 22000 - (22000 - L.airLp) * k; }
  }
  // kicks: the home team's punt gets a low sigh at the snap
  if (state === 'kickoff' && typeof kickoff !== 'undefined' && kickoff) {
    if (!P.kick) { P.kick = 1; P.punt = !!kickoff.punt; P.kickHome = P.punt ? S.hOff : CROWD_ST.lastScore === 'h'; }
    const kPre = LIVE_PRE_KO.test(kickoff.phase || '');
    if (!kPre && P.kick === 1) { P.kick = 2; if (P.punt && P.kickHome && host && CROWD_ST.scene !== 'restless') crowdQ('ooh', L.puntSigh, home); }
  }
  // the visitors breaking one: a nervous murmur (the home breakaway is the old live swell, which tracks open field and the goal line)
  if ((state === 'run' || state === 'kickoff') && runner && runner.hasBall && playHype > 0.4 && !carHome) lp = Math.min(lp, L.nervLp);
  // a home breakaway (crowdMoments): the bed itself rises and holds to the whistle; an apex pop ducks it, then it swells back above
  P.brk = playAnt.brk && carHome ? Math.min(1, P.brk + CROWD_MO.liftRate * dt) : 0;
  if (P.brk) bed = Math.max(bed, 1 + CROWD_MO.lift * P.brk);
  { const A = CROWD_APEX, ag = performance.now() - CROWD_APX.at; if (ag < A.duckMs) bed *= A.duck; else if (ag < A.duckMs + A.swellMs) bed *= 1 + A.swell * (1 - (ag - A.duckMs) / A.swellMs); }
  // a broken tackle by a home runner: a quick ooh each
  if (typeof celebFlags !== 'undefined' && celebFlags.miss && celebFlags.miss !== P.missRef) { P.missRef = celebFlags.miss; if (host && carHome && P.miss < L.missMax) { P.miss++; crowdQ('ooh', 0.3 + 0.1 * P.miss, home); } }
  // a fumble on the ground: a gasp, then a hold until someone has it
  if (state === 'fumble') { if (!P.fum) { P.fum = true; if (host) crowdQ('gasp', 0.5, home); } bed = Math.min(bed, L.fumDip); lp = Math.min(lp, L.fumLp); }
  P.bed = bed; P.lp = lp;
}
// (releaseKick / doinkFly, the ball off the foot) a home field goal / PAT: the swell (crowd_ohh) peaks as the ball reaches the posts, tPosts s from now
const KICK_SWELL = { v: 0.5 };
function crowdKickSwell(tPosts) {
  if (!crowdAiLive() || !crowdHost() || !CROWD_SIT.hOff) return;
  const c = CROWD_CLIP[CROWD_F.ohh], d = tPosts - c.apex;
  if (d > 0) sndLater(() => { if (!crowdQuiet()) playSfx(CROWD_F.ohh + '#kick', KICK_SWELL.v, c.len * 1000, 1200, 0, 0); }, d * 1000);
  else playSfx(CROWD_F.ohh + '#kick', KICK_SWELL.v, (c.len + d) * 1000, 1200, 0, -d);
}
// (crowdPlayEnd) a kick's result: applause for a home punt pinned inside the 10, a groan for its touchback; a big home return carries into the next snap
function crowdKickEnd(T, next, td) {
  const P = CROWD_PL, ST = CROWD_ST, home = MATCH.home, n = Number.isFinite(next) ? next / YL : 50, tb = /TOUCHBACK/i.test(T);
  if (P.punt && !td) { if (P.kickHome && !tb && (n < 10 || n > 90)) crowdQ('cheer', 0.35, home); else if (P.kickHome && tb) crowdQ('groan', 0.25, home); }
  if (P.kick && ST.peak >= CROWD_AI.bigAt && !P.kickHome) ST.carry = Math.max(ST.carry, CROWD_AI.carryS * ST.peak);
}
// (crowdScenePick) the kickoff build-up and the pop at the foot only for the opening / second-half kickoff, the home team kicking off after its own score,
// an onside try; every other kickoff and every punt = the normal bed
function crowdKoBig() {
  const ST = CROWD_ST, k = kickoff;
  if (k.punt) return false;
  if (ST.koG !== game) { ST.koG = game; ST.koQ = 0; }
  if (k !== ST.koK) { ST.koK = k; ST.koBig = (game.quarter === 1 || game.quarter === 3) && ST.koQ !== game.quarter || ST.lastScore === 'h'; ST.koQ = game.quarter; }
  return ST.koBig || !!k.onside;
}
function crowdScenePick(S, ST, C, now) {   // the scene for this frame, by priority (S = the snap's situation)
  const A = CROWD_AI, pre = state === 'pre' || state === 'done';
  if (typeof injuryShowing === 'function' && injuryShowing()) return 'injury';
  if (typeof REV !== 'undefined' && REV) return 'review';
  if (now < ST.stunUntil) return 'stunned';
  if (now < ST.lullUntil) return 'lull';
  if (now < ST.murUntil) return 'review';   // (the murmur after a near miss: the review's bed)
  if (state === 'kickoff' && typeof kickoff !== 'undefined' && kickoff && LIVE_PRE_KO.test(kickoff.phase || '') && crowdKoBig()) return 'kickBuild';
  if (state === 'kick' && typeof kick !== 'undefined' && kick && !(kick.phase === 'snap' || kick.phase === 'flight')) return S.hOff ? 'kickHush' : 'iceKick';
  if (!pre) return 'normal';   // (a live play: the old live swell has it)
  if (S.hOff && S.q >= 4 && S.mar > 0 && S.secs <= lateS(A.victoryS)) return 'victory';
  if (ST.carry > 0) return 'carry';
  if (S.q >= 4 && Math.abs(S.mar) >= A.garbage && S.secs <= QUARTER_SECS * 0.5) return 'lull';   // (a blowout's garbage time)
  if (!C.split && S.q >= 4 && S.mar <= -A.blow && (!MATCH.playoff || S.secs <= lateS(A.exodusPoS))) return 'exodus';
  if (S.q >= 3 && S.mar >= A.blow) return 'party';
  if (ST.restless > A.restAt) return 'restless';
  if (!S.hOff && ST.tension > A.wallAt) return 'defWall';
  if (S.hOff && !C.split && ST.tension > A.hushAt) return 'offHush';
  if (S.hOff && (S.dPlays >= A.buzzPlays || S.zone === 'red' || S.zone === 'goal')) return 'buzz';
  return 'normal';
}
// (updateCrowd, every frame) the snap latch, the scene, the bed's level / low-pass and the layers; returns the hum's new target. No garbage.
function crowdAiTick(dt, target, on, base) {
  const ST = CROWD_ST, S = CROWD_SIT, C = CROWD_CTX, A = CROWD_AI, now = performance.now(), live = on && crowdAiLive();
  let sc = 'normal', lpT = 22000, bedK = 1, crit = false;
  if (live) {
    if (C.dirty || C.hk !== homeKey() || C.ak !== crowdAwayKey()) crowdCtxBuild();
    if (state !== ST.st) {   // the snap latch: a new snap's situation on entering 'pre', its tension latched as it leaves
      const prev = ST.st; ST.st = state;
      if (state === 'pre' || prev === 'done') crowdPlReset();
      if (state === 'pre') { crowdSitFill(); ST.peak = 0; }
      else if (prev === 'pre') { ST.playTension = ST.tension; ST.hOffSnap = S.hOff; }
    }
    if (!paused) {
      const h = state !== 'pre' ? playHype : 0; if (h > ST.peak) ST.peak = h;
      if (ST.carry > 0) ST.carry = Math.max(0, ST.carry - dt);
      // energy: toward its start, momentum, a close late game, a comeback; down with the clock in an exodus (x the weather, as the pulse is)
      const E = A.energy, ex = ST.scene === 'exodus' ? E.exodus * (1 - Math.min(1, S.secs / QUARTER_SECS)) : 0;
      const et = Math.max(0, Math.min(1, (C.e0 + E.mom * ST.momentum + (S.late && Math.abs(S.mar) <= 8 ? E.late : 0) + (S.come ? E.come : 0) - ex) * (typeof wxPulseK === 'function' ? wxPulseK() : 1)));
      ST.energy += (et - ST.energy) * Math.min(1, E.ease * dt);
    }
    sc = crowdScenePick(S, ST, C, now);
    crit = S.down >= 3 || S.zone === 'goal' || S.last || (S.late && Math.abs(S.mar) <= 8);
  }
  if (sc !== ST.scene) { if (sc === 'stunned' && crowdHost() && !crowdQuiet()) playSfx(CROWD_F.stunned, A.stunV, crowdMs(CROWD_F.stunned, 1, true), 1500, 0, 0); ST.scene = sc; }   // (the house goes silent: crowd_stunned once)
  const D = CROWD_SCENE[sc], ten = ST.tension, pre = state === 'pre';
  for (let i = 0; i < CROWD_LAY_K.length; i++) CROWD_LAY[CROWD_LAY_K[i]].t = 0;
  let av = D.av, bv = D.bv; lpT = D.lp; bedK = D.bed;
  if (live) {
    if (sc === 'normal') bedK = A.eBed0 + A.eBed * ST.energy;
    else if (sc === 'defWall' || sc === 'iceKick') { bedK = 1 + A.wallUp * ten * (C.split ? 0.5 : 1); av *= (0.5 + ten) * (C.split ? 0.5 : 1); if (sc === 'defWall' && !crit) bv = 0; }
    else if (sc === 'offHush' || sc === 'kickHush') { const t = sc === 'kickHush' ? (typeof bigKick === 'function' && bigKick() ? A.kickBig : A.kickTen) : ten; bedK = 1 - A.hushDip * t; lpT = Math.max(600, D.lp - 3500 * t); }
    else if (sc === 'carry') target = Math.max(target, base + (CROWD_SFX.peak - base) * A.carryLvl * Math.min(1, ST.carry / A.carryS));
    else if (sc === 'exodus') { bedK = D.bed * (0.6 + 0.4 * ST.energy); av *= C.road / A.ctx.road0 * 2; }
    else if (sc === 'stunned') { target = CROWD_SFX.quiet; av *= C.road / A.ctx.road0; }
    else if (sc === 'injury') target = A.injuryLvl;
    else if (sc === 'victory') target = Math.max(target, A.victoryLvl);
    else if (sc === 'kickBuild') bedK = 1 + (D.bed - 1) * (0.5 + 0.5 * C.stakes);
    if (!pre && sc === 'normal') { crowdLiveTick(S, dt); bedK *= CROWD_PL.bed; lpT = Math.min(lpT, CROWD_PL.lp); }
    if (!pre && (sc === 'defWall' || sc === 'offHush' || sc === 'party' || sc === 'restless' || sc === 'buzz')) av = bv = 0;
    if (sc !== 'stunned' && sc !== 'injury' && sc !== 'carry' && sc !== 'victory') target *= bedK;
    // one-shots of the scenes (the host only: they reach the guest as events)
    if (crowdHost() && !paused) {
      if (D.os && pre && now >= ST.osAt) { const g0 = ST.osAt; ST.osAt = now + (A.osGap[0] + sndRnd() * (A.osGap[1] - A.osGap[0])) * 1000; if (g0) crowdOsFire(D.os, D.ov * (0.6 + 0.4 * ten)); }   // (the first chance only arms the gap)
      if (sc === 'party' && pre && now - ST.waveAt > A.waveS * 1000 && !liteOn()) { ST.waveAt = now; crowdFx.wave = animNow(); }
    }
    if (D.hop && !liteOn() && (pre || sc === 'kickBuild')) { const an = animNow(); crowdFx.level = Math.max(an < crowdFx.until ? crowdFx.level : 0, D.hop); crowdFx.until = Math.max(crowdFx.until, an + 300); }
    // the reactions waiting on their lag
    for (let i = 0; i < CROWD_Q.length; i++) { const e = CROWD_Q[i]; if (e.at && now >= e.at) { try { crowdAiFire(e); } catch (er) { e.at = 0; } } }
  } else for (let i = 0; i < CROWD_Q.length; i++) CROWD_Q[i].at = 0;
  // the layers: phones count them with the reaction layers against SFX_TOUCH.layers, and the scene's yield first
  let allow = 2;
  if (TOUCH) { if (now - ST.nrAt > 250) { ST.nrAt = now; ST.nr = 0; sfxLive.forEach(crowdLayCnt); } allow = Math.max(0, SFX_TOUCH.layers - ST.nr); }
  if (live) { if (D.a && av > 0 && allow > 0) CROWD_LAY[D.a].t = av; if (D.b && bv > 0 && allow > 1) CROWD_LAY[D.b].t = bv; }
  let any = false;
  const tau = live && !pre && state !== 'done' ? A.cut : A.fade / 3, kk = 1 - Math.exp(-dt / tau), g = volOf('crowd') * duck;
  for (let i = 0; i < CROWD_LAY_K.length; i++) {
    const L = CROWD_LAY[CROWD_LAY_K[i]];
    L.v += (L.t - L.v) * kk; if (L.t === 0 && L.v < 0.002) L.v = 0;
    if (L.v > 0) {
      any = true;
      if (!L.h) { const len = CROWD_CLIP[L.f].len; if (len < A.minLoopS) console.warn('crowd loop under ' + A.minLoopS + ' s: ' + L.f); L.h = bedLoop(L.f, { from: 0, to: len, xfade: L.xf, vol: 0, lp: L.lp || undefined }); if (L.r !== 1) L.h.rate = L.r; }
      if (L.h.paused) { const len = CROWD_CLIP[L.f].len - L.xf; L.h.play(L.bar ? L.bar * Math.floor(sndRnd() * Math.floor(len / L.bar)) : sndRnd() * len); }
      sfxGain(L.h, L.v * L.k * g * crowdTrim(L.f) * crowdEnv(L.f, L.h.currentTime));
    } else if (L.h && !L.h.paused) L.h.pause();
  }
  ST.layOn = any;
  // the tail: a level never drops at once; it settles over tailS (longer for a bigger peak / stakes), never faster than fallMin; the hushes are exempt
  if (live && !(sc === 'injury' || sc === 'stunned' || sc === 'kickHush' || sc === 'lull')) {
    if (target >= ST.tailV) ST.tailV = target;
    else {
      const T = A.tailS[0] + (A.tailS[1] - A.tailS[0]) * Math.min(1, 0.5 * C.stakes + 0.5 * ST.peak), maxD = (CROWD_SFX.peak - CROWD_SFX.base) / A.fallMin * dt;
      ST.tailV -= Math.min(maxD, (ST.tailV - target) * (1 - Math.exp(-dt * 3 / T))); target = ST.tailV;
    }
  } else ST.tailV = target;
  // the bed's low-pass (eased toward the scene's; set on the beds only when it moved)
  const want = live ? lpT : 22000; ST.lp += (want - ST.lp) * Math.min(1, dt * 3 / A.fade);
  if (crowdAmb) for (let i = 0; i < 2; i++) { const b = crowdAmb[i]; if (!b) continue; const c = b._clp || 22000; if (Math.abs(c - ST.lp) > c * 0.03) { b._clp = ST.lp; b.lp(ST.lp >= 21000 ? null : ST.lp, A.fade / 3); } }
  return target;
}
const crowdAiLine = () => { const S = CROWD_ST; return `CROWD ${S.scene} e${S.energy.toFixed(2)} m${S.momentum >= 0 ? '+' : ''}${S.momentum.toFixed(2)} t${S.tension.toFixed(2)} pt${S.playTension.toFixed(2)} st${CROWD_CTX.stakes.toFixed(2)}${CROWD_CTX.split ? ' split' : ''}${SND_SHORT.n ? `  SHORT ${SND_SHORT.n}: ${SND_SHORT.log.join(' | ')}` : ''}`; };
let los, down, lineToGain, nextLos, nextDown, nextLtg;
let camX = 33 * YD, camY = MID, zoom = 0.3;
const keys = {}, lastTap = {};

