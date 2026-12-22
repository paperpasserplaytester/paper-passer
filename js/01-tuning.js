const canvas = document.getElementById('game');
// Ctrl / Cmd + 1-9 belongs to the browser (tab switch): registered first, this capture listener stops the event before any game key handler can see or preventDefault it
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && /^(Digit|Numpad)[1-9]$/.test(e.code)) e.stopImmediatePropagation(); }, true);
// FRAME TIMES spike tags (14's perfSpike): perfNote('tag') marks this frame as having done something heavy; a no-op unless SETTINGS.perfHud. Here so every file can call it
const PERF_TAGS = [];
let perfUT = 0;   // (the u.* clock handed to code inside a marked block (the online host tick), so its parts split that block instead of overlapping it)
function perfU(n) { if (perfUT) perfUT = perfMark(n, perfUT); }
// safety nets that may hide a root cause: how often each one fired since the page loaded (the SAFETY line of the FRAME TIMES copy). Counting only.
// audit = inputAuditFix let go of a hold nobody held, stuck = the cold open restarted a stalled play, stall = a man still jogging to his spot after FM_STALL_S (counted only: the bench asserts 0),
// snap = afSnapOff eased out a jump of a player's spot, slip = steps a carrier slipped past his own teammate (carrierSlip)
const SAFETY_N = { audit: 0, stuck: 0, stall: 0, snap: 0, slip: 0, mesh: 0 };
function perfNote(tag) { if (typeof SETTINGS === 'undefined' || !SETTINGS.perfHud) return; if (PERF_TAGS.length < 12 && !PERF_TAGS.includes(tag)) PERF_TAGS.push(tag); }
// --- canvas memory
// Every long-lived canvas is made by cvMake(group) and let go by freeCanvas, so canvasGroups / canvasMB count every backing store (FRAME TIMES' CANVAS line).
// iOS Safari hands back BLANK canvases once a page's canvas memory passes its budget (black field, no scoreboard): on touch the big bakes size themselves to
// CANVAS_MEM.touchMB (cvRoomMB). touchMB = the whole page's canvas budget on a phone; textMB / facesMB = byte caps of TEXT_CACHE / AV_CACHE (touch / desktop).
const CANVAS_MEM = { touchMB: 150, textMB: 8, textMBTouch: 6, facesMB: 24, facesMBTouch: 8, groups: ['screen', 'field', 'stands', 'sideline', 'text', 'faces', 'crumple', 'menu', 'other'] };
const CV_REFS = [];   // (a WeakRef per canvas cvMake made: a canvas dropped without freeCanvas still goes away, counted only while alive)
const CV_LOST = new Set();   // (groups whose canvases Safari dropped (contextlost / contextrestored): rebuilt at the next dead ball, cvLostTick in 14)
const cvLostOn = e => { const c = e.target; CV_LOST.add(c === canvas ? 'screen' : c._grp || 'other'); };
function cvMake(grp, w, h) {
  const c = document.createElement('canvas'); c._grp = grp;
  if (w != null) c.width = w; if (h != null) c.height = h;
  c.addEventListener('contextlost', cvLostOn); c.addEventListener('contextrestored', cvLostOn);
  if (typeof WeakRef === 'function') { CV_REFS.push(new WeakRef(c)); if (CV_REFS.length > 4096) canvasGroups(); }
  return c;
}
const freeCanvas = c => { if (c && c.width) { c.width = 0; c.height = 0; } };
// every kept Audio element is made by auNew, so the TREND line can count the ones still alive
const AU_REFS = [];
function auNew(src) { const a = new Audio(src); if (typeof WeakRef === 'function') { AU_REFS.push(new WeakRef(a)); if (AU_REFS.length > 1024) auLive(); } return a; }
function auLive() { let n = 0; for (let i = 0; i < AU_REFS.length; i++) if (AU_REFS[i].deref()) AU_REFS[n++] = AU_REFS[i]; return AU_REFS.length = n; }
// bytes alive by group (+ total), each canvas once; the screen canvas counted as 'screen'. Prunes the refs of canvases already collected
function canvasGroups() {
  const g = { total: 0 }; let n = 0;
  for (const k of CANVAS_MEM.groups) g[k] = 0;
  g.screen = canvas.width * canvas.height * 4;
  for (let i = 0; i < CV_REFS.length; i++) { const c = CV_REFS[i].deref(); if (!c) continue; CV_REFS[n++] = CV_REFS[i]; const b = c.width * c.height * 4; if (b) g[c._grp in g ? c._grp : 'other'] += b; }
  CV_REFS.length = n;
  for (const k of CANVAS_MEM.groups) g.total += g[k];
  return g;
}
const cvMB = b => b / 1048576;
const cvTouch = () => { try { return !!TUI.on; } catch (e) { return false; } };   // (the touch layout; safe at load time, before TUI is declared)
const cvRoomMB = () => CANVAS_MEM.touchMB - cvMB(canvasGroups().total);   // (what a touch bake may still take)
canvas.addEventListener('contextlost', cvLostOn); canvas.addEventListener('contextrestored', cvLostOn);
// timers on the work outside the frame's timed parts (saves, sync, clicks, league tapes). perfTime(tag, f) runs f; with FRAME TIMES on, a run over PERF_SLOW.tag ms
// tags the spike 'tag ms'. perfWrapAll() (14's frame, the first frame FRAME TIMES is on: nothing is wrapped before) swaps the PERF_WRAP functions for timed ones.
// A pointer event is timed as a whole (perfEvOn / perfEvOff in 14): over PERF_SLOW.ev ms it is tagged with the wrapped calls it made.
const PERF_SLOW = { tag: 16, ev: 30, sub: 2 };   // ms: a timed call worth a tag / a pointer event worth a tag / a call inside an event worth naming
const PERF_EV = { on: 0, t0: 0, type: '', sub: [] };
// heavy after-the-whistle work (the highlight copies, the halftime reel's cut) waits for a dead ball and runs a few ms a frame (choreTick from 14's frame,
// after the paint and on every early return). chore(name, fn, { key }) queues; fn(until) returns true = more to do (it is called again next frame). choreFlush(why) runs
// everything left at once: called wherever the results are read or the play's objects reused (reset, startKickoff, saves, reels, results, hidden tab).
// Run at once, never queued (jobs already queued keep their budget): CHORE.on false, the cold open, the tutorial, sims, the league-tape sandbox (a replay / reel no longer runs them at once: choreHold queues them until it ends). warnMs = the FRAME TIMES tripwire ('LIVE name ms').
const CHORE = { on: true, budgetMs: 4, budgetTouch: 3, warnMs: 4, noteMs: 1 };
const CHORE_Q = [];
const LIVE_PRE_KO = /^(ready|enter|power|aim|wait|gone)$/;   // (kickoff phases before the ball is in the air)
const LIVE_PLAY = /^(drop|pocket|run|flight|loose|fumble|picked|kick|punt|kickoff)$/;   // (a play is live: no chore runs, the sound decoder waits)
function liveNow() {   // (not while a show, the results or a page crumple is up, nor a kickoff that is still being set up / aimed)
  if (typeof state === 'undefined' || !LIVE_PLAY.test(state) || (typeof game !== 'undefined' && game && game.over)) return false;
  if ((typeof results !== 'undefined' && results) || (typeof HT !== 'undefined' && HT) || (typeof crumple !== 'undefined' && crumple)) return false;
  if (state === 'kickoff' && typeof kickoff !== 'undefined' && kickoff && LIVE_PRE_KO.test(kickoff.phase || '')) return false;
  return true;
}
function choreNow() {
  return !CHORE.on || (typeof CO !== 'undefined' && !!CO) || (typeof tut !== 'undefined' && !!tut) || (typeof game !== 'undefined' && !!game && !!game.simAll)
    || (typeof state !== 'undefined' && state === 'sim') || (typeof LG_SAND !== 'undefined' && LG_SAND);
}
// a replay / a reel that owns the screen: chores wait (queued, choreTick idle) and run in their slices after it.
// The end-of-game reel looping behind the results (hl.bg) holds nothing: the results' saves keep their slices.
function choreHold() { return (typeof rec !== 'undefined' && !!rec && !!rec.replaying) || (typeof hl !== 'undefined' && !!hl && !hl.bg); }
function choreRun(j, until) {
  const t = performance.now(); let more = false;
  try { more = !!perfOutRun('chore ' + j.name, j.fn, null, [until]); } catch (e) { console.warn('chore ' + j.name, e); }
  if (perfHudOn()) { const ms = performance.now() - t; if (ms >= CHORE.noteMs) perfNote('chore ' + j.name + ' ' + ms.toFixed(1)); if (ms > CHORE.warnMs && liveNow()) perfNote('LIVE chore ' + j.name + ' ' + Math.round(ms)); }
  return more;
}
function chore(name, fn, o) {   // o.keep = a job that reads nothing of the play (the stands' rebuild): choreFlush leaves it queued, ordinary chores go ahead of it
  const j = { name, fn, key: o && o.key, keep: !!(o && o.keep) };
  if (choreNow()) { while (choreRun(j, Infinity)); return; }
  if (j.key) choreDrop(j.key);
  const i = j.keep ? -1 : CHORE_Q.findIndex(q => q.keep);
  if (i >= 0) CHORE_Q.splice(i, 0, j); else CHORE_Q.push(j);
}
function choreDrop(key) { const i = CHORE_Q.findIndex(q => q.key === key); if (i >= 0) CHORE_Q.splice(i, 1); }
function choreTick() {
  if (!CHORE_Q.length || liveNow() || choreHold()) return;
  const until = performance.now() + (typeof TUI !== 'undefined' && TUI.on ? CHORE.budgetTouch : CHORE.budgetMs);
  while (CHORE_Q.length && performance.now() < until) { const j = CHORE_Q.shift(); if (choreRun(j, until)) { CHORE_Q.unshift(j); break; } }
}
function choreFlush(why) { if (typeof LG_SAND !== 'undefined' && LG_SAND) return;   // (a league tape's sandbox reset / kickoff never runs the real game's queued chores at once: they keep their slices; it was a 70 ms try start)
  let k = 0; while (CHORE_Q.length > k) { if (CHORE_Q[k].keep) { k++; continue; } const j = CHORE_Q.splice(k, 1)[0]; let n = 0; while (choreRun(j, Infinity) && ++n < 1e4); } }   // (keep jobs stay queued)
document.addEventListener('visibilitychange', () => { if (document.hidden) choreFlush('hidden'); });
const PERF_WRAP = ['saveToSlot', 'loadFromSlot', 'buildSave', 'storeTidy', 'storeReport', 'autoAssignSlot', 'syncNow', 'syncOnLeave', 'syncBundle',
  'newGame', 'openResults', 'leagueReset', 'careerReset', 'startCrumple', 'cglStart', 'btnSprClear', 'offToDraft', 'startExhibition', 'lgTapeTick', 'hsEndReel', 'seasonGameDone', 'pgTry',
  'throwBall', 'startReplay', 'snap', 'handoff', 'celebGo', 'celebSkip', 'audible', 'hotRouteClick', 'pstSaveSlot', 'recSave', 'photosSave', 'autosaveSoon', 'saveSoon'];   // (the tap branches: throw release, replay start, snap, celebration taps; the save's parts)
// calls timed as spike parts of their own ('f.name', nested: they also stay inside the u.* part that called them): the score / celebration frames
const PERF_PARTS = ['touchdown', 'endPlay', 'recLive', 'hsScoreRec', 'hsTape', 'keepHighlight', 'celebBegin', 'celebMake', 'celebPick', 'celebAsk', 'showBanner', 'crowdCheer', 'pstPlay', 'recordFrame', 'slReact'];
function perfTime(tag, f, self, args) {
  if (typeof SETTINGS === 'undefined' || !SETTINGS.perfHud) return f.apply(self, args);
  const t0 = performance.now();
  try { return f.apply(self, args); }
  finally { const ms = performance.now() - t0; if (PERF_EV.on && ms > PERF_SLOW.sub) PERF_EV.sub.push([tag, ms]); if (ms > PERF_SLOW.tag) perfNote(tag + ' ' + Math.round(ms)); if (ms > CHORE.warnMs && liveNow()) perfNote('LIVE ' + tag + ' ' + Math.round(ms)); if (!perfIn && !PERF_EV.on) perfOut(tag, ms); }
}
let perfWrapped = false;
function perfWrapAll() {
  perfWrapped = true;
  try { const fr = window.frame; if (typeof fr === 'function' && !fr.__pw) { const w = function () { perfIn = 1; try { return fr.apply(this, arguments); } finally { perfIn = 0; } }; w.__pw = fr; window.frame = w; } } catch (e) {}
  try { for (const n of ['playSfx', 'clipSfx']) { const f = window[n]; if (typeof f !== 'function' || f.__pw) continue; const w = function (s) { return perfOutRun('sfx ' + (n === 'clipSfx' ? 'clip' : String(s).replace(/^audio\//, '')), f, this, arguments, 2); }; w.__pw = f; window[n] = w; } } catch (e) {}
  try { if (typeof NET !== 'undefined' && NET._simIn && !NET._simIn.__pw) { const si = NET._simIn; NET._simIn = function (fast, fn, ...a) { const tt = NET._rxT; return si.call(this, fast, function () { return perfOutRun((fast ? 'net fast ' : 'net rel ') + (tt || ''), fn, this, arguments);   /* (+ the message type, so a stall names it) */ }, ...a); }; NET._simIn.__pw = si; } } catch (e) {}
  for (const n of PERF_PARTS) { const f = window[n]; if (typeof f !== 'function' || f.__pw) continue; const w = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { perfMark('f.' + n, t); } }; w.__pw = f; window[n] = w; }
  for (const n of PERF_WRAP) { const f = window[n]; if (typeof f !== 'function' || f.__pw) continue; const w = function () { return perfTime(n, f, this, arguments); }; w.__pw = f; window[n] = w; }
  try { if (window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).includes('longtask')) new PerformanceObserver(l => { for (const e of l.getEntries()) perfNote('longtask ' + Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); else perfNote('no longtask API'); } catch (e) {}
}
function perfEvOn(e) { if (typeof SETTINGS === 'undefined' || !SETTINGS.perfHud) return; PERF_EV.on = 1; PERF_EV.t0 = performance.now(); PERF_EV.type = e.type; PERF_EV.sub.length = 0; setTimeout(perfEvOff, 0); }   // (window capture, the first listener of all; the end = a window bubble listener in 14, or this timer when something stopped the event)
function perfEvOff() {
  if (!PERF_EV.on) return; PERF_EV.on = 0; const ms = performance.now() - PERF_EV.t0;
  perfOut(PERF_EV.type, ms);
  if (ms > PERF_SLOW.ev) perfNote(`${PERF_EV.type} ${Math.round(ms)}${PERF_EV.sub.length ? ': ' + PERF_EV.sub.sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + Math.round(v)).join(', ') : ''}`);
}
for (const t of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(t, perfEvOn, true);
// every pointer / key listener added after this line is timed as an event sub-mark named by where it was added ('pointerup 14-career-input:2673 85'), so a slow tap names its handler
{ const AEL = EventTarget.prototype.addEventListener, REL = EventTarget.prototype.removeEventListener, PEV = /^(pointerdown|pointerup|pointermove|keydown|keyup)$/, WM = new WeakMap();
  EventTarget.prototype.addEventListener = function (t, f, o) {
    if (typeof f !== 'function' || !PEV.test(t) || (this !== window && this !== canvas && this !== document)) return AEL.call(this, t, f, o);
    let w = WM.get(f); if (!w) { const n = t + ' ' + perfWho(); w = function (e) { return PERF_EV.on ? perfTime(n, f, this, arguments) : f.apply(this, arguments); }; WM.set(f, w); }
    return AEL.call(this, t, w, o); };
  EventTarget.prototype.removeEventListener = function (t, f, o) { return REL.call(this, t, (typeof f === 'function' && WM.get(f)) || f, o); }; }
// blocked-time probe (FRAME TIMES only): a heartbeat every PERF_BLK.ms off the frame loop keeps the longest it was late since the last frame (perfBlk.max:
// blocked about as long as a spike's gap = main-thread code; not blocked = the browser didn't call the frame). PERF_OUT = ms per entry point outside frame() since
// the last frame (pointer / key events, net messages, timer callbacks named by who set them, storage writes, sound starts); 14's perfSpike prints the top two and
// the same names go to the online event log (onlLogTag). perfIn = frame() is running (wrapped in perfWrapAll), so a timed call inside it isn't counted as outside.
const PERF_BLK = { ms: 10, outMin: 0.3 };   // ms between beats; an outside cost under outMin ms isn't printed
let perfDecN = 0;   // (audio decodes in flight: FRAME TIMES tags a spike line DEC; perfBlk.dec = one ran since the last frame)
const perfBlk = { last: 0, max: 0, on: 0, own: 0, dec: 0 }, PERF_OUT = {}, PERF_ST = window.setTimeout.bind(window), PERF_SI = window.setInterval.bind(window);
let perfIn = 0;
const perfHudOn = () => typeof SETTINGS !== 'undefined' && SETTINGS.perfHud;
function perfBeat() {
  // (our own update / paint since the last beat (perfBlk.own, added by perfUpd / perfDraw) is taken off: blocked = the thread busy with anything BUT
  // our frames. A late beat usually runs after the next frame has started, so other work shows on the frame line after the one it delayed.)
  const n = performance.now(); if (perfBlk.last) { const d = n - perfBlk.last - PERF_BLK.ms - perfBlk.own; if (d > perfBlk.max) perfBlk.max = d; }
  perfBlk.last = n; perfBlk.own = 0; if (perfHudOn() && !document.hidden) PERF_ST(perfBeat, PERF_BLK.ms); else { perfBlk.on = 0; perfBlk.last = 0; }
}
function perfBeatOn() { if (!perfBlk.on && !document.hidden) { perfBlk.on = 1; perfBlk.last = 0; perfBlk.max = 0; PERF_ST(perfBeat, PERF_BLK.ms); } }
function perfOut(name, ms, noLog) { if (!perfHudOn()) return; PERF_OUT[name] = (PERF_OUT[name] || 0) + ms; if (!noLog && typeof onlLogOn === 'function' && onlLogOn()) onlLogTag(name, ms); }
function perfOutRun(name, f, self, args, always) {
  if (!perfHudOn() || (perfIn && !always)) return f.apply(self, args);
  const t = performance.now(); try { return f.apply(self, args); } finally { const ms = performance.now() - t; perfOut(name, ms, always === 2); if (ms > CHORE.warnMs && liveNow()) perfNote('LIVE ' + name + ' ' + Math.round(ms)); if (always && ms > PERF_SLOW.tag) perfNote(name + ' ' + Math.round(ms)); }
}
function perfWho() {   // (the code that set a timer: function name, or file:line for an arrow)
  try { const L = (new Error().stack || '').split('\n'); for (const s of L) { if (/perfWho|perfTimer|^Error|01-tuning\.js/.test(s) || !/\d+-[a-z0-9-]+\.js/.test(s)) continue; const fn = s.match(/at ([\w$.]+) \(/) || s.match(/^([\w$.]+)@/), fl = s.match(/(\d+-[a-z0-9-]+)\.js:(\d+)/); return fn ? fn[1] : fl ? fl[1] + ':' + fl[2] : 'anon'; } } catch (e) {}
  return 'anon';
}
function perfTimer(orig) { return function (f, ms, ...a) { if (typeof f !== 'function' || !perfHudOn()) return orig(f, ms, ...a); const n = 'timer ' + (f.name || perfWho()); return orig(function () { return perfOutRun(n, f, this, arguments); }, ms, ...a); }; }
window.setTimeout = perfTimer(PERF_ST); window.setInterval = perfTimer(PERF_SI);
try { const SI = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { return perfOutRun('setItem ' + String(k).replace('pocketPasser.', '') + ' ' + Math.round(String(v).length / 1024) + 'k', SI, this, arguments, 1); }; } catch (e) {}
let ctx = canvas.getContext('2d', { alpha: false, desynchronized: /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) });   // (let:fieldCacheDraw points it at its own canvas while the static field is pre-drawn, nothing else ever changes it)   // (an opaque canvas: cheaper to composite on phones; not desynchronized, which tore / flickered on PC)
// a rating written in words ("3.5 stars", "4*") is drawn with the star icon instead
{
  const fillText0 = (t, x, y, w) => w === undefined ? CanvasRenderingContext2D.prototype.fillText.call(ctx, t, x, y) : CanvasRenderingContext2D.prototype.fillText.call(ctx, t, x, y, w), STAR_TXT = /(\d(?:\.\d)?)(?:\s*\*|\s+stars?\b)/gi;
  ctx.fillText = (t, x, y, w) => {
    if (typeof t === 'string' && (t.includes('*') || /star/i.test(t))) t = t.replace(STAR_TXT, '$1★');
    w === undefined ? fillText0(t, x, y) : fillText0(t, x, y, w);
  };
}
// handwriting: every ctx.font that asks for monospace gets this stack: ONE font shipped with the game (fonts/PatrickHand-Regular.woff2, OFL, @font-face in index.html), then the generic cursive
const HAND_FAMILY = 'Paper Hand';   // (the @font-face's name in index.html)
const HAND_FONT = `"${HAND_FAMILY}", cursive`;
const CTX_FONT0 = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');   // (the browser's own font property: the main ctx's font hook below sets through it; no canvas, main or off-screen, scales sizes on phones, so cached text equals live text)
{ const fd = CTX_FONT0, fc = {};
  Object.defineProperty(ctx, 'font', { get() { return fd.get.call(this); },
    set(v) { fd.set.call(this, fc[v] || (fc[v] = typeof v === 'string' ? v.replace(/\bmonospace\b/g, HAND_FONT) : v)); } }); }
const W = canvas.width, H = canvas.height;
// Every number drawn as text shows at most 2 decimals (float noise like 50.400000000000006 -> 50.4); a game version is a name, never rounded.
const round2Text = t => typeof t === 'number' ? String(Math.round(t * 100) / 100)
  : typeof t === 'string' && /\d\.\d{3}/.test(t) ? t.replace(/(v?)(\d+\.\d{3,})/g, (m, v, n) => v ? m : String(Math.round(+n * 100) / 100)) : t;
// Touch mode (set by tuiSet): no mention of keys anywhere in drawn text ("(Space)", "press Esc", WASD...).
let TOUCH = false;
let RK_HI = 0;   // 2 = the roster formation view: the canvas renders at the screen's own pixel density (fitScreen / FV.resMax); 1 = in a game: up to GAME_RES.max
// in a game the canvas is drawn with up to this many pixels per game pixel (never more than the screen really has): sharp name tags, down-and-distance band
// and every other text on big screens. Costs fill rate (max^2 x the pixels); performance mode ignores it and keeps its own caps (LITE.rk / LITE.slowRk)
const GAME_RES = { max: 1.5, name: 3, touchMax: 2 };   // touchMax = phones / tablets in GRAPHICS: QUALITY: most canvas px per game px (also capped by the screen's own density; memory x touchMax^2)     // name = name tags' cached image px per world px (they are zoomed with the camera)
let RK = 1;   // touch mode: the canvas has this share of the pixels (RENDER_K), drawn through a scale of RK: fewer pixels to fill each frame
const RENDER_K = 1.1;   // (the crowd has its own canvases and keeps its resolution)
// phones in GRAPHICS: AUTO (in a game, not in performance mode): the render scale follows the phone instead of a fixed RENDER_K. Starts at the screen's own
// density (up to max), steps down `step` when the smoothed paint time stays over budget ms for down s, back up after up s under upMs; only changed at a dead ball
// (pre / done: a resize clears the canvas and rebuilds the field cache). min = the floor. (14: dynResTick / dynResOn, used by fitScreen)
// the in-game frame cap (paint only; the game still steps on real dt). AUTO = 60 until frames stay over slowMs for holdS s, then 30 for the
// rest of that game (back to 60 only between games); SETTINGS.fps '30' / '60' pins it. cold = the cold open on a phone runs at 30 from its first frame.
// menuTouch = MENU_PACE.fps on a phone. slack = share of a refresh a paint may come early (vsync jitter)
const FPS_CAP = { on: true, hi: 60, lo: 30, slowMs: 19, holdS: 2, gapClip: 2.5, menuTouch: 30, cold: true, slack: 0.5, deskSkip: true, freezeMs: 100, cleanMs: 10, cleanGap: 1.2, retryS: 8, retryK: 2, retryMax: 90, failS: 6, quietMs: 500, startMs: 3000 };   // a lock needs the game's own paints slow (paintAvg) for holdS; frames inside a one-off (fpsQuiet: crumple, stands / field bake, resize, decode, page change, back from hidden = quietMs; a new game = startMs) neither count nor reset   // (gapClip: one gap between paints counts as at most this many frame intervals toward the lock: a lone outside stall isn't a slow phone; a gap over freezeMs never resets a clean stretch; locked, retryS s of gaps within cleanGap x the 30 frame and paintAvg under cleanMs = try 60 again at a dead ball; locked again within failS = the next wait x retryK, up to retryMax)   // deskSkip: laptops skip the paint on refreshes where the game did not step (deskSkip in 14)
// drawing never uses the game's random numbers. Every paint entry (paintFrame, draw, ctxBake) runs between drawRandOn / drawRandOff,
// which swap Math.random for this draw-only stream (nests; put back in a finally), so how many frames get painted can't change the game (T-DRAWRAND).
// If code inside a paint sets Math.random itself (the tutorial's seeded dice), drawRandOff leaves that one in place.
const DRAW_RNG = { s: 0x2545F491, n: 0, real: null };
function drawRnd() { let t = DRAW_RNG.s = (DRAW_RNG.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function drawRandOn() { if (DRAW_RNG.n++ === 0) { DRAW_RNG.real = Math.random; Math.random = drawRnd; } }
function drawRandOff() { if (DRAW_RNG.n > 0 && --DRAW_RNG.n === 0) { if (Math.random === drawRnd) Math.random = DRAW_RNG.real; DRAW_RNG.real = null; } }
const FRAME_COVER = { on: true };   // (a live game frame skips the full-screen clears it paints over anyway; false = always clear)
const FRAME_LOOP = { step: 1 / 60, maxSteps: 3, snap: [30, 60, 120, 240], snapIn: 0.02, snapOut: 0.04, gapsN: 32, blend: true };   // the game steps 60 times a second with ONE fixed step (step x SPEED_BASE x celTSpeed()) on every screen. The refresh = the middle half's mean of the last gapsN rAF gaps; within snapIn of a snap rate (left past snapOut) the steps are COUNTED (60 / rate a refresh, a whole refresh late = the steps it missed), else an accumulator keeps the remainder; at most maxSteps a frame (a longer stall is dropped). blend = on other rates, players / ball / camera are drawn between the last two steps by the remainder (put back right after the paint)
// phone test switches (DEBUG page, not saved; also from the console: PHONE_TEST.turn = '2D'). Defaults = the normal game.
// turn: page change GL (overlay) / 2D (old path) / OFF (pages cut); shadow ON / OFF (OFF = every shadowBlur on the main canvas is 0); res AUTO / a pinned render scale on touch
const PHONE_TEST = { turn: 'GL', shadow: 'ON', res: 'AUTO', turns: ['GL', '2D', 'OFF'], shadows: ['ON', 'OFF'], ress: ['AUTO', '0.75', '1', '1.5'], noHash: false, taps: false, probe: false, blit: 'AS IS', blits: ['AS IS', 'NO SMOOTH', 'WHOLE PX', 'NO PAPER'], edge: 'INSET', tickPath: false, gpu: 'NORMAL', gpus: ['NORMAL', 'NO BRIGHT', 'SMOOTH LOW', 'NO STANDS'], turnTex: 'AUTO', turnTexs: ['AUTO', '1024', '1536', '2048'] };   // (turnTex = DEBUG TURN TEX: the page turn's upload cap on touch, AUTO = CRUMPLE.texMaxTouch)   // (gpu = DEBUG > GPU: what a 'frames late' phone is spending its GPU time on: no brightPass fill / the field blit at smoothing low / no stands)   // (white-line hunt 2: blit = DEBUG > FIELD BLIT (smoothing off for the field blit / blit edges on whole device px), tickPath = DEBUG > TICK PATHS (each hash tick stroked as its own path in the bake))   // (DEBUG > HASH TICKS OFF, the white-line hunt)
const phoneTestTxt = () => `TURN ${PHONE_TEST.turn} SHAD ${PHONE_TEST.shadow} RES ${PHONE_TEST.res} GPU ${PHONE_TEST.gpu} TEX ${PHONE_TEST.turnTex} PROBE ${PHONE_TEST.probe ? 'ON' : 'OFF'}`;
const DYN_RES = { on: true, min: 0.75, max: 2, step: 0.15, budget: 13, upMs: 8, down: 2, up: 6, start: 1.25, gapSlow: 1.25, gapOk: 1.08,
  floorUp: 0.02, q: true };   // q = AUTO starts at QUALITY's scale and steps down only on the paint's own cost (paintAvg > budget for `down` s), back up after `up` s of cheap paints (false = the rule with frame gaps)   // the gaps are judged against the display's real refresh too (rafLo: shortest recent rAF interval, rises this share a frame): a phone in low power mode capped at 30 Hz is not slow   // start = first scale; the real gap between paints (fpsCap.gap) counts too: over gapSlow x the frame interval = too slow, under gapOk x (+ paint under upMs, cap not locked) = room to go up. The 30 FPS lock waits until the scale is down at min
// menu pacing (frame() in 14): menus paint at most fps, idleFps after idleMs with no input, and not at all while nothing on them can change
// (a slow beatMs repaint covers anything that changes without a clock or input: a late image, a cloud sync note)
const MENU_PACE = { fps: 60, idleFps: 30, idleMs: 400, beatMs: 2000, on: true, underSettings: false };   // underSettings = still draw the menu hidden under the settings page
let UI_NOW = 0, UI_LAST = 0, menuMoving = false;   // UI_LAST = when the last painted frame started   // UI_NOW = the paint block's clock (0 outside it); menuMoving = a button's hover is still easing this frame
const uiNow = () => UI_NOW || performance.now();   // (menu buttons read this, not the page clock: a paint that reads the clock counts as animating)
const uiDt = (at, now) => { const d = now - (at || now); return d > 100 ? 1 / 60 : d / 1000; };   // (a hover's easing step; after a rest with no paints it eases from where it was instead of snapping)
const uiEase = (v, over) => { if (Math.abs((over ? 1 : 0) - v) > 0.01) menuMoving = true; };   // (a hover still easing keeps the menu painting)
let PAD = 0;   // touch mode on a screen wider than 16:9: logical px of extra view on each side of the 1280-wide game (see fitScreen); everything is drawn shifted by it
const WIDE_MAX = 2.9;   // the widest screen shape used (width / height); past that the sides stay black (2.9: a Safari landscape page with its bars up, e.g. 932 x 330, still fills its width)
const touchText = t => typeof t !== 'string' ? t : t
  .replace(/\s*-\s*WASD[^-]*/g, '').replace(/\s*-\s*right-click toggles lob\/bullet/g, '')
  .replace(/\s*\((?:Space|Esc|Tab|Enter|[A-Z])\)/g, '').replace(/\)\s+[A-Z]$/, ')')
  .replace(/,? ?or press (?:Space|Esc|Enter|[A-Z])\b/g, '').replace(/\bpress Esc\b/gi, 'tap')
  .replace(/,\s*Space to \w+/g, '').replace(/\s*\/ Space\b/g, '').replace(/\bor press Space\b/g, '')
  .replace(/^SPACE pause.*$/, 'tap = skip  |  hold = slow-mo  |  swipe left + hold = fast-forward, right = rewind  |  pinch = zoom  |  2 fingers = move')
  .replace(/^or press Space$/, '').replace(/\s*-\s*BACKSPACE to reset the play/, '')
  .replace(/\bclick(s|ed|ing)?\b/gi, (m, suf) => {   // a phone has no click: click -> tap, clicks -> taps, clicked -> tapped, clicking -> tapping (keeping the capitals)
    const w = !suf ? 'tap' : suf.toLowerCase() === 's' ? 'taps' : suf.toLowerCase() === 'ed' ? 'tapped' : 'tapping';
    return m === m.toUpperCase() ? w.toUpperCase() : m[0] === 'C' ? w[0].toUpperCase() + w.slice(1) : w;
  })
  .replace(/[▶▸]/g, '►').replace(/[◀◂]/g, '◄').replace(/▴/g, '▲').replace(/▾/g, '▼');   // (phones draw ▶ / ◀ as colour emoji: these look-alikes have no emoji form)
{   // a widened touch canvas (PAD): anything that fills the whole 1280 width (bars, dimmers, ruled lines, banners' paper) runs on out to the screen edges
  const fr = CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { return PAD && x === 0 && w === 1280 ? fr.call(this, -PAD, y, w + 2 * PAD, h) : fr.call(this, x, y, w, h); };
}
for (const f of ['fillText', 'strokeText', 'measureText']) {
  const orig = CanvasRenderingContext2D.prototype[f];
  CanvasRenderingContext2D.prototype[f] = function (t, ...a) { return orig.call(this, round2Text(TOUCH ? touchText(t) : t), ...a); };
}
// A ¤ in drawn text is the credits icon (a gold coin as wide as the text is tall): fillText / measureText draw and size it.
{
  const fill = CanvasRenderingContext2D.prototype.fillText, meas = CanvasRenderingContext2D.prototype.measureText;
  const fontPx = c => parseFloat((c.font.match(/(\d+(?:\.\d+)?)px/) || [])[1]) || 16;
  const CW = 1.4, CX = 0.07;   // (the coin's slot = the eraser's real drawn width, about 1.14 x the font px, + a gap each side; CX = its centre's offset right of the drawn shape's middle)
  CanvasRenderingContext2D.prototype.measureText = function (t) {
    if (typeof t !== 'string' || !t.includes('¤')) return meas.call(this, t);
    const n = t.split('¤').length - 1, m = meas.call(this, t.replace(/¤/g, ''));
    return { width: m.width + n * fontPx(this) * CW };
  };
  const strk = CanvasRenderingContext2D.prototype.strokeText;
  CanvasRenderingContext2D.prototype.strokeText = function (t, x, y, maxW) {   // (an outlined ¤: the words are stroked and the gap left for the eraser that fillText draws, never the raw glyph)
    if (typeof t !== 'string' || !t.includes('¤')) return strk.call(this, t, x, y, maxW);
    const px = fontPx(this), cw = px * CW, parts = t.split('¤'), w = meas.call(this, parts.join('')).width + (parts.length - 1) * cw;
    const al = this.textAlign; let cx = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
    this.save(); this.textAlign = 'left';
    parts.forEach((s, i) => { if (s) { strk.call(this, s, cx, y); cx += meas.call(this, s).width; } if (i < parts.length - 1) cx += cw; });
    this.restore();
  };
  CanvasRenderingContext2D.prototype.fillText = function (t, x, y, maxW) {
    if (typeof t !== 'string' || !t.includes('¤')) return fill.call(this, t, x, y, maxW);
    const px = fontPx(this), cw = px * CW, parts = t.split('¤'), w = meas.call(this, parts.join('')).width + (parts.length - 1) * cw;
    const al = this.textAlign, bl = this.textBaseline, col = this.fillStyle, fnt = this.font;
    if (maxW && w > maxW) {   // (too wide: shrink the font so the text and its coin fit maxW)
      this.font = fnt.replace(/(\d+(?:\.\d+)?)px/, (m, n) => `${n * maxW / w}px`);
      CanvasRenderingContext2D.prototype.fillText.call(this, t, x, y); this.font = fnt; return;
    }
    let cx = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
    const cy = y + (bl === 'middle' ? 0 : bl === 'top' || bl === 'hanging' ? px * 0.5 : bl === 'bottom' ? -px * 0.5 : -px * 0.32);
    this.save(); this.textAlign = 'left';
    parts.forEach((s, i) => {
      this.fillStyle = col; this.font = fnt; this.textAlign = 'left'; this.textBaseline = bl;
      if (s) { fill.call(this, s, cx, y); cx += meas.call(this, s).width; }
      if (i < parts.length - 1) {
        eraserIcon(cx + cw / 2 - px * CX, cy, px * 0.3, -0.5, this); cx += cw;   // (the credits icon is the pink eraser)
      }
    });
    this.restore();
  };
}

// --- game modes
// GAMEMODE = what this game is, one record set when it starts (gameMode(kind)) and read everywhere; starting another kind drops all of it. GAME_KINDS rows:
// side = not the franchise's / Career's own game (nothing counts), cast = a rep may be a MODE_ROWS cast (oo), test / prac / pcrCol (a college key drive) / lg (the
// league tapes' sandbox) = the kind itself, noCrew = no sideline people, indoor = the practice hall (no weather, no crowd). A game's own picks sit beside them:
// from (the screen it came from), saved (MATCH as it was), diff / dD (its difficulty), two (a second player), testId, forceInt, ov (the 1V1 screen's / a drill's picked men).
// oo = the practice cast being played, tut = the running tutorial: both live in the record, so they end with it.
const GAME_KINDS = {
  season:    {},   // (and every menu)
  tutorial:  { noCrew: true, indoor: true },
  scrimmage: { side: true },
  coldopen:  { side: true },
  test:      { side: true, test: true, cast: true, noCrew: true },
  onev:      { side: true, cast: true },
  practice:  { side: true, prac: true, cast: true, indoor: true },
  college:   { side: true, pcrCol: true, cast: true, from: 'pcrcollege' },
  league:    { side: true, lg: true, from: 'lg' },
};
let GAMEMODE = { id: 'season', oo: null, tut: null };
function gameMode(id, own) {
  const k = GAME_KINDS[id];
  WX_PICK = { code: null, seed: 0 }; WORLD0 = null; GUESTS = null; LOBBY = { open: false };   // (what a side game borrowed: whoever ends one puts the world back first, endExhibition)
  GAMEMODE = { id, oo: null, tut: null, ...k, ...(k.side ? { diff: 'NORMAL', saved: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home } } : null), ...own };
}
Object.defineProperties(globalThis, {
  oo: { get: () => GAMEMODE.oo, set: v => { GAMEMODE.oo = v; } },
  tut: { get: () => GAMEMODE.tut, set: v => { GAMEMODE.tut = v; } },
});
// MODE_ROWS = the practice casts (oo.mode): who is on the field and the few things that differ; everybody else is p.out. on = roles: CAST_ROLES, or M his receiver,
// D the lone defender, E the free rusher, G the gauntlet's pack, O / R the duel's two linemen. m = who M is (top = the outside man up top, who = the Career's own
// receiver, wide = the first WR, reps = his practice partner), deep = D is the safety (else the corner), cover = whom D covers man to man, him = oo.man, ud = whom
// you play, lay = OO_LAY's spots and routes, home = the back stays in the backfield, edge = a free rusher, clock = the throw clock (no rush), oneV = one man to
// throw to, force = the test screen's third FORCE button.
const MODE_ROWS = {
  full:       { on: 'qb rb ol rec dl b7' },
  run:        { on: 'qb rb D G', deep: true, lay: 'run', home: true, force: 'reel' },
  tackle:     { on: 'qb rb D', deep: true, lay: 'tackle', ud: 'D', home: true, force: 'reel' },
  db:         { on: 'qb M D', m: 'top', lay: 'route', cover: 'M', ud: 'D', clock: true, oneV: true, force: 'catch' },
  wr:         { on: 'qb M D', m: 'who', lay: 'route', cover: 'M', clock: true, oneV: true, force: 'catch' },
  pair:       { on: 'qb M', m: 'who', him: 'M', oneV: true },   // (a camp pass / catch rep)
  pairTk:     { on: 'qb M D', m: 'who', him: 'M', deep: true, lay: 'deep' },   // (one tackler deep in the middle, for the move after the catch)
  wrRun:      { on: 'qb rb M D', m: 'who', him: 'M', cover: 'M' },   // (a Career receiver's run play: he blocks)
  qbRun:      { on: 'qb E', lay: 'bare', edge: true },   // (a Career QB's scramble rep: nobody to throw to)
  qbOpen:     { on: 'qb M E', m: 'wide', him: 'M', edge: true },   // (his pocket rep, the receiver running free)
  qbRush:     { on: 'qb M D E', m: 'wide', him: 'M', cover: 'M', edge: true },
  rings:      { on: 'qb rb ol rec' },   // (TARGET RINGS: no defense, everyone runs his route)
  ringsReps:  { on: 'qb M', m: 'reps' },   // (Career REPS: the QB and his partner)
  ringsDrill: { on: 'qb rb ol rec b7' },   // (a Career drill: the coverage stays on the field)
  rbAlone:    { on: 'qb rb ol', him: 'rb', home: true },   // (a Career back's first lessons)
  rbSlot:     { on: 'qb rb', him: 'rb', lay: 'slot', home: true },   // (lined up in the slot for the catching reps)
  rbAir:      { on: 'qb rb ol', him: 'rb', lay: 'back', home: true },   // (ROUTES ON AIR)
  rbMan:      { on: 'qb rb D', him: 'rb', lay: 'back', cover: 'rb' },   // (ROUTE 1V1: one defender man to man)
  rb9:        { on: 'qb rb ol te dl lb' },   // (RUN 9-ON-7: no wideouts, no secondary)
  '7on7':     { on: 'qb rb rec b7', lay: 'seven' },   // (no linemen; oo.drive = the ball moves on, endPlay's 1v1 respot is skipped)
  pocket:     { on: 'qb ol rec dl', lay: 'pocket' },   // (the line against the four up front, the right tackle out)
  pocketRush: { on: 'qb ol rec dl', lay: 'pocket' },   // (PRAC_DRILL.pocket.rush free rushers)
  duel:       { on: 'qb O R', ud: 'R' },   // (PASS RUSH DUEL: you are the end, one tackle in front of you, the QB holds it)
};
const CAST_ROLES = { qb: () => qb, rb: () => rb, ol: () => ols, rec: () => recs, te: () => recs.filter(r => r.isTE), dl: () => dl, b7: () => back7, lb: () => [lbW, lbM, lbS] };
// World x is yards-from-own-goal * YD and grows downfield; world y runs across the
// field, sideline to sideline (y = 0 is the top sideline on screen). The world is
// drawn mirrored so the drive goes right-to-left on screen. Real dimensions:
// 120 yards long with end zones, 53 1/3 wide.
const YD = 36;                 // pixels per yard
const S = 2.1;               // sprite scale; heights (z) are in sprite units * S
// The field is stretched from NFL proportions: each yard along its length is 20%
// bigger than a yard of player movement (YD), and it is 15% narrower.
// (stretched another 25% longer and 10% narrower since; then 1.57: a 6 ft player (size 1, ~113 px feet to helmet top) laid flat = exactly 2 yards)
const YL = 1.57 * YD;          // one yard along the field (yard lines, routes, depths, spots)
const YL_OLD = 1.5 * YD;       // the yard before that: saves / tapes without a .yl tag are rescaled from it (ylFix)
const ylFix = from => YL / (from || YL_OLD);   // x this turns a stored field x (px) into today's
const WS = 0.765;              // width scale
const FIELD = 100 * YL;        // opponent goal line
const ENDZONE = 10 * YL;
const FW = Math.round(53.33 * WS * YD);   // field width, sideline to sideline
const MID = FW / 2;
const fromTop = yd => yd * WS * YD, fromBot = yd => FW - yd * WS * YD;
// line-up widths (YD): ol = centre to centre between linemen;
// te / dt / de = an in-line TE's and the D-line's spots off the middle (scaled with the line); two / trips / one = receivers' yards from their sideline
const TE_OUT = 1.5;   // yd an in-line tight end sets up outside the widest offensive lineman (at least)
const SPLITS = { ol: 1.65, te: 4.95, dt: 1.75, de: 5.45, two: [7, 14.5], trips: [5.5, 11.5, 17.5], one: [7] };
const NUMBERS_IN = fromTop(10);            // yard numbers, measured from each sideline
const HASH_IN = (NUMBERS_IN + MID) / 2;    // hashes sit halfway between the numbers and mid-field
const FOOT = 14 * S;           // a player's feet are drawn this far below his y
// player figure (looks only: hitboxes, reach and the ball's heights in play are unchanged). grow = overall sprite size, tall = extra height
// (the body is stretched up from the feet in drawPlayer; the helmet is drawn round again), torso / pads = waist and shoulder-pad half-width
// (sprite units); htIn = how much taller he is drawn per inch over his position's average height (figHt), up to htMax either way
const FIGURE = { grow: 1.2, tall: 1.1, torso: 6, pads: 9.5, htIn: 0.014, htMax: 0.08 };
// side view of the torso in play (looks only): the waist's half-width when he's seen from the side (tv = 1), lerped from the front one
FIGURE.side = { torso: 4.2, numAt: 0.55, legs: 0.4 };   // legs = hip spread side-on (x the front one)
const JERSEY_BACK = { nameY: 3.45, numY: -4, nameSize: 1.7 };   // the back of the jersey: nameY = the name plate's middle below the shoulder top, numY = the back number's middle (under it), nameSize = the name's letters
// shoulder pads (looks only; the pad model in 07: one outline for every view). Each level of the outline, top down: y (over his bob), its half-width
// across him as a share of the pads', its depth to the front (chest plate) and to the back. skew = how much of the width shows side-on; inset = the
// shoulder joint sits this far inside the pads' edge (under the plate's overhang, the arm's inner side at the jersey's side), sideIn = share of that width the joint comes in by seen side-on. by = the style a position wears: w = pads' width, top = the shelf's height, ep = epaulet size,
// bot = the epaulets' lower edge, d = plate depth; vary = how far one man differs (seeded from his name). ver: bump it when the shape changes (bake keys)
const PADS = { ver: 2, skew: 0.18, inset: 2.4, sideIn: 0.5, vary: { top: 0.25, ep: 0.05 },
  levels: [[0, 0.76, 4.0, 4.0], [0.9, 0.92, 5.9, 5.2], [2.3, 0.96, 6.8, 5.8], [0, 0.95, 6.4, 5.6], [0, 0.78, 5.2, 4.6]],
  style: { slim: { w: 0.95, top: -13.2, ep: 0.82, bot: -9.8, d: 0.9 }, low: { w: 0.95, top: -13.3, ep: 0.86, bot: -9.8, d: 0.92 },
    med: { w: 1, top: -13.7, ep: 1, bot: -9.2, d: 1 }, big: { w: 1.07, top: -14.3, ep: 1.18, bot: -8.7, d: 1.1 } },
  by: { QB: 'slim', K: 'slim', P: 'slim', WR: 'low', CB: 'low', S: 'low', RB: 'med', TE: 'med', LB: 'med', OL: 'big', DL: 'big' } };
// one face (looks only): the same spots in the helmet's opening and on a bare head, in head-anchor units (0, 0 = the helmet's middle, +x = the way
// he faces), side-on and head-on blended by the head's turn. eye = [side x, y, front half-gap, front y]; brow = over the eye; nose = the tip side-on,
// the bridge head-on; mouth = [side x, y, front half-width, front y]; beard = the strip along the jaw [side x0, y, front x0, front y, side x1, front x1];
// ear = [side x, y, front half-gap, front y]; head = the bare skull and jaw, points [side x, y, front x, y] going round from the crown
const FACE = { eye: [7.0, -0.8, 2.1, -0.6], brow: -1.35, nose: [8.9, 1.2, 1.8], mouth: [7.5, 3.7, 1.2, 4.0], ear: [-1.1, 0.8, 6.0, 0.8], soft: 1.05,   /* soft = the curve's push past its corners */
  jawK: [0.9, 1, 1.1, 1.12], earK: [0.8, 1, 1.2, 1], noseX: [0.4, -0.6, 0, 0.6, 0.1, -0.1, 0, 0.2, 0], noseLen: [1, 0.7, 0.95, 1.25, 1.1, 1, 1, 1.05, 1], noseTip: [0.9, 1.2, 2, 1.2, 1.3, 0.8, 1.9, 1.1, 1.2],   /* by the card's jaw / ear / nose 0-8 */
  browH: [0.3, 0.6, 0.42, 0.42, 0.7, 0.5, 0.5, 0.45], lipH: [0.35, 0.42, 0.55],   /* by brow 0-7 / lip 0-2 */
  head: [[1.0, -7.3, 0, -7.4], [6.2, -5.8, 4.2, -6.4], [8.3, -2.7, 5.8, -3.8], [8.3, -1.2, 6.1, -1.2], [9.3, 1.1, 6.0, 1.4], [8.4, 2.3, 5.7, 3.2], [8.3, 4.4, 4.6, 5.3],
    [7.6, 6.3, 2.4, 6.7], [4.6, 6.7, 0, 7.0], [1.0, 5.2, -2.4, 6.7], [-1.4, 6.6, -4.6, 5.3], [-4.6, 3.6, -5.7, 3.2], [-6.2, 0.4, -6.0, 1.4], [-6.3, -3.2, -6.1, -1.2], [-5.0, -5.8, -5.8, -3.8], [-2.2, -7.2, -4.2, -6.4]] };
const figK = p => ((p && p.size) || 1) * FIGURE.grow;
// celebration anatomy (looks only; the 3D limb model ARM3D in 07 and T-CEL-ANAT read it). Real human joint ranges (radians) and the drawn segment lengths
// (sprite units: plArm / drawLeg's numbers). Body frame: f = toward his facing, y = sprite y (down), s = toward the camera's side of him side-on (near +).
// sh = shoulder flex (forward / up) / ext (back) / abd (out to the side, up) / add (across the body); elbow / knee = flexion range (never past straight);
// wrist = flex / extension and side bend; neck yaw / tilt; spine twist / standing lean (more only for a move flagged fall / ground / flip); hip flex / ext / abd.
// seg = upper arm / forearm to the hand's centre / thigh / shin (to the ankle); alMax = the most an arm may grow (a shrug); squash = body squash range (a hit or a
// landing beat: a crouch is hips down + knees, never squash); touch = two hands "together"; contact = yd between two torsos' centres at a contact beat (chests touching side-on, a lineman's included); peakHold = s a
// move's peak pose is held. Shoulders / pelvis: w = half width (s), f / y = where they sit; view = the projection (lift / liftS = how far a hand raised liftY over the shoulder lifts / widens it; skew = how much of s shows as screen x side-on,
// elev = screen y per unit of depth: the camera looks down a little); helm = the helmet circle the arms are layered against (its centre, radius, face depth).
const ANAT = {
  sh: { flex: Math.PI, ext: 50 * Math.PI / 180, abd: Math.PI, add: 40 * Math.PI / 180 },
  elbow: [0, 150 * Math.PI / 180], knee: [0, 150 * Math.PI / 180],
  wrist: { flex: 70 * Math.PI / 180, side: 25 * Math.PI / 180 },
  neck: { yaw: 80 * Math.PI / 180, tilt: 45 * Math.PI / 180 },
  spine: { twist: 45 * Math.PI / 180, lean: 30 * Math.PI / 180 },
  hip: { flex: 120 * Math.PI / 180, ext: 20 * Math.PI / 180, abd: 45 * Math.PI / 180 },
  seg: { ua: 7.5, fa: 6.8, th: 5, shin: 5 },
  alMax: 1.03, squash: [0.94, 1.06], touch: 3, contact: 1.3, peakHold: 0.15,
  shoulder: { w: 5, f: 0.3, y: -10, lift: 3, liftS: 0.6, liftY: 12 }, pelvis: { w: 3.5, y: 2 },
  view: { skewArm: 0.58, skewLeg: 0.4, elev: 0.08, gap: 0.3 },
  helm: { c: [0, -20], r: 7.5, face: 4 },
  floor: 0.2,   // (a segment pointing at the camera is never drawn shorter than this share of its length)
};
// build (looks only, never a collider / reach / speed): heavy FOR HIS HEIGHT = wide, light for his height = narrow, every position, front and side view.
// From his BMI (wt lb / ht in, x 703): mid = an even build, span = BMI points to the extreme; min / max = jersey + pad width there; body = share of it on the whole sprite's
// width (arms, legs, helmet ride it a little), shadow = share on the shadow
FIGURE.build = { mid: 28, span: 14, min: 0.74, max: 1.5, body: 0.4, shadow: 0.8 };
function figBuild(p) {
  const B = FIGURE.build;
  if (!p) return p && p.big ? 1 + 0.18 * bulkOf(p) / B.body : 1;
  if (!(p.wt > 0 && p.ht > 0)) return p.big ? 1 + (B.max - 1) * 0.6 * bulkOf(p) : 1;
  const z = Math.max(-1, Math.min(1, (703 * p.wt / (p.ht * p.ht) - B.mid) / B.span));
  return z > 0 ? 1 + z * (B.max - 1) : 1 + z * (1 - B.min);
}
// sideline people (07-drawing, `// --- sideline people`): chain crew + down judge, both benches (roster players, coaches, trainers, staff), cameramen, cheerleaders,
// props (`// --- sideline props`) and injury exits (INJURY_EXIT below). Looks only, never part of a play. d* = yd past the sideline
// a body stands (same y convention as a player's; raised if needed so every collider's inner edge is `gap` yd past the sideline feet); crewSide 0 = top, 1 = bottom
const SIDELINE = {
  bake: 30,                                         // Hz the routines' keyframes are baked at (flat pose tables, eases applied while baking)
  gap: 0.6, body: 0.4,                              // yd: collider inner edge past the sideline feet / a player's radius (added to every collider)
  dCrew: 1.35, dCoach: 1.3, dStaff: 2.3, crewSide: 1,
  benchAt: [38, 62], benchSeats: 9, benchLen: 8.5, benchRes: 4, benchMax: 9,   // a side's two benches (offense, defense): yard lines / seats on each / yd the seats span / reserves who always sit there (made-up numbers) / most roster players of a unit shown (number order; those without a seat stand at the bench's ends)
  scale: 1.06, cartK: 1.5,                          // every sideline person's size against a player's sprite (bare heads read smaller than helmets) / the medical cart's size (sprite, collider and its riders' spots)
  cheerAt: 20.5, cheerGap: 1.15,         // cheerleaders a side (groups of 3, each on its box at cheerAt and its mirror image), yd apart on the box
  dCam: 2.3,                                        // cameramen: yd past the sideline of their lane (clear of the props by the wall; tunables = CAM_MAN below)
  // gap fillers (slFill: open spots in a row, by zone): k = kind, z = [from, to] yard lines (tried in order), d = yd past the sideline, n = how many a side, need = yd clear of anyone /
  // any prop in that row (band = yd either side of d that counts as the row), tier = performance tier, one = only on the side away from the chain crew; cap = most fillers a row
  // (l = by the line, d < 2.5; d = back by the wall)
  fill: { cap: { l: 5, d: 3 }, band: 0.6, items: [
    { k: 'PHOTO', z: [[-6, 8], [92, 106], [8, 16], [84, 92]], d: 1.75, n: 3, need: 1.6, tier: 1 },
    { k: 'TVOFF', z: [[56, 66], [34, 44]], d: 1.5, n: 1, need: 1.6, tier: 1, one: 1 },
    { k: 'GETBACK', z: [[36, 64]], d: 0.95, n: 1, need: 1.8, tier: 2 },
    { k: 'EVENT', z: [[8, 18], [82, 92], [0, 8]], d: 3.2, n: 2, need: 2.4, tier: 2 },
    { k: 'GROUNDS', z: [[2, 14], [86, 98]], d: 3.4, n: 1, need: 2.4, tier: 2 }] },
  // players round sideline people, DEAD BALL ONLY (after the whistle / before the snap; slColP, in the frames slCollide runs): soft = YD added round a person's collider where
  // a player is steered off, push = YD/s he is eased out at the collider's edge, slow = share of his speed into the person kept while he steers. A man rolls once a play whether
  // he gets round them: ok + agi x (agility multiplier - 1) - fast x (YD/s over 4), + walk if he is under 4 YD/s, in [min, max]; a miss = no steering (he can still run them over)
  dodge: { soft: 0.75, push: 2.4, slow: 0.6, ok: 0.7, agi: 0.9, fast: 0.07, walk: 0.4, min: 0.25, max: 0.97, safeV: 3.5, knockV: 5.5, cone: 0.8 },   // safeV = yd/s under which a player (or anyone jogging on / off, fmTo / celWalk) only steers round people, even in a live ball; a knockdown needs knockV+ yd/s heading within cone (cos) of the person, else a bump / hop
  // men jogging off (stepFormation / the kick's clones): d = yd past the sideline of the gap they aim for by their unit's bench, spread = yd between them along it, arrive = YD
  // from it that counts as there (gone: the bench man shows).
  // turnover = after a change of possession / a kick the old units jog off from where they stood (only when the view keeps its picture; the snap never waits)
  kitLook: { helmSit: 0.45, helmHold: 0.75, helmStand: 0.8 },   // roster bench men (both teams) in the on-field kit: share of seated men wearing the helmet, of the rest holding it (on a knee), of standing men wearing it
  // roster bench men + the kicker drawn with the players' own figure (07 `// --- bench players`): q / qLite = sprite px per world px (atlas cells),
  // drink = share of seated men on the drinking idle, faceYd = they turn to the ball only once it is this far (YL) the other way, cols = atlas cells a row
  benchFig: { q: 0.8, qLite: 0.5, drink: 0.08, faceYd: 4, cols: 8, qMax: 3, qLiteMax: 1, liteK: 0.6, page: 2048, pageTouch: 1024, pages: 4, pagesTouch: 4, hys: [0.9, 1.3], bakeN: 8, settle: 0.2, liteStep: 1.7 },   // (page / pageTouch = an atlas page's side, px (small on touch: Safari copies a whole page each time one changes), at most pages / pagesTouch of them (CANVAS_MEM budget), the least recently drawn emptied when all are full; cols = at least this many cells across a page; settle = s the zoom holds still before a re-bake; liteStep = performance mode's coarser pose rounding)
  //   // the bench atlas / prop sprites are baked at about 1 px per canvas px on screen (RK x zoom, slBakeK), stepped by 0.25, never under q / qLite (props: propQ), at most qMax (performance mode: x liteK, at most qLiteMax), re-picked at a dead ball only when the old step is outside hys x the wanted one; bakeN = new cells a frame, baked between frames into one page
  sub: { d: 2.1, spread: 0.85, arrive: 1.3, turnover: false, maxN: 22, skip: 0.5, v: 7.5, inPad: 0.5, fast: 3, head: [0.15, 0.55], headFar: 0.6 },   // v = a believable jog; head = share of the way to his sideline a stand-in starts at, nearest .. farthest man (farthest = headFar x the field's width away), so they still clear before the snap   // v = yd/s a man leaving the field sprints at; inPad = yd past a sideline that still counts as inside the field (a sub there is seated at once, never walks or sits on the field); fast = x speed while a banner / the 4th-down or PAT choice covers the field   // skip = s of real time without a tick (a replay, banner, sim box, pause) that counts as a time skip: subs / crew move on by it (slSkipCheck)
  // help-up (host, slHelpPick): a player knocks a sideline person down -> one outcome, weights w (help = he helps him up, sorry = a swerve by without stopping, ignore,
  // other = a nearby staff member / bench man walks over (within otherR yd, there in time), self = up on his own). opp = x help for the other team's people, neutral = x help
  // for crew / cameras / vests; hurry = x ignore in a late close game (lateS(late) s left, within close points) or right after a big play. dwHelp / dwMax = extra s on the turf
  // while a player / a walker gets there; walk = YD/s a helping player steps over; ooh / cheer = crowd (oohSfx on the hit, crowdPop on the pull up)
  help: { w: { help: 0.4, sorry: 0.17, ignore: 0.13, other: 0.18, self: 0.12 }, opp: 0.2, neutral: 0.75, hurry: 3, late: 120, close: 8, otherR: 7, dwHelp: 0.6, dwMax: 2.4, walk: 4.5, ooh: 0.15, cheer: 0.16 },   // ooh = the crowd's small ooh at a knockdown, cheer = the volume of a short, local cheer when he is helped up (never a full crowd pop)
  tvOut: 2.4, tvHold: 4,                          // TV timeout official: yd onto the field he walks in a timeout / at a quarter break / s he stands there (tvSignal)
  flashLen: 0.14, flashSpread: 1.5,                 // camera flashes: s one burst lasts / s the bursts of one moment are spread over
  anim: { near: 99, far: 99, nearTouch: 14, farTouch: 6 },   // most standing people kept animated a side (the nearest the camera's middle; the near / far sideline from the camera): the rest hold their idle pose (one baked cell, no bake a frame); the far side's live ones idle at liteHz. Walkers, hits and routines are never held
  liteHz: 15,                                       // performance mode: the bench's poses are sampled at this rate
  crewTp: 3,                          // the chain crew's own walking speed (YD/s) / yd past the screen's edge that still counts as on camera (both ends off camera = they are just put there)
  walkDelay: 0.6, walkSpeed: 4, walkMax: 6, park: 4,   // s after the play is set before the crew walks / walking speed of anyone going back to his spot, the crew too (YD/s) / longest walk in s (a last resort: they followed the play, so walks are short) / goal to go: poles parked this many yd behind the box
  stagger: 0.08,                                    // s between squad members starting a routine
  lodLo: 34, lodHi: 70, lodTouch: 1.3, liteLod: 1.5,   // on-screen figure px below which: silhouette / mid detail; x on touch / performance mode
  sortRange: 2.2, exMax: 26,                        // yd: an out-of-bounds player this close is drawn in the right order against a person; most such people
  col: [{ along: 0.32, across: 0.28 }, { along: 0.32, across: 0.28 }, { along: 0.34, across: 0.3 }, { along: 0.34, across: 0.3 }, { along: 0.38, across: 0.32 }, { along: 0.3, across: 0.26 }],   // oval collider per kind (pole, box, coach, staff, bench, cheer), YD x figK
  poleR: 0.12, poleHand: 12.1,                                   // sprite units from the holder's feet to his stick (the STICK marks the spot: he stands this far beside it; the collider uses it too)
  // the crew during a play (host, slCrewLive): every think s, in any live state with the ball gain+ yd past the line (a run, a catch and run, a return), the box man and
  // the judge walk with it, re-aimed when the ball is step yd further on; the two stick men drift too once a first down is certain (the ball past the line to gain)
  live: { think: 0.4, gain: 2, step: 2 },
  // getting out of the way (slAvoid, every think s): a player within band yd of a sideline, heading at it faster than v yd/s, is looked ahead s; people within r yd of where he will
  // cross hop aside (hop yd along the sideline, back yd away from the field), each after his own reaction [from, to] s; late = s into a hop he can still be knocked down
  avoid: { think: 0.1, band: 4, v: 2.5, ahead: 1.0, r: 2.2, hop: 1.0, back: 0.7, react: [0.02, 0.22], late: 0.12 },
  bumpV: 3.2, downT: 1.4, hitCool: 1.0, hitD: [0.35, 1.1, 0.9, 0.3],   // YD/s a stagger turns into a knockdown / s on the turf / s between reactions / yd moved by bump, knockdown, hop aside, pole tilt
  sfxCool: 0.6, sfxVol: 0.35,                       // knockdown thud: s apart at most / x the tackle clip's volume
  // props (07-drawing, `// --- sideline props`: statics, pre-rendered sprites). Where they stand = SL_LAY
  markerD: 1.3,                                     // yd past the sideline the orange 10-yard markers stand
  propQ: 2, propWobble: 0.9, propTip: 0.3, splash: 0.9, propCool: 1.2,   // s a bumped prop rocks / takes to tip over / its splash lasts / between reactions
  bin: 6,                                           // yd per collision bucket along a sideline (slCollide only tests what is in the player's bucket)
  prof: false,                                      // log the draw / collider cost (averaged over 120 frames) to the console
};
// injury exits (07-drawing, `// --- injury exits`): how a hurt player leaves the field in a live game. Speeds in YD/s, times in s, cart spots in sprite units.
// delay = after the call before anyone moves; jog = trainers running out; walk = going back / the driver to his cart; limp = a minor one, on his own feet;
// help = a moderate one, an arm over each trainer; cart = the medical cart; tend = trainers down beside him first; lift = getting him onto the cart;
// unload = the cart stopped at the tent; cartGap = yd behind him (up the screen) the cart stops; seatX / seatH = the driver's seat ahead of the cart's middle / its height;
// bedX / bedH = the back of the cart; kneeYd / kneeMax = players this close take a knee for a severe one (the nearest few); fade = s the on-field player
// takes to fade out when the exit is not shown (performance level 2, sideline people off); col = the moving cart's collider half-sizes (yd); benchYd / benchD = where a
// minor one ends up standing; door / inD = yd past the sideline of the spot in front of the tent / inside it
// cameramen (07-drawing, slCamTick / slAim): they follow the play with the camera, not their legs. spots = [home yard line, from, to] of each one's stretch (the last = the
// rail dolly); arc = yd along the sideline the ball can be off a man before he walks; keep = yd he stops short of level with it (+ his own 0..keepVar);
// react / swing = s before a camera starts to turn / the turn takes (each man gets his own, in range); over = how far a turn overshoots (0 = none); dead = rad the aim
// can be off before he corrects it; err = rad each man's aim sits off the ball; walk / dolly = top speed in YD/s (eased in and out; no running);
// delay = s he waits before walking; think = s between looks at the play
// the bench runs along with a carrier (slRunAlong, 07): he is within yd of his own bench's sideline, gap yd clear of every opponent, running toward the goal at
// over speed yd/s with minLeft yd or more to go; up to n standing bench people / staff, stagger yd apart level with the goal line, at v yd/s; hold = s they stay there
SIDELINE.runAlong = { yd: 8, gap: 4, speed: 5, minLeft: 12, n: 5, stagger: 0.8, v: [6, 7.5], hold: 4, stopYd: 25 };   // stopYd = they run no farther than this many yards from the goal line they run toward (their end of the bench area: the 25), then jump until the whistle
const CAM_MAN = { spots: [[20, 5, 35, 1], [80, 65, 95, 2], [7, -6, 16, 2], [93, 84, 106, 2], [50, 24, 76, 1]], arc: 9, keep: 2.5, keepVar: 2, react: [0.2, 0.5], swing: [0.4, 0.7], over: 1.3, dead: 0.07, err: 0.07,   // (4th = performance tier)
  walk: 1.9, dolly: 1.1, delay: [0.5, 1.5], think: 0.25,
  // end-zone crews (behind each end line, between the post pads and the end wall): back = YD past the end line; ys = their spots across the field (share of the width, the far
  // end mirrored); span = share of the width each may drift; arc = YD the ball can be off across before he steps; walk = YD/s; react = s before a reaction;
  // runAt / runY = a carrier heading in this many YL from the end line and YD across: he kneels; backAt = this close: he backpedals backYd YD for backT s;
  // run = carrier speed toward them (YD/s) that counts as heading in; duckV / duckX = a field goal / PAT flying at them faster than duckV YD/s within duckX YL of the end line: that end's crew ducks
  ez: { back: 3.3, ys: [0.19, 0.25, 0.77], edge: { ys: [0.06], back: 2.4, tier: 1 },   // edge = the corner crews at both ends (ys from the near sideline, mirrored for the far one: one at each corner), closer in (back yd) so the stands' corner arcs stay clear, a lower lite tier
        span: 0.06, arc: 4, walk: 1.2, react: [0.05, 0.3], run: 3, runAt: 18, runY: 9, backAt: 5, backYd: 0.9, backT: 1.6, duckV: 6, duckX: 35 } };
// (cart spots are in the cart sprite's own units, x from its middle toward its nose: seatX / seatH = the driver; bedX = where the hurt man's feet go (he lies along the bed, head toward the cab),
// bedH = the deck's height; trX = where the two trainers sit on the bed for the ride back)
const INJURY_EXIT = { delay: 0.5, jog: 7, walk: 3.4, limp: 2, help: 2.6, cart: 7, tend: 1.3, lift: 1.8, unload: 1.2, cartGap: 0.9, seatX: 13, seatH: 6, bedX: -25, bedH: 12, trX: [5, -22],
  kneeYd: 6, kneeMax: 5, fade: 1.1,
  // any injury timeout: kneeAll = every free man on the field (both teams) takes a knee facing him (false = only the old severe-injury few: kneeYd / kneeMax), each up to kneeDelay s late;
  // once he is up and leaving (or the cart moves off) they stand and clap clapSecs s (clapRate claps a s, clapVol = the clap sound, clapCrowd = the crowd's applause level); upPad = s it waits when no exit is shown
  limpStride: 0.55, walkStride: 0.75, hang: 0.45,   // the hurt man drawn as himself walking off: leg swing x (limping / helped or walking), head hung (p.hang)
  kneeAll: true, kneeDelay: 0.6, clapSecs: 2.5, clapRate: 2.4, clapVol: 0.3, clapCrowd: 0.45, upPad: 3.5, benchYd: 44.4, benchD: 2.6, door: 2.6, inD: 3.4 };
const figX = (p, x) => x * figK(p);                                    // a sideways offset tied to a spot on the old body -> that spot now
const QB_EDGE = 0.4 * YD;   // half his drawn body width (old-figure units, through figX): any part of him past the line of scrimmage = no throw
const figZ = (p, z, t = FIGURE.tall) => (FOOT + z) * figK(p) * t - FOOT;      // same for a height (z) on his body (scaled up from his feet; t = figT(p) where it is only drawn)
// his drawn height (looks only, never figK: play reads that): his height over his position's average (BODY_AVG, p.grp or a menu man's p.group) x htIn,
// clamped to htMax. figT = the stretch drawPlayer gives him (the NEW PLAYER figure draws through it too)
const figHt = p => { const B = p && p.ht > 0 && BODY_AVG[p.grp || p.group]; if (!B) return 1; const d = (p.ht - B.ht) * FIGURE.htIn, M = FIGURE.htMax; return 1 + (d > M ? M : d < -M ? -M : d); };
const figT = p => FIGURE.tall * figHt(p);
const figReach = (p, r) => S * figK(p) * (FIGURE.tall * (r / S + 14) - 14);   // a reach along a laid-out body (dives: stretched from the feet end)
const Y_MIN = -FOOT, Y_MAX = FW - FOOT;   // feet on the sidelines

// Speeds are roughly NFL-real. OFF_K / DEF_K scale every offensive / defensive speed and acceleration (the
// positions keep the same ratios within each side); they bring corners and receivers about level.
const OFF_K = 1.02, DEF_K = 1.0;
const WR_TOP = 9.5 * YD * OFF_K;
// weekly awards (Offensive / Defensive Player of the Week): pay = credits to you when your player wins; wOff / wDef = x score by position (keeps QBs from winning every week);
// off / def = points per stat (yards, TDs, takeaways...); awardKeep = most history entries kept
const AWARD = { pay: 2, wOff: { QB: 0.8, RB: 1, WR: 1, TE: 1.1 }, wDef: { DL: 1, LB: 0.9, CB: 1.25, S: 1.1 },
  off: { py: 0.04, pt: 4, cy: 0.1, ct: 6, ry: 0.1, rt: 6, rc: 0.2, kt: 6, ut: 6, pi: -3, fl: -3 },
  def: { sk: 4, ic: 6, tfl: 2, tk: 0.7, dt: 8, pd: 1.5, ff: 3, fr: 2 }, awardKeep: 200 };
const WR_ACCEL = 18 * YD * OFF_K;
const CATCH_REACCEL = { time: 1.5, accel: 2 };   // just caught it (slowed for the grab): acceleration x this for this many seconds
const CATCH_TURN = { plant: 0.4, v: 2, turn: 0.1, tuck: 0.5 };   // caught turned back to the QB: yd/s top while he pulls it in (planted), then yd/s top for turn s while he turns to face downfield (from `tuck` of the way through the pull-in); only then he accelerates (updateCarrier)
// fewer broken tackles right after a catch: for win s the plain break odds x plainK and a move's (juke / spin / truck / stiff arm) x moveK, easing back to 1 by the end;
// awr = the share of the window and of that cut a top-awareness catcher gets back (average and below get all of it)
const CATCH_BREAK = { win: 1.0, plainK: 0.35, moveK: 0.55, awr: 0.5 };
// fast players get up to speed much quicker: acceleration x (1 + ACCEL_SPD.k x (speed multiplier - 1)), clamped to [min, max]
const ACCEL_SPD = { k: 5, min: 0.6, max: 2.3, hi: 14 };   // hi = extra burst for above-average speed (x (rel-1)^2), so the top speed tiers pull away in acceleration
const LAT_SPD = { k: 2.5, min: 0.75, max: 1.4 };   // SPEED also sets how fast he turns / moves sideways (steer): x 1 + k * (rel - 1), clamped
// a faster player also gets off the line faster: the speed he starts with from a standstill (and an extra push while he's still slow)
const START = { speed: 1.2 * YD, k: 6, launch: 0.35, push: 4, def: 1.2 };   // def = defenders change direction / accelerate this much quicker
const startSpeed = p => Math.max(0, START.speed * (1 + START.k * ((p.spdRel ?? p.spdMult ?? 1) - 1)));
const RB_SLOW_ACCEL = { per: 2.5, max: 1.4 };   // a back with a low SPEED rating gets this much more burst: +per for every 1.0 his speed is under average, up to x max (he reaches his top speed sooner, not a higher one)
const rbSlowAccel = p => p === rb ? Math.min(RB_SLOW_ACCEL.max, 1 + RB_SLOW_ACCEL.per * Math.max(0, 1 - (p.spdRel ?? p.spdMult ?? 1))) : 1;
const accelK = p => { const r = (p.spdRel ?? p.spdMult ?? 1) - 1; return Math.max(ACCEL_SPD.min, Math.min(ACCEL_SPD.max, 1 + ACCEL_SPD.k * r + ACCEL_SPD.hi * Math.max(0, r) ** 2)); };
// One speed scale for QBs, RBs, WRs, TEs, LBs, CBs and safeties: a SPEED rating means the same top speed at any of those
// spots (15 = at15, each point under it perPt slower), wherever the man lines up (a TE at fullback, a corner returning a kick, a
// linebacker covering one). Linemen (OL / DL) and kickers keep their within-position scale. rbBoost = x for backs (1 = the same as everyone)
const SPEED_ABS = { at15: 10.1 * YD, perPt: 0.03, rbBoost: 1, groups: ['QB', 'RB', 'WR', 'TE', 'CB', 'S', 'LB'], cap: 16 };   // cap = the most SPEED points anyone runs at, after every boost (spdCapTop: effTop / steerTop); upgrades stop there too (spdCapped)
const WR_RECOVER = 0.6;        // per second: a receiver's jam slowdown wears off this fast once he's free
const CUT_SLOW = 0.5;          // speed kept through a hard cut
const CUT_REACCEL = { accel: 0.65, base: 0.15, sharp: 0.35 };   // after a cut: accel multiplier, and seconds of it (sharper = longer)
const WR_READ = 0.3;           // seconds before the target locates the ball
const QB_SPEED = 8.5 * YD * OFF_K;
const QB_RUN = 8 * YD * OFF_K;
const QB_POCKET_ACCEL = 21 * YD * OFF_K;   // how fast the QB's velocity can change in the pocket (a full reversal takes about 2/3 s)
const RB_RUN = 9.4 * YD * OFF_K;
// ball carrier steering: W/S + A (or + Shift) runs angle degrees off straight ahead; W/S alone runs
// lateral degrees off straight ahead (a shallow diagonal); heading swings at turn rad/s
const JOYSTICK = { angle: 25, lateral: 62, turn: 11 };
const CARRY_FWD = Math.cos(JOYSTICK.lateral * Math.PI / 180);   // the least upfield share of any back's heading, yours (the lateral diagonal) and the computer's (rbFwd)
// catch looks (05 catchLookOf, decided in the step every step): under run yd/s he is settling -> 'turn'; running with the throw (cos over across) -> 'over'
// when it meets him no more than short yd behind where he'll be, else 'back' within side yd of a sideline / 'turn'; cos under -back = coming back -> 'turn';
// in between -> 'across'. A new look must hold hold s before he takes it; blend = s the drawing eases from the old look (catchLookT).
// Within a look: a ball more than wide yards off his path -> arms out to that side; body = chance he cradles it into his chest (bodyBullet on bullets), else hands
const CATCH_LOOK = { bulletOver: 0.33, overDrop: 70, behind: 0.6, wide: 1.1, body: 0.3, bodyBullet: 0.55, run: 3, across: 0.55, back: 0.2, short: 0.6, side: 4, hold: 0.12, turnHold: 0.3, keep: 0.25, keepDrop: 15, blend: 0.25,
  attack: 0.45, attackYd: 1.5, attackShort: 0.5 };   // attack = chance he attacks a ball he could also take over the shoulder (not led attackYd or more, or chest high and up); short of attackShort yd he turns to it
// the ball's height at his body when it gets there (sprite units over his feet, catchBand): over head = 'high', over chest = 'chest', over knee = 'waist',
// else 'low'; hyst = the margin a band keeps once he is in it
const CATCH_BAND = { head: 38, chest: 24, knee: 11, hyst: 2 };
// over-the-shoulder catches: chance he basket-catches it in tight to his body (else hands up high).
// The basket keeps keep x his top speed through the catch and cuts big-hit knockouts x ko;
// the hands-up version leaves him handsUpKeep x his speed
const OVER_BASKET = { chance: 0.5, keep: 0.95, ko: 0.45, handsUpKeep: 0.8 };
// a defender near the catch point throws his hands up to tip it in the last tip seconds of the throw
const TIP_ARMS = { time: 0.55, range: 3.5 * YD, raise: 6 };
const LEG_SWING = 0.6;         // running: thigh swing (radians each way)
const AFTER_JUMP = { window: 1.0, miss: 0.45 };   // a receiver who caught it leaping: for window s after landing, broken-tackle odds x miss
// leg cycle: rate = rad/s per yd/s of speed (min / max rad/s); swing x speed / full (never under ampMin)
const STRIDE = { rate: 2.4, max: 30, ampMin: 0.2, full: 9 * YD, smooth: 14, gsmooth: 25, teleport: 40 * YD, start: 1.5, freeRun: 3.5, stop: 0.3, go: 0.7 };   // (stop / go = the ground speed (YD) under which a striding man stands, and over which a standing one strides again: a band, so a speed hovering at one line never flicks single strides in)   // (gsmooth = how fast his measured ground speed settles (1/s), teleport = a frame jump above this speed is a reposition, not running, start = the speed (YD) at which a still man is flagged running, freeRun = the speed (YD) above which a man flagged as locked up is really running free)   // rate = leg cycle (rad) per yard of ground, ampMin/full = swing at a crawl / at this speed, smooth = swing easing (1/s)
// player movement looks in a play (LOOKS ONLY: never an odds, speed, timing or result; drawn in 07's gaitCalc). on false = today's frames exactly.
// pad = pad level 0 tall .. 1 lowest (one eased number a man); sink / lean in sprite units / radians; view = the raised sideline camera's foreshortening
const GAIT = { ease: 0.12, padRate: 1.5,   /* pad units a second a man in a block may change his pad level / block lean by, on top of the ease */ sink: 4, lean: 0.18, kneeLo: 0.15, kneeHi: 0.55, swingLo: 0.6,
  view: { drift: 4, turn: 0.6, sy: 0.82, swing: 0.4, sway: 1.2, lift: 1.0, kick: 0.9 },   // (drift = yd/s a ball carrier's speed counts as at least when its up / down share turns his view; turn = torso turned to the camera coming at it, sy = body shortened, swing = thigh scissor kept, sway = shoulder rock / step, lift = extra knee lift at the camera, kick = heel kick going away)
  run: { top: 0.85, acc: 0.6, accPitch: 0.18, accSwing: 0.7, slowLean: -0.1, slowPad: 0.5, topPad: 0.1, stand: 0.25, done: 0, accK: 2.5, bank: 0.06, bankY: 1 },
  back: { min: 1 * YD, pad: 0.75, lean: 0.14, swing: 0.45, rate: 1.35, knee: 0.3, rise: 0.35, flip: 0.18, drive: 0.25, drivePitch: 0.2 },
  shuf: { pad: 0.7, cross: 0.5, crossSp: 4 * YD, spread: 1.6 },
  cut: { sink: 1.3, ang: 1.57 },
  wr: { rise: 6, lo: 0.6, hi: 0.15,
        brk: true, brkPad: 0.72, sinkT: 0.22 },   // a receiver's square / stop break plants and drives (gDr) and his pads sink to brkPad through the chop steps (sinkT s after the last)
  stum: {  },
  pos: { olPass: 0.7, olRun: 0.9, pull: 0.4, dl: 0.85, dlRush: 0.4, dlGetOff: 0.4, dlFight: 0.2, lb: 0.7, saf: 0.3, tackle: 0.8, tackleYd: 3 * YD, rbWait: 0.4, rbOpen: 0.1, stalk: 0.7, qb: 0.15, qbBounce: 1, qbHz: 3 },
  // (dl = a DL's stance / get-off pad for his first dlGetOff s after the snap, then dlRush while he rushes free; goalS = s after the snap the goal-line / short-yardage pad still applies, linemen and backs only)
  sit: { goal: 0.15, goalS: 0.4, goalYd: 3, shortYd: 2, tired: 0.2, tiredAt: 0.5, tiredCut: 0.7, wetSwing: 0.85, wetCut: 0.8 } };
// the computer QB's pocket moves (QBP.mv, 06), LOOKS ONLY, drawn through gaitCalc's channels gQc / gQh / gQp / gQf (07). climb: pad = tall pads, pitch = rad back
// (chin up), knee = extra knee lift (firm steps), swing = x the thigh scissor; hitch: hop = sprite units up, rock = rad forward at the top of the hop-step;
// plant: sink = units the hips drop as the back foot digs in, wide = units the back foot goes out, coil = rad the shoulders turn back, ease = s (the plant is
// shorter than GAIT.ease); unset: a throw with feet not set past min falls away, lean = rad back at full; flush: pad, pitch, raise = units the ball comes up in both hands
const QB_LOOK = { hold: 0.15, pump: 0.4, moveRaise: 0.8,   // (hold = s a change of the QB's hold blends over; moving: the ball rises moveRaise and pumps pump sprite units at full speed, never one-handed; the hold itself: QB_HOLD in 07)
  throwT: { whip: 0.3 },   // (the set throw's legs on throwK: the front foot steps by whip, then the back foot comes through)
  climb: { pad: 0.05, pitch: -0.06, knee: 0.7, swing: 0.8 }, hitch: { hop: 1.6, rock: 0.16 }, plant: { sink: 1.2, wide: 1.4, coil: -0.1, ease: 0.03 },
  unset: { min: 0.3, lean: 0.3 }, flush: { pad: 0.15, pitch: -0.05, raise: 2.5 } };
// block looks (prompt B; `// --- block looks` in 07). Sprite units on the other man unless noted.
//  chestY / plateX = his chest plate: height on his body, in front of his middle toward you; handH = the two hands apart on it (thumbs up, inside)
//  punch = s from cocked at the ribs to full length on first contact (fit = a run fit's: the second step lands with the hands), cock = share of the reach at the start,
//    jolt = how far the man he punches is knocked back (units), joltS = s it lasts; drive / lose = pair speed toward / away from his man (px/s) that reads as driving / giving ground
//  fight = hand re-fits a second in a stalemate (one hand off at a time), fightK = how far a hand comes off; low = a bull rusher's hands under the pads
//  feet: wide = hips apart in a stalemate, chop = lift of the choppy steps, dig = feet back while driving (rad), drive = his step swing, anchor = base when giving ground,
//    sit = feet out in front (rad) sitting down on a bull rush, hop = the sliding hops, kick = the kick-slide's back step, drag = the inside foot following, set = kick-slide base
//  pad / pitch = pad level (0 tall .. 1 low, into GAIT's gPad) and lean per mode; fleck = chance a driving step throws a turf fleck (particles only)
// rush / block move looks (07 RLOOKS): lost = s still to his shed that shows a stoned attempt; seatZ = strength z edge that puts a beaten blocker on his seat;
// stickV = the blocker's own yd/s at his man that makes a block arrival a stick hit; lost only after RUSH.switchAt s on the block; cutAcross = |cos| under which a cut is the scoop across his path; meetZ = the man's strength + weight edge that meets a stick block; rulerYd = by the sideline; piv = lean pivot (sprite y)
const RL_TUNE = { lost: 1.0, seatZ: 1.2, cutAcross: 0.5, meetZ: 0.8, rulerYd: 2, piv: 8, stickV: 5.5, blend: 0.12, minGap: 0.15 };   // blend = s a rush / block look eases in from his pose and out to standing; minGap = s left at which the same look may restart (before that a repeat try keeps it playing)
const RUSH_EXIT = { yd: 0.9, hold: 0.1, holdV: 0.8, acc: 45, peak: 1.3, peakS: 0.8, plain: 0.6 };   // hold s in place (holdV yd/s) while the move plays, then acc yd/s^2 up to peak x rush speed for peakS s; plain = share of the swim look a no-name win's shed gets   // a pass rusher who wins with a named move leaves off the blocker's shoulder this many yd to the side the move went, then turns for the QB
const BLOCK_LOOK2 = { chestY: -8, plateX: 2.5, handH: 1.6, punch: 0.12, fit: 0.24, cock: 0.35, jolt: 1.2, joltS: 0.1, drive: 0.9 * YD, lose: 0.6 * YD,
  fight: 1.1, fightK: 2.2, low: 3, range: 1.15,   // range = x BLOCK_RANGE a man may be from his blocker and still be drawn in the block look (the look ends at the shed: no hold, no nearest-man fallback)
  feet: { wide: 2.6, chop: 0.22, dig: 0.3, drive: 0.32, anchor: 3.2, sit: 0.28, hop: 0.12, kick: 0.45, drag: 0.2, set: 2.4 },
  pad: { fight: 0.7, drive: 0.8, lose: 0.95, set: 0.72 }, pitch: { fight: 0.05, drive: 0.24, lose: -0.14, set: 0 }, fleck: 0.35,
  smooth: 0.25, leaveK: 0.5, hold: 0.35 };   // (blocks fix) the mode reads the push eased over smooth s (draw clock), leaves drive / lose / kick-slide only under leaveK x its enter number, and holds each mode at least hold s; the lean eases through gPi like the pad
const LEG_KNEE = 1.1;          // running: extra knee fold on the forward swing (radians)
const SL_GAIT = { lod: 0, still: 1.2, knee: 0.5, arm: 0.85, el: 1.2, bob: 0.6, lean: 0.12 };   // sideline walkers / runners on the players' leg cycle (STRIDE, LEG_SWING, LEG_KNEE): from this SL.lod up; swing fades in over the first `still` yd/s; knee x LEG_KNEE, arm swing / elbow bend (rad), run bob, lean at full swing
// kickoff kick: the leg swings through in time s (kickK 0..1), comes back down by done; the kicker carries
// on past the tee at follow yd/s (or 0.8x his run-up speed), slowing at decel yd/s^2
const KICK_ANIM = { time: 0.28, done: 1.6, follow: 7 * YD, decel: 5 * YD };
// ball tracking (both sides): settling under it (within settle yd) he waits only once within stand yd, else keeps stepping to it; receivers start tracking a throw after WR_READ x read; one who's run past the spot by
// more than overrun yards turns back for it; on a loose ball he steers at looseAccel; defenders aim for the earliest
// point on the ball's path they can reach at def x their top speed
const TRACK = { settle: 1.2, stand: 0.4, read: 0.6, overrun: 0.8, looseAccel: 11 * YD, def: 1.0 };
// reading a pass in the air (receivers and the back seven; helpers at `// --- ball tracking` in 05). Skill 0-1 = 0.5 + k x (catching x w.ctc
// + awareness x w.awr + coverage x w.cov, each as a rating z-score; a man only has the ones his position has).
//  read = how much skill moves the time before he locates the ball (x 1 -/+ read); blind = extra s for a receiver running away from the passer
//  err = most yd a poor tracker misjudges the landing spot by (full on throws of errDeep+ yd, x errBullet on bullets; `along` = share of it
//    along the flight line: depth is what gets misjudged); lock = share of the flight by which a [great, poor] tracker has it dead on
//  turn / start = s lost reversing at full speed / starting from a standstill
//  early = s he'd be waiting at the landing spot before he works back to the ball instead; margin = s to spare at the spot he picks;
//    come = x his catch height the ball must be under there; from = no meeting it before this share of the flight; ease = how fast the spot moves (1/s)
//  gather = yd out from which a man who's early smoothly slows into the catch (down to BALL_MEET.ease)
//  mom: rate = rad/s a receiver at full speed can swing his heading toward the ball (x agility, faster when slower), brake = share of his
//    top speed a second he sheds planting for a reversal, min = yd/s under which he just turns
const BT = { k: 0.16, w: { ctc: 0.6, awr: 0.4, cov: 0.4 }, read: 0.35, blind: 0.1, err: 2.4, errDeep: 30, errBullet: 0.4, along: 0.75, lock: [0.4, 0.85],
             turn: 0.35, start: 0.12, early: 0.25, margin: 0.1, come: 0.85, from: 0.35, ease: 7, gather: 4, mom: { rate: 4.5, brake: 1.6, min: 2 } };
// defensive overhaul: QB's eyes. Zone DBs / LBs looking at the QB read the area his aiming arc points at (YOUR QB only: the computer's QB has no aim
// before his release). shade = most yd he leans (x k of the way from his spot to his guess), only when the guess is within far yd of his spot; his guess =
// the true spot + an offset of errMin + err x (1 - skill) yd (skill = COVERAGE through CPU AWARENESS), eased over lag s, trusted after dwell s, the trust reset
// when the aim jumps over jump yd in a frame. On the throw: break time x (1 - react) when it lands within near yd of his guess, x (1 + wrong) past wide yd
// receivers read their QB (qsAdjust from runRoute). While the reticle is up (your aim, or the CPU QB's
// eyes CPU_EYE), a man inside the cone (cone deg by AWARENESS, near = yd from the reticle) with his head round adjusts: bend = yd he leans toward it (1 -> 4 by
// awareness, rate yd/s), park = s the reticle sits still before he sits in the hole (holeYd) / takes the back shoulder (bs odds), wrong = chance a read goes
// the wrong way (small, a '?'), chemK = x the cone with CHEMISTRY, uncovYd = nobody this close at the snap = he looks at once, scramble drill: deeper than
// scrDeep yd comes back, shorter than scrShort goes deep, scrFreeze = chance a low-awareness man freezes
const QB_SYNC = { afterYd: 2.5, lookCos: 0.55,   // afterYd = yd past the end of his stem before he reads your reticle; lookCos = he reads it only while running no more than this straight away from the QB (or with his head snapped round)
  cone: [10, 26], near: 5.5, settle: 0.4, bend: [1, 4],   // (near 9 -> 5.5 yd and settle = s the reticle must sit still before he leans: only the man the reticle is on adjusts; settle 0.2 -> 0.4, park 0.45 -> 0.9, holeYd 3 -> 2, bs 0.2-0.8 -> 0.08-0.4: a sit is rare and needs the reticle held still)
  rate: 3, park: 0.9, parkYd: 1.5, bs: [0.08, 0.4], wrong: 0.04, chemK: 1.4, uncovYd: 6,
                  scrDeep: 12, scrShort: 6, late: { minYd: 12, bend: [0.5, 1.5] } };
const CPU_EYE = { on: false, x: 0, y: 0 };
// the computer's offense (`// --- the computer's offense v2` in 06; on false = aiPre / aiTarget / aiPocket / aiWantsRun / aiAudible as before).
// set = s to the top of a 3 / 5 / 7-step drop (the call's drop), readS = s a read by awareness (low .. high, / CPU QB DECISIONS), clock = s after the last read
// before nothing is there, lookOff = s an aware QB (past lookOffAwr) holds the deep safety first, bar = separation (yd) a read needs (need = - on 3rd & long /
// pre = awareness (0-1) each step at the line needs (box, safeties, corners, blitz, man/zone, audible), box = men in the box that flip a run to a pass,
// soft = yd a corner off = hitch alert, scrDrift = yd the QB drifts back on a screen. Game plan (game.ocG): stapleK = x a staple's weight, shelve = x a concept
// stopped twice (until the half), repeat = x the same concept twice running, paK / scrK / quickK = x play action / screens / quick game after two good runs /
// two blitzes seen, huntK = odds the hunted man's receiver is read first, stopYd = a gain under this = stopped. types: scrambler / gunslinger / manager steps.
const CPU2 = { deepShot: 0.3, deepRouteYd: 15,   // deepShot = share of dropbacks where the deepest route (its last point deepRouteYd+ past the line) is the first read
               set: { 3: 1.2, 5: 1.8, 7: 2.5 }, readS: [0.5, 0.28], clock: 2.5, lookOff: 0.25, lookOffAwr: 0.65, bar: { base: 3.8, need: -0.5, lead: 0.6 },   // (tuned: tools/bench/offjob/cpuoff.js; 2.3 -> 3.8 = REAL=1 3-star picks 11.3% -> 6.2%)
               hotErr: 1.6, misread: 0.05, pre: [0, 0.3, 0.45, 0.4, 0.55, 0.5], box: 8, soft: 7, scrDrift: 2.5,
               stapleK: 2, shelve: 0.05, repeat: 0.15, paK: 2.5, scrK: 2.2, quickK: 1.6, huntK: 0.6, stopYd: 2, types: { scr: 1, gun: 0.8, mgr: 0.8 },
               // cone = full width (deg) of what his eyes keep fresh, unaware .. aware (outside it he reads where he last saw them); place = yd: back shoulder (YL shorter),
               // away from a closing man, toward the hole vs zone, near = the cover man must be this close; userGap = an aware QB reads the spot your defender left;
               // slideAwr = the line slides to the best rusher; stayIn = shown blitzes this game before the back / TE stays in; shellYd / shellAwr = the shown shell (safeties deeper than shellYd past the line count as deep) and who sees past it
               cone: [50, 120], place: { bs: 1.5, away: 1, hole: 0.7, near: 2.5 }, userGap: { awr: 0.6, yd: 6, out: 1.5 }, slideAwr: 0.5, stayIn: 3, shellYd: 10, shellAwr: 0.8 };   // the computer QB's eyes: what receivers and defenders read when he has it
// blitz points (bptReset from awrReset, drawn in drawAwareness): before the snap each receiver / tight end / back checks defenders on his
// side within yd (lateral) and depth yd; right = base + per x awareness (- dcShave per star of the DC over 3); a hidden blitzer (dsgHide) only for men past
// hideAwr (x hideK), a bluffer (dsgFake) draws a false point from unaware men (x fakeK); delay = s before he points (early aware .. late)
const BLITZ_PT = { yd: 9, depth: 8, base: 0.35, per: 0.55, hideAwr: 0.6, hideK: 0.6, fakeK: 0.7, dcShave: 0.03, early: 0.2, late: 1.6 };
// blitz walk plans (BLITZ_WALK, played by bwWalk in 03): every real blitzer AND bluffer picks one pre-snap walk from the same table, so the look alone never tells.
// w = weights by role (mug = walks into the gap early and stands, creep = holds then edges up late with a sideways shuffle, roll = a safety drifting down
// late like a rotation, none = never moves, sugar = walks up, sits sugarSit s, backpedals to his spot); sharp = x a weight for a sharp man (COVERAGE x DC stars).
// Delays: ARRIVAL slots gap s apart (+ jit) in a hashed order (muggers first, creepers / rollers last), creepLate / rollLate added; speed yd/s; gapX / mugX = yd off the ball of his gap spot; creepShare = share of the
// way a creeper edges up; rollX = a roll stops this deep; backK = x speed backing out; stopYd = a walker is there inside this, easeYd = he slows over the last
// stretch (never under easeMin of his pace); look = the drawn life at his spot (07 bwLook: a mugger rocks heel to toe on his toes, a creeper leans in slowly)
const BLITZ_WALK = { w: { lb: { mug: 3, creep: 4, roll: 0, none: 2, sugar: 2 }, s: { mug: 1, creep: 2, roll: 4, none: 2, sugar: 1 }, cb: { mug: 1, creep: 4, roll: 0, none: 3, sugar: 1 } },
  sharp: { mug: 0.6, creep: 1.4, roll: 1, none: 1.5, sugar: 1.8 }, delay0: 0.25, gap: 0.9, jit: 0.2, creepLate: 1, rollLate: 0.6, speed: [1.6, 3],
  gapX: { lb: 2, s: 3.5, cb: 2 }, mugX: { lb: 1.7, s: 2, cb: 1.7 }, creepShare: 0.55, rollX: 7, sugarSit: 0.7, backK: 0.6, stopYd: 0.12, easeYd: 0.5, easeMin: 0.2,
  look: { mugHz: 1.1, mugLean: 0.08, mugBob: 0.4, creepHz: 0.6, creepLean: 0.16, creepSink: 0.7 } };
// the QB calls the blitz BEFORE the snap (qbCallTick in 03): each back-seven man is rolled once, BLITZ_PT.early..late s (QB awareness) after he first shows;
// a no-tell blitzer is rolled after noneT s (x DCALL.dis.hideRead). A read = BLITZ!, the QB points, the back's art redraws as a pickup (he keeps his spot)
const BLITZ_CALL = { noneT: 2.4 };
const BW_KEYS = ['mug', 'creep', 'roll', 'none', 'sugar'];
const bwH = (a, b, s) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, -2048144777)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };   // (0..1 hash, never Math.random)
const QB_EYES = { shade: 1.5, k: 0.35, far: 7, err: 5, errMin: 1, lag: 0.3, dwell: 0.35, jump: 4, react: 0.08, wrong: 0.05, near: 3, wide: 8 };
// route reads (a sharp cover man diagnoses the route + concept and commits; read in 05 `// --- route reads`): at = share of the stem when the read lands [sharp, poor] (+- jit / 2); a read at or past commitMax never commits = plays as before.
// odds right = base + per x prSkill + seen x times this concept was called before (max 3) + dc x (DC stars - 3) + film x Film Junkie level + stem (in / out stem tells) / split (hitch-or-go stems) / dbl (double moves); con = concept on his side (2 routes of the call read right).
// zoneR = how far (x his zone radius) a zone man looks for a route to read: 0 = man coverage only (zone reads gave back the man reads' gain; 1.6 = zone reads on, under / zdeep pick which)
// thruK = before the cut he aims this share of his distance farther down the new leg (arrives running); driveS / driveYd = after the cut he keeps driving that long, aiming that far ahead of the receiver on the new leg (0 = stops on the spot; driving through stuck tighter but covered worse, -0.9 vs -2.45 comp pts vs sharp DBs, so both are 0)
// difP / difT = CPU COVERAGE difficulty (diffX('cpuCov'), 1 = no change): odds of a right read + difP x (k - 1), the read lands difT x (k - 1) of the stem sooner (hard 1.3 = +0.15 and 0.12 sooner; easy 0.7 the other way)
// manLag = x his reaction lag once read right; sitYd / thruYd = where he commits (sit on a stop, drive through a break); zoneYd = shade toward the break inside his zone (x conZoneK with the concept); biteS = false step on a wrong commit (/ agility); hitchYd = a go read as a hitch; wrongYd = a same-stem neighbour's depth error
const ROUTE_READ = { at: [0.35, 1.15], jit: 0.2, commitMax: 0.95, base: 0.25, per: 0.55, seen: 0.06, dc: 0.03, film: 0.04, stem: 0.08, split: -0.1, dbl: -0.2, con: 0.12, blind: 0.4, minP: 0.05, maxP: 0.9, manLag: 0.4, sitYd: 0.8, thruYd: 1.5, thruK: 0, driveS: 0, driveYd: 1, difP: 0.5, difT: 0.4, zoneYd: 1.5, conZoneK: 1.4, zoneR: 0, under: 1, zdeep: 1, biteS: 0.5, biteBack: 2, near: 1.2, hitchYd: 6, wrongYd: 3 };
const SPIRAL = { rate: 22, bullet: 1.4 };   // pass spin (radians/s of the laces rolling round; bullets spin faster)
const CLASP_REACH = 30;     // (sprite units) once the ball is this close to a reaching catcher his hands close around it
const CLASP_TIME = 0.28;     // seconds a receiver holds a fresh catch out front in both hands before tucking it
const KNEEL_CLOCK = 1.5;    // a QB kneel-down burns this much more runoff clock than a normal play
const KNEEL_TIME = 0.4;     // seconds to drop to a knee (touchback, holder)
const TURN_ANIM = 0.18;       // seconds a player takes to visibly turn around when he changes facing
// log = the pose pop logger (DEBUG POSE POPS; window.POSE_POPS, [POP] lines). popDeg = a body rotation jump that counts as a pop; narrow = a mirror flip is legal
// only through a frame this narrow; homeYd = a tackle dive may turn (drawn) only during its gather, at a target this far on the other side; carry = s the body
// eases from the last drawn pose into a new action's; turn = s for a full turn on his feet / in the air (lying = frozen)
// stumbles (LOOKS ONLY: how big a stumble is drawn, never its time or effect): every stumble rolls its own size from a hash (never Math.random):
const STUMBLE_LOOK = { scale: 0.7, minor: 0.42, bigOdds: 0.15,
  // each stumble gets an extremity 0..1 (how hard he was tripped: its length against its cause's base, + p.slow) and a look from STUMBLE_LOOKS,
  looks: true, force: null, libX: null, anyK: 5,   // anyK = the gait's stumble code for one set with no cause (falterK unset): its look from STUMBLE_LOOKS' cause 0, never the plain stride; force = a STUMBLE_LOOKS index pinned (tests); libX = the animation library's extremity (null = the look's middle)
  base: { 0: [0.2, 0.8], 1: [0.25, 0.9], 2: [0.2, 0.7], 3: [0.4, 1.1], 4: [0.2, 0.8] },   // per cause (falterK): stumble length in s for extremity 0 .. 1
  slowK: 0.35, jit: 0.12, hopHz: [5, 7], decay: 0.65, after: 0.35,   // slowK = p.slow's share; jit = hash wobble; hopHz = hops (catch steps) a second; decay = hop height lost by the end; after = hop height left after his main hops
  // catch steps: reach / back = the reaching / planted thigh (rad), wob = each step's reach varies by up to this share, splay = feet out wide (px); sway = the torso's rock with each step (rad),
  // swayX = its px; arms flung out for balance: armF / armB = the near / far upper arm's angle (rad, 0 = straight ahead, PI = straight back), armW = their swing with the steps, armBend; in / out = s eased in / out
  step: { reach: 0.62, back: 0.4, wob: 0.5, splay: 0.9, sway: 0.13, swayX: 1.2, armF: -0.35, armB: 3.5, armW: 0.45, armBend: -0.35, in: 0.1, out: 0.15 } };
// legs: catch (one leg reaching out, then the other, arms flung out) / cross (feet crossed into a hop) / slide (lead foot out, trail scrambling) / chop (heels digging, hopping back)
const STUMBLE_LOOKS = [
  { id: 'hitch',   k: [0, 1, 2, 3], x: [0, 0.35],   hops: 1, hopPx: 1.5, lean: 0.15, drop: 0, legs: 'catch' },
  { id: 'skip',    k: [0, 1, 3],    x: [0.15, 0.5], hops: 1, hopPx: 3,   lean: 0.22, drop: 0, legs: 'catch' },
  { id: 'hops',    k: [0, 1, 2],    x: [0.35, 0.75], hops: 3, hopPx: 3.5, lean: 0.35, drop: 0.5, legs: 'catch' },
  { id: 'lurch',   k: [0, 1, 2, 3], x: [0.65, 1],   hops: 3, hopPx: 4.5, lean: 0.6, drop: 2, legs: 'catch' },
  { id: 'nearFall', k: [0, 1, 3],   x: [0.82, 1],   hops: 2, hopPx: 3,   lean: 0.85, drop: 4, legs: 'catch' },
  { id: 'wetSlide', k: [4],         x: [0, 0.55],   hops: 1, hopPx: 1.5, lean: -0.15, drop: 1.5, legs: 'slide' },
  { id: 'wetScramble', k: [4],      x: [0.45, 1],   hops: 3, hopPx: 2.5, lean: 0.4, drop: 1, legs: 'slide' },
  { id: 'crossHop', k: [3],         x: [0.3, 1],    hops: 2, hopPx: 3.5, lean: 0.3, drop: 0.5, legs: 'cross' },
  { id: 'heelChop', k: [2],         x: [0, 0.6],    hops: 2, hopPx: 2,   lean: -0.25, drop: 0, legs: 'chop' },
];
// layRad / uprightRad = a body drawn this far over (laid out) going into a wrap / fall whose pose starts this close to upright stays laid out (no standing back up)
const ANIM_FIX = { cutBack: 50, cutJump: 250,   // (the picture clock going back more than cutBack ms or forward more than cutJump ms = a cut: eased draw state starts fresh)
  splitDeg: 50, splitLay: 45, splitKnee: 1.0,   // (the pose logger's POSE_SPLIT: a straight leg (knee < splitKnee rad) more than splitDeg (+ splitLay laid flat) off the torso's line)
  turnMax: 8,   // (rad/s a drawn body turns at most where its look eases between two poses: laying out in a dive, out of the lying pose in a get-up, a reel out of a dive; turnT)
  winRad: 1.3, winMs: 100, shrinkH: 0.6, shrinkLean: 0.6, guArea: 0.7,   // (the pose logger's body checks, afLogBody: rad in any winMs ms, shrunk upright, a get-up's area)
  pose: { carry: 0.14, tvRate: 5, gaitRate: 6, stride: 0.15 }, floor: 0.6, armSq: 0.15, catchLock: 0.18,   // (armSq = narrowest share an arm's reach is squeezed to while a turn passes through the floor: plArm)
    // (catchLock = s before the ball reaches the receiver his drawn facing stops turning, held until the tuck)
    // (pose = a pose source turning on / off with no action change blends over carry s; tvRate / gaitRate = 1/s the drawn view and the gait's share ease; floor = narrowest share of his width a turn / twist is drawn at)
  log: false, popDeg: 40, homeYd: 1.2, carry: 0.1, handCarry: 0.08, layRad: 1.0, uprightRad: 0.7, turn: { feet: TURN_ANIM, air: TURN_ANIM * 2, hold: 0.22, go: 1.5, head: 0.1, catch: 0.45 },   /* head = s the head leads the shoulders and body through a turn (it looks the new way first); catch = s for a half turn just after a catch (the turn upfield eases in while he tucks it) */ rollW: 0.35,   // (rollW = narrowest width a tackle / fall roll is drawn at: rolls keep his side, never edge-on or mirrored)
    // (hold = s a new facing must last before a man not in an action is drawn turning; go = yd/s along the field: faster turns at once)
  // the interaction layer (draw-only: reads the game, never writes it). braceS = s to contact a carrier braces under (only for a hit he can see), gatherS = the tackler's
  // last steps, scanYd = how far reactScan looks, nearYd = a bystander this close to a body going down hops / leans clear, rate = channel easing (1/s),
  // hitV = closing yd/s that makes a full-size hit, over = the small overshoot a pose entered at speed settles with (x speed / overV yd/s)
  react: { braceS: 0.35, gatherS: 0.45, scanYd: 5, nearYd: 1.5, rate: 14, hitV: 10, over: 0.12, overV: 8,
    brace: { drop: 1.6, lean: 0.14, turn: 0.12, tight: 0.35 }, gather: { sink: 2, lean: 0.18, wide: 0.5, reach: 0.35 }, by: { hop: 2.2, lean: 0.14 },
    // clamp: an unblocked rusher within yd of the QB still holding the ball (held off by ucShield / a held drag) wraps him upright: his hands on the QB's hips,
    // the QB's knees bend (drop), shoulders jolt toward the hit (lean), a half-step stagger off the hit (step px); in at rate, out the moment the fall takes over
    clamp: { yd: 1.5, drop: 1.8, lean: 0.16, step: 1.4, rate: 22 },
    // snap: a drawn position that jumps snapMin..snapMax yd at an action's start (a pin onto another man) eases out over snapS s instead (the real x / y untouched);
    // lag: arms (and legs x leg) trail a fast body rotation by k s of it (max rad), catching up at rate (1/s)
    snapMin: 0.3, snapMax: 2.5, snapS: 0.15, track: { acc: 3.5, k: 12, max: 0.6 },   // (track: the dive / wrap / fall drawn-spot follower: acc = most its speed changes in one 60 Hz step (yd/s), k = pull to the spot (1/s), max yd of its own lag)
    lag: { k: 0.06, max: 0.5, rate: 18, leg: 0.5 } } };   // (a fall's lean from the hit's own direction: squash / drop = how far a hit toward / away from the camera folds him)
const RB_DOUBLE = { after: 1.2, range: 9 };   // a blocking back with nobody free to pick up helps a lineman double the most dangerous rusher after `after` s (within `range` yd of him)
const BLOCKER_MAN = { spy: 0.5, maxBlitz: 6 };   // a defender manned up on a receiver who blocks: odds he spies the QB (a linebacker, if nobody spies yet) instead of blitzing; the most blitzers on a play
const RB_PASS_BLOCK = 0.4;   // chance the back's pass-play assignment is to stay in and block (else he runs his route)
const RUN_ACCEL = 16 * YD * OFF_K;
const OL_SPEED = 6.5 * YD * OFF_K;     // short shuffles in pass pro
const OL_RUN = 5.3 * YD * OFF_K;     // linemen running in the open field (climbing, chasing) are slow
const WR_BLOCK_SPEED = 8.6 * YD;
const BLOCK_RANGE = 1.25 * YD;
// Body collision (separatePlayers, every frame after the movement): every man is a circle of radius r (yd); two that overlap
// are eased apart (ease = how fast, /s; the heavier / stronger one gives less ground, wt = lb for a man with no weight, strPow =
// how much strength counts toward mass; team = x the push between teammates; downMass = x mass of a man on the turf).
// A pair that crossed through each other between frames (relative path passed within tunnel x the combined radius) is put back on
// the side it came from. Locked-up pairs (both engaged), lunging tacklers, diving / leaping men and stiff-arm holds are left alone.
// show = draw the hitboxes (` key, KEYBINDS)
const COLLIDE = { r: 0.4 * YD, ease: 14, wt: 220, strPow: 0.5, team: 0.6, downMass: 4, tunnel: 0.9, jump: 6, slide: 1.6, slideV: 3, softEase: 2.5, softMax: 2, clipMax: 0.5, undoMax: 0.6, hardMax: 8, show: false };   // hardMax = fastest yd/s two standing men are pushed / slid apart   // undoMax = most yd a man is put back when he ran through someone (more = a scripted move, left alone)   // clipMax = yd/s a tackler and his runner drift apart once both are up (they clip while down / getting up)   // slide = sidestep round each other x the overlap, once their speeds together pass slideV yd/s
const DEAD_GIVE = { r: 2.2, walk: 1.6 };   // after the whistle a man on his feet bends his walk round anyone within COLLIDE.r x r, and walks clear of a man he is standing in at walk yd/s
// teammates near the ball carrier (within near) peel back onto defenders chasing him down (within range of him); bonus = priority, in px
const PURSUIT_BLOCK = { range: 6 * YD, near: 9 * YD, bonus: 8 * YD };
const SACK_RANGE = 1.15 * YD;   // (rushers reach the QB from further out)
const ARM_TACKLE = 0.11;      // chance an engaged lineman grabs a runner squeezing past him
const WR_WHIFF = 0.05;        // chance a receiver's block fails
const WR_MOVE = 0.45;          // ...and this share of those failures is the defender's quick move around the block (swim / rip) instead of a clean whiff
// kickoff returns: each blocker takes a man (paired across the field at the catch), blocks hold longer, fewer whiffs
// While the kick is in the air the front line drops back dropBack yards (at dropSpeed) and squeezes its spacing
// toward the returner's side, so the blocks happen in front of him rather than out at midfield.
// Zone defenders with nobody in their zone (or whose man already has a teammate within `covered` yards) go
// help on the most open receiver: openness counts up to openCap yards, minus distWeight per yard away;
// leash = how far (in zone radii) an underneath defender will chase from his zone to do it.
// Sideline awareness: a receiver within `sideline` yards of the boundary counts sideBonus yards more open when
// picking whom to help on, and a zone corner treats one on his side (up to sideDepth yards past his landmark) as his.
// flatWidth: an underneath zone centered more than this many yards off the middle is an outside (curl-flat) zone.
// spreading out instead of doubling: penalty = yards of "openness" a man loses as a target when a teammate is
// already on him; a deep defender peels off a doubled vertical for a free deep threat (past deepX yards, nobody
// within open yards of him)
const DOUBLE = { penalty: 14, deepX: 4, open: 5 };
const DEEP_ZONE = { extra: 2 };   // yd deeper than the call's depth that every deep-zone defender (safeties, deep corners) holds his landmark
const ZONE_HELP = { covered: 2, openCap: 14, distWeight: 0.2, leash: 5, sideline: 10, sideBonus: 3, sideDepth: 10, flatWidth: 5 };
// zone spacing (soft): a zone teammate within range yd of a man's target spot pushes it up to push yd away (scaled by how close);
// onMan = x that push while he's on a receiver; depthK = x the push along the field (mostly sideways spreading)
const ZONE_SPREAD = { range: 9, push: 4.5, onMan: 0.3, depthK: 0.5 };
const DEEP_TOP = { minX: 3, width: 1.4, lead: 0.5, cushion: 2 };   // deep zones: never shallower than the deepest receiver in the zone (past minX yd, within width x zone radius across) + his downfield speed x lead s + cushion yd
// an underneath linebacker with nobody in his zone finds work instead of drifting to the middle with the others: the most open
// receiver within look yd of his landmark gets him sitting in the throwing lane lane yd in front of that man; nobody near = he
// sinks sink yd for depth. Either way he stays inside his box (width yd sideways, depth yd deeper than his landmark) and keeps
// space yd off the other backers (distK = yd of openness lost per yd from his landmark)
const LB_WORK = { look: 12, lane: 2.5, sink: 3, width: 6, depth: 5, space: 6, distK: 0.4 };
const BLOCK_CATCH = { decay: 9 };   // per second: how fast a block soaks up a defender's running speed (9 = mostly gone in ~0.25 s)
// red zone: the one deep zone sits behind the underneath zones (no overlap): the back of it stays edge yd inside the end line,
// and its radius shrinks (to no less than minR) until it clears every underneath zone's circle by gap yd
const RZ_DEEP = { edge: 1, minR: 4, gap: 0.5 };
// push = how fast (px/s) a kickoff blocker drives his man sideways, away from the returner's lane
const PUNT_FIGHT = { charge: 10.5, accel: 26, drive: 1.1, tryEvery: 0.6, shove: 0.3, sway: 0.4, punch: 0.18, keep: 2.2 };   // punt rush vs protection once locked up: charge / accel = rusher off the ball (yd/s), drive = a bull rush walks the blocker back (yd/s), a pass-rush move every tryEvery s knocks him shove yd, sway = hand-fight shuffle, punch = blocker's jolt back (yd), keep = blocker never driven nearer the punter than this (yd)
const PUNT_STEPS = { rate: 5, amp: 1.6 };   // punt protection's kick-slide: leg cycle speed (x12 was normal running) and swing size (x1 = normal): fewer, bigger steps
// the kickoff return (kickoffs only, punts keep KICK_BLOCK / PUNT_SHED as they were): hold / fade / whiff / pan = x the return blocks' length, shed climb, miss odds and pancake odds; two returners deep: gap = yd across between them, better = odds the computer kicks at the better one, spread = yd the kick may land off its target, lead = the one not fielding it turns upfield from `from` of the flight to a spot `ahead` yd past the catch and `side` yd off it at `speed` yd/s
const KO_RET = { hold: 1.55, fade: 0.6, whiff: 0.6, pan: 1.25, gap: 7, better: 0.75, spread: 1.6, lead: { from: 0.2, ahead: 8.5, roll: 4, side: 2.2, speed: 8 } };   // lead = the other returner: from this far into the flight he runs ahead yd past the catch spot, the spot rolling on over the last roll yd so he is still at speed at the catch
const KICK_BLOCK = { fade: 0.4, hold: 1, whiff: 1, dropBack: 14, dropSpeed: 6 * YD, squeeze: 0.75, push: 1.2 * YD };
// kickoffs: ball on their 30 (your 70), the kicker starts runUp yards behind it and takes runUpTime seconds to get there.
// coverX / recvX: where the coverage line and your front line set up (yards from your goal line).
// Blockers build up to speed at accel (they start from a standstill, same as the coverage).
// land = range of where the kick comes down (yards from your goal line; negative = in the end zone);
// touchback = where you start after kneeling it in the end zone (double-tap A)
const KICKOFF = { ballX: 60, runUp: 6, runUpTime: 1.15, stride: 3,   // stride = leg-cycle speed on the run-up (lower = fewer steps)
 coverX: 50, recvX: 40, accel: 9 * YD, land: [-6, 9], out: 0.22, touchback: 30, blockSpeed: 8 * YD, safetyBack: 10 };   // safetyBack = yards further back the kicker lines up after a safety; blockSpeed = the return team's blockers' top speed (not OL: they're special-teams blockers)
// the kicker in coverage: much slower, a poor tackler (miss = least chance he whiffs), and he hangs back as the
// last line: lurk yards in front of the returner until the returner gets within strike yards of him
// safeYd = yd the coverage's safety keeps in front of the returner until he gets that close; bustK = x the wedge-buster's chase speed; bustYd / bustStun = yd he meets the
// lead blocker at and s both are knocked out of it; set = x KPRO.align (wob / depth) for the kickoff lines' raggedness (neatness by awareness / wear, kproNeat)
const KO_V56 = { safeYd: 9, bustK: 1.12, bustYd: 1.75, bustStun: 0.6, bustWin: 0.6, set: 0.6 };   // bustWin = strength edge (z) for a clear win (the wedge blown up, called out)
const KICK_COVER = { fan: 24 * 1.2 * YD, space: 1.5 * YD, hold: 0.6, contain: 1.5 * YD, near: 4 * YD, fillHold: 0.8, fillNear: 6 * YD, tackle: 0.3, first: 0.5, cap: 0.3, gear: 2, speed: 1.05, accel: 2.2, shed: 1.6 }   // shed = x the kickoff team's odds of beating a block;   // speed / accel = x a coverage man's chase speed / acceleration (accel = how fast he changes direction)   // fillHold / fillNear = the lane fillers hold their lane fully until the returner is within fillNear; tackle = x the coverage men's miss chance (better tacklers)   // coverage lanes: fan = distance over which they stay spread, space = yards between lanes, hold = how strictly they keep the lane, contain = the outside men stay this far outside the returner
const MLB_MID = { leash: 0.65, edge: 13, range: 9 };   // middle linebacker (yards): leash = share of the usual chase width, edge = he ignores routes wider than this off the middle, range = furthest he's pulled off it
const KICKER = { speed: 0.68, miss: 0.5, lurk: 10, strike: 5 };
const QB_HIT = { chance: 0.4, fumble: 0.04 };   // free rusher arriving at speed: big hit on the QB
// a free rusher in the QB's face (pressure 0..1): range = arm range lost, err = spray (x throw distance), power = ball
// speed lost. Hit as he throws (or mid-drag when the sack arrives: window s to let go and still get it off):
// hitErr / hitPower on top, and the ball wobbles out (duck: no clean spiral); hit: it also comes up short by up to
// hitShort of the throw, and ground = chance it's driven straight into the turf a few yards in front of him
// the computer QB's situational brain (aiWantsRun / aiPocket / aiTarget); yards unless noted, odds 0-1, rz() = rating steps over average
// run/pass call (added to pass odds): short = togo at or under shortTogo, goal = yards to the end zone, long = togo at or over longTogo, lead = more run when ahead
// scramble gate (aiScrambleOK): he only tucks it when the sticks / end zone are within reach + reachPer x speed steps of him and at most chaseMax free
//   defenders are within chaseR, or (a fast QB, spdZ+) when dropN+ of the back seven are dropYd+ past the line; a blocked scramble = throw it away (awayHeat) instead of a sack
// collapse: collapseN free rushers within collapseR count as heat collapseHeat (he gets out of the pocket)
// depth (aiDepthBias, open-ness points): quick/pressured/short-yardage throws lose quickPen per yd past quickMax; 2nd/3rd within midTogo of the sticks like a throw
//   midPast yd past the marker (midBonus, tapering over midSpan); a receiver deepSep+ yd open at least AI_DEEP.at deep gets deepOpen (deepChunk when trailing late or togo >= longTogo)
const AI_QB = { shortTogo: 2, shortRun: 0.12, goalYd: 3, goalRun: 0.15, longTogo: 8, longPass: 0.08, leadRun: 0.1, leadPts: 8,
  reach: 18, reachPer: 2, chaseR: 7, chaseMax: 1, spdZ: 0.5, dropYd: 12, dropN: 3, awayHeat: 0.65,
  collapseR: 3, collapseN: 2, collapseHeat: 0.8,
  quickHeat: 0.45, quickMax: 9, quickPen: 0.5, midTogo: 10, midPast: 2, midSpan: 7, midBonus: 1.2, deepSep: 2.5, deepOpen: 1, deepChunk: 3, chunkSecs: 240 };   // chunkSecs = NFL seconds (lateS scales it)
const PRESSURE_THROW = { range: 0.55, err: 0.32, power: 0.08, hitErr: 0.55, hitPower: 0.03, hitShort: 0.4, ground: 0.25, window: 0.15, duck: 0.55, duckSpin: 0.75 };
// pass-rushing ends play contain: rush a point `width` yards outside the QB (not at him), and once engaged for `after` s
// without beating his man, push at `slow` x so the edge stays closed
// a QB scrambling faster than speed x his top: free rushers aim k of the way to where he'll be (up to max s ahead)
const SCRAMBLE_ANGLE = { speed: 0.35, k: 0.85, max: 0.9 };
const POCKET_ROOM = COLLIDE.r * 2 + 0.3 * YD;   // pass pro: an engaged blocker's spot never comes closer to the QB than this (a body's room), and his line to the rusher is held once the rusher is this close
const ENGAGED_SIDE = 0.2;   // pass pro: x the sideways part of an engaged rusher's push toward the QB (1 = the pair shadows the QB's every sideways move)
const QB_RB_GAP = { gap: 1.6, speed: 1.1 };   // the QB and the back step apart sideways when closer than gap yd (speed = yd/s of that nudge, shared): qbRbGap in separatePlayers
const DE_CONTAIN = { width: 4.8, after: 0.8, slow: 0.7, edgeSpeed: 1.5, lead: 0.45, keep: 1.4, hyst: 0.6, ease: 7 };   // hyst = the cut-off lets go under edgeSpeed x hyst; ease = /s an end's aim point follows its target (no one-frame target snaps)   // edgeSpeed/lead/keep: a QB running at an end's side (yd/s) is cut off from the sideline: the end aims lead s ahead of him and keep yd outside
// a free lineman diving at a QB who is getting away behind the line: range yd to try it, rate per second, hit = reach of the dive (yd), lunge yd, dur s, cool s before another
const DL_DIVE = { range: 3.0, rate: 2.2, hit: 1.2, lunge: 3.2, dur: 0.3, cool: 1.4 };
const DUCK_DROP = 0.4;       // x of his catch odds lost on a full wobbler (a throw by a QB who got hit)
const ONE_HAND_PICK = 0.04;   // chance an interception is a one-handed grab (animated)
// a leaping pick at a ball near the top of his reach (ball height / his hand height over `at`): up to `tip` of them become a tip instead, up to `one` more one-handed (scaled 0-1 from `at` to full reach)
const HIGH_PICK = { at: 0.88, tip: 0.4, one: 0.45 };
const DL_SHED = 1.12;     // linemen take x this long to beat their blocks
const QUICK_WIN = 0.06;    // chance a lineman beats his man early (pressure / TFL)
// an early win is quick but never instant: it lands min..min+rnd s after the snap, and no named pass-rush move (SWIM / RIP / EDGE...) beats his man before
// floor s (Speed Rusher / Unblockable keep their own times)
const QUICK_WIN_T = { min: 1.0, rnd: 0.6, floor: 1.0 };
const DE_MID = { quick: 0.6, runT: 0.7, runSlow: 0.85 };   // defensive ends meet in the middle: x pass-rush instant-win odds, x shed time of the long run-block results (pancaked / driven / sealed / stale), x the 'slow' one
const WEAK_RUSH = { shed: 0.82, quick: 1.4 };   // bad / average pass rushers: x time to beat the block, x instant-win odds
// stand = a lineman with no rusher within free.range yd and nobody to help stands where he set instead of dropping with the QB (not screens / the tutorial);
// free.depth = yd an idle interior man sits no deeper than; backEdge = s [base, random] a DE holds vs the back; help.hold = s a double adds once
const PRO = { free: { range: 5, depth: 1.2 }, stand: true, backEdge: [1.3, 0.8], help: { losing: 0.6, hold: 0.3 }, awayBias: 2.5 };   // help.losing: kicks; awayBias: yd a blitzer's gap choice leans away from the slide
// pass protection (protPre / protCall / protTick in 05)
const PROT = {
  boxDepth: 6, boxWide: 8, walkWide: 2, showDepth: 3,   // the box: yd off the ball / from the middle (+walkWide for a walked man); inside showDepth he counts toward the slide
  mikeIn: 0.3, mike: 0.14, mikeZ: 0.065, mikeMin: 0.01, mikeMax: 0.3,   // Mike = closest and most inside backer; odds the center names the wrong one (mikeZ per PASS BLOCK step)
  fullBy: 2, gapStep: 1.2, callS: 1.0,    // full slide at this many more shown on a side; yd a sliding man's gap sits to that side, for callS s
  read: 0.2, pointAfter: 0.5, pointS: 1.3, headLift: 0.35, tapeHz: 12,   // pre-snap read every read s; the center points after pointAfter s for pointS s (head up headLift rad); replay frames a second of it
  react: 0.28, reactZ: 0.11, reactMin: 0.06, reactMax: 0.55, stuntShow: 0.4,   // s before a blocker reacts to a new rusher (reactZ per PASS BLOCK step); share of the loop before a stunt shows
  rush: 0.66,                 // x the time a down lineman needs to beat his block on a pass (the line now finds everyone, so each block breaks sooner)
  tick: 0.1, see: 14, inside: 3.5, meet: 0.3, slack: 1.5,   // the matching runs every tick s on rushers within see yd of the QB; inside = yd off the QB's line; meet / slack: reach
  crossV: 3, w: 100, wStep: 4, lat: 1.6, far: 0.4, stick: 2.5, locked: 4, want: 3,   // matching: a man's worth (less per threat rank) against the yd across / away, his current / locked / called man
  help: 3.5, helpFar: 0.15, helpStick: 0.3, losing: 2 };   // a spare man doubles a rusher within help yd, soonest to win first (times past losing s count the same)

// pass-rush moves by rusher type (rushType: power = STRENGTH, speed = SPEED, finesse = PASS RUSH): s added to his win time; react = s per rating step the blocker's answer
// (power: strength anchor, finesse: blocking, speed: kick-slide speed) adds; offType = odds he uses a move outside his type; switchAt = s into a stalled block he counters
// (switchGain s sooner), overset = odds a speed rush sets up the inside counter (slideWith = odds the tackle slides with it, x blocking)
const RUSH = { shed: { bull: 0.45, longarm: 0.3, swim: -0.45, spin: -0.35, rip: -0.4, speed: -0.3, inside: -0.3, stutter: 0.35, pushpull: -0.2, hump: -0.2, cliprip: -0.42, clubswim: -0.42, chop: -0.38, swipe: -0.36, ispin: -0.35, dip: -0.36, s2p: -0.12, stack: 0 }, react: 0.18, offType: 0.2, switchAt: 1.0, switchGain: 0.35, overset: 0.35, slideWith: 0.5 };
// stunts / twists: chance per pass play (x 1 + dcK x the DC's coaching), loop = s the looper takes to come around (a missed pass-off frees him no sooner than QUICK_WIN_T.floor), depth = yd past the line he loops,
// held = s [base, random] at least left on him once picked up, penCost = s the crasher gives up, crashSpd yd/s sideways
const STUNT = { chance: 0.09, dcK: 0.6, loop: 0.55, depth: 0.5, held: [1.3, 0.9], penCost: 0.4, crashSpd: 3.5 };
const CHIP = { chance: 0.5, range: 4, time: 0.6, stick: 0.25, hold: 0.45 };   // a TE running a route chips the end on his side first (odds, yd to reach him, s max, s of contact, s it adds)
// rush moves picked by the matchup (05 pickRushMove / rushCounter / rushRunMove). Kicks keep RUSH_MOVES.
// w = base weight in his type; size = what suits the move (reach / height on him, short = the shorter man, mass = weight on him, light = a light blocker);
// ht / wt = defaults (in, lb) for men without a body line; weak = x per z of the blocker's answering rating (MOVE_BEAT) on the type's share; bail = s2p vs a tackle slower than him;
// fitK = s off the shed per size fit; counter = what a blocker who has seen his best move (showN wins this game) is open to (x off; the best move x seen, + offShed s);
// run = the run subset's weights (rip x reachK vs a reach block, spin x stalkK off a receiver's stalk)
const RUSH2 = { moves: { power: ['bull', 'longarm', 'stutter', 'pushpull', 'hump'], finesse: ['swim', 'spin', 'rip', 'cliprip', 'clubswim', 'chop', 'swipe'], speed: ['speed', 'dip', 's2p'] },
  w: { bull: 1, longarm: 1, stutter: 0.45, pushpull: 0.4, hump: 0.3, swim: 1, spin: 0.8, rip: 1, cliprip: 0.5, clubswim: 0.5, chop: 0.4, swipe: 0.4, speed: 1, dip: 0.6, s2p: 0.45 },
  size: { longarm: 'reach', swim: 'reach', clubswim: 'reach', rip: 'short', cliprip: 'short', dip: 'short', bull: 'mass', stutter: 'mass', pushpull: 'mass', s2p: 'mass', hump: 'light' },
  ht: 76, htB: 77, wt: 285, wtB: 312, htK: 0.06, wtK: 0.006, sizeMin: 0.5, sizeMax: 1.6,
  weak: 0.18, bail: 0.35, fitK: 0.12,
  counter: { bull: ['pushpull', 'swim', 'clubswim'], longarm: ['pushpull', 'rip', 'chop'], stutter: ['swim', 'rip'], speed: ['s2p', 'dip', 'ispin', 'inside'], dip: ['s2p', 'inside', 'ispin'], swim: ['bull', 'stutter'], clubswim: ['bull', 'longarm'], rip: ['longarm', 'bull'], cliprip: ['bull', 'swim'], spin: ['bull', 'longarm'] },
  showN: 2, seen: 0.75, off: 1.5, offShed: 0.06,
  inside: { inside: 1, ispin: 0.6, s2p: 0.6 },
  run: { stack: 0.6, swim: 0.18, rip: 0.14, spin: 0.08 }, reachK: 2, stalkK: 2.5 };
const PA_RUSH = { hold: 0.45, wait: 0.5, speed: 0.6 };   // play action (a sold run fake): the line's win time +hold s x the fake, free rushers at x speed for wait s
const ESCAPE = { slow: 0.25, time: 5, deep: 2 };   // a QB who dodges a sack with a juke / spin / stiff arm (his or the computer's): the coverage slows by slow (x top speed, recovering) and the computer's QB weighs deep shots x deep, for time seconds
const BLITZ_READ = { depth: 4.5, base: 0.15, perStar: 0.17, perAwr: 0.07, awrFrom: 6, floor: 0.12, max: 0.95, bait: 0.5 };   // a back-seven man within depth yd of the line (or a real blitzer) is read by the QB with odds base + perAwr x (AWARENESS - awrFrom) (perStar x (stars - 1) if he has none), and the back stays in to block; bait = x (1 - odds) a man who only looks like a blitz fools him
const PASS_PRO = 0.9;        // x how long pass blocks hold (lower = the rush gets home sooner)
// the pocket: engaged edge rushers get ridden toward a point width yards outside the QB, depth yards behind him;
// inside rushers' push x inside (the interior anchors)
// a locked-up pair moves as one body (engMove): the rusher's velocity eases toward what the push asks at most accel yd/s a second, capped at
// cap x his own top speed (x edge for an end riding a tackle up the arc, / (1 + str x how much stronger his blocker is)); band = YL over which
// an engaged end's aim bends from the arc to the QB (no one-step turn at POCKET_ARC.bend); slowIn = s DE_CONTAIN.slow takes to come in;
// the blocker moves with the rusher's velocity and closes the rest to his spot at fix yd/s
const ENGAGED = { accel: 6 * YD, cap: 0.3, edge: 0.7, str: 0.6, band: 1.2, slowIn: 0.5, fix: 9 * YD };
const POCKET_ARC = { bend: 0.5, width: 3.6, depth: 3.8, inside: 0.5, edge: 0.75, edgeSide: 0.55, maxWide: 9, slot: [0.35, 0.8, 1.75] };   // (width = yd wider than where the edge man is each step he's aimed; edgeSide = x the sideways part of that push; maxWide = yd from the QB past which he stops widening; bend = YL in front of the QB's depth where the engaged edge man stops riding the arc and works back at the QB)   // slot = x the push by how far the blocker is from the center (center / guard / tackle): the middle holds, the edges get walked back, so the line bows into a cup instead of a flat wall;   // x the push of a tackle's / guard's rusher (inside) and an edge rusher (edge: his DE push is bigger, so this evens out the momentum)
const JUST_FREED = 0.8;        // seconds after shedding a block where his tackling is shaky
const DL_MISS = 0.08;         // linemen in pursuit are shakier tacklers
const PANCAKE = { DE: 0.015, DT: 0.012, LB: 0.04, CB: 0.26, S: 0.26 };   // linemen, run blocks only
const BLOCK_LOOK = { ahead: 0.45, awrAhead: 0.25, hold: 0.4, minHold: 0.25, switch: 2.5, noise: 3, awrNoise: 2, clear: 1.5, reachMix: 0.6 };   // clear = yd a best man must beat the next by to be taken outright (the noise only decides calls inside it); reachMix = share of a man's threat read from where he can get to (distance / his own top speed) vs how fast he is closing right now   // minHold = s a new pick is kept before the end-first / missed-block tests may drop him (his man down / gone / tripled still drops him at once)   // run / after-catch blockers: read threats ahead s from now (+ awrAhead x receiver AWARENESS z), re-pick at most every hold s unless forced and only for a man switch yd better; noise = yd of misjudging (less with AWARENESS)
const WR_FINISH = { reach: 1.6, ttr: 2.2, far: 9 };   // a receiver locked on a man finishes that block before looking for another (no peel / double-drop / runner-went-past switch) unless his man is very unlikely to make the tackle: over ttr s from the runner, or behind him and over far yd away. reach = x BLOCK_RANGE that still counts as attached
const RUN_WR = { level: 0.5, past: 0.25, hold: 0.45, k: 8, blocked: 6 };   // receivers' blocks on a run / QB run: only men level with or ahead of the runner (level yd of slack; a man gone this far past `past` yd behind him is dropped), the most dangerous = soonest to reach him (s x k yd), re-picked at most every hold s; blocked = yd penalty for a man a lineman already has
const WR_PANCAKE = { DE: 0.003, DT: 0.003, LB: 0.008, CB: 0.13, S: 0.13 }; // receivers blocking downfield
// hold = x how long a receiver's block holds on a run or a screen; lb = x that again when it's a linebacker
// (they shed wideouts and slots fast); lbTackle = x a linebacker's missed-tackle odds on a designed run
const WR_BLOCK = { hold: 0.9, lb: 0.65, lbTackle: 0.8 };
// tight ends are real blockers: their blocks hold x hold longer than a wideout's, then x(1 + str per STRENGTH rating step)
const TE_BLOCK = { hold: 1.7, str: 0.18, min: 1.2 };
const teHold = bs => { const te = bs.find(b => b.pos === 'TE'); return te && !bs.some(b => ols.includes(b)) ? Math.max(TE_BLOCK.min, TE_BLOCK.hold * (1 + TE_BLOCK.str * rz(te, 'str'))) : 1; };
const PASS_PANCAKE = { DE: 0.01, DT: 0.008, LB: 0.03 };                      // linemen in pass pro (once per block)
const DOUBLE_TEAM_BONUS = 1.5;
const QB_RANGE = 0.93;         // x every QB's max throw distance
const BALL_SPEED = 31 * YD;    // lob (default)
const BALL_K = 1;           // THE football's on-screen size (x S x BALL_SIZE): in the air, dead on the turf, in a celebration and held / tucked (held scales are divided by figK(p) so a bigger body doesn't grow the ball); looks only
const BALL_DEAD_K = BALL_K;      // a dead ball on the turf after the whistle (and the celebrations' scripted ball): one size the whole time, eased in from the live size (looks only)
const BALL_DEAD_EASE = 6;      // 1/s: how fast a ball that just went dead eases to that size
// deep-ball spray past from yd: up to err x distance at max range, x (1 - k x throw-power steps), never under min
const DEEP_ARM = { from: 28, err: 0.05, k: 0.45, min: 0.08 };
const HANDS_DOWN = 0.7;   // s a receiver who landed from a leap without the ball keeps his hands down (no catch reach)
const SIDEARM = { run: 3, moving: 0.4, still: 0.04 };   // bullets: chance of a sidearm sling (its own follow-through) when the QB is moving at least `run` yd/s / standing
// the throwing hand at the release (throwHandAt), a body-frame spot (sprite units): f = toward his facing, y = sprite y (his helmet's middle is -20), s = out to
// the throwing side (drawing only: the step's ball is the side view's s 0, so s stays small to keep the drawn release near it). Ear height,
// the ball just past his facemask as drawn (his drawn body leans throwLean, the same lean as the step's ball)
const THROW_HAND = { f: 12.5, y: -21, s: 1.2 };
// the delivery: the release input decides the throw, the ball leaves base s later (x ABIL_FX.quickRelease with Quick Release, + heat s at full pressure).
// carry = the share of his speed he keeps moving through it
const THROW_DELIVER = { base: 0.22, heat: 0.04, carry: 0.8 };
// a pass in the air: aimed to arrive chest high (sprite units),
// drag = share of its ground speed lost by the end of a dragYd-yard throw (less on a shorter one; a duck x (1 + duckDrag)), duckShort = a full duck lands
// this share short, duckT = and hangs this share longer; dead = share of its ground speed an incompletion carries on with; endMax = the furthest past the spot
// (x its hang time) it flies on down to the turf
// h0 + perYd x the throw's length (yd) = how high it arches (sprite units), never past hMax; bulletK = a bullet's share of it
const PASS_AIR = { h0: 18, perYd: 4.2, hMax: 270, bulletK: 0.5, chest: 30, drag: 0.13, dragYd: 60, duckDrag: 1.5, duckShort: 0.1, duckT: 0.08, dead: 0.45, endMax: 1.6 };
const CROSS_FIELD = { from: 0.22, span: 0.5, err: 0.5, time: 0.18 };   // throwing from one side of the field to the other: the sideways reach (x field width) it starts at / takes to hit full, extra throw error (x distance) at full, extra hang time (x flight) at full
const CROSS_BODY = 0.42;      // extra throw error (x distance) throwing back across his body at full speed
// bullet: 15% faster on short throws up to 35% on long ones, and flatter (easier to bat down)
const bulletSpeed = dist => BALL_SPEED * (1.15 + 0.2 * Math.min(1, dist / (40 * YL))) * (abilOn(thrower(), 'tightSpiral') ? ABIL_FX.tightSpiral : 1);   // (Tight Spiral)
// where a touched pass goes (04 popLoose): keep = share of its ground speed it holds, min / max = radians it angles off; bat.back = the share a lineman's bat sends back at the QB, scatter = the sideways spread across its line (x the caller's spread)
const CATCH_RULE = { secure: 0.35 };   // s after the catch before he is a runner: knocked out sooner, the pass is incomplete, not a fumble
const LOOSE_OFF = { tip: { keep: 0.6, min: 0.2, max: 0.6 }, knock: { keep: 0.15, min: 0.4, max: 1.2 }, drop: { keep: 0.12, min: 0, max: 0.35 }, bat: { back: 0.18 }, scatter: 0.35 };
const CATCH_RADIUS = 1.5 * YD;
const TUT_CATCH = { radius: 1.6, timing: 2.5 };   // the tutorial's catches: a bigger catch radius, and a jump timing window this many times wider
const CATCH_GLIDE = 0.12;   // s the ball takes (at least) to glide into the hands of whoever catches or picks it
const BALL_BEHIND = 0.15 * YD;   // a ball still this far up the field (depth) from the man taking it is painted behind him
const TUCK_Z = 7;   // sprite units over his feet the tucked ball is drawn at (a catch gliding into the tuck ends there)
const CATCH_GLIDE_V = 12, CATCH_GLIDE_MAX = 0.15;   // a ball further off glides in at CATCH_GLIDE_V yd/s, never longer than CATCH_GLIDE_MAX s (looks only: pickSafe keeps CATCH_GLIDE)
// Moss rip-away: on a won jump ball, chance (x catching, x strength) the DB had it first and the receiver tears it away:
// hold s in the DB's hands, then dur s yanked into the receiver's chest
const MOSS_RIP = { chance: 0.25, max: 0.45, hold: 0.18, dur: 0.22 };
const CATCH_PULL = { hand: 0.45, max: 1.6, dur: 0.16 };   // a catch made with the ball more than hand yd from his hands: he lunges to it (up to max yd, over dur s) instead of the ball sliding across to him
const DROP_DEPTH = 5 * YD;
const BACKFIELD_CLICK = 20;    // yd behind the line: pressing anywhere in there (before the snap) starts a pass play
const DROP_TIME = 0.7;
// shotgun snaps (chance of a passing down's formation): lined up depth behind the line, a step back to set in time s
const SHOTGUN = { chance: 0.5, depth: 4.5 * YD, step: 1 * YD, time: 0.35 };
const UC_DEPTH = 3.2 * YD;   // QB under center: his feet this far behind the line. The center's spot is 1 yd back and his drawn hips (three-point lean) about 1.8, so the QB sets up right behind his seat with his hands reaching under it: clear of the line, no clipping
const UC_OLD = 2.6 * YD;     // (where he stood before: the run drop still ends as deep as it did from there, RUN_DROP)
let shotgun = false, qbDepth = UC_DEPTH, liveForm = null;   // (qbDepth: how far back the QB sets, set in reset)
const AIM_POWER = 0.18 * YD;   // throw distance per screen pixel of drag (lower = less touchy)
const MAX_THROW = 70 * YD;     // (scaled up with the longer field: about 47 field yards)
// a QB who isn't a runner (speed rating under QB_SPY.speed steps, fading to nothing over `span` steps below it) is
// worse throwing on the move: his scramble range shrinks (x 1 - run penalty x (1 + range)) and his error grows (x 1 + err)
// QB throw range: below-average arms lose only `low` of the linear deficit (never under `min` x), so even a weak arm throws ~30+ yards;
// scr / scrCap / across = range lost while scrambling (at full run) / its cap / throwing back across the body
const ARM_RANGE = { max: 1.14, speedMax: 1.07, low: 0.4, min: 0.55, scr: 0.08, scrCap: 0.22, across: 0.07 };
const SCRAMBLE_QB = { span: 3, range: 0.5, err: 1.4 };
const immobileQB = p => Math.max(0, Math.min(1, (QB_SPY.speed - rz(p, 'spd')) / SCRAMBLE_QB.span));
const STEP_ACC = 0.3;         // stepping up also cuts the throw's miss by up to this much
const MISS_CAP = 7;           // a throw's accuracy miss never carries further than this many yards from the aim point (it stays near the target)
// a miss is re-rolled (up to tries times) while it would land within range yd of a receiver he didn't throw to; handoff = a pass only switches
// to another receiver as it comes down if it lands within this many yd of him
const MISS_AVOID = { range: 3, tries: 10, handoff: 1.2 };
const STEP_UP = 0.15;        // stepping up into the pocket adds this much to throw range and ball speed
const MOVING_ERROR = 0.07;
// the accuracy rating also decides how much throwing on the run / backpedaling / across the body hurts (on top of the general spray): a sharp QB loses little, a poor one a lot
const MOVE_ACC = { k: 0.2, min: 0.4, max: 1.8 }   // (rz runs about -3..3: an elite QB takes ~45% of the penalty, a poor one ~1.6x);
const moveAcc = P => Math.max(MOVE_ACC.min, Math.min(MOVE_ACC.max, 1 - MOVE_ACC.k * rz(P, 'acc')));
const SHORT_THROW = { to: 15, relief: 0.6 };   // throws under `to` yd lose up to `relief` of the backpedal / pressure accuracy penalty (most on the shortest)
const shortK = d => 1 - SHORT_THROW.relief * Math.max(0, 1 - d / (SHORT_THROW.to * YD));
const BACKPEDAL = { err: 0.09, range: 0.14 };
const BEHIND_LOS = { err: 0.06 };   // a throw to a target behind the line of scrimmage: x the miss, and the passer's accuracy rating doesn't matter   // backing up (toward his own goal line) at full speed: extra throw error (x distance) and x less max throw
const ACCURACY_FLOOR = 0.015;   // throw error (x distance) per rating step a QB is under average accuracy, even set in the pocket
// every throw's accuracy miss x all (penalties cut 20%), then / low (THROW ACCURACY under lowUnder: 40% more accurate) or / high (the rest: 10%)
const ACC_HELP = { all: 0.5, lowUnder: 10, low: 1.82, high: 1.1 };   // (all = 25% better overall; low = 30% more help for the weak passers)
const ACC_PEN = 0.85;   // x the pressure / movement / backpedal accuracy penalties (15% smaller)
const ACC_DIST = { base: 0.5, per: 1.0, span: 40 };   // miss x (base + per * dist / span yd): close throws are far more accurate than deep shots
const distK = d => ACC_DIST.base + ACC_DIST.per * Math.min(1.2, d / (ACC_DIST.span * YD));
const accHelp = P => ACC_HELP.all / ((P && P.at && P.at.acc != null && P.at.acc < ACC_HELP.lowUnder) ? ACC_HELP.low : ACC_HELP.high);
const SCRAMBLE_RANGE_EASE = 0.9; // seconds (time constant) for the throw range to settle to what his movement allows

// Stamina: a tiny drain while running, plus a hit for every broken tackle.
const STAMINA_DRAIN = 0.005;   // per second at full speed
const BREAK_SLOW = 0.25;       // instant speed loss after breaking a tackle...
const BREAK_RECOVER = 0.12;    // ...won back at this rate per second
const BREAK_FATIGUE = 0.03;    // and a little that never comes back this play
// Hidden game-long wear (0 fresh .. 1 gassed) per player, on top of the per-play stamina above: it builds every play
// (the defense too, so long drives gas it), heavier players tire faster, and it cuts speed, quickness, ball security
// and adds injury risk. Part of it comes back each possession change.
let runPid = 0;   // (this play's id: yards run reset with it, see runFade)
const RUN_FADE = { yd: 100, max: 0.12, per: 5, cap: 0.3, ret: 0.5 };   // within a play: speed lost grows to max (12%) by `yd` yards run (any direction), then 1% per `per` yards more, at most cap; ret = x that for a kick / punt returner (he tires very slowly)
const WEAR = {
  play: 0.03,                      // per play at the reference weight
  refWt: 230, wtPow: 1.2,           // weight (lb) the rate is quoted at / how hard extra weight tires a player
  run: { ol: 1.8, rb: 2.0 },        // x on run plays for the line and the back
  rush: 1.2,                        // x for the D-line on pass plays
  qb: 0.45, qbSpd: 0.12, qbMin: 0.25,  // QBs tire slower: x qb, then -qbSpd per rating step of SPEED (faster = fitter), never under x qbMin
  sub: 0.09,                        // wear a player sitting out (subbed) recovers per play (more than a play costs: a rest on the sideline pays off)
  rest: 0.55,                       // share of the wear shed at each change of possession
  speed: 0.08, accel: 0.15,         // top speed / acceleration lost at full wear
  fumble: 0.6, injury: 1.0,         // (old smooth lines, unused since the legs zones below)
  zone: { yellow: 0.4, red: 0.7 },  // legs zones (wearZone): wear at or past yellow = tired, past red = gassed (WEAR.speed / accel are clearly felt by red)
  zoneInj: [1, 1.6, 3.2],           // injury odds x by legs zone (green / yellow / red): a gassed man is the one who gets hurt
  zoneFum: [1, 1.2, 1.6],           // fumble odds x by legs zone
  fresh: { top: 0.03, accel: 0.08, touches: 2 },   // fresh legs: back in green after yellow / red at a drive's first snap (or the half) = top speed / accel x (1 + this) for his next `touches` snaps (both teams; difficulty never touches it)
  grpWt: { QB: 220, RB: 215, WR: 200, TE: 250, OL: 315, DL: 290, LB: 245, CB: 195, S: 205 },   // weight of a bench player
};
// MORALE: one value per player (0-100, 50 = neutral) on his ROSTER entry (s.morale); the team's morale is their average
// (LEAGUE.morale, kept in sync). Plays and games move it, it drifts back to 50, and it scales his ratings (moraleMul). SETTINGS.morale off = always 50.
const MORALE = {
  max: 0.12,                                     // ratings x (1 +/- this) at morale 100 / 0
  neutral: 50, lo: 0, hi: 100,
  tiers: { fired: 80, steady: 40, rattled: 20 },  // FIRED UP from `fired`, STEADY from `steady`, SHAKEN from `rattled`, RATTLED below
  ev: { td: 8, tdTeam: 3, drop: -6, fumble: -10, pick: -8, pickTeam: -3, sack: -3, bigHit: -3, deep: 4, bench: -10, win: 5, loss: -5 },   // morale change per event (td / pick: the scorer / QB, then the rest of your team)
  deepYd: 20,                                    // a catch over this many air yards lifts the receiver
  decayPlay: 0.004, decayGame: 0.2,              // share of the gap to neutral closed after each play / each game
  catchOpen: 25,                                 // exponent on the morale multiplier for a wide-open catch's tiny drop chance (it is a very small number, so it needs a big push)
  gain: '#2e8b3a', hit: '#c0392b',               // panel colours: gains / hits (dark mode keeps them readable)
};
// RECOVERY: trainer, timeouts, rehab. Wear shed per possession change = WEAR.rest x trainer x morale.
const RECOVERY = {
  trainerBase: 3, trainerPerStar: 0.12,          // wear shed x (1 + perStar x (his unit's trainer stars - base)), your team only
  restMax: 0.9,                                  // never shed more than this share of wear at once
  timeoutWear: 0.06, timeoutSteady: 0.25,        // a timeout: wear off every player on your team; share of morale's gap to 50 closed
  timeoutRed: 0.12,                              // ...wear off instead for a man in the red zone (the computer's timeouts do the same for its men)
  rehabGame: 0.34, rehabStar: 0.06, rehabMed: 0.08,   // rehab meter (0-1) filled per game (or week) out: + per trainer star above base, + per medical level above 1
  limitedFrom: 1,                                // an injury this severe or worse (0 mild, 1 bad, 2 severe) returns LIMITED until rehab is full
  limited: { ratings: 0.95, speed: 0.93, wearK: 1.5 },   // LIMITED: ratings x, top speed x, wear builds this x faster
  weekMorale: -3, returnMorale: 6,               // morale lost per week out / one-time boost on coming back
};
// FACILITIES: what Medical / Recovery Center / Player Lounge do per level ABOVE 1 (facLvl: yours only, 0 outside your franchise)
const FAC_FX = {
  med:    { out: 0.06, hit: 0.04, again: 0.15, pot: 0.08 },   // games missed, injury chance, share of the playing-hurt extra risk removed, potential lost
  rec:    { rest: 0.05, reset: 0.04, late: 0.02 },            // sideline wear recovery, condition a game costs, 4th quarter / OT run fade
  lounge: { base: 2, back: 0.08 },                            // morale resting point (points over MORALE.neutral), drift speed while below it
  report: { exact: 3, rows: 4 },                              // injury report: exact return from this many levels above 1 (a range below), rows shown
};
// team-wide morale events on top of MORALE.ev (every player on your roster moves by this much)
const MORALE_TEAM = {
  blowout: 3, blowoutBy: 17,     // extra either way when the margin is 17+
  streak: 2, streakAt: 3,        // extra per win from the 3rd straight
  injury: -4, injStars: 4, injWeeks: 2,   // a 4+ star starter goes out for 2+ games
  starGone: -6, goneStars: 4.5,  // you trade or cut a 4.5+ star player
  bowl: 15,                      // winning the Paper Bowl
};
// Star Factor effects while lit (code name XFX; Fits / Abilities are in ABIL_FX). All x multipliers unless noted.
const XFX = {
  armCannon: 15,                    // yards of extra max throw (Arm Cannon; his bullets also can't be tipped)
  tunnel: { react: 1.35 },          // Tunnel Vision: x defenders' reaction time to his throws
  afterburner: { t: 3, spd: 1.12 }, // Afterburner: s of burst after a catch, x top speed
  jukeMachine: 1.5,                 // Juke Machine: x the miss odds of every move
  ballPunch: 4,                     // Ball Punch: x fumble odds on his hits (QB and carrier)
  boneCrusher: 2,                   // Bone Crusher: x fumble odds (every tackle a hit stick)
  bigHitter: 2.5,                   // Big Hitter: x knockouts on catches in his zone
  lockdown: { pick: 0.3 },          // Lockdown: chance a throw at him is picked (else broken up)
  magnetHands: 2.5, magnetConv: 0.6, // Magnet Hands: x his pick tries; chance a breakup of his becomes a pick (x pickK)
  houseCall: { spd: 1.12 },         // House Call: x top speed on returns
  jumpRoute: { react: 0.5, yd: 10 }, // Jump the Route: x reaction on throws under `yd`
  eraser: { yd: 20, reach: 7 },     // Eraser: deep = 20+ yd throws into his half, from within reach yd of the catch
  moonShot: 10,                     // Moon Shot: + yards of range
  unblockable: 1.5,                 // Unblockable: s after the snap he wins every rush move
  unblockFloor: 0.8,                // Unblockable: never free sooner than this (s after the snap)
};
const XF_BOOST = { amt: 2, spdPer: 0.012 };   // a lit Star Factor: +amt points (1-15 scale) on his def's `attr`, read through rz / effTop only (never saved; stars, value, asks untouched); spdPer = top speed per point when attr is spd
const XF_SIM = 0.35;     // edge (in star steps) each active X-Factor adds to its side of a simulated drive

// Ball carriers: tackles and the moves that beat them (none are sure things)
const DIVE_CATCH = { touch: 1.4, lie: 0.5, speed: 0.4 };   // a receiver down after a diving catch: any defender within touch yards ends the play; untouched for lie s he gets up, at speed x top
const LUNGE_RANGE = 1.8 * YD;
const LUNGE_DIST = 1.9 * YD;
const CONTACT = 1.15 * YD;
const BEHIND_REACH = 1.35;     // chasing from behind: longer lunge, wraps up the runner's legs
const TACKLE_AIM = { front: 1 };   // tackle dives (tackleAim): how fully a runner coming at the tackler stops being led (1 = a man straight in front dives at where he is now)
const BEHIND_MISS = 0.4;       // ...and his break-tackle odds are cut to this fraction
const KICK_HOLD = { speed: 1.2, near: 5, lane: 0.04 };   // a returner moving backward at `speed` yd/s or more: kick coverage more than `near` yd from him holds depth and gently shades toward its own lane (x per frame step)
const SHOESTRING = { start: 0.9, dive: 3.2 * YD, range: 2.4 * YD, chance: 0.75, trip: 0.3, slow: 0.3, stumble: 1.0 };   // diving too far away: grabs an ankle
const JUKE_LEAD = 0.15;
const SPIN_LEAD = 0.2;   // (a spin this many s before the tackler's lunge still beats him)
const MV_WIN = { hurdleMin: 1.2 };   // (MOVE TIMING WINDOW: the hurdle's nearest clearable gap never below this many yd)
// MOVE_LATE: a juke / spin counts from lead s before the lunge; above PRO the steered runner's must also come by mvLate s into it (LATE MOVE LIMIT; MV_ANY = no limit)
const MV_ANY = 0.45;
const mvLateS = c => { if (!c || c.team !== 'off' || SIDE.ctl.off === 'cpu') return 99; let me = null; try { me = controlledPlayer(); } catch (e) {} const v = diffX('mvLate'); return c !== me || v >= MV_ANY ? 99 : v; };
const mvInTime = (c, t, at, lead) => t >= at - lead * mvWinK(c) && t <= at + mvLateS(c);
const mvWinK = c => { if (!c || c.team !== 'off' || SIDE.ctl.off === 'cpu') return styleX('moves'); let me = null; try { me = controlledPlayer(); } catch (e) {} return (c === me ? diffX('mvWin') : 1) * styleX('moves'); };   // (x the PLAYER runner's move timing windows; the CPU runner untouched)
const JUKE_MISS = 0.31;
const JUKE_MULTI = 0.4;   // each defender a juke already got to leaves the next one this much as likely to be fooled by the same juke
// break-tackle moves (juke, spin, truck, stiff) get read when overused: each use leaves that move x per as effective
// (down to floor) and wins back regain of the lost ground on every other move; repeats within one play x play each
// ...and repeating the same move back to back stacks: each repeat in a row multiplies by streak again
const SIT_EASE = { down: 0.18 };   // s to ease into the sat-down pose (slips, jammed to the ground, broken ankles); he rises with the get-up action (getUp)
const MOVE_WEAR = { per: 0.85, floor: 0.2, regain: 0.35, play: 0.75, streak: 0.7, min: 0.1 };   // min = the lowest a move's effect can go, however overused
let moveWear = { juke: 1, spin: 1, truck: 1, stiff: 1 }, playMoves = {}, lastMove = null, moveStreak = 0;
const moveEff = k => Math.max(MOVE_WEAR.min, moveWear[k] * MOVE_WEAR.play ** (playMoves[k] || 0) * (lastMove === k ? MOVE_WEAR.streak ** moveStreak : 1));
function wearMove(k) {
  moveStreak = lastMove === k ? moveStreak + 1 : 1; lastMove = k;
  for (const o in moveWear) if (o !== k) moveWear[o] += (1 - moveWear[o]) * MOVE_WEAR.regain;
  moveWear[k] = Math.max(MOVE_WEAR.floor, moveWear[k] * MOVE_WEAR.per);
  playMoves[k] = (playMoves[k] || 0) + 1;
}
// tutorial: plays start from this yard line; its lone defender falls for any juke / spin made this many seconds
// before he hits (and for every truck and stiff arm)
const TUT_LOS_YD = 30, TUT_SUCKER_WINDOW = 1.0;
const WR_IN_SLOT = 0.22;       // chance a star wideout lines up in the slot this play (usually he's outside)
const BROKEN_TACKLE = 0.05;    // free break with no move from the runner: uncommon
const DEF_CARRY = { miss: 0.5, iconic: 0.35 };   // a defender with the ball (a pick / fumble return): x his broken-tackle odds, x his odds of the iconic break-tackle reel
const NO_MOVE_MISS = 0.6;      // every miss chance with no runner move and no hit stick (floors included) x this: automatic broken tackles are rarer
// a CB / safety on a receiver who caught it less than secs ago: his miss chance x miss (no move from the runner) or x moveMiss (juke / spin / truck)
const AFTER_CATCH = { secs: 1.8, miss: 0.45, moveMiss: 0.75 };
const MISSED_DOWN = 1.0;       // seconds a defender whose tackle was broken stays on the turf before getting up
// a back on a run within depth yards of the line breaks tackles mult x as often (at least min)
const INSIDE_BREAK = { depth: 5, mult: 1.35, min: 0.12 };
const JUKE_COOLDOWN = 0.6;
// jab juke (W then S, or S then W): one hard step the way of the first key, then the cut the way of the second. tap = s the first key may be held (and must be let go),
// win = s from its press to the second key; dur / fakeS = the move / its fake step (x balMove like the juke); fakeYd / cutYd = sideways yd of each; fwd = x his forward speed;
// ease = s the sideways speed eases through zero at the switch; missK = x JUKE_MISS for a jab (judged from the cut: jukeT is set when it starts); coolK = x JUKE_COOLDOWN; cpu 0 = computer carriers never jab
const JAB = { tap: 0.15, win: 0.25, dur: 0.44, fakeS: 0.14, fakeYd: 0.5, cutYd: 1.9, fwd: 0.55, ease: 0.05, missK: 1.15, coolK: 1.3, cpu: 0 };
const SPIN_MISS_FRONT = 0.56;
const SPIN_MISS_SIDE = 0.27;
const SPIN_COOLDOWN = 1.0;
const STIFF_RANGE = 1.4 * YD;  // arm out (hold Q): the first man this close gets locked up at arm's length
// The stiff arm holds him off for a while (sometimes only a split second), slowing the runner, then the
// shove either sends him flying (win) or he wraps up. Letting go of Q early cuts the odds; a second man
// arriving mid-stiff-arm gets a quick one-armed shove at reduced odds.
// tackler could never beat a stiff arm (NaN odds) and a shoved man's slow went NaN)
// win = base odds the final shove frees him (x strength contest), cap = most it can be; dur = s the hand is on him [min, max], skew = how much
// strength stretches it (lower = usually long); pushDist / pushT = yards (s) a won shove drives him back; fall = share of won shoves that put him
// on the turf (the rest stagger him: stagger = slow); diveK = x odds against a man already diving at him; wrong = x odds when the man is on the
// ball's side (he switches hands first, swapT s); rip = per-second odds the man tears the arm off and wraps up (x his strength & tackling vs the
// runner's strength); slow = runner's speed while holding a man off at an even matchup, slowMin..slowMax by strength and weight (wtK = weight's pull)
// abreast = 0-1: how far the held man is swung round to the runner's side (square to his heading) instead of trailing behind
const STIFF = { abreast: 0.8, win: 0.62, cap: 0.68, dur: [0, 0.9], skew: 0.85, pushDist: 2.2, pushT: 0.3, short: 0, shortDur: [0.3, 0.5], fall: 0.25, stagger: 0.55,
  diveK: 0.55, wrong: 0.85, swapT: 0.15, rip: 0.07, slow: 0.55, slowMin: 0.2, slowMax: 0.85, wtK: 0.6,
  reach: 1.0 * YD, early: 0.5, second: 0.75, ease: 0.18,
  minHold: 0, grow: 0.12, capLong: 0.88,   // minHold s = the hold-off lasts at least this long even on a tap; grow = + win odds per second held (capped at capLong): the longer he holds him off, the likelier the shove wins
  struggle: { min: 0.15, tilt: 1.2, noise: 1.1 },   // grip tug-of-war (updateStiffLock): starts after min s; tilt = pull per unit of win odds over the base; noise = random swing /s
  wobble: 0.14 * YD, wobRate: 15,
  // overhaul. angle = x win odds by where the man came from (saAngle: front = in his path, side = a pursuit angle, back = chasing, low = an upper-body diver);
  // speedK = + share of win odds at speedRef yd/s or faster (his speed at contact); oobYd = yd from the sideline a shove can put him out of bounds
  angle: { front: 0.85, side: 1.15, back: 1.0, low: 0.95 }, speedK: 0.12, speedRef: 8, oobYd: 3, shoeK: 0.6,   // shoeK = x SHOESTRING.chance for a slide-off's lunge at the ankles
  // the outcome of a won shove (weights; `pw` = x stiffPower, `mg` = x the win margin): stagger / down are the old two. A lost one only changes the tackle's look
  out: { stagger: { w: 0.5 }, down: { w: 0.22, pw: 0.6, mg: 0.5 }, sit: { w: 0.1, pw: 0.4 }, spinOut: { w: 0.08 }, slideOff: { w: 0.07 }, oob: { w: 0.6 } },
  lose: { rip: 0.62, duck: 0.16, grab: 0.06, grabPer: 0.06, bear: 0.16, bearYd: 2.5 },   // grabPer = + arm grab per stiff arm he has already thrown this play past the first; bearYd = the next man this close makes the bear-up's tackle
  adapt: { wins: 2, per: 0.06, max: 0.25 },   // a runner with this many stiff-arm wins this game: smart tacklers go low (+ per x awareness z-score + 1, per win past it, capped at max)
  chop: { every: 0.55, window: 0.16, good: 0.22, bad: 0.12, cd: 0.3 } };   // your held defender's CHOP (X): a window opens every `every` s for `window` s; good / bad = grip pushed toward 0 / 1; cd = s between presses   // the held man's struggle: jostling at the end of the arm (yd, rad/s), arms grabbing at the runner   // ease = share of the gap to arm's length closed per frame while held off
// stiff-arm LOOKS (looks only, never odds / speed / length / result; MV_LOOKS fam 'stiff', saPick in 07-drawing).
// aggro = the aggressive looks: anyone can, but x his build ^ pw (a light WR / QB ~1/10 as often as a power back), x hot after a stiff-arm win this game or
// with a strength + weight edge (stiffPower) over `edge`, capped at max. vault = agility (x, mlAgi) a vault needs + its odds;
// spinWin / jukeWin / truckWin / hurdleWin = s after that move a stiff arm counts as coming out of it; dive = s after letting go a dive counts as saArmDive
const STIFF_LOOK = {
  aggro: { base: 0.1, pw: 1.8, wt: 210, hot: 1.6, edge: 1.25, max: 0.45 },   // body = his strength multiplier x weight / wt (his own build, not the matchup); chance = base x body ^ pw
  vault: { agi: 1.25, odds: 0.18 }, sideYd: 3,
  spinWin: 0.45, jukeWin: 0.55, truckWin: 0.8, hurdleWin: 0.5,
  // hit-stop / slow motion at contact (real s; stopK / slowK = time scale while it runs): hit = every look, aggro = the aggressive ones, ico = an iconic one
  time: { hit: { stop: 0.05, stopK: 0.12 }, aggro: { stop: 0.09, stopK: 0.08 }, ico: { stop: 0.11, stopK: 0.06, slow: 0.35, slowK: 0.4 } },
  icoShake: 12, oobReach: 3.5,   // camera jolt on an iconic; yd an out-of-bounds tumble reaches into the sideline people
  lidOdds: 0.25, lid: { v: 2.4, vz: 260, spin: 14, g: 900, life: 2.2 },   // icoLidPop: share of iconic front picks it may join; the helmet's throw (yd/s along, px/s up, rad/s), gravity px/s2, s on the turf before it's back on
};
// ball arm: a carrier tucks it in his outside arm (the one nearest the near sideline); he only switches once he's `hyst` yd past the middle, and a
// switch takes `swap` s (ball in both hands: no stiff arm with it). The CPU returner's quick stiff arm lasts ret [min, max] s
const BALL_ARM = { hyst: 3, swap: 0.25, ret: [0, 1.4], settle: 0.8, foe: 5 };   // settle = s after a catch before he may move it to his outside arm; foe = yd: on the catch it goes in the arm away from a defender this close
const STIFF_AIM = { hyst: 0.5, hold: 0.3, rate: 12, lock: 0.96, y: -15, front: 3, off: 1.3, offF: 1, across: 1, shove: [7, -2, 3.5] };   // (looks: rate = /s the stiff arm's hand eases to its aim; lock = share of his reach the locked arm reaches (nearly straight); y = sprite height of the spot on the man (his pads / facemask), front = units short of his middle; past off x his reach, or closer than offF along the field, or across his middle by more than across, it comes off into a shove down (shove = body-frame f, y, s out to its side))   // stiff arm held with nobody on it: the arm points at the nearest man; hyst = yd across he must be past to swap sides, hold = s between swaps (no flicker between two men)   // retTry = s between the CPU returner's looks for a man to stiff-arm
// a stiff arm or truck that wins: for time seconds the runner gets speed x top speed and breaks tackles x break
const POWER_BOOST = { time: 1.3, speed: 1.08, break: 1.35 };
// protect the ball (hold G): both arms wrapped round it, slow x top speed, fumble x fumble chance, no moves
const PROTECT = { slow: 0.82, fumble: 0.1 };
// D-line swim move: slips past the block by pass / run yards (and runShed s sooner on runs); anim = arm-over seconds
const DL_SWIM = { pass: 0.8, run: 0.6, runShed: 0.3, anim: 0.4 };   // pass / run = yd a named move win carries him past his man, run over anim s as a burst on top of his rush speed
// fumble on the turf: the first man there scoops it with open - perOpp x (opponents within traffic) chance, else
// he dives on it; a scoop comes up clean x clean (bobbled = the ball squirts and he can't try again for retry s)
// loose ball on the ground: everyone near it sprints at it (accel = x his acceleration), and at `at` yd he either dives on it or runs through to scoop it (picked for him).
// Dive odds = base + perOpp x opponents within FUMBLE_SCOOP.traffic (always for linemen / the QB / special plays); a diver gets it if it's within reach yd of his hands
// (pulled in with one arm). On the turf with it: an opponent within touch yd downs him; untouched he gets up and runs (maxHold s at most).
const LOOSE_DIVE = { range: 15, accel: 1.8, at: 2.6, base: 0.15, perOpp: 0.45, dur: 0.45, reach: 1.1, body: 0.8, touch: 1.1, maxHold: 3, far: 0.45 };   // far = share of top speed a man beyond range jogs toward the ball
const FUMBLE_FALL = { carry: 0.55, slide: 0.45, time: 0.32, minV: 1.5 };   // falling on a loose ball (looks only): share of his speed he slides on, slide s, fall s; under minV yd/s he goes down toward the ball, not his run
const FUMBLE_SCOOP = { open: 0.85, perOpp: 0.3, traffic: 4 * YD, clean: 0.7, retry: 0.6, diveWeight: 1, diveMax: 2 };   // diveWeight = extra traffic per opponent already diving on it; diveMax = this many diving and he falls on it too
// for a lineman with no roll this play: drive = how far linemen block their men away from the hole; push = the DL's give (negative = driven back)
const RUN_HOLE = {
                   drive: { big: 4.3 * YD, normal: 3.8 * YD, stuffed: 1.2 * YD },
                   push: { big: -2.0 * YD, normal: -1.6 * YD, stuffed: 0 * YD } };
// run blocking matchups: ONE roll per defensive lineman at the handoff (runBlockRoll, 03) decides his block; runBlock is derived from the point of attack.
// edge e = the lineman's side minus his blocker(s)' side in rating steps (w = weights: DL run stop / strength / rush (prs) vs blocker run block / strength / line logic rbl
// (0-1, 0.5 = average, x2), weight steps (heavier anchors and drives), height steps (lower wins leverage)); dbl = a double team's edge, adjK = edge per s of the scheme's
// leverage (rblAdj: pulls, traps, kick-outs, combos, seals), diffK = edge per log step of the difficulty, k = odds shift per edge step x each outcome's lean sh (+ = the DL's way)
const RUN_BLOCK = { w: { rst: 0.2, str: 0.1, prs: 0.05, rbk: 0.16, bstr: 0.08, rbl: 0.5, wt: 0.05, ht: 0.03 }, dbl: 0.9, adjK: 0.6, diffK: 2.5, k: 1.2,
  odds: { pancaked: 0.02, driven: 0.12, sealed: 0.27, stale: 0.30, slow: 0.18, fast: 0.11 },   // an even matchup: mostly sealed / stale
  sh: { pancaked: -1.5, driven: -1, sealed: -0.6, stale: 0, slow: 0.8, fast: 1.3 },
  t: { pancaked: [2.6, 1.2], driven: [2.4, 1.2], sealed: [2.3, 1.3], stale: [1.5, 0.8], slow: [1.0, 0.5], fast: [0.15, 0.35], whiff: [0.1, 0.25], free: [0.15, 0] },   // s after the handoff he sheds: base + random up to the 2nd (the back reaches the line ~1.4 s after it)
  push: { pancaked: -2.2, driven: -2.2, sealed: -1.4, stale: 0, slow: 0.4, fast: 0.6, whiff: 0, free: 0 },   // x YD a s: the lineman's give while blocked (negative = driven back)
  drive: { pancaked: 4.3, driven: 4.3, sealed: 3.8, stale: 1.2, slow: 0.6, fast: 0, whiff: 0, free: 0 },   // x YD: how far the block carries him off the hole (inside runs)
  poaYd: 3.5, pan: { yes: 4, no: 0.9 },
  lv2: { str: 0.2, tck: 0.2, blk: 0.2, wt: 0.1, ht: 0.04, k: 0.6, lo: 0.45, hi: 1.8 } };   // second level / perimeter (pursueMove, not kicks): hold x exp(-k x edge), edge = his strength / tackling - the blocker's strength / blocking + real weight (15 lb steps) and height (2 in steps, lower wins), clamped lo..hi   // poaYd = the point of attack (yd from the hole); pan = x pancake odds for 'pancaked' / any other run block
// Outside runs: the line reach-blocks, driving every man it has toward the inside (away from the edge) by drive;
// the toss is in the air pitchT seconds, and the back only gathers (pitchStep of his speed) until it's in his hands
// lead = s he runs his path in the backfield (at leadStep x speed) before the QB pitches it; pitchT = the pitch's flight time
const PITCH_PICK = { range: 1.7, bat: 0 };   // a defender within range (yd) of the pitch: chance he bats it down (x his hands rating); never batted or intercepted (run plays are safe)
const OUTSIDE_RUN = { hold: 1.35, drive: 3.6 * YD, pitchT: 0.25, pitchStep: 0.9, lead: 0.34, leadStep: 0.85 };   // (he catches it in stride: no stop)
// Patience: every second the back waits behind the line without sprinting (Shift) adds this much DL block time,
// widens the drive (up to +drive at 1s) and makes second-level blocks hold longer (up to +level2 at 1s)
const RUN_PATIENCE = { hold: 0.5, drive: 0.5, level2: 0.4 };
// a computer-run back's running rules (05 updateCarrier / findHole / rbFwd; every CPU carrier on a run play, never yours):
// backMax = yd behind where he took it he never drops past; his heading is at least CARRY_FWD upfield, like yours. Backward only for a real reason, behind the line:
// escape = yd: a free tackler this close in front of him with no lane sideways (none within escape yd of the spot that far out to his side) lets him give ground
// to slip him; bounce = the least upfield share bouncing an outside run (stretch / toss) whose edge is sealed (a free man outside him within edge yd); plug = yd beside his lane a free man closes it (he drops the lane and reads the holes);
// look = yd down the lane he checks; edge = yd outside the last block an edge hole sits; roomK = how much a hole's room (yd to the nearest free man) beats a shorter way;
// cone = least upfield share of the way to a hole he takes (a wider cutback than yours); latMax = s of sideways dancing behind the line before he goes downhill; downhill = his least upfield share then; edgeKeep = yd (every carrier, yours too): already outside the last block with no free man this far up his line, he keeps going straight
const RB_LOGIC = { edgeKeep: 3, backMax: 1.5, bounce: -0.35, escape: 2.5, plug: 1.2, look: 4, edge: 2.5, roomK: 0.6, cone: 0.25, latMax: 0.45, downhill: 0.6 };
// the back's read on a called run (rbRead, 05): he presses his aiming point and makes ONE decision press yd short of the line (per scheme; 0 = no read, hit it),
// x (1 + awrK x his awareness z, CPU / PLAYER AWARENESS included) within [lo, hi]: a sharp back decides with more room, a poor one late and rounder.
// tempo = share of his top speed before the read (gap runs slow to the hole, zone runs one steady pace), full speed from the cut, eased at ease /s.
// gap = one gap of cutback in yd (x SPLITS.ol); wrongZ / wrong = only a back below this awareness z misreads, at most this share of plays (hashed, no dice)
const RB_READ = { press: { insideZone: 1.6, zoneRead: 1.6, outsideZone: 2.2, duo: 1.4, power: 1.3, counter: 1.3, trap: 1.1, sweep: 2.4, draw: 1.4, goalLine: 0 },
  tempo: { insideZone: 1, zoneRead: 1, outsideZone: 1, duo: 0.85, power: 0.82, counter: 0.82, trap: 0.85, sweep: 0.9, draw: 0.85, goalLine: 1 },
  awrK: 0.3, lo: 0.45, hi: 1.4, ease: 1.5, gap: 1, wrongZ: -1.5, wrong: 0.12, empty: 3,   // empty = yd of room with no free defender a cutback past one gap needs
  plug: 1.2, reach: 3, deep: 3 };   // the obvious lane (rbObvious, any awareness): a read lane with a man within plug yd of it, inside deep yd past the line, gives way to the roomiest lane within reach gaps that has empty yd
const CARRY_BASE = 1.04;       // ball carriers run this much faster than their listed top speed without sprinting
const BURST = 1.03;            // sprint: holding Shift as the ball carrier...
const SPRINT_FUMBLE = 1.4;     // ...carries the ball looser...
const SPRINT_BREAK = 0.8;      // ...and breaks fewer tackles
const TRUCK_SLOW = 0.82;       // truck (hold C): head down, slower...
const TRUCK_MISS ={ front: 0.5, side: 0.36, behind: 0.08, cap: 0.42, max: 0.55, chain: 0.7 };   // ...but runs people over (cap = most a truck can win at neutral difficulty, x sqrt(difficulty brk), never past max; chain = x that ceiling for each earlier truck this play)
const HIT_STICK = 0.125;      // chance a full-speed defender squared up goes for the big hit
// a defender going for the big hit is all-in: jukes/spins fool him x moves, trucks/stiff arms work only x power
const HIT_STICK_VS = { moves: 2.8, power: 0.2, stiff: 0.3 };
// QB set in the pocket (between his tackles, within depth of the line): throws reach x(1+range) and spray
// x(1-accuracy); moving inside it keeps (1-moving) of the bonus at full speed
// free linemen pick up loose rushers within help of the QB, else hold a cup cup yards in front of him
// QB scrambled out of the pocket: blocks break down. shed = how much faster rushers beat their man, push = how much harder they drive
const SCRAMBLE_BLOCK = { shed: 2, push: 1.6 };
// set in the pocket the blocks also hold: each second there adds hold x s before a rusher sheds, and his push is x(1 - anchor)
const POCKET = { range: 0.15, accuracy: 0.75, moving: 0.5, width: 1.2 * YD, depth: 10 * YL, cup: 2.4, hold: 0.4, anchor: 0.3 };
// a runner shrugging off a hit stick: base odds x his strength edge x his weight (per step), capped; then slowed (slow) and stumbling (stumble s)
const BREAK_LOOK = { dip: 0.15, dipT: 0.25, nudge: 2 * YD };   // a plain broken tackle (the BROKEN TACKLE icon): the carrier's top speed dips by dip for dipT s, and his heading gets a nudge (yd/s) away from the tackler
const HIT_BREAK = { base: 0.06, weight: 0.35, max: 0.3, slow: 0.4, stumble: 1.1 };
const HIT_MISS = 0.2;        // big hits whiff more often...
const FUMBLE_HIT = 0.0125;
const USER_HIT = { fumble: 1.21, miss: 1.25 };   // the defender you play: his big hits pop the ball loose 21% more often (on top of DEF_FUMBLE), and miss 25% more
const DEF_FUMBLE = 1.08;   // x every tackle fumble while you play the defense
const FUMBLE_STR = 0.5;   // strength rating weight on tackle fumbles: strong carriers hold on, strong hitters rip it loose
const jerseyNum = n => String(Math.min(99, Math.max(1, Math.round(+n) || 1)));   // jersey numbers are 1-99
const HEAD_ON = { hit: 1.25, ko: 1.1 };   // x big-hit odds / knockout odds when the defender and the receiver are closing on each other
const ACC_SHORT = 0.8;   // chance the along-the-throw part of an accuracy miss falls short of the target (not long)
const CLOCK_OUT ={ secs: 300, longYds: 7 };   // ahead in the 4th with <= secs left: the back lines up in the backfield (unless 3rd / 4th and >= longYds)
const FUMBLE_SCALE = 0.168;// overall scale on tackle fumbles (lower = fewer)
const FUMBLE_MOVE = { truck: 0.008, stiff: 0.005, spin: 0.005, juke: 0.003 };   // tackled mid-move
const HIT_MOVE_FUMBLE = 1.15;   // x the fumble odds when a hit stick lands on a carrier in the middle of a break-tackle move (truck, stiff arm, spin, juke, hurdle)
const DB_STEADY = { cov: 0.5, agi: 0.5, spd: 0.3 };   // exponents on a DB's coverage / agility / speed rating that cut his odds of being put off balance (or having his ankles broken) by a release or double move
const ANKLES = { base: 0.008, double: 0.1, offBal: 0.35 };  // chance a hard cut breaks the nearby defender's ankles (base = a normal route cut: rare); offBal = share of a normal cut's hits that are only OFF BALANCE stumbles (double moves: 0.6)
// big hit right as he catches it; knockout = base chance it jars the ball loose (scaled by the hitter's speed,
// x risky on jumping / one-handed grabs), never more than koMax
// within sideRange of the sideline: side x the hit chance, sideKo x the knockout chance; within oobRange, hit from
// the infield side before he gets his feet down, he's driven out of bounds (incomplete)
const CATCH_HIT = { chance: 0.3, lb: 0.45, knockout: 0.5, oneKo: 0.65, risky: 1.4, koMax: 0.7,
                    sideRange: 4 * YD, side: 1.7, sideKo: 1.3, oobRange: 1.8 * YD, oneHand: 1.6, closeRange: 1.6 * YD, closeKo: 0.6, aimTop: 0.45 };   // oneHand = x the odds a DB lays a shot on a one-handed catch; aimTop = the share of his top speed aimed AT the receiver a hit stick needs (on his feet, with a run-up)
// a DB near the catch commits, in the step, to the BALL (tip / breakup / pick: never a hit stick after it) or the MAN (the hit). From at s before it arrives,
// within range yd of the catch point: the man when his speed closing on the catch point is over close x his top and he gets there no later than late s
// after the ball; else the ball (the early decision's winner, and anyone already leaping / swatting / diving for it, always the ball)
const CATCH_COMMIT = { at: 0.45, range: 4, close: 0.55, late: 0.15 };
// the catch process: a catch counts once secured (the tuck clock done, catchTuckK). A hit before that either keeps it (HELD: catchPin, the ball stays
// pinned to his chest through the fall, no fumble roll) or jars it loose (incomplete): jar = the chance on a plain tackle (x big on a hit stick); the ball
// leaves the way the hit went at v yd/s plus keep x his own speed, up = sprite units / s up off his hands
const CATCH_SECURE = { jar: 0.3, big: 1.8, v: 3, keep: 0.4, up: 45 };
const RB_CONTESTED = 0.78;     // x a running back's catch odds with a defender on him (he's no receiver in traffic)
const RB_FUMBLE = 0.3;         // running backs protect the ball: tackled backs fumble only 0.3x as often
const TUCK_BACK = 4 * YL;      // aim this far behind the QB (and more back than sideways) = tuck and run, not a throw
const BACKUP_FUMBLE = 0.6;   // non-star (backup) carriers fumble x this
const QB_FUMBLE = 1.5;      // QBs carry it loosely: tackled QBs fumble 1.5x as often (slide instead!)
// QB hit from behind where he's looking (blindside) fumbles up to blind x as often; one he sees coming, front x
// (side-on hits sit in between). Applies to sacks, strip sacks and tackles on a running QB.
const QB_BLINDSIDE = { blind: 2, front: 0.5 };
// how blind a hit on the QB is: 1 = square in his back, 0 = from the side, -1 = right in his face
function qbBlind(d) {
  const hs = Math.hypot(qb.vx, qb.vy), fx = hs > 2 * YD ? qb.vx / hs : qb.face, fy = hs > 2 * YD ? qb.vy / hs : 0;
  const dx = d.x - qb.x, dy = d.y - qb.y, l = Math.hypot(dx, dy) || 1;
  return -(fx * dx + fy * dy) / l;
}
const qbHitFumble = d => {
  if (!d) return 1;
  const b = qbBlind(d);
  return b > 0 ? 1 + (QB_BLINDSIDE.blind - 1) * b : 1 - (1 - QB_BLINDSIDE.front) * -b;
};
const DOUBLE_TAP = 0.3;

const STAND_CATCH = 34 * S;   // the highest a ball anyone plays on his feet (your receiver with no W, a defender before he leaps): a pass arrives chest high (PASS_AIR.chest), under it
const JUMP_REACH = 66 * S;
// a leap for a pass goes after it: top = x his top speed to get to the meeting point, turn = the share of his velocity that swings there (x agility),
// minT = the least s he plans to cover it in; backYd = a meeting point this far behind a man who has turned to the ball = a falling back-leap
const JUMP_GO = { top: 1.2, turn: 0.85, minT: 0.2, backYd: 1 };
const JUMP_TIME = 0.4;
// one gravity for everyone off the ground (jumps, dives, hurdles, swats, toe taps, big-hit launches, reels, celebration hops):
// a leap that peaks h above where he left the turf (sprite units * S) follows a true parabola under AIR.g, so it's up for
// airTime(h) s: higher / longer leaps simply stay up longer, and every move rises and falls at the same rate
// g = picked so a normal leap still lasts about JUMP_TIME; dive = a dive's peak (from how long the lunge wants off the turf), kept in this band
// GRAV_K = (GAME SPEED slider)^2, set each frame: the update runs in game time (x the slider), so gravity is scaled to match and
// a leap / a ball arc falls at the same real-time rate whatever the game speed (the slider never changes gravity)
let GRAV_K = 1;
const AIR = { get g() { return 1080 * S * GRAV_K; }, dive: { min: 6 * S, max: 20 * S } };
const airV = h => Math.sqrt(2 * AIR.g * Math.max(0, h));
const airTime = (h, z0 = 0) => { const v = airV(h); return (v + Math.sqrt(v * v + 2 * AIR.g * Math.max(0, z0))) / AIR.g; };
const airZ = (t, h, z0 = 0) => t <= 0 ? z0 : Math.max(0, z0 + airV(h) * t - AIR.g * t * t / 2);
const airFit = (h, T) => Math.min(h, AIR.g * T * T / 8);   // (a hop that has to be done within T s: no higher than gravity allows)
const DEF_JUMP_K = 0.85;   // defenders' leaps are this much of the height (x0.85 = 15% lower)
const JUMP_SLOW = 1.15;   // a receiver's jumping catch takes this much longer (divided by his change-of-direction rating)
// well-timed jump catches (W pressed so the leap peaks as the ball arrives: JUMP_TIME/2 + lead s before it gets
// there, full credit, falling to none window s either side): timing q (0..1) gives catch odds x(1 + catch q),
// breakups, smack-outs and picks x(1 - pbu q), jump-ball wins x(1 + contest q), reach x(1 + reach q),
// big-hit knockouts x(1 - ko q); q >= perfect
// shows PERFECT TIMING
const JUMP_TIMING = { lead: 0.05, window: 0.22, catch: 0.25, pbu: 0.6, contest: 0.6, reach: 0.2, ko: 0.5, perfect: 0.75 };
// eyes on the ball (receivers on it, DBs playing the ball, anyone leaping for it): the helmet turns to follow it.
// near = a receiver this many yd from the landing spot watches it too; rate = how fast the head catches up (1/s);
// up / down = furthest the head tips up / down (rad)
const LOOK_BALL = { eyes: 0.6, eyesIn: 0.08, eyesSq: 0.5, eyesDrop: 2, wrT: 0.7, behind: 2, tiltAfter: 0.2, near: 8, rate: 9, up: 1.57, upNear: 0.8, down: 0.05, depth: 0.25, minZ: 12 * S, far: 30, caught: 0.5, hiZ: 20 * S };   // wrT = s before a pass comes down that the receivers and backs look back for it (once, then they track it in)   // caught / hiZ = s after a catch and the ball's height over him (a high point) that keep his eyes on it   // minZ = once the ball is this high nobody looks "down" at it any more: receivers, defenders (within far yd) and the rest of the field watch it, even from behind. depth = how much a ball nearer / farther from the camera tips the head down / up (x its sideline-to-sideline offset)
const LOOK_BACK = { turn: 1.05, lean: 0.07 };   // a ball coming from behind past how far his neck turns (NECK.max): his shoulders and hips open toward it, up to turn rad at a ball straight behind, leaning back lean rad (looks only: lookBackK in the step, lkbPose in the draw)
// over-the-shoulder leap: a WR / DB going up for a ball dropping in from behind him (flight going the way he faces,
// he's running with it at speed+ yd/s, heading within align (cos) of its line, ball not more than ahead yd out in front)
// takes it over his shoulder, head turned back, eyes on it all the way into his hands. chance = how often he does
const OVER_JUMP = { ahead: 1 };
const CATCH_DECIDE = { at: 0.25, near: 1.6, ahead: 0.35, hand: 1.3 };   // the catch is decided `at` s before the ball arrives (if he will be within `near` x his catch radius of where it comes down); the defender who wins it goes for the ball's path `ahead` yd before the receiver's reach, and plays it once it is `hand` yd from him
const CATCH_LOW = 5;   // sprite units: the lowest a ball can be for a catch on his feet (shin height); lower = a dive / scoop look or nothing
const DIVE_NEED = 1.1;         // auto-dives only when running flat out leaves him this x his catch radius short
const DIVE_LUNGE = 2.8 * YD;     // (the reach of a dive for the ball; its speed and flight are the one dive physics, DIVE in 04-passing)
const DIVE_ATTEMPT = 4.5 * YD;
// diving for a pass / loose ball (both sides): reach = extra lunge at full speed; he gets to the spot as the ball does, then his momentum
// carries him on: lands and slides out slide s of his launch speed (at least slideMin yd); air = how long after the grab he's still airborne.
// window = s before the ball arrives a receiver can lay out (earlier = a slower dive); attempt = extra lay-out range at full speed.
// Leaps: landing faster than fall yd/s he can go down and slide (fallOdds per yd/s over it, up to fallMax, agility helps), sliding slideK s of his speed
const DIVE_PACE = { reach: 0.35, slide: 0.22, slideMin: 0.5, air: 0.12, window: 0.32, attempt: 0.3, fall: 6, fallOdds: 0.12, fallMax: 0.75, slideK: 0.25, fallDur: 0.6 };
const SIDELINE_ZONE = 1 * YD;     // feet this close to the line make it a sideline catch
const SIDELINE_REACH = 0.7;       // catch radius multiplier there
const ONE_HAND_REACH = 0.7 * YD;
// one-handers contort for it: reach = extra yd a one-hander gets (stretched out, shoulder dropped); the look (draw only) eases in over the last
// in s before the ball and out over out s, sized by how far past from yd the ball is (span yd = full): base share at a ball just outside,
// tilt = body lean (rad), arm = extra arm length (sprite units), drop = catching shoulder down / forward, counter = off arm swung back (rad),
// kick = far leg kicked out the other way (rad)
const ONE_STRETCH = { reach: 0.2 * YD, in: 0.2, out: 0.25, from: 0.9, span: 1.1, base: 0.25, tilt: 0.36, arm: 3, drop: 1.5, counter: 0.7, kick: 0.6,
  meet: 12, free: [[-4, -1, -8], [-7, -6, -7], [7, -6, -7]] };   // (meet = over how many units past his reach the catching hand eases onto the ball; free = the other hand [forward, down, out] diving / reaching ahead / reaching back)
// the catch plan (no catch called): ONE decision a throw, made once the landing is readable (at = s before it arrives) and kept on the receiver
// (re-made only when where he'll be moves over replan yd: knocked off his line). Two hands first: in stride / over the shoulder, a two-hand leap,
// running through it, a two-hand dive; one hand only past those reaches or with an arm taken away (a jam on him, a DB within dbYd on the
// ball side, a crosser with the ball over behind yd behind his frame). try x catching (ctc), at most tryMax = odds he goes for the one-hander at all (rolled once a play);
// oneZ = how much higher than his two-hand leap one arm gets
const CATCH_PLAN = { at: 0.5, replan: 0.8 * YD, try: 0.15, tryMax: 0.25, dbYd: 1.2 * YD, behind: 0.5 * YD, oneZ: 10 * S };
// Catches are reliable; incompletions should mostly come from bad throws, PBUs, picks and the sideline.
const CATCH_PROB = { normal: 0.97, jump: 0.93, dive: 0.95, autoDive: 0.93, one: 0.86, secure: 0.98,
                     jumpOne: 0.82, diveOne: 0.82 };
// bullets (less dropping): off the mark by over offFrom of the catch radius cuts the catch by up to off; one-handers x one;
// past wild of the radius a wide-open receiver no longer has a sure catch
const BULLET_CATCH = { offFrom: 0.6, off: 0.12, one: 0.93, wild: 0.85 };
const TWO_HAND_DROP = 0.2;       // x the drop odds on a two-handed catch with nobody on him
const OPEN_CATCH = 0.9992;      // wide open: a flat drop is very rare
const SMACK = { chance: 0.08, jumped: 0.2, pushed: 0.12 };
// DB punch-out: a corner / safety within range YD of the catcher punches it loose as it arrives (a knockout,
// incomplete) at chance (x basket when he's cradled it over the shoulder)
const PUNCH = { range: 1.6, chance: 0.075, basket: 0.4 };   // DB rips it out right as it's caught (pushed = punching at it after a push-off)
const OPEN_RANGE = 2.5 * YD;
const CONTESTED = 0.6;           // one defender on him at the catch (multiplier)...
const CONTESTED_SECURE = 0.78;   // ...when he secures it (S)
const CONTESTED_DOUBLE = { normal: 0.36, secure: 0.5, extra: 0.7 };   // two or more on him (extra = x for each defender past two)
const CONTEST_PICK = 0.2;      // a contested ball he can't hang onto: chance the DB on him comes down with it
const CONTEST_RANGE = 1.55 * YD;
// pass breakups: contest = chance the defender on the receiver at the catch knocks it away; lob / bullet = chance a
// defender who gets to the ball in flight gets a hand on it; slack = how much farther from the ball than the
// receiver he can be and still play it (yards)
const PBU = { contest: 0.43, lob: 0.5,   bullet: 0.53, slack: 0.7 * YD };   // (a little worse in the air overall)
const BULLET_PICK = 0.75;   // a bullet is harder to pick off: x on a defender's interception odds

const DEFLECT_RANGE = 1.3 * YD;
// a DB stretching one hand out past DEFLECT_RANGE (up to x reach): tip = chance he gets a fingertip on it, pick = he snags it
const ONE_HAND_DROP = { base: 0.05, cover: 0.08 };   // extra drop odds on any one-handed catch (x 1 - base), and more with a defender on him (x 1 - cover)
const ONE_HAND_DB = { reach: 1.3, tip: 0.18, pick: 0.015 };
const STAND_TIP = { near: 0.6, mult: 0.3 };   // a DB standing flat-footed only tips a ball that comes right at him (within near x PICK_RANGE); anything else he has to jump or dive for (those tips are rolled elsewhere), so the standing odds x mult
const standTip = dd => dd <= PICK_RANGE * STAND_TIP.near ? 1 : STAND_TIP.mult;
const PICK_EYES = { ball: 1.7, near: 1.4, far: 0.7 };   // computer defender's pick odds x by where his eyes are: on the ball / on a receiver within PICK_RANGE / on a receiver farther off
const PICK_BLIND = 0.45;         // pick odds x this when he isn't turned toward the ball
const DUCK_PICK = 1.2;           // a wobbling ball (QB hit as he threw): pick odds x (1 + this x how wobbly, 0-1)
const PICK_RANGE = 1 * YD;
const CHEST_PICK = 0.75;         // a ball thrown right into an uncovered defender
const RUN_CATCH = { prob: 0.9, keep: 1 };   // Shift with the ball in the air: catch x prob when covered; leaves the catch at keep x top speed
// the hurdle key (E): userDur s in the air, userH high; a defender between minGap and maxGap yards ahead is cleared (a
// defender inside minGap hits him in mid-air: he lands awkwardly, with airFumble the chance the ball comes out)
// showboating (05, showTick): ms between the two clicks that start it / s a further click keeps it going / s a look runs before the next / his top speed x /
// fumbles: the odds x fumK, at least fumBase as a move, x hitK more from behind / hype added to a score's celebration / fine odds x (celebFineRoll) / the finishes:
// slowed to this share of his speed, the ball set down this many yd short of the line (shGoalPlace) / hurdleYd: kept for the phone's 2-tap option (not used yet)
// blend = s each showboat look eases in from the run / the look before it, and back out to the run when it ends (looks only); behindYd = no backpedal /
// back-in finish with a defender this close behind him
const SHOW = { blend: 0.22, behindYd: 8, gap: 350, keep: 0.9, cycle: 1.1, speed: 0.9, fumK: 4, fumBase: 0.25, hitK: 1.5, hype: 0.15, fineK: 3, slowTo: 0.35, placeYd: 1.2, hurdleYd: 6 };
const HURDLE = { stack: 0.6, userClear: 0.24,   // (minGap / maxGap 1.5 / 4.5 -> 2.2 / 3.6 = a narrower window to time it in)
  tall: 0.12, chance: 0.14,   // userClear = odds a hurdle clears a defender in front (minus tall x his height above average)
 dur: 0.38, h: 16 * S, shrug: 0.5, userDur: 0.5, userH: 22 * S, minGap: 2.2, maxGap: 3.6, cooldown: 1.5, airFumble: 0.3,
 hitStickK: 1.5, heavy: 0.12, maxClear: 2, overChance: 0.45, backFumble: 1.6, tallMe: 0.1, fumbleK: 0.576 };   // tallMe = per height step of the hurdler, more clears; fumbleK = scale on fumbles when tackled mid-hurdle   // maxClear = most defenders one hurdle can clear; overChance = odds each close defender is actually cleared (else he tackles); backFumble = fumble multiplier on a spin-hurdle   // plain broken tackle vs a diving tackler: hurdle out of it (chance); otherwise shrug-step sideways (shrug chance)
// the computer's receivers leaping on their own (the catch plan's leap rung): reach = x catch radius a leap covers;
// contest = yards a defender has to be from the ball to count as a contested catch
const CPU_JUMP = { reach: 1.45, contest: 2.6 * YD };
const CATCH_TUCK = { wait: 0.06, dur: 0.2, one: 1.4 };   // every catch / pick: s before he starts pulling it in, s to bring it to the chest and tuck it (x one for a one-hander): catchTuckK
const DIVE_TUCK = { in: 18 };   // a diving catch: s after the catch before he pulls it in, s to bring it to his chest, sprite units the hands come in
const CONTEST_LEAP = { z: 44, minH: 4 };   // the computer's receiver leaps for a contested ball only when it is over z (sprite units * S: his standing reach), sized to its height (minH = the smallest hop)
const CPU_STRIDE = { z: 38 * S };   // the computer's receivers catch an uncontested ball up to this high in stride (hands up / over the shoulder, run after it) instead of leaping for everything
// PUNT_COVER speed / accel = x your kick / punt coverage's chase speed and acceleration (change of direction) on their live returns
// every kick coverage man reacts to the returner: once he commits upfield (over commitV yd/s, commitU share of it straight up the field) the lanes squeeze (lane hold x squeeze);
// a man running away from him (over plantV yd/s, heading dot under plantDot) plants and recovers: plant s at plantK x his chase speed, at most once every plantCd s
const COVER_REACT = { commitV: 5, commitU: 0.8, squeeze: 0.55, plantV: 6, plantDot: -0.2, plant: 0.3, plantK: 0.55, plantCd: 0.9 };
const PUNT_COVER = { speed: 1.25, accel: 3.6, net: 20 * YL, space: 3 * YD, hold: 0.7, stackX: 4, stackY: 1.5, stackPush: 1.5, gearRange: 9, gear: 2, hip: 0.25, gunTight: 0.06, gunNear: 9 };   // gunTight = x KICK_COVER.contain of outside leverage a gunner keeps (tight angles), none inside gunNear yd   // punt coverage net (live return): net = distance over which the lanes stay spread, space = yards between lanes, hold = how strictly a lane is kept; stack* = a teammate this far ahead (x) / across (y) yd pushes him sideways by stackPush; inside gearRange yd the first `gear` men break down; hip = yd the aim shifts to the returner's near hip
// punt gunners (both teams' punts): shade = yd of outside shade on a tight angle straight at where the returner is going; speed = x their chase speed
// after the catch; side = x the hover distance they sit outside him while the ball is up (yours). Punt team vs return blocks (both ways):
// hold = x how long a block holds a cover man, whiff = x the return blocker's whiff odds
const PUNT_GUN = { shade: 0.35, speed: 1.06, side: 0.3 };
const PUNT_SHED = { hold: 0.5, whiff: 1.8 };
// pass pro with the QB under center: for the first `time` s (easing out over the last `fade` s) blocks hold longer (shed clock gains hold x dt)
// and engaged rushers are driven back push x as fast, so they don't reach a QB who starts a yard off the ball
const UNDER_CENTER = { time: 1.6, fade: 0.6, hold: 0.45, push: 0.5, minShed: 1.1, sackAfter: 0.9, freeHit: 0.85 };   // freeHit s = no unblocked hit / hit stick / sack on a QB taking the snap under center before this
// (the snap exchange: an under-center QB can't be hit before UNDER_CENTER.freeHit, so a blitzer timed on the snap no longer blows him up at the mesh)
const ucShield = () => !shotgun && !isRunPlay && (state === 'drop' || state === 'pocket') && clock < UNDER_CENTER.freeHit;   // pickup s: a free interior DT is picked up by the nearest idle guard / center (within reach x BLOCK_RANGE); minShed s = earliest an interior rusher wins; sackAfter = no engaged-man sack before this
// the computer's kick / punt returner: held = x how much a cover man tied up in a block counts against a lane, wall = bonus for a lane behind
// one of his blockers (his break-tackle moves are aiMovePick's, like a computer runner's)
const RET_AI = { held: 0.7, wall: 0.2 };
const KICK_VISE = 0.55;   // yards off the returner's line each kick-coverage man keeps (his side) until contact, so two tacklers close from opposite sides (small: two arriving together leave no gap between them)
const KICK_ANGLE = 0.7;   // x the outside shade each kick-coverage man takes on his approach (lower = tighter angles straight at the returner)
const PICK_JUGGLE = { dur: 0.68, bob: 0.22, down: 0.44, h: 7, x0: 4, xd: 4, z0: 25, zd: -16 };   // juggled pick (looks only): s it's up over his head, s per bobble, s it starts down into his hands, bobble height (sprite units)
// the catch reach, body frame [forward, down (sprite y), side]: two = both hands on it out in front at his facemask, one = a one-hander up and out to the
// carrying side, low = a man bobbling on his feet. grip / under = the hands beside / under the ball's centre; high = a ball drawn above this y is painted
// over the helmet; glide = the furthest (sprite units) the held ball and hands start toward the touch spot in a catch's first beat
const BRING = { two: [8, -21, 0], one: [6, -25, 7], low: [9, -12, 0], belly: [8, -4, 0], grip: 3.4, under: 1.4, high: -12, glide: 5 };
// a bobble (rolled inside the catch: bobRoll / bobTick, 04): p = odds a made catch is bobbled at average hands, x ctc^-ctcK; open / cont / one / dive / wet = x the odds;
// size 0-1 sets look + length (dur = s from size 0 to 1; pops = the sizes that get a second / third pop): base + spread x a roll, + cont / hit / one / dive / wet, - open, - ctc x (hands - 1); drop = odds it falls out at size 1 (x size^dropPow / hands);
// hitYd / hitV = a defender this close closing this fast (yd/s) jars it; lateAt = share of the bobble after which liveK of those hits are a catch and a live fumble;
// secWin = s after control a hit gets fumK x the fumble odds and punchK x the punch-out odds; rip = the very rare rip (long juggles of size ripSize+, a man within ripYd on the ball side); pop = the ball's path (sprite units)
const BOBBLE = { p: 0.07, ctcK: 1.6, open: 0.5, cont: 1.8, one: 1.5, dive: 1.4, wet: 1.5,
                 size: { base: 0.3, spread: 0.3, cont: 0.2, hit: 0.15, one: 0.15, dive: 0.12, wet: 0.15, open: 0.15, ctc: 0.6 },
                 dur: [0.25, 0.75], pops: [0.6, 0.92], drop: 0.4, dropPow: 1.5, hitYd: 0.9, hitV: 3, lateAt: 0.75, liveK: 0.2, secWin: 0.6, fumK: 2.5, punchK: 2,
                 rip: 0.05, ripSize: 0.7, ripYd: 1.1, ripAt: [0.3, 0.65],
                 dropLook: 0.6, dropSize: 0.55,   // a plain drop plays the bobble look this long (s) at this size: he reacts to it getting away
                 react: { yd: 1.7, t: [0.12, 0.32], swat: 0.32, punch: 0.26, clutch: 0.12 },   // the nearest defender within yd plays it after t s (sharp .. slow by awareness): on the ball side a swat, from behind / the side a punch, x his cover / the receiver's hands; survived = he clutches it in within clutch s
                 fall: { v: [1.6, 3], up: 70, slow: 0.5 },   // a ball that gets away pops off his hands: yd/s along the ground (away from whoever knocked it, else ahead of him), up = vz (sprite units); slow = his stumble after it
                 pop: { h: 3, hK: 12, up: 0.75, reach: 28, zDive: 2, diveK: 0.6, decay: 0.7 },   // a pop off his gloves flies under gravity (AIR.g) h + hK x size sprite units high, each next one x decay, and comes down where his hands will be; pops only start before `up` of the bobble. (reach / zDive = the dive's hands (sprite units), diveK = pops x on the turf; on his feet or in a leap the hands are at BRING)
                 run: { dec: 4, keep: 0.55, steer: 3 } };   // bobbling on his feet he keeps running: slows dec yd/s a second, never under keep x his speed when it started; steer = 1/s his hands close on the popped ball
// catch looks (looks only): the held ball's path through each look on the same code (h 0 = no bobble: held at x0 / z0, then moved by xd / zd from `down`; ax = bowed forward on the way, sprite units)
const CATCH3_BALL = {
  mossFront:   { dur: 0.62, bob: 1, down: 0.3, h: 0, x0: 3, xd: 6, z0: 29, zd: -18 },     // locked out overhead, pulled straight down in front of the facemask
  mossOverTop: { dur: 0.56, bob: 1, down: 0.22, h: 0, x0: 12, xd: -3, z0: 23, zd: -12 },  // out in front at 45 degrees, folded over on the way down
  oneFull:     { dur: 0.62, bob: 1, down: 0.3, h: 0, x0: -6, xd: 15, z0: 27, zd: -16, ax: 7 },   // up behind his head, swept down in an arc past the helmet
  oneFallBack: { dur: 0.7, bob: 1, down: 0.35, h: 0, x0: -8, xd: 12, z0: 16, zd: -8 },    // past his helmet as he falls back, in to the chest mid-fall
  onePinned:   { dur: 0.56, bob: 1, down: 0.3, h: 0, x0: 4, xd: 5, z0: 27, zd: -16 },
  oneShoulder: { dur: 0.7, bob: 1, down: 0.45, h: 0, x0: -1, xd: 8, z0: 17, zd: -8 },     // clamped on top of the shoulder pad for two strides, then the tuck
  oneHip:      { dur: 0.55, bob: 1, down: 0.3, h: 0, x0: 6, xd: 2, z0: 6, zd: 5 },        // pinned to the thigh, scooped up to the ribs
  oneTipSelf:  { dur: 0.6, bob: 0.42, down: 0.36, h: 6, x0: 9, xd: -2, z0: 17, zd: -7 },  // one pop a foot up off the flat glove, the same hand closes on it
  oneLate:     { dur: 0.5, bob: 1, down: 0.22, h: 0, x0: 6, xd: 4, z0: 20, zd: -10 },     // stuck at ear height, the body turns round it
};
const JUGGLE_BY = { pickJuggle: PICK_JUGGLE, ...CATCH3_BALL };
const HELMET_PIN = { hold: 0.45, x: 3 * S, z: 20 * S };   // helmet catch: the ball stays pinned against his helmet this long (s), x / z = where (ahead of his head, helmet height)
const HEAD_TOP = { hold: 0.15, dur: 0.45, high: 24 * S, reach: 13 * S };   // head-top catch: held over the helmet hold s, brought in over dur s; ball high above / out toward the defender
const JUMP_REWARD = { min: 0.5, keep: 0.8, stam: 0.25, freeze: 0.45 };   // jump catch with timing >= min: lands at keep..1 x top speed, +stam, nearby leapers frozen freeze s
const JUMP_BALL = { catch: 0.56, pick: 0.12, carry: 0.25 };   // both go up for it; the rest is knocked away. carry = share of the defender's run-up speed he keeps once they meet at the ball (he comes down beside the catch, never sails on through it)
const PICK_DROP = 0.2;
const TWO_HAND_PICK = 1.35;   // x the pick odds once a DB has timed it and gets both hands on the ball (it's tipped less, picked more)
const PICK_DROP_ALONE = 0.25;   // x the drop odds when no receiver is within a few yards of the defender
// diving pick: a defender reading the ball (late in the throw, past p) lays out for one beyond PICK_RANGE but within range yd,
// if it's no higher than z; chance = he goes for it; catch = he hangs on once his hands get within hands yd (else it's tipped)
const DIVE_PICK = { range: 1.9, late: 0.6, z: 20 * S, chance: 0.2, catch: 0.35, hands: 0.7, dur: 0.45, lead: 0.32 };   // lead = s before the ball reaches his spot that he lays out (timed: no early dive)
// interception returns: chance an offensive player's tackle sticks; the defense's blocks whiff this often
// and otherwise hold a chaser for hold seconds
// interception returns: blockers whiff whiff of the time, hold their man hold seconds, retry after retry s;
// a man a teammate is already on costs taken extra yards to pick, one behind the returner behind yards
// offense chasing the return: offTck = x an offensive man's tackling (off his strength: no TACKLING rating) in the carrier's tackle roll (tackleMiss);
// they pursue at chase x top speed with accel yd/s^2 and lunge from lunge x the usual range
const PICK_RETURN = { offTck: 0.5, chase: 1.08, accel: 16, lunge: 1.25, hit: 0.25,   // hit = chance a square, fast chaser lays the big hit
                      bigHit: 0.5, bigSpeed: 0.5, fumble: 0.1, bigFumble: 1.3,   // linemen (big): hit chance / speed needed (x top); big-hit fumble odds (x bigFumble for a lineman)
                      whiff: 0.25, hold: [0.7, 1.5], retry: 0.8, taken: 6, behind: 5 };
const BAT_DOWN = 0.5;
// a batted-down ball is slapped straight into the turf at vz: anyone getting a hand on it on the way down
// catches / picks it only catchK x as often. fingertip = chance a fingertip on a diving pick try spikes it too
const BAT_SPIKE = { vz: -320 * S, spread: 0.6 * YD, catchK: 0.12, fingertip: 0.35 };
// a free lineman in the throwing lane (within lane yd of the QB) leaping at the release: chance to leap on a bullet / a
// short lob (none past deep yd); then odds he gets a hand on it if it passes him; standLob = a lob batted by a man not leaping
// strip attempts on a wrap-up tackle / sack (tryRun, trySack), and the chance the punch knocks it out (x qb / x rb)
const STRIP = { tryRun: 0.08, trySack: 0.25, fumble: 0.028, qb: 1.4, rb: 0.5 };
// (standBullet = a bullet batted by a lineman who isn't leaping, x0.3 if he was still blocked at the throw)
const BODY_HIT = { r: 0.55, h: 40 };   // a defender's body for the ball in flight: radius (yards), height (x S)
const DL_PICK = { base: 0.1, bulletK: 0.6, tipShare: 0.3 };   // a lineman's bat becomes a pick base of the time; x bulletK on bullets (-40%), tipShare of those picks are tips instead
const DL_LEAP = { userDef: 0.3, armsRange: 3.2, bullet: 0.14, lob: 0.01, deep: 18, lane: 6, batBullet: 0.22, batLob: 0.03, standBullet: 0.008, standLob: 0.0002, lobReach: 0.75 };   // (tips cut ~30%; a lob is very rarely tipped: only a leaping lineman whose hand (lobReach x the usual reach) is on the ball)
const ballG = () => 600 * S * GRAV_K;   // (see GRAV_K by AIR)
// loose-ball bounces (football-shaped): minVz = slowest drop that still bounces (S units); a hit counts as
// nose-first above noseAt -> pops up noseUp [min, +rand] of the drop speed, veers up to noseTurn rad, keeps
// noseKeep+ of its speed, backChance = kicks straight back; belly hits pop bellyUp, veer bellyTurn, keep bellyKeep.
// Rolling: roll = friction per sec, curl = how hard it curls off line, hop = chance/sec it pops up on an end.
// the football on the turf (06 ballTurf). A contact is read off the long axis's lean (|sin rot|): over pointAt = point first, under bellyAt =
const PUNT_LET_YD = 10;   // a punt you return: the forward key lets it go (bounce) only when it is coming down inside this many yards of your goal line
// belly, between = side / laces; jit = the random spread on that angle. up = hop [base, random] x the fall speed, keep = ground speed kept,
// turn = how far off line (rad). nose = point first tumbling forward, dig = point first tumbling backward (backShare of those come back)
const BOUNCE = { softVz: 12, minVz: 45, jit: 0.15, pointAt: 0.8, bellyAt: 0.42,
                 noseUp: [0.5, 0.3], noseKeep: 0.72, noseTurn: 0.45, noseSpin: 1.35, minSpin: 7, maxSpin: 22,
                 digUp: [0.35, 0.25], digKeep: 0.35, backShare: 0.5, digSpread: 0.35, digSide: 1.1,
                 bellyUp: [0.12, 0.12], bellyKeep: 0.82, bellyTurn: 0.15, sideUp: [0.2, 0.15], sideKeep: 0.55, sideTurn: 0.8,
                 // rolling: rockYd = yd travelled per half rock, rollR = the ball's girth radius (yd), a hop as the point comes down over hopSp yd/s (chance hop),
                 // under flatAt yd/s it stops rocking and spins flat (flatSpin rad/s) until stillAt
                 roll: 2.2, curl: 1.6, rockYd: 0.7, rockTilt: 0.3, rollR: 0.3, hop: 0.2, hopSp: 3, hopUp: [30, 35], flatAt: 1, flatSpin: 4, stillAt: 0.1,
                 // what starts it tumbling: hitBack = share of tips that tumble backward, hitSpin = a hit's tumble (rad/s), spiral = what is left of a pass's spin,
                 // kickSpin / kickBack = a kick's end over end and the share that come down turned the other way, tuckSide = the tucked ball off his middle (sprite units)
                 hitBack: 0.2, hitSpin: 9, spiral: 14, kickSpin: 8.4, kickBack: 0.25, tuckSide: 6 };
const LOOSE_REACH = 1.5 * YD;
const LOOSE_HEIGHT = 40 * S;
// defenders on a tipped/bobbled ball: chase at x speed/accel, reach x reach (range and height),
// pick it pick of the time, else bobble it again bobble of the time
const LOOSE_D = { speed: 1.05, accel: 1.6, reach: 1.25, pick: 0.28, bobble: 0.25, hands: 1.0, catchAt: 0.3, pull: 4 };   // (a won diving pick of a tipped ball: caught once his drawn hands are within hands yd, from catchAt of the dive, eased toward it at pull yd/s)
const PRESS_LEV = { inside: 0.55, outside: 0.25 };   // a press corner's shade: inside / outside leverage odds (the rest square)
const JAM_ZONE = 5 * YL;
const JAM_RANGE = 1.3 * YD;
// chance = chance a press corner lands his jam at the line. A landed jam holds the receiver dur seconds
// (x his jamMult; corners x cb), at slow x top speed. down = chance the jam puts him on the ground;
// after = slowdown he carries off the jam (wears off at BREAK_RECOVER/s); stick = seconds the jammer stays glued to him
// missStep = seconds a corner who whiffs on the jam stumbles before recovering
// past JAM_ZONE: a corner only tries the jam farTry of the time (else he just trails tight), and a landed one works x far
// defensive overhaul: the jam (pressMan). Patience: no jam until the receiver declares inside or outside (his lateral speed over declare x WR_TOP or
// declYd yd off his line), wait s at the most. Technique by ratings and help: a weak jammer (strength z under weakZ) mirrors with no contact (stays in
// phase stick x JAM.stick); with a safety deep on his side (within helpYd across) a strong one (z over strongZ) takes the two-hand jam (odds x two[0],
// time x two[1], a miss = a false step x two[2]); else the off-hand jam (odds x off[0], time x off[1]). A missed two-hand jam starts him out of phase
// On a press release (relDecide, where the game's jams are really decided: its release steps are the patience) the technique moves his press score by twoPrs /
// offPrs / mirPrs; a mirror that would have jammed is a stalemate instead (in phase, no contact)
const JAM2 = { declare: 0.25, declYd: 0.5, wait: 0.55, weakZ: -0.8, strongZ: 0.2, helpYd: 16, stick: 0.4, two: [1.15, 1.25, 1.7], off: [0.9, 0.85], twoPrs: 0.6, offPrs: -0.2, mirPrs: -0.4 };
// the hand fight at the line (looks only): while a press man's hands are on him (jamFightOn) both men carry the current hand move (jamMove), re-picked every beat s
const JAM_FIGHT = { beat: 0.32 };
// toe taps / drags at the sideline / end line (04 toeDown / toeStep): tap / drag = length base s + per s per yd/s of his speed (max s); fric / dragFric = 1/s the
// turf takes off his momentum (a drag's trailing toe bites more); hop = sprite units a tap hangs. How it ends: score = speed / fast (yd/s) + hit (a man within
// hitYd yd) - agi x agility steps + yd his momentum carries over the line / over + dragK (a drag); under stay = stays up, under stumble = hops out (stumbleT s,
// hops hops stepH sprite units high), else down: rolls when hit (rollTwist), slides on his hip off a drag (hipSlide s), else falls (TOE_FINE.fall)
const TOE_REACH = { tap: JUMP_REACH, drag: STAND_CATCH * 1.35 };   // the highest ball he plays on a sideline attempt (W = tap, S = drag): the hands reach out over the line while the feet stay in
const TOE_MOVE = { tap: { base: 0.34, per: -0.008, min: 0.24, max: 0.4 }, drag: { base: 0.42, per: -0.01, min: 0.28, max: 0.5 }, fric: 0.7, dragFric: 1.1, hop: 20,
  fast: 7, hit: 0.8, hitYd: 1.2, agi: 0.15, over: 5, dragK: 0.35, stay: 0.6, stumble: 1, stumbleT: 0.45, hops: 2, stepH: 4, rollTwist: 1, hipSlide: 0.8 };
const JAM = { chance: 0.9, dur: [0.11, 0.18], cb: 1.3, slow: 0.15, down: 0.025, after: 0.4, stick: 7, missStep: 0.15, farTry: 0.25, far: 0.4,
              stickLag: 0.1, stickAccel: 2.4, stickSpeed: 1.24, stickLead: 1.1, hipGap: 0.55 * YD,
              // losing a jam: fights fight s first, then sit (shoved down) downSit of the time, else stumbles (stumDur s, +stumSlow slow, capped at stumSpeed x top);
              // trip = chance a landed jam he survived trips him up tripAt s into the route
              fight: [0.55, 0.9], downSit: 0.55, stumDur: 0.3, stumSlow: 0.3, stumSpeed: 0.45, trip: 0.12, tripAt: [0.35, 1.0] };   // after a good jam (stick s): read lag x, accel x, speed x, lead on his route x, and he runs at the receiver's hip (that far behind / inside him)
// coverage tightness: deep defenders keep deepCushion yards over the man they're on; underneath defenders
// attached to a man sit attachGap yards off him; zone players shade zoneBlend of the way toward a threat;
// man defenders aim CPU DB ANTICIPATION seconds ahead of their man (slider dbLead) at manSpeed x their top speed
// breakRatio: a deep defender's man has "broken off" once his downfield speed is under this share of his speed;
// the defender then drives on him, aiming breakLead seconds ahead
// safetyLead: seconds ahead a deep safety aims on his man (his pursuit angle)
// safeties vs the deep ball: keep cushion yards over a deep threat, open and run when a vertical gets within
// alert yards; a throw of air+ yards is read in react s, and they break on it at speed x top / accel x accel
const DEEP_BALL = { cushion: 5, alert: 9, air: 18, react: 0.05, speed: 1, accel: 1 };   // (no burst with the ball in the air: same legs as in coverage)
// a receiver who has settled (hitch / curl / sit: slower than speed yd/s) is a target: dist = how close to the last spot he
// slows to a straight settle, speed = that settle's pace (yd/s); a defender looking for work scores a settled man +bonus yd of
// openness, and a linebacker within reach yd of one attaches to him (a zone is priority, but nobody gets left alone)
const SETTLE = { dist: 1.2, speed: 3.5, still: 2.6, bonus: 12, reach: 16 };   // (still / bonus / reach: DBs spot a hitch sooner and close on it faster)
// DB hips / head technique (man coverage; looks + eye odds). hips: 'square' | 'open' | 'flipped' | 'trail'; head target: 'qb' | 'man' | 'ball' | 'zone'
const DB_TURN = { open: 4, openVx: 0.6, plantVx: 0.35, cross: 0.45, crossGap: 1.2, trail: 1.5,   // yd of cushion where the hips open on a vertical stem (receiver speed >= openVx x WR_TOP; under plantVx he stays square) / receiver lateral speed (x WR_TOP) + yd across the face = a flip / yd beaten = trail
                  flip: 0.1, headDelay: 0.3, locate: 0.9, locateTrail: 0.5,                          // s to turn the hips (/ coverage x agility) / s from the receiver's head turning back to his / chance he finds the ball in time: square-open-flipped vs trailing
                  enter: 0.9, run: 5, edge: 0.9, read: 0.35, pass: 0.3,                                // zone: x zone radius that counts as "in his zone" / yd behind a runner he still turns to run with / x leash = the zone edge (pass-off) / s to read the QB before eyes go to the man / s from the edge to sitting back down (both / coverage x awareness)
                  stem: 0.7, stemDepth: 3, match: 0.25, stumbleHips: 1.3, paRead: 0.8,                  // Cover 4 pattern match: #1 (the safety's #2) running vertical at >= stem x WR_TOP past stemDepth yd = turn and run man; s to read it (/ coverage x awareness) / x stumble odds on a double move while his hips are turned / play action: bite chance / (coverage sell rating ^ paRead)
                  debug: false };                                                                  // true = draw each DB's assignment, hips and head target
// defensive overhaul: deep-zone gaits with a one-way turn (zoneDefend). Before the throw a deep man backpedals / shuffles; he opens to run when a
// vertical threat (vx over vert x WR_TOP) gets within cushion yd, and once open he stays turned until the throw or the threat breaks off underneath him by
// release yd. Lateral: shuffle under crossYd, a crossover run (cross x his top) past it; ease = s his target is eased over (no stop-start on a 1 yd move)
const DB_GAIT = { cushion: 7, vert: 0.45, release: 3, crossYd: 3, cross: 0.85, shuffle: 6.5, ease: 0.15 };
// defensive overhaul: going to the ball (defendBall + the contested catch). In phase = within phaseYd of his man and not trailing: he may look back
// for it in the last lookT s; out of phase = he never looks back, plays the hands. Where he is at the catch sets the try: [pick x, breakup x]
// under = undercutting the throwing lane, top = over the top, trail = behind him (rakes at the hands)
const BALL_PHASE = { phaseYd: 1.4, lookT: 0.45, trailYd: 0.3, underYd: 0.4, laneYd: 1.2, topYd: 0.5, under: [1.4, 0.95], top: [1.15, 1], trail: [0.6, 1.3] };
// DB_TRACK: a pass the target won't get to, with a cover man whose eyes are on the ball (dbGoPick, once a throw, from `at` s out): he attacks its path at the earliest
// spot he can reach with the ball under `chest` x his reach, aiming `thru` yd past it so he meets it running, never standing on the spot; his hands come up as
// catching hands only in the last `hands` s (no tip arms). a catcher who can reach the landing (btTime less `near` x his catch radius, within `slack` s) = not stray. Pick odds: the catch rolls as before
const DB_TRACK = { at: 1.6, chest: 0.7, thru: 1.5, hands: 0.15, near: 1.6, slack: 0.3, from: 0.5 };
const COVER = { deepCushion: 3.5, attachGap: 0.28, zoneBlend: 0.95, manSpeed: 1.13, breakRatio: 0.72, breakLead: 1.0, safetyLead: 0.8 };   // (manSpeed 1.07, breakRatio 0.6, breakLead 0.7 before)
// deep routes: between = how much of the way (x skill) a cover man gets between the receiver and a ball in the air; trailK = x that step for a DB who
// trailed his man the whole route
const DEEP_COV = { between: 1.0, trailK: 0.3 };
// pre-snap: a receiver counts as covered if a defender is within lateral yards of him and no deeper than depth
// yards off the ball; otherwise one rotates over him, shade yards inside
const ROTATE = { lateral: 4.5, depth: 9, shade: 1 };
// a deep safety splitting two verticals sits cushion yards deeper than the deeper of the two. He splits only two he can reach either of from the middle:
// half their gap <= his zone speed x reachT s (a deep ball's hang time after his break) + depthK yd per yd he sits deeper than them; wider = he sits over the nearer one
const SAFETY_SPLIT = { cushion: 4, reachT: 1.0, depthK: 0.5 };
// deep safety vs an over route: with no vertical past vertX yds in his area, he drives on a crosser between
// minX and maxX yds downfield (cross = share of its speed going sideways) heading within reach x his zone radius
// of his spot; lead = s he aims ahead of it, gap = YD he stays over the top of it
const OVER_DRIVE = { vertX: 6, minX: 8, maxX: 24, cross: 0.7, reach: 1.6, lead: 0.5, gap: 1 };
const HANDFIGHT_RANGE = 1.0 * YD;
// a defender hand-fighting the target holds him to slow (slot receivers slot) x his top speed
// hand-fought at the catch: he goes one-handed automatically, catching x catch; a miss is the DB swatting it out
// swat of the time (else it just pops out of the one hand), never announced
const HANDFIGHT = { slow: 0.92, slot: 0.96, catch: 0.85, swat: 0.45 };
// push-offs (never flagged): while hand-fought, the receiver shoves his man off at rate per second (x his strength
// vs the defender's), at most once every `every` s; the defender is nudged shove yards back and stuck for stun s,
// and for upset s he's off balance: no leaping for it, he can only punch at the ball as it's caught
const PUSH_OFF = { rate: 1.2, every: 0.8, stun: 0, shove: 0.06 * YD, upset: 1.2, range: 1.5, near: 3.5 * YD };   // (subtle: a tiny shove, no freeze on the defender's feet, only close to the catch point (near))
// the push-off only counts while they're still tangled up (within range x hand-fight range); once he's clear it's gone
const pushedOff = d => clock < (d.pushedUntil || 0) && !!tgt && dist(d, tgt) <= HANDFIGHT_RANGE * PUSH_OFF.range;
// Scouts (your franchise only: scoutsOn()). Every team has two, an offense and a defense
// one, at STAFF[team].sc.off / .def (saved with the world; made on first use by scoutsOf, so old saves need nothing). Hired / fired on the hiring board.
const SCOUT = {
  start: [1, 3], ai: [1.5, 4.5],                 // stars (half stars) of your scouts on a new career / a new team; of the other teams' scouts
  budget: 4,                                     // $M added to the staff budget while scouts are on (two more salaries to carry)
  salK: 0.45,                                    // a scout's pay = a coach's market salary x this ($M a year, counts against the staff budget)
  err1: 1.5, errStar: 0.3, errMin: 0.1,          // his potential guess is off by up to DRAFT.scoutErr x (err1 - errStar x (stars - 1)): 1 star is worse than the old scouting, 3 a little better
  grpBonus: 0.3, specBonus: 0.15, plBonus: 0.6,  // share of that error cut for his assigned position group / the group he knows best / a prospect assigned by name
  weeks: 14, perRound: 32,                       // weeks of the season it takes a scout to get through his side of the class; board places per round
  maxPlayers: 3,                                 // prospects one scout can be assigned by name
  groups: { off: ['QB', 'RB', 'WR', 'TE', 'OL', 'K'], def: ['DL', 'LB', 'CB', 'S'] },
  gen: { pts: 54, find: 0.25, findStar: 0.15 },  // GENERATIONAL = true potential points of at least this; chance he spots one = find + findStar x stars
  under: { rounds: 2, find: 0.12, findStar: 0.1, max: 4 },   // UNDERRATED = really worth a pick this many rounds earlier than the board has him; most of them one scout reports
  focus: 0.25,                                   // + to both odds for his assigned group / his named prospects
  wrong: 0.5, wrongStar: 0.1,                    // chance of one false alarm a draft = wrong - wrongStar x stars
  combine1: 0.9,                                 // Combine Guy I: x his error (exact on the physical numbers)
  bustRounds: 3, bustGap: 4,                     // Bust Detector: looks at prospects on the board's first rounds whose real potential is this many points under the board's guess
  // prospect scouting (draft board SCOUT button): a scout sends himself to a prospect for a week, then files a report
  slots: [1, 2, 3],                              // prospects a week a scout can look at, by stars (1-2 / 2.5-3.5 / 4+); + Extra Eyes
  repErr: 0.2, repStar: 0.08,                    // a report cuts his potential error to this share (x (1 - repStar a star above 1))
  // BOOM / BUST stamps (scoutCalls, draft day) + phone calls during your pick (draftCallTurn / draftCallBust in 09)
  call: { sure: 1, gap: 2,                       // stamp only if his potential error (DRAFT.scoutErr x scoutErrK) is under sure pts AND the real gap is this many rounds (a GENERATIONAL always is)
          wrong: 0.12, wrongStar: 0.03,          // share of stamps that are the wrong one = wrong - wrongStar x (stars - 1): about none at 5 stars (hash of name + year)
          per: [1.2, 1.7, 2.3, 3.1, 4],          // calls a draft per scout by stars 1..5 (+ a hashed 0-1, floored): 1 star once or twice, a 5-star pair about every round
          bellGap: 1.3, ringS: 1.6, openS: 0.35 },  // s from your pick's bell to the ring; s the phone rattles; s the bubble takes to open
};
// Draft board (your franchise; `// --- the draft board` in 09-season): next spring's class exists from week 1 (scoutClass / LEAGUE.nextClass, one class
// ahead only). No college games: every prospect gets one form roll a week (boardWeek, from leagueWeek). Kept per prospect: p.bd = { pv (perceived score),
// r (last week's rank), h (rank history) }. Form, stat lines, schools and each team's grades come from hashes of his name: nothing else is stored.
const BOARD = {
  rating: 0.55,                                  // a prospect's true score = his rating x this + his potential points x the rest
  noise: 5, ema: 0.2,                            // a week's form = true score + about +-noise (x up to 3); perceived score moves this share of the way to it each week
  hype: 0.6, hypeErr: 4, hypeWeeks: 12,          // preseason hype (true score + about +-hypeErr): its weight in week 1, fading to 0 by hypeWeeks
  maxMove: 12, hist: 18,                         // most board places a prospect moves in a week; weeks of rank history kept (the trend line)
  posK: 0.12, posDraft: 3,                      // how much of the trade position value (TRADE.pos) counts in the board order; points a team adds per 1.0 of it when it picks
  kGen: 39, kGenK: 0.9,                         // a kicker is only on the board with a true score of at least this (one a class at most); his position value then
  gradeK: 1, foK: 0.5, dayNoise: 1.5,            // a team's grade is off by up to DRAFT.scoutErr x its scout's error x gradeK + its front office's hunches (FRONT_OFFICE.draftNoise) x foK; random points on draft day
  rangeOff: 2,                                   // SCOUTS off: the board's potential range is this much wider
  qErr: 0.12, str: [-0.3, 0.2, 0.55],            // your read of the class (q, -1..1) is off by up to qErr per point of scout error; WEAK below / AVERAGE / STRONG / LOADED above
  mockRounds: 2, rows: 11,                       // rounds in the mock draft; rows a page
  // the class as a pick sees it: bands = last board place of the top 5 / round 1 / round 2 (the rest = later); base / sd = an average class's mean grade there and its spread
  bands: [5, 32, 64], bandBase: [43.2, 38.8, 34.2, 24], bandSd: [2.5, 1.8, 1.6, 1.1],   // (measured over 150 classes)
  bandK: 0.12, bandLo: 0.75, bandHi: 1.4,        // a pick's value x (1 + bandK per spread above average), kept inside lo..hi
  bandErr: 0.4,                                  // a team's read of a whole band is off by up to its scout error x this (so teams disagree on a class)
  genLift: 0.2, genTop: 8,                      // a generational prospect a team knows of in the board's top genTop adds this to the top band only
  tag: [0.93, 1.07, 1.22],                       // the trade screen's pick tag: WEAK below / AVERAGE / STRONG / LOADED above (class factor)
};
// how computer teams pick (draftChoice, 09-season): one score per prospect in the top `look` of the board = a weighted sum of the factors below. A good front office
// (foSkill near 1) uses these weights nearly as written; a poor one drifts: hype (the public board, flashy skill spots) and need pulled up, a bigger random term, and
// now and then it falls for one prospect. Every blend is smooth in foSkill (no tiers). Units: grade points (a prospect's board grade is about 20-52).
const DRAFT_AI = {
  look: 40,                                      // board places a team considers
  talent: 1,                                     // x the team's own grade of him (boardGrade): the biggest single factor
  need: 3.2,                                     // x the hole's severity at his position (teamNeeds 0-1, + 0.5 for an empty starting spot)...
  needAge: 1.2,                                  // ...+ x the share of that group's starters past their peak age or on their last contract year
  needRound: [1.15, 1.05, 0.95, 0.6, 0.45, 0.35, 0.3],   // need x this by round: matters early, late rounds = best player available
  fills: 0.5, noRoom: -2.5,                      // he beats the group's weakest starter / he would not get on the field (x needRound too)
  pos: 3,                                        // x (position value - 1) (TRADE.pos via boardPos), x posRound for his kind of spot:
  posRound: { prem: [1.35, 1.2, 1.05, 1, 1, 1, 1], disc: [0.55, 0.8, 0.95, 1, 1, 1, 1] },   // premium spots pushed up early; the discounted ones down in round 1
  prem: ['QB', 'OT', 'EDGE', 'CB', 'WR'], disc: ['RB', 'LB', 'S', 'TE', 'G'],
  kLate: 4,                                      // a kicker before this round: the full DRAFT.kickerPenalty (from it on: half)
  qbHas: -9, qbNeed: 3.5,                        // QB: a good young starter = this in rounds 1-2 / a poor or old starter = this (any round)
  qbGood: 3.5, qbYoung: 3, qbPoor: 2.5,          // good = qbGood+ stars and qbYoung+ years before his peak ends; poor = under qbPoor stars; old = past his peak
  fall: 0.12, fallMax: 3, reach: 0.1, reachFree: 8,   // per board place he fell past his public rank (up to fallMax) / per place picked above it, past reachFree places
  time: 1.6,                                     // a contender (TRADE.mode now > 1) leans to ready-now players, a rebuilder (now < 1) to ceiling and youth: x (now - 1) x (ready - ceiling)
  youth: 0.25,                                   // per year under 22 counts as ceiling (over 22 against)
  lean: 2.5,                                     // scheme / tendency fit: x leanBias
  dup: 2.2, dupBack: 2,                          // per earlier pick at his position in this draft / extra when the team's last pick was the same position
  noise: { good: 0.5, bad: 1.6 },                // draft-day luck x BOARD.dayNoise: x good for a perfect front office, + x bad more for a hopeless one (live picks only)
  hype: 0.08, flash: 1.6, needOver: 0.8,         // poor front office drift (x (1 - foSkill)): points per board place nearer #1, a bonus at QB / WR / RB, need weight x (1 + this)
  love: 0.12, loveBonus: 6,                      // odds (x (1 - foSkill)) it has fallen for a given prospect (seeded: the same all spring) / the points it adds
};
const bdHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };   // 0-1, the same for the same text
const bdSym = s => bdHash(s + '+') + bdHash(s + '-') - 1;                           // -1..1, mostly near 0
const bdGauss = s => (bdHash(s + 'a') + bdHash(s + 'b') + bdHash(s + 'c') - 1.5) * 2;   // about -3..3 (like gauss)
const bdRng = s => { let a = Math.floor(bdHash(s) * 4294967296); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };   // a seeded random stream
// Poaching (another team's front office > POACH): a coordinator, trainer or scout, never a head coach. The offer = a salary ($M a year, against your
// staff budget) + credits up front (+ the buyout of the man he replaces).
const POACH = {
  minRaise: 1.15, maxRaise: 2.5, step: 0.1,      // the salary offer: at least / at most x his pay now; the +/- step ($M)
  credMin: 2, credStar: 1, credMore: 10,         // the least credits = credMin + credStar x his stars (3-7; a signing costs 3-25); how far above it you can go
  base: 0.4, perRaise: 0.8, perCred: 0.03,       // chance at the minimum offer; + per 100% more salary; + per extra credit
  perStar: 0.07, perWin: 0.3,                    // - per star above 1; - x (his team's win share - 0.5)
  pMin: 0.03, pMax: 0.95,
  lockWeeks: 6, yearWeeks: 30,                   // a no: he won't hear another offer for this many weeks (yearWeeks = the week count's length of a year)
  years: 2,                                      // the contract he signs
  scoutK: 0.25,                                  // scouting him first (his dossier) = this share of the least credits, at least 1 (1-2 credits)
};
// --- staff traits (v0.64): ONE table for coordinators ('co' = either, 'oc', 'dc'), scouts ('sc') and trainers ('tr'). The stored shape stays
// c.trait / c.tlvl / c.trait2 (the trait's name). Levels: a coordinator's tlvl (2 at 3 stars, 3 at 4 stars, buttons on his page); scouts and trainers
// level with their stars (STAFF_TL). A second trait (trait2) counts as level 1. `traitOn(c, id)` = 0-3; `stT(id, side)` / `stV(id, side)` = the
// level / the level's number `v` for YOUR franchise's staff (side 'off' / 'def' / null = any). Every hook reads stV / stT with a named number here.
const STAFF_TRAITS = [
  { id: "Players' Coach", role: 'co', lv: ['+5% player mood', '+8% player mood', 'his side asks a little less to extend'], v: [5, 8, 8], ask: 0.05 },
  { id: 'Fire Starter', role: 'co', lv: ['mood boost when hired', '+ a small boost after a loss', '+ at halftime when trailing'], hire: 6, v: [0, 2, 2], half: 3 },
  { id: 'Peacekeeper', role: 'co', lv: ["sour moods don't spread", '+ staff chemistry', "a sour player's own mood recovers faster"], v: [0.5, 0.5, 0.5], chem: 2, back: 1.6 },
  { id: 'Fresh Legs', role: 'co', lv: ['+5% condition a game', '+8% condition a game', 'less 4th-quarter fatigue on his side'], v: [0.05, 0.08, 0.08], q4: 0.75 },
  { id: 'Silver Lining', role: 'co', lv: ["injuries don't sink the room", 'morale drop after a loss halved', 'none after a close loss'], v: [1, 0.5, 0.5], close: 7 },
  { id: 'Extra Eyes', role: 'co', lv: ['+3 scoutable players', '+1 prospect scout slot a week', '+2 prospect scout slots a week'], v: [0, 1, 2] },
  { id: 'Talent Spotter', role: 'co', lv: ['+0.5 potential', 'young players gain XP faster', '+1 potential for one rookie a year'], v: [0.5, 0.5, 0.5], xp: 1.15, young: 24 },
  { id: 'Mad Scientist', role: 'oc', lv: ['+1 formation in his binder', '+1 pencil', '+1 more of each'], forms: [1, 1, 2], pens: [0, 1, 2] },
  { id: 'Script Writer', role: 'oc', lv: ['first 3 plays get a fit bonus', 'first 5 plays', '+ first drive after halftime'], v: [3, 5, 5], fit: 1.25 },
  { id: 'Tempo Freak', role: 'oc', lv: ['faster snaps', 'their defense tires faster', 'no defensive subs mid-drive'], v: [0.8, 0.8, 0.8], wear: 1.25 },
  { id: 'Quarterback Whisperer', role: 'oc', lv: ['QB XP +10%', '+1 audible', '+1 hot route'], v: [1.1, 1.1, 1.1] },
  { id: 'Red Zone Artist', role: 'oc', lv: ['fit bonus inside the 10', 'inside the 20', 'a bigger one inside the 5'], v: [10, 20, 20], fit: 1.2, fit5: 1.4 },
  { id: 'Feed the Hot Hand', role: 'oc', lv: ['after 3 catches his routes are called more', 'after 2', '+ a back after 3 good runs'], v: [3, 2, 2], runs: 3, good: 5, k: 2.5 },
  { id: 'Two-Minute Professor', role: 'oc', lv: ['sharper formations in the hurry-up', 'sharper calls too', 'one free clock stop a half'], v: [1, 1, 1], fit: 1.2, secs: 120 },
  { id: 'Send Everybody', role: 'dc', lv: ['+1 blitz call in his binder', 'blitzers get home faster', 'less big-play risk when it misses'], v: [0, 1.08, 1.08], big: 0.7 },
  { id: 'Disguise Artist', role: 'dc', lv: ['CPU QBs read coverage worse', 'much worse', 'they sometimes throw into it'], v: [0.12, 0.25, 0.25], into: 0.08 },
  { id: "Bend Don't Break", role: 'dc', lv: ['tighter coverage inside the 20', 'inside the 30', 'a boost on goal-line stands'], v: [20, 30, 30], cov: 0.9, gl: 0.8 },
  { id: 'Takeaway Culture', role: 'dc', lv: ['more punch-out tries', 'more tips become picks', 'longer returns'], v: [1.3, 1.3, 1.3], tips: 1.3, ret: 1.1 },
  { id: 'Film Junkie', role: 'dc', lv: ['learns your habits faster', '+ reads your season film from 2 stars', '+ leans on this game harder'], v: [0.65, 0.5, 0.4], season: 2, game: 1.25 },   // (v = x the notes' prior (less = sooner), season = stars for season notes at II, game = x this game's notes at III)
  { id: 'Halftime Genius', role: 'dc', lv: ['bigger halftime adjustments', 'adjusts from the 2nd quarter', 'even bigger adjustments'], v: [1.8, 1.8, 2.4] },   // (v = x his halftime re-weight)
  { id: 'Mind Reader', role: 'dc', lv: ['sometimes reads run or pass at the snap', 'reads it more often', 'his men react to it even faster'], v: [0.06, 0.1, 0.12], read: 0.35, react: 0.6, react3: 0.4 },   // (v = chance a snap; read = x run read on a run, react = x zone reaction on a pass (III: react3))
  { id: 'Third Down Specialist', role: 'dc', lv: ['better calls on 3rd and long', 'every 3rd down', '4th down too'], v: [7, 1, 1], k: 0.88 },
  { id: 'Gem Finder', role: 'sc', lv: ['sharper on rounds 5-7', 'rounds 3-7', 'marks one hidden gem a year'], v: [5, 3, 3], err: 0.6 },
  { id: 'Bust Detector', role: 'sc', lv: ['warns off 1 prospect a year', '2 a year', 'says why'], v: [1, 2, 2] },
  { id: 'Combine Guy', role: 'sc', lv: ['exact speed + strength', 'steadier other grades', 'exact on every physical'], v: [0, 0.8, 0.6] },
  { id: 'Bone Setter', role: 'tr', lv: ['injuries 1 week shorter', 'lower playing-hurt risk', 'fewer season-enders'], v: [1, 1, 1], hurt: 0.8, season: 0.6 },
  { id: 'Ice Bath', role: 'tr', lv: ['+1 recovery slot', 'stronger slots', '+1 more'], v: [1, 1, 2], k: 1.15 },
  { id: 'Fourth Quarter Legs', role: 'tr', lv: ['less 4th-quarter fatigue', 'overtime too', 'bigger legs bump on timeouts'], v: [0.8, 0.8, 0.8], to: 1.5 },
];
const STAFF_TL = [3, 4];                          // a scout / trainer's trait level: 2 from this many stars, 3 from this many
const TRAIT_OLD = { Likeable: "Players' Coach", Motivator: 'Fire Starter', Negotiator: 'Peacekeeper', Physio: 'Fresh Legs', Positive: 'Silver Lining', Scout: 'Extra Eyes' };   // coordinator renames (the trainer's Physio keeps its name)
const TRAIT_ASK = ['Eraser'];   // waiting on Brandon: never in a pool until built (Film Junkie / Halftime Genius / Mind Reader built in defense)
const STAFF_QUIRKS = {   // c.quirk: no levels, some staff only (QUIRK_ODDS of a generated man)
  Stubborn: { text: 'fewer pencils; his signature call stays', pens: -1, role: 'co' },
  Climber: { text: 'gets head coach calls sooner', poach: 1.6 },
  Loyal: { text: 'hard to poach, cheaper to extend', poach: 0.35, ask: 0.85 },
  Gambler: { text: 'goes for it / blitzes more in sims', go: 1.5, role: 'co' },
};
const QUIRK_ODDS = 0.3;
// --- binders (v0.64): your coordinators' playbooks. Everything lives ON the coordinator (c.book), so a new man starts clean.
// c.book = { m: { key: 1 circled | -1 crossed }, r: { 'form|call|slot': route }, j: { 'cov|slot': job }, memo: { form, shell, lean, blitz, press, orig } }
// offense keys = 'FORM|call' (calls = LIVE_CALLS good / bad combos and run schemes); defense keys = the coverage name.
const BOOK = {
  forms: 4,                                      // formations in an OC's binder (his top ones for his style; Mad Scientist adds)
  offBook: 0.15,                                 // x a formation's weight in your live picks when it is not in his binder
  pens: { base: 0, perStar: 1, perHC: 0.5 },     // pencils (route / job edits) = round(base + perStar x his stars + perHC x your head coach stars)
  marks: { base: 2, perStar: 1, perHC: 1 },      // circles (and, separately, cross-outs) = round(base + perStar x stars + perHC x HC stars)
  perCall: 1, perCall5: 2,                       // route / job edits per call (a 5-star coordinator: perCall5)
  moreK: 2.2,                                    // x a circled call's weight
  simK: 5,                                       // most circles counted toward the sims' small nudge (1% each)
  jobs: ['DEEP', 'MID', 'FLAT', 'MAN', 'BLITZ'], // the back seven's jobs, in the cycle order
  memoStars: [3, 5],                             // your head coach stars for the memo's favourite formation / shell, and for the lean
};
const TRAIT_BY = Object.fromEntries(STAFF_TRAITS.map(t => [t.id, t]));
const traitMig = (c, trainer) => { if (!c) return c; if (!trainer) { if (TRAIT_OLD[c.trait]) c.trait = TRAIT_OLD[c.trait]; if (TRAIT_OLD[c.trait2]) c.trait2 = TRAIT_OLD[c.trait2]; } if (c.trait2 && c.trait2 === c.trait) c.trait2 = null; return c; };
const traitPool = role => STAFF_TRAITS.filter(t => !TRAIT_ASK.includes(t.id) && (t.role === role || (t.role === 'co' && (role === 'oc' || role === 'dc')))).map(t => t.id);
function traitOn(c, id) {   // his level in a trait, 0-3
  if (!c) return 0;
  const coord = /COORDINATOR/.test(c.role || '') || c.role === 'oc' || c.role === 'dc', base = coord ? Math.min(3, c.tlvl || 1) : 1 + (c.stars >= STAFF_TL[0]) + (c.stars >= STAFF_TL[1]);
  return Math.max(c.trait === id ? base : 0, c.trait2 === id ? 1 : 0);
}
const traitText = (id, lv) => { const t = TRAIT_BY[id]; return t ? t.lv.slice(0, Math.max(1, lv)).join(' / ') : ''; };
function myStaffList(side) {   // your franchise's staff (side: 'off' / 'def' / null = all)
  if (typeof xpcOn !== 'function' || !xpcOn()) return [];
  const s = STAFF[MATCH.you] || {}, tr = career.prac && career.prac.tr || {}, sc = s.sc || {}, out = [];   // (MATCH.you: your team, whoever has the ball)
  if (side !== 'def') out.push(s.oc, tr.off, sc.off); if (side !== 'off') out.push(s.dc, tr.def, sc.def);
  return out.filter(Boolean);
}
const stT = (id, side) => myStaffList(side).reduce((m, c) => Math.max(m, traitOn(c, id)), 0);
const stV = (id, side, key = 'v') => { const l = stT(id, side), t = TRAIT_BY[id]; return l && t[key] ? (Array.isArray(t[key]) ? t[key][l - 1] : t[key]) : 0; };
const quirkOf = (c, q) => !!c && c.quirk === q;
const yourDefLive = () => SIDE.ctl.off === 'cpu' && !GAMEMODE.side && !tut && xpcOn();   // (you are playing their drive)
function defTraitK(p, kind) {   // x on a live play's odds from your DC's traits; p = the defender (or null for team-wide), only while you play defense
  if (!yourDefLive() || (p && p.team !== 'def')) return 1;
  const T = TRAIT_BY;   // (flipped: their offense drives toward FIELD too, so yards to go = FIELD - los)
  const toGo = (FIELD - los) / YL;
  if (kind === 'punch') return stT('Takeaway Culture', 'def') ? T['Takeaway Culture'].v[0] : 1;
  if (kind === 'pick') return stT('Takeaway Culture', 'def') >= 2 ? T['Takeaway Culture'].tips : 1;
  if (kind === 'ret') return stT('Takeaway Culture', 'def') >= 3 ? T['Takeaway Culture'].ret : 1;
  if (kind === 'rush') return stV('Send Everybody', 'def') || 1;
  if (kind === 'cov') {   // x their catch odds: Bend Don't Break inside the 20 / 30, goal-line stands; Third Down Specialist on 3rd (and long) / 4th
    let k = 1; const b = stT("Bend Don't Break", 'def');
    if (b && toGo <= T["Bend Don't Break"].v[b - 1]) k *= toGo <= 5 && b >= 3 ? T["Bend Don't Break"].gl : T["Bend Don't Break"].cov;
    if (thirdDownOn()) k *= T['Third Down Specialist'].k;
    return k;
  }
  if (kind === 'read') return 1 + stV('Disguise Artist', 'def');   // x the CPU QB's read error
  return 1;
}
function thirdDownOn() {   // Third Down Specialist: this down counts (3rd and long / every 3rd / 4th too)
  const L = stT('Third Down Specialist', 'def'); if (!L || typeof down === 'undefined') return false;
  const togo = (lineToGain - los) / YL;
  return (down === 3 && (L >= 2 || togo >= TRAIT_BY['Third Down Specialist'].v[0])) || (down === 4 && L >= 3);
}
// Referees: penalties (SETTINGS.penalties, gate flagsOn()) and booth review / challenges (SETTINGS.booth, gate boothOn()). Per save; a
// scrimmage / 1v1 / online read the main settings' (online = the host's). Off in the tutorial, the cold open, 1v1 and test mode (unless REF.force).
// Odds below are x diffX('flags') x the penalty's own slider (flHold / flDpi / flOpi / flRough / flOff / flFalse, GAME RULES sliders in DIFF_SLIDERS).
const REF = {
  rate: 0.12, callK: 0.4,   // (callK = share of the fouls that reach the officials (physical ones too) that are flagged at all) master on every penalty (x flagK: the called roll of live fouls, pre-snap / kick offside happening); REF.edge / REF.miss / REF.force don't read it
  force: null,   // TEST ONLY: 'hold' | 'pphold' | 'dpi' | 'edge' | 'opi' | 'rough' | 'false' | 'offside' | 'encroach' | 'dhold' | 'spot' | 'spotGoal' | 'knock' = make it happen on the next chance (null = off)
  miss: 0.02,    // a real foul that no official flags (very rare)
  // bad calls are fringe cases, never dice: a clear foul (severity >= clear) is always called by an official who can see it; a subtle one (below clear) is missed
  // miss[0] (beside an official) .. miss[1] (far away) of the time, more the subtler it is. Only a BORDERLINE play (just under a foul's line, flagEdge in 05) can be flagged
  // wrongly: wrong x (1 + (farK - 1) x how far the nearest official is) x the flags slider. Borderline bands: dpi = s before REF.dpi.early, opi = yd/s under REF.opi.v,
  // rough = s before REF.rough.late, hold = share of run-block pancakes that look like a takedown; s = the borderline look's severity range (soft looks). force 'edge' = TEST a borderline DPI flag
  // big = a live foul is only CALLED when its look is a big one the player can see: his man's reaction in v (PEN_VARS victim ids), or one of own (kind.variant: no victim reaction),
  // or a pre-snap / procedure foul (proc); a small look plays and is a no-call. user = a man the player steers is never fouled by a roll: dpiV / opiV = x the contact speed that makes it HIS foul
  big: { v: ['rip', 'spun', 'dragged', 'flung', 'floored'], own: ['tackle.wrap', 'rough.drive', 'rough.low'], proc: ['false', 'offside', 'encroach'] },
  user: { dpiV: 1.5, opiV: 1.5, aim: 0.5 },   // aim = how squarely his held direction must point at the other man (cos)
  edge: { clear: 0.4, miss: [0.04, 0.35], wrong: 0.002, farK: 3, dpi: 0.12, opi: 0.35, rough: 0.12, hold: 0.35, s: [0.05, 0.3] },
  flagCam: { lead: 0.7, hold: 1.3, fall: 0.9, push: 1.9, pan: 0.85 },   // a flagged play's replay (always a BIG PLAY): s before the foul the camera starts pushing in on it, s held, s easing back to the play; zoom x push, share of the way panned to the foul
  look: { dur: { pphold: 0.85, hold: 0.85, dpi: 0.65, opi: 0.55, rough: 0.6, grab: 0.8, tackle: 0.75, false: 0.5, offside: 0.5, encroach: 0.6, guilty: 1.1, point: 0.9, slow: 1.6, plead: 1.8 } },   // (x 0.7 + 0.6 x his severity)
  // two rolls a foul: it HAPPENS (its look always plays, severity s rolled in sev[kind]), then it is CALLED (REF.edge decides; near / far = the official's
  // distance band it uses; k / s0 / farK / max are only read when no officials are on the field); at most `most` flags a play
  call: { near: 8, far: 32, farK: 0.3, s0: 0.25, max: 0.95, most: 3,
    k: { pphold: 0.32, hold: 1, dpi: 0.95, opi: 0.6, rough: 0.95, dhold: 0.75, false: 1, offside: 1, encroach: 1 },
    sev: { pphold: [0.15, 1], hold: [0.2, 1], dpi: [0.3, 1], opi: [0.2, 1], rough: [0.5, 1], grab: [0.05, 0.45], tackle: [0.65, 1], false: [0.1, 1], offside: [0.1, 1], encroach: [0.7, 1] } },
  // defensive holding on a route (flagRoute, from update): a cover man within r yd of a receiver who is `past` YL beyond the line gets one roll a play (odds);
  // tackle = share that are an early tackle (obvious), else a jersey grab (subtle); the receiver is slowed slow[grab, tackle]; 5 yards and a first down
  dhold: { past: 5, r: 1, odds: 0.027, tackle: 0.22, slow: [0.3, 0.65], yds: 5 },   // the foul's look (penLook, 05; drawn in drawPlayer's arm chain): s it shows; started by the same roll that can be flagged, before the official reacts
  pre: { jumpV: 5, enc: 0.4, fs: 0.0075, off: 0.006, road: 1.5, jump: 0.6, yds: 5 },   // at the snap (a dice roll): false start / offside odds per snap, road offense x (1 + road x stadium pulse), YL the man lurches across, yards
  // booth review (boothOn): a bad spot only near the sticks (near YL) or a goal-line score with a defender within tdNear yd; never on 4th down
  spot: { near: 0.8, odds: 0.04, blindK: 3, over: [0.1, 0.45], max: 1.1, tdNear: 1.6, tdOdds: 0.02, tdShort: 0.4, look: 0.05, tdLook: 0.15, tdMargin: 0.6, pylon: 1.2 },   // a touchdown may only be looked at / ruled short when the ball is within tdMargin YL of the goal line, a defender within tdNear yd, and he dives / falls / reaches, is within pylon yd of a sideline, or caught it there (refTdClose)   // odds x blindK when the nearest official is down / screened; over = YL it lands past the line the wrong way; max = biggest error YL; tdShort = YL short of the goal line; look / tdLook = a right call the booth looks at anyway (STANDS)
  // accept / decline (penChoose, `// --- penalty choice` in 05): s of the referee's call before the choice (announce at annAt, the foul's signal at sigAt); s the CPU takes;
  // expected points = ep0 + epK x yards from the offense's goal, less downK[down-1] x (0.5 + to go / 10); 4th down = best of a field goal (fgV from fgYd on), a punt (punt yd)
  // or going for it (togo <= goYd, costs goCost); safety = -2 - kickV; late in a half (lateS NFL s via lateS()) the leading side wants the clock running: clock points
  choose: { callS: 4.2, annAt: 0.6, sigAt: 2.6, cpuS: 1.1, ep0: -0.6, epK: 0.068, downK: [0, 0.35, 0.85], fgYd: 62, fgV: 2.3, punt: 40, goYd: 1.5, goCost: 0.9, kickV: 0.6, lateS: 120, clock: 1.2 },
  boothCatch: 0.65,  // share of bad calls the booth reverses by itself; the rest are what challenges are for
  chal: 2,            // challenges a game (a lost one also costs a timeout)
  clip: { hold: 1.1,
    slowK: 0.35, slowLead: 0.5, slowHold: 0.5, slowRamp: 0.3,   // tape speed eases down to slowK from slowLead s before the foul to slowHold s after it (ramps slowRamp s each way)
    inS: 0.6, push: 1.12, pushW: 0.6, follow: 4, outS: 0.35, skipS: 0.2,   // ease-in s from the tape's camera, extra push at the foul (+- pushW s), flag-to-flag camera follow rate, out-transition s (skip)
    note: { w: 260, h: 64, y: 8, tilt: -0.035, paper: '#fff27a', band: '#f2df55', ink: '#3a2a00', sub: '#5a4a10', font: 24, subFont: 15, pop: 0.25 } },   // the PENALTY REPLAY sticky note (baked once a clip)   // penalty clip (pclipStart, 05): s the tape runs on past each flag (it starts REF.flagCam.lead s before it)
  rev: { still: 1.1, stamp: 1.8,   // s: the still frame when replays are off; the stamp
    slate: 1.8, look: 0.9, slowK: 0.35, rockSpan: 0.45, rockK: 0.5, rockN: 1, hold: 0.25, push: 2.2, base: 1.15, zoomE: 2.2, border: 6,
    pre: 0.9, near: 4, max: 6.5, tk: 1.6 },   // the tape starts `pre` s before the ball first came within `near` YL of the line (searched back from the end), the whole tape capped at `max` s; tk = yd a defender must be from the ball for a spot to be "a tackle there"   // slate s; the last `look` s of the tape played x slowK, then rockN rocks over rockSpan s at rockK x, held `hold` s at each end; zoom x push while looking (base before), eased zoomE /s; border px
  pphold: { grab: 0.024, slow: 0.45, flag: 0.25, yds: 10 },   // (flag unused, the call is REF.call)   // (flag 0.5 -> 0.25, opi 0.25 -> 0.12, dpi 0.35 -> 0.33, false start 0.012 -> 0.007, offside 0.008 -> 0.01: offense and defense fouls about as likely per play)   // pass pro: a beaten blocker grabs (x 1.4 - his blocking 0-1), the rusher slowed like a run grab; flag odds on a grab; yards
  dpi: { r: 0.8, early: 0.3, v: 1.2, odds: 0.24, watch: 0.4 },   // contact = a defender within r yd of the target, closing at v yd/s+, with more than `early` s before the ball gets there; flag odds (x watch when he is looking at the ball)
  opi: { r: 0.9, window: 0.35, v: 1.6, odds: 0.16, yds: 10 },     // the target closing on a defender within r yd in the last `window` s; flag odds; yards (replay the down)
  rough: { r: 1.2, late: 0.35, max: 1.4, v: 3, hit: 0.27, flag: 0.85, yds: 15 },   // a rusher reaching the QB `late` s past PRESSURE_THROW.window (until max s after the throw) at v yd/s+: hit odds (else he pulls up), flag odds on the hit
  // the crew on the field (`// --- officials`, 07; looks only, always on): home = [role, yd line, yd off the middle] at setup; distances: along the field YL, across YD
  crew: { home: [['R', 40, 5], ['U', 54, -1], ['L', 50, 0], ['B', 70, 3]],
    think: 0.25, jog: 4.2, run: 6.6,          // s between each man's looks; yd/s jogging between plays / running in a live play
    R: { back: 13, side: 5 }, U: { deep: 6 }, B: { deep: 20, lead: 11 }, L: { out: 0.9, lag: 2 },   // pre-snap / live spots (R behind the backfield to the QB's arm side, U over the ball, B deep, L on the far sideline)
    ko: { rBack: 5, rIn: 4, pylon: 0.6, pBack: 2, pSide: 5, uIn: 2, deep: 5, wide: 6 },   // kicks (refKickSpot): referee YL behind the kicker / YD in from his sideline, deep men YD in from the pylons; punts: referee YL behind / YD beside the punter, umpire YD in on the line, deep man YL past / YD wide of the returner
    post: { back: 0.5, out: 0.6 },             // field goal / try: the two under the posts stand this share of POST_PAD.back behind the end line (in front of the pad) and YD outside each upright
    gl: { yd: 10, live: 6 },                   // goal line: los within yd YL = line judge on the goal line, deep man on the end line; live ball within `live` YL = the line judge holds the goal line
    run2: { yd: 6, rTrail: 7, uDeep: 5 },      // a run still within yd YL of the line: referee YL behind the back, umpire YL off the ball over the middle
    sellYd: 1.5,                               // yd from a sideline an incompletion counts as a close call the sideline man sells
    sideK: 0.3,                               // share of the field width off the middle that counts as "at the sideline" (pylon touchdowns, close sideline catches)
    snapTp: 1.2,                              // yd: an official further than this from his pre-snap spot at the snap is put on it (refSnap)
    dirOn: 3, ffYd: 0, turnCarry: true, turnKeep: 0.5, camHys: 1.5, spotEase: 0.6, dirHold: 0.35, foShort: 1,   // turnKeep = share of his speed a sharp re-aim always keeps (a plant-and-turn, never a stand); camHys = yd past the camera's middle before the side he keeps flips; spotEase = s the live spot eases over; dirHold = s the spot holds after the play direction flips; foShort = yd: a follow leg shorter than this still eases to a stop
      // yd/s the ball must move the other way before the crew's play direction flips; yd the ball must be past him before he turns to face it the other way (0 = off: measured more quick turn-rounds with 1.5); a re-aim keeps only the part of his speed along the new heading (no instant 180 at full speed)
    gap: 2.6, camR: 3, reAim: 1.6, minMove: 1.1,   // yd kept from any player, yd off the camera's centre, yd a new spot must differ to re-aim, smallest walk
    hitR: 0.75, knockV: 6.2, cone: 0.7, knock: 0.12, bumpV: 2.6,   // collider yd; a knockdown = player faster than knockV yd/s heading at him (cos >= cone), then a knock roll (else a stagger bump); a bump above bumpV
    dodge: 0.6, dodgeR: 3.4, dodgeV: 3.5,      // odds he gets out of the way (once a play), when a man at dodgeV yd/s+ is within dodgeR yd and closing
    help: 30, dust: 0.25,                      // yd an official walks over to help a knocked-down one; s after the pull-up he dusts off
    relay: { toss: 0.55, gap: 0.45, near: 3, handUp: 1.5,   // ball relay: s in the air, s between catch and next throw, yd from the hash = he walks it there himself
      hand: 1.2, shovel: 6, pTime: 0.45, pDelay: 0.5, upWait: 1.4, far: 25, boyToss: 0.8, boyMax: 18,
      celebPoll: 0.3, celebMax: 14, boyOut: 0, boyIn: 2, giveRetry: 0.25, giveMax: 8,
      fetch: 12, fetchNear: 9, fetchV: 4.2, fetchMax: 6, over: 16, overT: 0.7 },   // a dead ball no one holds with the nearest official over fetch yd away: a player on his feet within fetchNear yd jogs (fetchV yd/s, gives up after fetchMax s) to it and gives it; an overhand toss (refTossK 3, overT s in the air) out to `over` yd
    follow: { lead: 0.9, still: 0.8, stillS: 0.4, reS: 0.5, smooth: 0.5, jump: 2.5 },   // (refs fix) a spot still moving = a follow leg: aimed lead s ahead along its velocity, pace = its speed + the gap / lead, no planned stop (a1 0), re-aimed when under reS s is left; braking leg once the spot has been under still yd/s for stillS s; a leg starting within keepPh s of the last one's end keeps its stride phase; smooth = old share of the spot velocity per look; a move over jump x pace = a jump to a new spot, not motion
    backMax: 2.2, backYd: 3.5,                 // fastest backpedal (yd/s) / longest backpedal leg (yd): past either he turns and runs, then turns back to the ball
    kSlide: 0.07, kSlideMax: 0.7,              // yd per yd/s of the hit, at most kSlideMax yd (his walk ends where he was hit)   // giveRetry = s between looks while the hand-off waits (official close and up, the man up), giveMax = longest it waits before the official walks to the spot himself   // boyOut = yd past a sideline the loose ball counts as out (ball boy), boyIn = yd inside the line the official takes the boy's toss   // a celebration in progress: the relay looks again every celebPoll s and waits up to celebMax s for it to end (never two balls)
    skipNear: 3,                              // yd: after a time skip (CONTINUE click / a replay) an official further than this from his new pre-snap spot is put this close to it (refReset)   // the man with the ball hands it over within hand yd, shovels it underhand within shovel yd (pTime s in the air, pDelay s after the whistle); an incompletion past far YL = a ball boy tosses a fresh one in (boyToss s; boyMax yd off his sideline he throws from)
    sig: 0.35, flagFly: 0.5, flagAt: 0.22,     // s after the whistle the signals start; a flag's flight s; s into the throw it leaves the hand
    stripes: { n: 3, nFar: 2 },   // an official's shirt: n black stripes close up (nFar far off, lod 0-1) between white ones, every band the same width
    shape: { torso: 0.84, shoulder: 1.12 },
    gait: { acc: 0.35, dec: 0.3, carry: 0.6 },   // an official's walk record: s to speed up / slow down at each end of a walk; carry = share of acc a re-aimed leg takes to go from the speed he had to the new one (his legs: the players' own stride, SL_GAIT)
    build: { tall: [0.93, 1.08], wide: [0, 0.45] } },  // each official's seeded height (x his scale) and build width (P.bw 0 lean .. 1 heavy)
};
const flagsTest = () => !!REF.force;
const refGate = () => !(typeof tut !== 'undefined' && tut) && !(typeof CO !== 'undefined' && CO) && !(typeof oo !== 'undefined' && oo) &&!(GAMEMODE.test && !flagsTest()) && !(typeof LG_SAND !== 'undefined' && LG_SAND);
const refSet = k => GAMEMODE.side && !sideMain() ? SETTINGS['ex' + k[0].toUpperCase() + k.slice(1)] === true : SETTINGS[k] !== false;   // ('penalties' / 'booth': on by default; a practice / college / test game keeps its own, default off)
function flagsOn() { return refGate() && (refSet('penalties') || REF.force != null) && !ftNoRisk(3); }   // (field tutorial games 1-2: no flags)
const flagK = key => flagsOn() ? REF.rate * styleX('flags') * diffX('flags') * diffX(key) : 0;   // (a penalty's odds multiplier: 0 with penalties off)
function boothOn() { return refGate() && !pracLive() && (refSet('booth') || REF.force === 'spot' || REF.force === 'spotGoal') && !ftNoRisk(3); }   // (field tutorial games 1-2: no booth review)
// Contracts (SETTINGS.contracts, gate contractsOn(); code: `// --- contracts` in 11-cards-trades): your head coach deal (credits, paid at the
// season's end), staff extensions / poach alerts, player extensions. Off = AUTO.
const CONTRACT = {
  // the shared NEGOTIATE popup: interest 0-1 = base + perPay x (offer / ask - 1) ...; >= signs he signs, < cold is COLD, < low sours the talks
  neg: { tries: 3, base: 0.62, signs: 0.6, cold: 0.35, low: 0.2, perPay: 1.6, perYr: 0.06, perBonus: 0.02, chip: 0.05, give: 0.35, floor: 0.15, lockWeeks: 1,
         payStep: 0.1, payLo: 0.5, payHi: 1.6, bonusMax: 15 },   // give = share of the gap his ask moves toward a WARM counter (never more than floor of the first ask); pay steppers run payLo..payHi x the ask
  // your deal: pay = credits a season
  hc: { pay: [10, 30], perStar: 3, perWin: 12, perPO: 3, perOffer: 1, offerMax: 5,   // fair pay = pay[0] + perStar x your stars + perWin x (win share - 0.5) + perPO x playoff runs here + perOffer x job offers (to offerMax)
        yrs: [3, 4], payStep: 1, bonusStep: 1, bonusMax: 10, bonusK: 0.5,           // signing bonus: credits now; each bonus credit weighs bonusK of a pay credit x the years
        buyout: 0.5, lapse: 0.85, renegWin: 0.6, extLeft: 2,                        // fired: buyout x pay x seasons left; a deal that runs out is renewed at lapse x fair; RENEGOTIATE needs this win share (or a playoff run); EXTENSION once extLeft or fewer seasons remain
        perkMax: 2, perkCost: 0.07 },                                               // perks you may hold; interest each one costs
  perks: { budget: { name: 'STAFF BUDGET', k: 0.1, text: '+10% staff budget' }, fac: { name: 'FACILITY DISCOUNT', k: 0.15, text: '15% off facility upgrades' },
           cap: { name: 'CAP BUMP', k: 8, text: '+$8M salary cap' }, say: { name: 'FINAL SAY', k: 0.93, text: 'trades: the other team needs 7% less' } },
  // incentives: hc = credits the owner pays you, pl = credits you pay a player / staffer who has the chip (only if it is hit); goals = coaching goals needed
  inc: { po: { name: 'PLAYOFFS', hc: 5, pl: 2 }, div: { name: 'DIVISION', hc: 6, pl: 3 }, pb: { name: 'PAPER BOWL', hc: 15, pl: 5 }, goal: { name: 'COACHING GOALS', hc: 4, pl: 0, goals: 12 } },
  owner: { patience: 3, max: 5, target: 0.5, perStar: 0.04, perTeam: 0.05, hot: 1 },   // pips at signing; target wins = (target + perStar x (your stars - 2)) x games; + perTeam per roster star over 3; a season under it costs a pip, on or over gives one back; 0 pips = fired
  staff: { extendAt: 1, raise: 1.05, loyalYrs: 3, loyal: 0.9, poachRaise: 1.25,      // EXTEND sticker at this many years left; ask = market x raise (x loyal after loyalYrs seasons with you, x poachRaise when another team is calling)
           poach: 0.008, poachShort: 2, poachStar: 0.35, poachHC: 2, hcStars: 4,      // weekly odds a team calls for one of yours: x poachShort on a deal of 1 year or less, x (1 + poachStar per star over 3), x poachHC for a 4+ star coordinator
           refuseLeave: 0.7, refuseMorale: -3, yrs: [1, 4] },                         // REFUSE: odds he leaves when the deal ends, the locker room's morale shift
  pl: { yrs: [1, 5], bonusM: 0.5, bonusPct: 0.3,                                     // signing bonus: $M off this year's cap hit per credit, at most this share of the salary
        moraleK: 0.12, contend: 0.06, contendWin: 0.6, ageAt: 30, age: 0.08,         // ask x (1 - moraleK x morale above neutral), - contend on a winning team, - age past ageAt
        agent: { LOYAL: 0.92, GREEDY: 1.12, 'RING CHASER': 1 }, ringK: 2.5,          // x the ask by agent type; a ring chaser's contender discount x ringK
        tagK: 1.3, tagCred: 10, agentStars: 3, rows: 8 },                            // franchise tag: 1 year at tagK x his market ask + tagCred credits; your scout reads agents from agentStars stars (or in his specialty)
};
// XP bank (your franchise only, never scrimmage / 1v1 / online / test mode / tutorial): players at their potential bank their spare XP, and the bank
// buys development. Bank + display: xpBankAdd / coinBox / flyXP (10-screens); spending: xpc* in the player upgrades block (11-cards-trades).
const ROOKIE_OLD = 24;   // loading an old save: a ROOKIE this age or older is past his first season (draft ages are 21-23) and loses the tag
const XPC = {
  rate: 0.5,                                 // bank XP per point of spare XP a player at his potential earns
  cap: 0,                                    // most the bank can hold (0 = no cap)
  quick: 2,                                  // quick upgrade: one waiting +1 costs this x upgCost(p) (so it rises with his rating and years, like upgCost)
  pot: { base: 50, grow: 1.25, again: 0.5, max: 5 },   // potential boost (+ half a star): price at 1 star of potential, x grow per half star above that, + again x that price per boost he already bought; max = stars it stops at
  coach: { chunk: 250, co: 80, hc: 240, grow: 0.1 },   // coach training: coach XP one buy adds (through coachXP), its price for a coordinator / the head coach, + grow x the price per star he has
  tier: { S: 300, X: 900, again: 0.5, needS: 3, needX: 4, perSeason: 1, max: 2 },   // his ability up a tier: price FIT -> ABILITY / ABILITY -> STAR FACTOR, + again x that per Star Factor you ever bought; stars he needs for each; bought Star Factors per season, and the most of them on your roster at once
  confirm: 150,                              // a buy at or above this price asks first
  goalXp: 10,                                // a finished coaching goal also banks this much XP per credit it pays (straight in: XPC.rate is not applied)
  nudge: 0, nudgeGlow: 6,                    // the one-time XP popup shows once the bank reaches this (0 = the cheapest potential boost on your roster, at least pot.base); s the POTENTIAL button glows after it
  flip: 0.35,                                // seconds the credits box takes to flip to XP and back
  hold: 1.1,                                 // seconds the box stays on XP after the last flying token has landed
  tokens: 14, perToken: 4,                   // flying tokens: the most in one flight, and the bank XP each stands for
  col: '#2a62b0', edge: '#173d73',           // the XP colour (number + token) and the token's outline
};
// in-game HUD. The top bar is TOP_BAR_K x its old height (TOP_BAR_FULL): the scoreboard, the depth chart button and the pause / play icon (top left) scale with it
// (HUD_K; TOP_PAD = px between the bar's edge and what sits in it). There is no bottom bar: the field runs to the bottom of the screen (FIELD_BOT = px kept clear
// there, 0 = none). BOT_BAR is only the height of the band the yellow down-and-distance text and the difficulty sit in (and the shows' own bottom bar): bigger on a
// phone (the same test as IS_MOBILE, which is defined much later); BB = how much bigger
// phones (moved up from 14-career-input so the bar can size from it at load): ?touch=1 / ?touch=0 forces it; TUI.q reads TUI_Q
const TUI_Q = new URLSearchParams(location.search).get('touch');
// devPhone(): the ONE guess at load (phone / tablet vs laptop): a phone UA or an iPad posing as a Mac = touch; otherwise a fine pointer that can
// hover anywhere (any-pointer: fine + any-hover: hover) = a laptop even with a touch screen; else a coarse primary pointer = touch. The first real
// input corrects it (devInputFix in 14) unless ?touch= or the DEBUG switch (DEVICE.mobile) forces it
function devPhone() {
  const mm = q => !!(window.matchMedia && matchMedia(q).matches);
  if (/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return true;
  if (mm('(any-pointer: fine)') && mm('(any-hover: hover)')) return false;
  return mm('(pointer: coarse)');
}
const IS_MOBILE = TUI_Q === '1' || (TUI_Q !== '0' && devPhone());
const TOP_BAR_MOBILE_K = 0.95;   // the top bar's height x TOP_BAR_FULL on a phone (a bigger pause button and scoreboard to hit)
const TOP_BAR_FULL = 64, TOP_BAR_K = IS_MOBILE ? TOP_BAR_MOBILE_K : 0.64, TOP_BAR = Math.round(TOP_BAR_FULL * TOP_BAR_K), HUD_K = TOP_BAR / TOP_BAR_FULL, TOP_PAD = 4, FIELD_BOT = 0;
const BOT_BAR = (() => { const q = new URLSearchParams(location.search).get('touch'); return q === '1' || (q !== '0' && (/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && matchMedia('(hover: none)').matches))) ? 46 : 40; })();
const BB = BOT_BAR / 40;
// ANNOUNCERS (`// --- announcers` in 02; lines ANN_LINES in 00): the cold open's two booth voices call real games, top left under the pause icon.
// A = play-by-play, B = colour. One line on screen at a time, on REAL time (slow motion never freezes a line).
// cps = letters written a second; gap = s after a line is written before the next queued one starts; hold = s a last line stays up once written; fade = s to fade;
// holdMax = most a held line ("going deep...") waits for its result; maxQ = lines that may wait; recent = last lines said this game never picked again;
// colorOdds = chance B answers, by priority (always at crazy+); crazy = priority of the crazy plays (big shaky text);
// pad = px under the top bar (two players: pvpGap = px under the left timeout / audible buttons), card = face card px, face = face radius px, size / bigSize = text px, maxW = widest bubble
const ANN_SIT = { lateS: 120, lastS: 10, short: 2, long: 7, blow: 21, comeback: 14, drive: 0.22, driveW: 3, setOdds: 0.55, always: ['sit_last', 'sit_gwdWin', 'sit_gwdTie', 'sit_4s', 'sit_4l', 'sit_ot'],   // clock in NFL s (lateS), yd buckets, possessions = time left / average drive (drive x QUARTER_SECS blended with driveW drives)
  ctx: { odds: 0.35, bigOdds: 0.85, big: ['ctx_lead', 'ctx_gwd', 'ctx_tie', 'ctx_turnLate'], every: ['ctx_sack2', 'ctx_fd3'], longN: 10, one: 1.2, two: 2.4 } };   // context colour after the result: odds, possessions-left cut-offs
// (ANN.showY = the halftime / pregame cards: the booth's card top, canvas px)
const ANN_REF = { near: 1.5, goodOdds: 0.35, flagOdds: 0.5, doubt: { d: 0.25, penDpi: 0.45, penOpi: 0.45, penRough: 0.4, penHold: 0.3 }, many: 4 };   // a close correct spot within near YL gets a good-spot line at goodOdds; flag colour odds and doubt share per foul; halftime "lots of flags"
const ANN = { hitYd: 3, qbOdds: 0.5,   // the man who just tackled him within hitYd yd is the hit's {d} / a TD pass, deep or big completion goes to the QB this share of the time
  sackQuick: 1.8, sackRush: 6, sackLong: 3.6,   // sack calls: s after the snap / rushers for the blitz lines, s (4 rushers or fewer) for the coverage-sack lines
  nameOdds: 0.5, colSpd: 6, colNearYd: 4, colOdds: 0.35, raceYd: 15, raceGap: 3, lastYd: 10, bannerY: 82, slideY: 4, lgSay: 2,   /* lgSay = games of the AROUND THE LEAGUE card the booth reads out */   /* slideY = 1/s the corner box eases to a new height when a banner / the replay badge moves it (and back up) */   // nameOdds = share of lines that use the man's name; colSpd = yd/s two defenders close at to be a collision, colNearYd = yd from the carrier / landing spot it has to be, colOdds = share of those called; raceYd / lastYd = yd past the line for a footrace / last-man call, raceGap = yd a chaser trails within; bannerY = px under the top bar the box drops to while a banner is up
  sit: ANN_SIT, ref: ANN_REF, showY: 610, cps: 19, gap: 0.8, hold: 2.8, fade: 0.45, holdMax: 4.2, maxQ: 2, cutPri: 5, recent: 24, minLines: 12, slide: 0.32, pop: 0.22,   // (cps = letters a second; cutPri = a line still being written is only cut by a call this big (ANN.crazy level), smaller ones queue behind it or drop)
  colorOdds: { 0: 0.15, 1: 0.3, 2: 0.55, 3: 0.75 }, crazy: 5, longTd: 50, deepYd: 25,
  pad: 8, midPad: 10, pvpGap: 10, card: 64, face: 21, size: 17, bigSize: 22, maxW: 300, shake: 1.6,   // (midPad: top-middle spot under the scoreboard while the key tips are up)
  reelEnd: 3.4, reelGap: 0.9,
  lull: 5, lullStreak: 2, lullDivGp: 2, lullPoWeeks: 5, ordinal: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'],
  talk: { perDrive: 1, perQuarter: 3, afterBig: 0.35, dead: 0.5, lull: 0.35, pri: 0.5, gap: 1.2, stale: 12 },   // paired exchanges (annTalk): most a drive / a quarter, odds after a big play / a timeout or break / as a lull's pick; gap = s of quiet before a due one; stale = s before it is dropped
  saga: { max: 2, play: 0.25 },   // running Post sagas (annSagaList): most a game, odds after the subject's own play   // season talk (annLull): s of quiet before the snap, the shortest streak worth a line, games played before the division place, the last weeks with playoff-picture lines
  reelCps: 15, reelWord: 0.45, reelAirQuick: 1.0, reelAirHang: 1.9,   // halftime reel only: slower handwriting, a line stays up at least reelWord s a word before the next one, air time (s) for the quick / hang colour lines
  overYd: 1.5, wideYd: 2.5 };   // incompletions: past / short of the target by more than overYd along the throw = over / underthrown, more than wideYd across it (and more across than along) = wide   // halftime reel: B's comment comes reelEnd s before a clip's last frame, never sooner than reelGap s after its last moment

// Routes, in yards: [downfield, toward the middle]. stop = sits down at the end
// (hitches, curls, sticks and comebacks; everything else keeps running after its last break).
const ROUTES = {
  slant:        { pts: [[2.5, 0], [8, 7]] },
  slant2:       { pts: [[2, 0], [7, 6]] },
  flat:         { pts: [[1, 0], [3, -9]] },
  curl:         { pts: [[10, 0], [8.5, 1.5]], stop: true },   // a deep hitch
  hitch:        { pts: [[5, 0], [4.5, 0.3]], stop: true },
  seam:         { pts: [[25, 0]] },
  go:           { pts: [[4, 0], [30, -3]] },   // the fade (the tutorial's): an outside release, then up and fading toward the sideline
  speedOut:     { pts: [[5, 0], [5.5, -8]] },
  speedOutDeep: { pts: [[8, 0], [8.5, -8]] },
  stick:        { pts: [[6, 0], [6.5, -2.5]], stop: true },   // sits down short of the outside man's stem
  snag:         { pts: [[5, 0], [7, 4]] },
  corner:       { pts: [[9, 0], [15, -7]] },
  space5:       { pts: [[5, 0], [5.5, 4]] },
  space5b:      { pts: [[5, 0], [6.5, 4]] },
  space5c:      { pts: [[4, 0], [5, -4]] },
  post:         { pts: [[10, 0], [19, 9]] },
  skinnyPost:   { pts: [[9, 0], [21, 4]] },
  postShort:    { pts: [[7, 0], [14, 7]] },
  cornerDeep:   { pts: [[10, 0], [17, -9]] },
  dig:          { pts: [[9, 0], [9.5, 11]] },
  out:          { pts: [[9, 0], [9, -9]] },
  comeback:     { pts: [[12, 0], [10, -3]], stop: true },
  whip:         { pts: [[5, 0], [6, 2.5], [6.5, -6]] },   // fakes inside, whips back out
  drag:         { pts: [[2, 0], [3.4, 1.6], [4.3, 4.2], [4.7, 8], [4.8, 16]] },   // a rounded turn, then straight across the field
  wheel:        { pts: [[2, 0], [3, -7], [21, -8]] },     // out to the flat, then turns it up the sideline
  postDig:      { pts: [[9, 0], [12, 3], [12, 16]] },    // stems to the post, then flattens across
  // screens: he comes back toward the QB behind the line and sits for it (caught back there he can throw it on)
  screen:       { pts: [[-0.5, 0.4], [-1.5, 1.1], [-2.2, 1.6]], stop: true, screen: true },   // turns straight round to the QB and takes a few steps back toward him (never across the line first)
  bubble:       { pts: [[-0.6, -0.6], [-1.2, -2]], stop: true, screen: true },
  // route-combination playbook routes (PRO_COMBOS)
  shallow:      { pts: [[2, 0], [3.2, 1.6], [4.2, 4.2], [5.2, 8], [6, 16]] },   // mesh: the low crosser (a short rounded turn, then flat across: no loop at the break)
  shallowHi:    { pts: [[3, 0], [4.6, 1.8], [6, 4.5], [7.6, 8.5], [9.5, 15]] },   // mesh: the high crosser, just over the first
  deepCross:    { pts: [[7, 0], [15, 16]] },              // Y-cross / deep over
  overDeep:     { pts: [[8, 0], [17, 18]] },              // Yankee: the deep over from the far side
  dig15:        { pts: [[13, 0], [13.5, 12]] },           // Dagger: dig at 15
  inShort:      { pts: [[5, 0], [5.5, 10]] },             // Levels: the short in
  deepOut:      { pts: [[11, 0], [11.5, -9]] },           // sail / deep out
  seamBend:     { pts: [[10, 0], [25, 3]] },              // four verts: seam that bends away from the safety
  option:       { pts: [[5.5, 0], [6, 2]], stop: true },  // sits vs zone, breaks away from leverage vs man
  hook:         { pts: [[6, 0], [5.5, 0.3]], stop: true },// hank: a hook in the window
  // routes the concepts / binder use (never in an old random pool: off = the game as before)
  pivot:        { pts: [[4, 0], [5.5, 2.5], [5, -6]] },     // three hard slant steps, plant, back out
  sit:          { pts: [[7, 0], [6.5, 0.3]], stop: true },  // sits in the hole
  blazeOut:     { pts: [[3, 0], [6, 3], [9, -6]] },         // slant stem, then breaks out
  dinoPost:     { pts: [[6, 0], [6.3, -1.5], [20, 6]], double: true, dbl: { at: 1, kind: 'break' } },   // out fake, then the post
  // the double moves (SOLO keeps them by reference, same objects as before)
  hitchGo:      { name: 'Hitch & Go',  pts: [[6, 0], [6.3, 0.4], [35, 0.4]], double: true, chatter: 0.22, w: 0.5, dbl: { at: 0, kind: 'stop' } },   // chatter = s of stutter steps at the hitch
  slantGo:      { name: 'Slant & Go',  pts: [[3, 0], [6, 3], [35, 3]], double: true, w: 0.5, dbl: { at: 1, kind: 'break' } },
  outUp:        { name: 'Out & Up',    pts: [[7, 0], [7, -3], [35, -3]], double: true, w: 0.5, dbl: { at: 1, kind: 'break', noLook: true } },   // (noLook: the fake out is sold with the shoulders, no turn back to the ball)
  postCorner:   { name: 'Post-Corner', pts: [[10, 0], [14, 4], [25, -6]], double: true, w: 0.5, dbl: { at: 1, kind: 'break' } },
  cornerPost:   { name: 'Corner-Post', pts: [[10, 0], [14, -4], [27, 8]], double: true, w: 0.5, dbl: { at: 1, kind: 'break' } },
  stopGo:       { name: 'Stop & Go',   pts: [[10, 0], [10.3, 0.2], [35, 0.4]], double: true, w: 0.4, dbl: { at: 0, kind: 'stop' } },
  stickNod:     { name: 'Stick-Nod',   pts: [[6, 0], [6.4, 0], [35, 0.6]], double: true, w: 0.4, dbl: { at: 0, kind: 'stop', nod: true } },
  comebackGo:   { name: 'Comeback & Go', pts: [[13, 0], [12, -1.5], [35, -2]], double: true, w: 0.35, dbl: { at: 1, kind: 'stop' } },
  inUp:         { name: 'In & Up',     pts: [[10, 0], [10, 4], [35, 5]], double: true, w: 0.4, dbl: { at: 1, kind: 'break', noLook: true } },
  stutterGo:    { name: 'Stutter & Go', pts: [[4, 0], [4.3, 0], [35, 0.5]], double: true, chatter: 0.3, w: 0.4, dbl: { at: 0, kind: 'stop' } },
};
// route levels: a coordinator's book holds routes up to his stars (OC_LV)
const ROUTE_LV = {
  1: ['hitch', 'slant', 'slant2', 'flat', 'go', 'speedOut', 'curl', 'drag', 'seam', 'screen', 'bubble', 'space5', 'space5b', 'space5c'],
  2: ['dig', 'post', 'postShort', 'corner', 'comeback', 'stick', 'snag', 'hook', 'shallow', 'shallowHi', 'inShort', 'speedOutDeep', 'out'],
  3: ['whip', 'wheel', 'deepOut', 'deepCross', 'overDeep', 'skinnyPost', 'seamBend', 'postDig', 'dig15', 'cornerDeep', 'pivot', 'sit'],
  4: ['hitchGo', 'slantGo', 'outUp', 'stutterGo', 'postCorner', 'cornerPost', 'stickNod', 'stopGo', 'option', 'blazeOut', 'dinoPost'],
  5: ['inUp', 'comebackGo'],
};
for (const lv in ROUTE_LV) for (const k of ROUTE_LV[lv]) if (ROUTES[k]) ROUTES[k].lv = +lv;
// --- route concepts (v0.82 offense job). ONE table: every call the offense knows. lv 1-5 (OC_LV gate), size 2 / 3 (a side) or 'full' (the whole field:
// full = { front (the side with more men), back, rb }), r2 / r3 = a side's routes outside-in, beats = shells it beats (c0 c1 c2 c3 c4 + 2m t2 c6 fz prev:
// conceptBeats), tags = the sheet's kinds, key = the defender the read keys (flat / corner / hook / mof), kind = prog / key / mirror / alert / match,
// drop = 3 / 5 / 7 steps (from the tags when not given), read = route order (filled below), setup = the concept that sets it up, rb = the back's route.
// The OLD pools are derived from it so off = the game as before: o2 / o3 = [order, w, routes] in COMBOS2 / COMBOS3, op = [order, r2, r3, beats] in
// Never hand-edit COMBOS2 / COMBOS3 / PRO_COMBOS / BASE_BEATS / SHEET_TAGS: they come from here.
const CB_ALL = ['c0', 'c1', 'c2', 'c3', 'c4', '2m', 't2', 'c6', 'fz', 'prev'];
const cpt = (name, lv, size, routes, beats, key, o = {}) => Object.assign({ name, lv, size, beats, key, kind: 'prog' }, o,
  size === 2 && routes ? { r2: routes } : null, size === 3 && routes ? { r3: routes } : null, size === 'full' ? { full: routes } : null);
const CONCEPT_LIST = [
  // 2-man
  cpt('Slant-Flat', 1, 2, null, ['c1', 'c2', 'c0'], 'flat', { o2: [0, 1.2, ['slant', 'flat']], o3: [3, 1.2, ['slant', 'flat', 'postShort']], ob: ['c2', 'c1'], tags: ['quick'] }),
  cpt('Curl-Flat', 1, 2, null, ['c3', 'c4'], 'flat', { o2: [1, 1, ['curl', 'flat']], o3: [6, 0.7, ['curl', 'flat', 'seam']], ob: ['c3', 'c4'], tags: ['quick', 'mid'] }),
  cpt('Double Slants', 1, 2, null, ['c0', 'c1'], 'hook', { o2: [2, 1.2, ['slant', 'slant2']], o3: [4, 1.2, ['slant', 'slant2', 'flat']], tags: ['quick'] }),
  cpt('Fade-Out', 1, 2, ['go', 'speedOut'], ['c1', 'c0'], 'corner', { tags: ['quick'] }),
  cpt('Speed Out', 1, 2, null, ['c3'], null, { o2: [4, 1, ['speedOut', 'speedOutDeep']], o3: [7, 1, ['speedOut', 'speedOutDeep', 'post']], tags: ['quick'] }),
  cpt('Hoss', 2, 2, null, ['c3', 'c1'], null, { o2: [3, 0.6, ['hitch', 'seam']], o3: [5, 0.5, ['hitch', 'seam', 'seam']], tags: ['quick', 'shot'] }),
  cpt('Smash', 2, 2, null, ['c2', 't2'], 'corner', { o2: [8, 0.7, ['hitch', 'corner']], o3: [8, 0.7, ['hitch', 'corner', 'drag']], ob: ['c2'], tags: ['quick', 'rub'] }),
  cpt('Drive', 2, 2, null, ['c1', 'c3'], 'hook', { o2: [13, 1.5, ['dig', 'drag']], o3: [13, 1.3, ['postShort', 'dig', 'drag']], ob: ['c1', 'c3'], tags: ['mid', 'cross'] }),
  cpt('Levels', 2, 2, ['inShort', 'dig15'], ['c3', 'c4', 't2'], 'hook', { r3: ['inShort', 'dig15', 'seam'], op: [3, ['inShort', 'dig15'], ['inShort', 'dig15', 'seam'], ['c3', 'c4']], tags: ['mid', 'cross'] }),
  cpt('Slot Fade', 2, 2, ['hitch', 'go'], ['c1', 'c3'], 'corner', { tags: ['quick'] }),
  cpt('Mills', 3, 2, null, ['c4', 'c1'], 'mof', { o2: [9, 1.4, ['post', 'dig']], o3: [9, 1.4, ['post', 'dig', 'flat']], ob: ['c4', 'c1'], tags: ['mid', 'shot'] }),
  cpt('Post-Wheel', 3, 2, ['post', 'wheel'], ['c3', 'c1'], 'corner', { tags: ['shot'] }),
  cpt('Dagger', 3, 2, ['dig15', 'seam'], ['c3', 'c2'], 'hook', { r3: ['dig15', 'seam', 'curl'], op: [1, ['dig15', 'seam'], ['dig15', 'seam', 'curl'], ['c3', 'c4']], tags: ['mid'] }),   // (outside-in: the outside man digs under the slot's seam)
  cpt('Scissors', 3, 2, ['post', 'cornerDeep'], ['c4', 'c2'], 'mof', { r3: ['post', 'cornerDeep', 'hitch'], op: [6, ['post', 'cornerDeep'], ['post', 'cornerDeep', 'hitch'], ['c4', 'c2']], tags: ['mid'] }),
  cpt('Sail', 3, 2, ['deepOut', 'cornerDeep'], ['c3', 'c4'], 'corner', { r3: ['deepOut', 'cornerDeep', 'flat'], o2: [14, 0.6, ['comeback', 'cornerDeep']], o3: [12, 0.6, ['skinnyPost', 'cornerDeep', 'flat']],
    op: [8, ['deepOut', 'cornerDeep'], ['deepOut', 'cornerDeep', 'flat'], ['c3', 'c4']], ob: ['c3', 'c4'], tags: ['mid', 'shot'] }),
  cpt('China', 3, 2, ['inShort', 'corner'], ['c2'], 'corner', { tags: ['mid', 'rub'] }),
  cpt('Switch Verts', 3, 2, ['go', 'wheel'], ['c1', 'c3'], 'mof', { tags: ['shot'] }),
  cpt('Post-Out', 3, 2, null, ['c3'], null, { o2: [11, 1.3, ['skinnyPost', 'out']], tags: ['mid'] }),
  cpt('Comeback-Whip', 3, 2, null, ['c1'], null, { o2: [12, 1, ['comeback', 'whip']], tags: ['mid'] }),
  cpt('Post-Dig', 3, 2, null, ['c3', 'c4'], null, { o2: [15, 1.2, ['postDig', 'slant']], o3: [15, 1.2, ['postDig', 'slant', 'flat']], tags: ['mid', 'cross'] }),
  cpt('Deep Over', 3, 2, ['deepCross', 'go'], ['c3', 'c1'], 'mof', { r3: ['deepCross', 'go', 'hitch'], op: [7, ['deepCross', 'go'], ['deepCross', 'go', 'hitch'], ['c3', 'c1']], tags: ['mid', 'cross', 'shot'] }),
  cpt('Yankee', 4, 2, ['post', 'overDeep'], ['c3', 'c1'], 'mof', { r3: ['post', 'overDeep', 'flat'], op: [2, ['post', 'overDeep'], ['post', 'overDeep', 'flat'], ['c3', 'c1']], tags: ['shot'] }),
  cpt('Sluggo-Seam', 4, 2, ['slantGo', 'seam'], ['c2', 'c1'], 'mof', { setup: 'Slant-Flat', tags: ['shot'] }),
  cpt('Dino', 4, 2, ['dinoPost', 'post'], ['c4', 'c2'], 'mof', { tags: ['shot'] }),
  cpt('Pump', 4, 2, ['hitchGo', 'hitch'], ['c2', 'c3'], null, { setup: 'Hoss', tags: ['shot'] }),
  cpt('Option', 4, 2, ['option', 'go'], ['c0', 'c1', 'c2', 'c3'], null, { r3: ['option', 'go', 'flat'], op: [5, ['option', 'go'], ['option', 'go', 'flat'], ['c0', 'c1', 'c2', 'c3']], tags: ['quick', 'rub'] }),
  // 3-man
  cpt('Stick', 1, 3, null, ['c3', 'c4'], 'flat', { o2: [5, 0.7, ['go', 'stick']], o3: [0, 0.7, ['go', 'stick', 'flat']], ob: ['c3', 'c4'], tags: ['quick', 'rub'] }),
  cpt('Spacing', 1, 3, null, ['c3', 'c2'], 'hook', { o2: [7, 1, ['space5', 'space5b']], o3: [2, 1, ['space5', 'space5b', 'space5c']], ob: ['c2', 'c3'], tags: ['quick'] }),
  cpt('All Curl', 1, 3, ['curl', 'curl', 'curl'], ['c3', 'prev'], 'hook', { tags: ['quick', 'mid'] }),
  cpt('Tunnel Screen', 1, 3, null, ['c0', 'c1', 'fz'], null, { o2: [16, 0.8, ['screen', 'post']], o3: [16, 0.8, ['screen', 'post', 'dig']], tags: ['screen'], kind: 'alert' }),
  cpt('Bubble', 1, 3, null, ['c3', 'prev'], null, { o2: [17, 0.7, ['skinnyPost', 'bubble']], o3: [17, 0.7, ['post', 'dig', 'bubble']], tags: ['screen'], kind: 'alert' }),
  cpt('Snag', 2, 3, null, ['c2', 'c3', 'c1'], 'flat', { o2: [6, 0.7, ['snag', 'corner']], o3: [1, 0.7, ['snag', 'corner', 'flat']], ob: ['c2', 'c3'], tags: ['quick', 'rub'] }),
  cpt('Flood', 2, 3, null, ['c3', 'c4'], 'corner', { o2: [10, 0.6, ['cornerDeep', 'flat']], o3: [10, 0.5, ['out', 'cornerDeep', 'flat']], ob: ['c3', 'c4'], tags: ['mid'] }),
  cpt('Hank', 2, 3, ['hook', 'hitch', 'flat'], ['c3'], 'hook', { r2: ['hook', 'hitch'], op: [4, ['hook', 'hitch'], ['hook', 'hitch', 'flat'], ['c3']], tags: ['quick'] }),
  cpt('Shallow Cross', 2, 3, ['go', 'dig', 'shallow'], ['c1', 'c3'], 'hook', { tags: ['mid', 'cross'] }),
  cpt('Bunch Levels', 2, 3, ['dig15', 'inShort', 'hitch'], ['t2', 'c3'], 'hook', { tags: ['mid', 'cross'] }),
  cpt('Y-Cross', 3, 3, null, ['c3', 'c1'], 'mof', { o3: [11, 1.2, ['comeback', 'post', 'drag']], ob: ['c3', 'c1'], tags: ['mid', 'cross'] }),
  cpt('Texas', 3, 3, ['go', 'hook', 'flat'], ['c2', '2m', 'c1'], 'hook', { rb: 'Texas', tags: ['mid'] }),
  cpt('Sail-Cross', 3, 3, ['corner', 'deepOut', 'drag'], ['c3', 'c4'], 'corner', { tags: ['mid', 'shot'] }),
  cpt('Bunch Rub', 3, 3, ['corner', 'pivot', 'slant'], ['c1', 'c0', '2m'], null, { tags: ['quick', 'rub'] }),
  cpt('Wheel', 3, 3, null, ['c1', 'c3'], 'corner', { o3: [14, 0.8, ['post', 'whip', 'wheel']], ob: ['c1', 'c3'], tags: ['shot'] }),
  cpt('Stick-Nod', 4, 3, ['go', 'stickNod', 'flat'], ['c3', 'c4'], 'flat', { setup: 'Stick', tags: ['shot'] }),
  cpt('Verts Switch', 4, 3, ['go', 'seamBend', 'wheel'], ['c3', 'c2'], 'mof', { tags: ['shot'] }),
  cpt('Trips Choice', 5, 3, ['go', 'sit', 'flat'], CB_ALL, 'hook', { tags: ['quick', 'mid'] }),
  // the whole field
  cpt('Sticks', 1, 'full', { front: ['hitch', 'hitch', 'hitch'], back: ['hitch', 'hitch'], rb: 'Check Down' }, ['c3'], 'hook', { tags: ['quick'] }),
  cpt('Tosser', 1, 'full', { front: ['slant', 'slant2', 'flat'], back: ['slant', 'slant2'] }, ['c0', 'c1'], 'hook', { tags: ['quick'] }),
  cpt('Double Smash', 2, 'full', { front: ['hitch', 'corner', 'drag'], back: ['hitch', 'corner'] }, ['c2'], 'corner', { tags: ['quick', 'rub'] }),
  cpt('Stick / Slant-Flat', 2, 'full', { front: ['go', 'stick', 'flat'], back: ['slant', 'flat'] }, ['c3', 'c4', 'c1', 'c2'], 'flat', { kind: 'mirror', tags: ['quick'] }),
  cpt('Shallow', 2, 'full', { front: ['go', 'dig', 'shallow'], back: ['post', 'hitch'], rb: 'Swing' }, ['c1', 'c3'], 'hook', { tags: ['mid', 'cross'] }),
  cpt('Mesh', 3, 'full', { front: ['corner', 'shallow'], back: ['go', 'shallowHi'], rb: 'Wheel' }, ['c1', 'c0', '2m'], null, { tags: ['quick', 'rub', 'cross'] }),
  cpt('Four Verts', 3, 'full', { front: ['go', 'seam', 'seamBend'], back: ['go', 'seamBend'], rb: 'Check Down' }, ['c3', 'c1'], 'mof', { op: [0, ['go', 'seamBend'], ['go', 'seamBend', 'seam'], ['c3', 'c2']], tags: ['shot'] }),
  cpt('Full Y-Cross', 3, 'full', { front: ['comeback', 'deepCross', 'flat'], back: ['post', 'dig'] }, ['c3', 'c1'], 'mof', { tags: ['mid', 'cross'] }),
  cpt('Full Dagger', 3, 'full', { front: ['go', 'seam'], back: ['dig15', 'drag'] }, ['c3', 'c2'], 'hook', { tags: ['mid'] }),
  cpt('Full Mills', 3, 'full', { front: ['post', 'dig', 'flat'], back: ['post', 'dig'] }, ['c4'], 'mof', { tags: ['mid', 'shot'] }),
  cpt('Full Flood', 3, 'full', { front: ['go', 'deepOut', 'flat'], back: ['post', 'hitch'] }, ['c3', 'c4'], 'corner', { tags: ['mid'] }),
  cpt('Verts Benders', 4, 'full', { front: ['go', 'seamBend', 'seamBend'], back: ['go', 'seamBend'] }, ['c2', 't2', 'c3', 'c4'], 'mof', { tags: ['shot'] }),
  cpt('Mesh Rail', 4, 'full', { front: ['corner', 'shallow'], back: ['go', 'shallowHi'], rb: 'Wheel' }, ['c1', '2m'], null, { rbFirst: true, tags: ['rub', 'cross'] }),
  cpt('Drift', 4, 'full', { front: ['go', 'deepCross'], back: ['dig', 'hitch'] }, ['c3', 'c1'], 'mof', { tags: ['mid', 'cross'] }),
  cpt('PA Yankee', 4, 'full', { front: ['go', 'overDeep'], back: ['post', 'hitch'], rb: 'Flat' }, ['c3', 'c1'], 'mof', { pa: true, tags: ['shot'] }),
  cpt('PA Crossers', 4, 'full', { front: ['go', 'deepCross', 'shallow'], back: ['overDeep', 'hitch'] }, ['c3', 'c4'], 'mof', { pa: true, tags: ['mid', 'cross', 'shot'] }),
  cpt('Choice Verts', 5, 'full', { front: ['go', 'sit', 'seam'], back: ['go', 'sit'] }, CB_ALL, 'mof', { tags: ['shot'] }),
];
const CONCEPTS = {};
const CONCEPT_OUTLET = { flat: 1, drag: 1, space5c: 1, shallow: 0.5 };   // read last (the outlet)
for (const c of CONCEPT_LIST) {
  CONCEPTS[c.name] = c;
  if (!c.r2 && c.o2) c.r2 = c.o2[2];
  if (!c.r3 && c.o3) c.r3 = c.o3[2];
  c.tags = c.tags || ['mid'];
  if (!c.drop) c.drop = c.tags.includes('quick') ? 3 : c.tags.includes('shot') ? 7 : 5;
  const R = c.full ? c.full.front.concat(c.full.back) : (c.r3 || c.r2);   // read: quickest break first, outlets last
  const brk = n => (ROUTES[n] ? ROUTES[n].pts[0][0] : 5) + (CONCEPT_OUTLET[n] || 0) * 30;
  c.read = R.map((n, i) => i).sort((a, b) => brk(R[a]) - brk(R[b]));
}
const CONCEPT_KEYS = { '2 Man': '2m', 'Tampa 2': 't2', 'Cover 6': 'c6', 'Fire Zone': 'fz', 'Prevent': 'prev' };   // calls with their own beats key
// (the old pools, derived: same entries, same order as before the table)
const conceptOld = (k, f) => CONCEPT_LIST.filter(c => c[k]).sort((a, b) => a[k][0] - b[k][0]).map(f);
// w = how often a combo / route comes up relative to the others (default 1). The mix is kept fairly even:
// posts, digs, post-digs and slants a little more often; corners, seams, fades (go) and double moves a little less
const COMBOS2 = conceptOld('o2', c => c.o2[1] === 1 ? { name: c.name, routes: c.o2[2] } : { name: c.name, routes: c.o2[2], w: c.o2[1] });
const COMBOS3 = conceptOld('o3', c => c.o3[1] === 1 ? { name: c.name, routes: c.o3[2] } : { name: c.name, routes: c.o3[2], w: c.o3[1] });
// Route-combination playbook (NFL Route Combinations PDF), added ON TOP of the base combos above. The offensive coordinator
// (ocSkill: his stars + the offense's stars) calls them more often the better he is, and a good one picks the concept that beats the
// defense's shell (beats: c0 = Cover 0, c1 = man / Cover 1, c2, c3, c4 = Cover 2 / 3 / 4). A base combo that the PDF says beats a shell
// (BASE_BEATS) gets the same counter bonus. r2 / r3 = routes for a 2- / 3-receiver side.
const PRO_COMBOS = conceptOld('op', c => ({ name: c.name, beats: c.op[3], r2: c.op[1], r3: c.op[2] }));
const BASE_BEATS = {};
for (const c of CONCEPT_LIST) if (c.ob) BASE_BEATS[c.name] = c.ob;
// base = how often the playbook combos come up with a 0-star coordinator (x their w); gain = extra per point of ocSkill (0..1);
// counter = how much likelier a combo that beats the shell is, per point of ocSkill
const PRO_ODDS = { base: 0.3, gain: 0.9, counter: 3 };
// a good coordinator also makes a concept that beats the shell work: its defenders read slower (lag / react x up) and cover worse (cov x down),
// all x ocSkill; and he calls for the situation: sit = how much more a combo that reaches the sticks (and not past the goal line) is called
const OC_LOGIC = { lag: 0.3, react: 0.25, cov: 0.12, sit: 1.6 };
// Offensive Decision Cheat Sheet (PDF): the computer's offense calls its plays by it (sheetPlan / sheetGoP / sheetGoTwo / sheetWant, "offense decision sheet" below).
// follow = chance a play is called from the sheet with a 0-star / 5-star coordinator (else the old odds); lean = x the team's run / pass tendency (OC tendency);
// mix = chance of the "wrong" call; concept = how much route concepts that fit the down, distance and field count x ocSkill; screen = extra swing screen odds
// at full want; hail = seconds left for the Hail Mary; clock = the clock plan's windows (s); go = the 4th down chart's odds
const SHEET = { follow: [0.3, 1], lean: 2, mix: 0.06, concept: 2.2, screen: 0.25, hail: 5, clock: { lead: 300, behind: 300, behindBig: 480, tied: 120, half: 120 },
                go: { go: 0.92, coin: 0.5, lean: 0.66, kick: 0.05 } };
// 4th down chart: own 1-39, own 40-50, opp 49-35, 34-25, 24-11, 10-goal x 4th & 1, 2-3, 4-6, 7+ (G go, C coin flip, L lean go, K kick / punt)
// (Play-Calling Guide part 3) rows: own 1-39, own 40-50, opp 49-35, opp 34-21, opp 20-11, opp 10-goal x 4th & 1-2, 3-5, 6+
// G go, K kick / punt, O go with a 4-5 star offense, F field goal with a 3+ star kicker (else go), T go when trailing (else FG)
const SHEET_CHART = ['KKK', 'GKK', 'GOK', 'GFK', 'GKK', 'GTK'];
const SHEET_TWO = [-2, -5, -8, 6];   // the margin right after the touchdown at which the sheet goes for two in Q4: down 2, 5, 8, up 6 (down 2 / 5 also in Q3)
const SHEET_BANDS = { late: 0.33, two: 0.13, final: 0.03 };   // time bands as share of the quarter left: late, two-minute, final
const SHEET_KNEEL = [0.13, 0.09, 0.04, 0.01];   // kneel it out (leading, 1st down) with at most this share of Q4 left, by the defense's timeouts 0..3
// what kind of call each combo is: quick (the quick game), mid (in-breakers and intermediate), shot, screen, rub (picks / rubs vs man), cross (crossers)
const SHEET_TAGS = {};   // (from CONCEPTS: same tags as before for every old name)
for (const c of CONCEPT_LIST) SHEET_TAGS[c.name] = c.tags;
function sitFit(c) {   // 0..1: how well a combo's depth suits the down and distance and the field position
  if (patMode !== null) return 0.5;
  const depth = Math.max(...c.routes.map(n => Math.max(...ROUTES[n].pts.map(p => p[0])))), goal = (FIELD - los) / YL, need = Math.max(1, (lineToGain - los) / YL);
  const target = Math.min(need, goal);
  let fit = depth >= target ? 1 : depth / target;
  if (target <= 4 && depth > 12) fit = Math.min(fit, 0.6);   // short yardage: the quick game
  if (depth > goal + 3) fit *= 0.5;                          // red zone: no use running past the end zone
  return fit;
}
const SOLO = [
  { name: 'Flat',       pts: [[2, 0], [4, -7]] },
  { name: 'Slant',       pts: [[2.5, 0], [8, 7]], w: 1.4 },
  { name: 'Comeback',    pts: [[15, 0], [12, -3]], stop: true },
  { name: 'Curl',        pts: [[12, 0], [10, 2]], stop: true },   // a deep hitch
  { name: 'Hitch',       pts: [[5, 0], [4.5, 0.3]], stop: true },
  { name: 'Out',         pts: [[10, 0], [10, -9]] },
  { name: 'Deep Out',    pts: [[15, 0], [15, -10]] },
  { name: 'Dig',         pts: [[11, 0], [11, 12]], w: 1.4 },
  { name: 'Corner',      pts: [[12, 0], [21, -9]], w: 0.7 },
  { name: 'Post',        pts: [[12, 0], [23, 9]], w: 1.6 },
  { name: 'Skinny Post', pts: [[10, 0], [25, 4]], w: 1.1 },
  { name: 'Whip',        pts: [[5, 0], [6, 2.5], [6.5, -6]], double: true, dbl: { at: 1, kind: 'break' } },   // (a quick double break: sell the inside break, whip back out)
  { name: 'Fade',        pts: [[4, 0], [35, -3.5]], w: 0.6 },
  // double moves (Receiver_Releases.pdf 4): dbl.at = path point where the FIRST move is sold (the second move starts there),
  // kind = 'stop' (sold with a throttle-down / stop) or 'break' (sold with a real-looking cut), nod = a sudden head nod at the stick
  ROUTES.hitchGo, ROUTES.slantGo, ROUTES.outUp, ROUTES.postCorner, ROUTES.cornerPost,   // (the double moves live in ROUTES, same objects)
  { name: 'Post-Dig',    pts: [[10, 0], [14, 3], [14, 16]], double: true, w: 1.5, dbl: { at: 1, kind: 'break' } },
  ROUTES.stopGo, ROUTES.stickNod, ROUTES.comebackGo, ROUTES.inUp, ROUTES.stutterGo,
];
// weighted pick by each item's w (default 1), or by a weight function
const wpick = (arr, wf = a => a.w ?? 1) => {
  let r = Math.random() * arr.reduce((s, a) => s + wf(a), 0);
  for (const a of arr) if ((r -= wf(a)) < 0) return a;
  return arr[arr.length - 1];
};
// Going deep when it's needed: routes reaching yards+ downfield come up as much as (1 + boost)x as often when
// urgent. Urgency: down by behind[0]+ points (full at behind[1]+), or the last clock share of the 2nd quarter
// (before the half) or of the 4th (when not ahead), rising as the clock runs down.
const DEEP = { yards: 18, boost: 2.5, behind: [9, 17], clock: 0.3 };
const isDeep = rt => Math.max(...rt.pts.map(p => p[0])) >= DEEP.yards;
function deepUrgency() {
  if (patMode !== null) return 0;
  const down = game.red - game.blue;
  const behind = down >= DEEP.behind[0] ? Math.min(1, 0.5 + 0.5 * (down - DEEP.behind[0]) / (DEEP.behind[1] - DEEP.behind[0])) : 0;
  const span = QUARTER_SECS * DEEP.clock;
  const late = (game.quarter === 2 || (game.quarter === 4 && down >= 0)) && game.secs < span;
  return Math.max(behind, late ? 0.5 + 0.5 * (1 - game.secs / span) : 0);
}
// weight a combo (or solo route) by how much of it goes deep, given the urgency u
const deepWeight = (u, routes) => a => (a.w ?? 1) * (1 + DEEP.boost * u * routes(a).filter(isDeep).length / routes(a).length);
// Running back routes, in yards: [downfield from his spot, toward his side's sideline].
const RB_ROUTES = [
  { name: 'Swing',      pts: [[-1, 3], [0, 8], [1.5, 12]] },
  { name: 'Arrow',      pts: [[1, 1], [3, 6], [3.5, 11]] },
  { name: 'Flat',       pts: [[1, 0.5], [4.5, 3], [5, 10]] },
  { name: 'Wheel',      pts: [[1, 1], [4, 6], [8, 9], [30, 10]] },
  { name: 'Leak',       pts: [[2, 0], [6, -3]] },
  { name: 'Spot',       pts: [[3, 1], [8, 5]] },
  { name: 'Seam',       pts: [[2, 0], [30, 0]] },
  { name: 'Option',     pts: [[5, 0], [5.5, 3]] },
  { name: 'Check Down', pts: [[5, -1], [5.5, -4]] },
];
const RB_TEXAS = { name: 'Texas', pts: [[1, 1.5], [3, 4], [6, 1]], lv: 3 };   // the angle (out, then breaks back in on the backer); never in the RB_ROUTES pick
const rbRouteOf = n => n === 'Texas' ? RB_TEXAS : RB_ROUTES.find(r => r.name === n) || null;
// the coordinator's level: his book = concepts with lv <= his stars (.5 up, coordinator stars only; Mad Scientist +1).
// side of an option; Quarterback Whisperer halves it), setupK = x a concept's weight once its setup was called setupN times this game (setupLv+ stars),
// full = chance a whole-field concept is called instead of one per side, sim = sims' gain nudge per level away from 3 (formCall), simInc = their incompletion nudge
const OC_LV = { freeYd: 2,   // A5: your back more than rbMesh + freeYd yd from where his pass route started when you hand off = he takes it where he is and runs free
  rbMeshSame: true, rbMesh: 2.5, rbW: { 'Check Down': 1, Flat: 1, Swing: 1, Arrow: 1, Spot: 1 }, overW: 0.15, bust: 0.12, bustYd: 1.6, setupK: 1.8, setupN: 2, setupLv: 4, full: 0.3, sim: 0.04, simInc: 0.015 };
// screens: chance the back runs a swing screen on a pass (an arc out behind the line that turns up the sideline);
// a screen caught behind the line can be thrown on by the catcher (range / ball speed x, extra spray as a share
// of the distance), and each defender bites on it (bite) and comes up hard, leaving the deep routes behind
const SCREEN = { rbChance: 0.2, range: 0.75, speed: 0.85, error: 0.12, bite: 0.85 };
// screens that work (scr2Tick in updateLine).
// The screen-side linemen pass block like any pass play until the ball is thrown to the screen man (or lands within nearYd of him): then men of them let go at once
// and slip at OL_RUN x slipK toward spots measured from where the ball will be caught; spot = [first man's yd inside the catch, yd between the men],
// behind = yd behind the line they set up, ahead = YL in front of the catch spot at most. sellS = the CPU QB's screen drift timing only (06).
const SCREEN2 = { sellS: 0.9, men: 3, slipK: 1.25, spot: [1.2, 2.2], behind: 0.6, ahead: 0.5, nearYd: 4,
  swingYd: 6.5, swingIn: 8, swingBack: 1.4 };   // the swing screen settles swingYd yd out from the back (11 -> 6.5, and swingBack yd (YL) deeper behind his start: an arc, not a flat line) (never closer than swingIn yd to the sideline), facing the QB
const BASE_COVERAGES = ['Cover 2', 'Cover 3', 'Cover 4', 'Cover 1 Press'];
// (Defensive Logic PDF, Part 3) Cover 1 Blitz = MIKE in the A gap, man + a free safety; Fire Zone = 5 rush with the weak DE dropping to the flat;
// Sim Pressure = 4 rush (WILL for the weak DE), 7 in coverage; Overload = 5 rush from the strong side
const BLITZ_COVERAGES = ['Cover 1 Blitz', 'Corner Blitz', 'Edge Blitz', 'Fire Zone', 'Sim Pressure', 'Overload'];
const COVER_0 = 'Cover 0';   // all-out man blitz, no deep help: only teams whose tendency says they call it (TEND_RAW)
const COVERAGES = [...BASE_COVERAGES, ...BLITZ_COVERAGES, COVER_0];
// --- defensive calls (defensive overhaul prompt 2: one table drives the calls; old names stay the keys, so saves / binders / tendencies keep working)
// DCALL.on = master switch. w = picker share of a new call (x its `like` call's weight),
// neat = alignment slop by coverage rating (yd at an average rating; min share kept by the best).
const DCALL = { w: { 'Cover 1 Robber': 0.45, '2 Man': 0.35, 'Tampa 2': 0.5, 'Cover 3 Cloud': 0.4, 'Cover 3 Buzz': 0.4, 'Cover 3 Match': 0.5, 'Palms': 0.4, 'Cover 6': 0.5, 'Bracket': 0.4 },
                neat: { yd: 0.7, k: 0.35, min: 0.25 }, heavy: { lbUp: 1, lbIn: 1, boxX: 7, boxY: 7 }, trips: 2, apex: 4.5,   // (lbIn 0.8 -> 1: heavy sets no longer pinch the backers into a column)
  box: { mikeS: 0.7, depth: [4.5, 5] } };   // (from the research table: the mike shaded mikeS yd to the strength; base zone backers on one depth inside depth[] (Tampa 2's deep mike and pressures exempt))
// DEF_CALLS[name] = { show (name on screen), sk (playbook shell key), like (old call it counts as for weights / tendencies), match ('mod' = patternMatch's
// man-on-verticals for the deep CB / S), tags (situations), j = jobs by role }. Roles: cbS / cbW (strong / weak corner), ss / fs, sam / mike / will;
// strength = more receivers, then the tight end's side, then the wide side. 
//   ['z', x, y, d, zy, r, deep] zone: lines up x yd off the ball at y, zone d yd deep at zy, r yd big
//   ['p', tgt] press man ['m', tgt, x, fb] man from x yd (fb = 'z' hook / 'b' blitz when nobody is left)
//   ['o', tgt] deep zone over tgt ['b', x, y] blitz
// y / zy: number = yd from his own sideline, 'm' = middle, ['m', n] = n yd off the middle toward his side (mike: the strong side), 'r1' / 'r2' / 'r3' = over
// that receiver on his side (outside in), 'r1o' = a yard outside #1, 'ap' = apex between #2 and the tackle, 'best' = the offense's best receiver.
// tgt: 'r1' / 'r2' / 'te' / 'best' / 'any' (nearest man nobody has), alternatives joined by '|'. A call with no j still runs its old branch.
const DEF_CALLS = {
  'Cover 1 Press': { show: 'COVER 1', sk: 'c1', j: { cbS: ['p', 'r1'], cbW: ['p', 'r1'], fs: ['z', 13, 'm', 17, 'm', 13, 1], ss: ['m', 'te|r2', 6, 'z'],
                     sam: ['m', 'any', 5, 'z'], will: ['m', 'any', 5, 'z'], mike: ['z', 5, 'm', 5, 'm', 5] } },
  'Cover 1 Robber': { show: 'COVER 1 ROBBER', sk: 'c1', like: 'Cover 1 Press', j: { cbS: ['p', 'r1'], cbW: ['m', 'r1', 6], fs: ['z', 13, 'm', 17, 'm', 13, 1], ss: ['z', 9, ['m', 3], 9, 'm', 5],
                     sam: ['m', 'te|r2|any', 5, 'z'], mike: ['m', 'any', 5, 'z'], will: ['m', 'any', 5, 'z'] } },
  'Cover 0': { show: 'COVER 0', sk: 'c0', j: { cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['m', 'te|r2|any', 4, 'b'], fs: ['m', 'r2|any', 4, 'b'],
                     sam: ['m', 'any', 4, 'b'], mike: ['m', 'any', 4, 'b'], will: ['m', 'any', 4, 'b'] } },
  '2 Man': { show: '2 MAN', sk: 'c2', like: 'Cover 2', j: { cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['z', 13, 17, 16, 14, 11, 1], fs: ['z', 13, 17, 16, 14, 11, 1],
                     sam: ['m', 'te|r2|any', 5, 'z'], mike: ['m', 'any', 5, 'z'], will: ['m', 'any', 5, 'z'] } },
  'Cover 2': { show: 'COVER 2', sk: 'c2', j: { cbS: ['z', 4, 'r1o', 5, 9, 5], cbW: ['z', 4, 'r1o', 5, 9, 5], ss: ['z', 13, 17, 16, 14, 11, 1], fs: ['z', 13, 17, 16, 14, 11, 1],
                     sam: ['z', 5, 'ap', 9, 18, 5], mike: ['z', 5, 'm', 10, 'm', 5], will: ['z', 5, 'ap', 9, 18, 5] } },
  'Tampa 2': { show: 'TAMPA 2', sk: 'c2', like: 'Cover 2', j: { cbS: ['z', 4, 'r1o', 5, 9, 5], cbW: ['z', 4, 'r1o', 5, 9, 5], ss: ['z', 13, 17, 16, 14, 11, 1], fs: ['z', 13, 17, 16, 14, 11, 1],
                     sam: ['z', 5, 'ap', 9, 16, 5], mike: ['z', 6, 'm', 16, 'm', 8, 1], will: ['z', 5, 'ap', 9, 16, 5] } },
  'Cover 3': { show: 'COVER 3 SKY', sk: 'c3', j: { cbS: ['z', 7.5, 'r1', 15, 9, 9, 1], cbW: ['z', 7.5, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1], ss: ['z', 6, 13, 6, 9, 5],
                     sam: ['z', 5, 'ap', 9, ['m', 6], 5], mike: ['z', 5, 'm', 9, ['m', -6], 5], will: ['z', 5, 'ap', 6, 9, 5] } },
  'Cover 3 Cloud': { show: 'COVER 3 CLOUD', sk: 'c3', like: 'Cover 3', j: { cbS: ['z', 3, 'r1o', 5, 9, 5], cbW: ['z', 7.5, 'r1', 15, 9, 9, 1], ss: ['z', 11, 13, 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1],
                     sam: ['z', 5, 'ap', 9, ['m', 6], 5], mike: ['z', 5, 'm', 9, ['m', -6], 5], will: ['z', 5, 'ap', 6, 9, 5] } },
  'Cover 3 Buzz': { show: 'COVER 3 BUZZ', sk: 'c3', like: 'Cover 3', j: { cbS: ['z', 7.5, 'r1', 15, 9, 9, 1], cbW: ['z', 7.5, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1], ss: ['z', 7, ['m', 8], 8, ['m', 5], 5],
                     sam: ['z', 4, 'ap', 6, 9, 5], mike: ['z', 5, 'm', 9, ['m', -5], 5], will: ['z', 5, 'ap', 6, 9, 5] } },
  'Cover 3 Match': { show: 'COVER 3 MATCH', sk: 'c3', like: 'Cover 3', match: 'mod', j: { cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1], ss: ['z', 6, 'r2', 8, 'r2', 5],
                     sam: ['z', 5, 'ap', 8, ['m', 6], 5], mike: ['z', 5, 'm', 9, ['m', -6], 5], will: ['z', 5, 'ap', 8, 'r2', 5] } },
  'Cover 4': { show: 'QUARTERS', sk: 'c4', match: 'mod', j: { cbS: ['z', 7, 'r1', 14, 8, 7, 1], cbW: ['z', 7, 'r1', 14, 8, 7, 1], ss: ['z', 9, 18, 14, 20, 7, 1], fs: ['z', 9, 18, 14, 20, 7, 1],
                     sam: ['z', 5, 'ap', 6, 13, 5], mike: ['z', 5, 'm', 8, 'm', 5], will: ['z', 5, 'ap', 6, 13, 5] } },
  'Palms': { show: 'PALMS', sk: 'c4', like: 'Cover 4', match: 'mod', j: { cbS: ['z', 6, 'r1', 7, 12, 5], cbW: ['z', 6, 'r1', 7, 12, 5], ss: ['z', 10, 15, 15, 9, 8, 1], fs: ['z', 10, 15, 15, 9, 8, 1],
                     sam: ['z', 5, 'ap', 6, 17, 5], mike: ['z', 5, 'm', 8, 'm', 5], will: ['z', 5, 'ap', 6, 17, 5] } },
  'Cover 6': { show: 'COVER 6', sk: 'c4', like: 'Cover 4', match: 'mod', j: { cbS: ['z', 7, 'r1', 14, 8, 7, 1], ss: ['z', 9, 18, 14, 20, 7, 1], cbW: ['z', 4, 'r1o', 5, 9, 5], fs: ['z', 13, 17, 16, 14, 11, 1],
                     sam: ['z', 5, 'ap', 6, 13, 5], mike: ['z', 5, 'm', 8, 'm', 5], will: ['z', 5, 'ap', 9, 18, 5] } },
  'Bracket': { show: 'BRACKET', sk: 'c1', like: 'Cover 1 Press', j: { cbS: ['m', 'best', 4, 'z'], ss: ['o', 'best'], cbW: ['m', 'r1|any', 6, 'z'], fs: ['z', 13, 'm', 17, 'm', 13, 1],
                     sam: ['m', 'any', 5, 'z'], mike: ['m', 'any', 5, 'z'], will: ['m', 'any', 5, 'z'] } },
  'Cover 1 Blitz': { show: 'COVER 1 BLITZ', sk: 'c1' }, 'Corner Blitz': { show: 'CORNER BLITZ', sk: 'c3' }, 'Edge Blitz': { show: 'EDGE BLITZ', sk: 'c2' },
  'Fire Zone': { show: 'FIRE ZONE', sk: 'c3' }, 'Sim Pressure': { show: 'SIM PRESSURE', sk: 'c3' }, 'Overload': { show: 'OVERLOAD', sk: 'c3' },
};
const dfxLive = () => !tut && (typeof CO === "undefined" || !CO);   // (the defense / position rules run: never the tutorial or the cold open; safe at load time: shellKey runs before 15 has made CO)
function dcSplit(c, not) {   // the picked call or one of the calls that count as it (`like`), by DCALL.w (share against 1 for the call itself)
  if (!dfxLive()) return c;
  let tot = 1;
  for (const k in DCALL.w) if (DEF_CALLS[k].like === c && k !== not) tot += DCALL.w[k];
  if (tot === 1) return c;
  let r = Math.random() * tot - 1;
  if (r < 0) return c;
  for (const k in DCALL.w) if (DEF_CALLS[k].like === c && k !== not && (r -= DCALL.w[k]) < 0) return k;
  return c;
}
// --- situation calls (prompt 2 phase 2): extra table calls + which calls fit which situation (tag -> { call: weight }, written onto DEF_CALLS[c].tags)
// depths of 90+ = yd from the goal line (100 = on it, 98 = 2 yd short, 102 = 2 yd deep in the end zone); x is then capped at DCALL.sit.xMax. drop = the weak end drops into that zone.
Object.assign(DEF_CALLS, {
  'Prevent': { show: 'PREVENT', sk: 'c3', drop: [10, ['m', -4], 7], j: { cbS: ['z', 10, 'r1', 22, 9, 10, 1], cbW: ['z', 10, 'r1', 22, 9, 10, 1], fs: ['z', 18, 'm', 25, 'm', 12, 1], ss: ['z', 10, ['m', 8], 11, 13, 7],
                sam: ['z', 8, 'ap', 11, ['m', 7], 7], mike: ['z', 8, 'm', 12, 'm', 7], will: ['z', 8, 'ap', 11, 13, 7] } },
  'Hail Mary': { show: 'HAIL MARY', sk: 'c3', drop: [16, 'm', 8], j: { fs: ['z', 18, 'm', 95, 'm', 5, 1], ss: ['z', 16, ['m', 4], 94, ['m', 4], 5, 1], cbW: ['z', 16, ['m', 4], 94, ['m', 4], 5, 1],
                cbS: ['z', 15, 12, 92, 12, 7, 1], sam: ['z', 8, 'ap', 18, 15, 7], mike: ['z', 8, 'm', 20, 'm', 8], will: ['z', 8, 'ap', 18, 15, 7] } },
  'Short Yardage': { show: 'SHORT YARDAGE', sk: 'c1', j: { cbS: ['p', 'r1'], cbW: ['p', 'r1'], fs: ['z', 11, 'm', 13, 'm', 12, 1], ss: ['z', 4, ['m', 4], 5, ['m', 5], 6],
                sam: ['z', 3.5, 'ap', 4, ['m', 6], 6], mike: ['z', 3.5, 'm', 4, 'm', 6], will: ['z', 3.5, 'ap', 4, ['m', 6], 6] } },
  'Goal Line': { show: 'GOAL LINE', sk: 'c0', j: { cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['m', 'te|r2|any', 2, 'b'], fs: ['m', 'r2|any', 3, 'b'],
                sam: ['m', 'any', 2, 'b'], will: ['m', 'any', 2, 'b'], mike: ['z', 2, 'm', 3, 'm', 5] } },
  'Guts': { show: 'GUTS', sk: 'c0', todo: true }, 'Out Jacks': { show: 'OUT JACKS', sk: 'c0', todo: true },   // (goal-line calls Brandon named: rules not given yet, never picked)
});
Object.assign(DCALL, { sit: { xMax: 20, zMax: 30,   // (a goal-line-measured ZONE is never more than this many yd past the line: the hail mary's deep men sat in the end zone)
  odds: { hail: 1, prevent: 0.85, short: 0.5, tl: 0.55, backed: 0.45, rz: 0.4, two: 0.5 },
  blitz: { two: 0.5, backed: 1.8, tl: 0.8 },   // x the blitz rate in that situation
  hailSecs: 8, hailYd: 35, prevSecs: 120, prevLead: [4, 16], prevYd: 25, twoSecs: 120, tlYd: 7, backedYd: 5, side: 2, sticks: 13 } });
const DC_TAGS = {
  hail: { 'Hail Mary': 1 }, prevent: { 'Prevent': 1 },
  short: { 'Short Yardage': 1, 'Cover 1 Press': 0.5, 'Cover 0': 0.3 },
  tl: { 'Cover 4': 1, 'Cover 6': 0.8, 'Palms': 0.6, '2 Man': 0.6, 'Cover 2': 0.6, 'Sim Pressure': 0.7 },
  backed: { 'Cover 1 Blitz': 1, 'Fire Zone': 0.8, 'Cover 0': 0.5, 'Sim Pressure': 0.7, 'Edge Blitz': 0.6 },
  rz: { 'Bracket': 1, 'Cover 1 Press': 0.8, 'Cover 3 Match': 0.7, '2 Man': 0.6, 'Cover 4': 0.5 },
  two: { 'Cover 2': 1, 'Cover 6': 0.8, 'Cover 4': 0.8, 'Tampa 2': 0.6 },
  gl: { 'Goal Line': 1, 'Guts': 0, 'Out Jacks': 0 },
};
// --- blitz package (prompt 2 phase 3): blitz = true (a pressure call), bw = its share of the blitz roll. Extra keys: drop / dropS (the weak / strong end drops),
// slant (yd the weak tackle slants strong), noTell (no walk-up: the creeper), read (mug read-out: the backer away from the back drops to the low hole),
// a blitz job's 4th item 'peel' = he peels onto the back if the back leaks out (DCALL.peel). Green dog = BLOCKER_MAN (a man job whose man stays in comes).
Object.assign(DEF_CALLS, {
  'Cover 1 Blitz': { show: 'COVER 1 BLITZ', sk: 'c1', blitz: true, bw: 1, j: { cbS: ['p', 'r1'], cbW: ['p', 'r1'], fs: ['z', 13, 'm', 16, 'm', 9, 1], ss: ['m', 'te|r2|any', 4, 'z'],
                sam: ['m', 'any', 4, 'z'], will: ['m', 'any', 4, 'z'], mike: ['b', 1.5, ['m', 0.6]] } },
  'Corner Blitz': { show: 'CORNER CAT', sk: 'c3', blitz: true, bw: 0.6, j: { cbW: ['b', 1.5, ['m', 9]], fs: ['z', 11, 13, 15, 9, 9, 1], ss: ['z', 13, 'm', 16, 'm', 9, 1], cbS: ['z', 7, 'r1', 15, 9, 9, 1],
                sam: ['z', 5, 'ap', 6, 9, 5], mike: ['z', 5, 'm', 9, 'm', 5], will: ['z', 5, 'ap', 6, 10, 5] } },
  'Edge Blitz': { show: 'EDGE BLITZ', sk: 'c2', blitz: true, bw: 0.8, j: { sam: ['b', 1, ['m', 6.5]], will: ['b', 1, ['m', 6.5]], cbS: ['z', 1.5, 'r1o', 5, 9, 5], cbW: ['z', 1.5, 'r1o', 5, 9, 5],
                ss: ['z', 12, 17, 16, 14, 11, 1], fs: ['z', 12, 17, 16, 14, 11, 1], mike: ['z', 5, 'm', 9, 'm', 5] } },
  'Fire Zone': { show: 'FIRE ZONE', sk: 'c3', blitz: true, bw: 1, drop: [5, 13, 5], j: { sam: ['b', 1, ['m', 6.5]], will: ['b', 1, ['m', 6.5]], mike: ['z', 5, 'm', 9, 'm', 5], ss: ['z', 6, 13, 6, 13, 5],
                cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
  'Fire Zone Weak': { show: 'FIRE ZONE WEAK', sk: 'c3', blitz: true, bw: 0.8, drop: [5, 13, 5], dropS: true, j: { will: ['b', 1, ['m', 6.5]], mike: ['b', 1.5, ['m', -2]], sam: ['z', 5, 'ap', 9, ['m', 6], 5],
                ss: ['z', 13, 'm', 16, 'm', 9, 1], fs: ['z', 6, 13, 6, 13, 5], cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1] } },
  'Sim Pressure': { show: 'SIM PRESSURE', sk: 'c3', blitz: true, bw: 1, drop: [5, 13, 5], j: { will: ['b', 1, ['m', 6.5]], mike: ['z', 1.5, ['m', 1], 9, 'm', 5], sam: ['z', 5, 'ap', 9, ['m', 6], 5],
                ss: ['z', 6, 13, 6, 13, 5], cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
  'Overload': { show: 'OVERLOAD', sk: 'c3', blitz: true, bw: 0.6, drop: [5, 13, 5], slant: 1.2, j: { sam: ['b', 1, ['m', 6.5]], ss: ['b', 1.5, ['m', 8.5]], mike: ['b', 1.5, ['m', 2]],
                will: ['z', 5, 'm', 9, ['m', 6], 5], cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
  'Slot Fire': { show: 'SLOT FIRE', sk: 'c3', blitz: true, bw: 0.7, j: { sam: ['b', 1, ['m', 6]], ss: ['m', 'r2|te|any', 5, 'z'], mike: ['z', 5, 'm', 9, ['m', 4], 5], will: ['z', 5, 'ap', 6, 10, 5],
                cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
  'Cross Dog': { show: 'CROSS DOG', sk: 'c1', blitz: true, bw: 0.7, j: { mike: ['b', 1.5, ['m', -1]], will: ['b', 1.5, ['m', -1]], cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['m', 'te|r2|any', 4, 'z'],
                sam: ['m', 'any', 4, 'z'], fs: ['z', 13, 'm', 17, 'm', 13, 1] } },
  'Mug Bring': { show: 'DOUBLE MUG BRING', sk: 'c1', front: 'wide', blitz: true, bw: 0.5, j: { mike: ['b', 1, ['m', 1]], will: ['b', 1, ['m', 1]], cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['m', 'te|r2|any', 4, 'z'],
                sam: ['m', 'any', 4, 'z'], fs: ['z', 13, 'm', 17, 'm', 13, 1] } },
  'Mug Drop': { show: 'DOUBLE MUG DROP', sk: 'c3', front: 'wide', blitz: true, bw: 0.4, j: { mike: ['z', 1.2, ['m', 1], 9, ['m', 5], 5], will: ['z', 1.2, ['m', 1], 9, ['m', 5], 5], sam: ['z', 5, 'ap', 6, 9, 5],
                ss: ['z', 6, 13, 6, 13, 5], cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
  'Mug Read': { show: 'DOUBLE MUG READ', sk: 'c1', front: 'wide', blitz: true, bw: 0.4, read: true, j: { mike: ['b', 1, ['m', 1]], will: ['b', 1, ['m', 1]], cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['m', 'te|r2|any', 4, 'z'],
                sam: ['m', 'any', 4, 'z'], fs: ['z', 13, 'm', 17, 'm', 13, 1] } },
  'Mug 0': { show: 'DOUBLE MUG 0', sk: 'c0', front: 'wide', blitz: true, bw: 0.25, j: { mike: ['b', 1, ['m', 1]], will: ['b', 1, ['m', 1]], cbS: ['p', 'r1'], cbW: ['p', 'r1'], ss: ['m', 'te|r2|any', 4, 'b'],
                fs: ['m', 'r2|any', 4, 'b'], sam: ['m', 'any', 4, 'b'] } },
  'Creeper': { show: 'CREEPER', sk: 'c3', blitz: true, bw: 0.7, noTell: true, drop: [5, 13, 5], j: { sam: ['b', 1, ['m', 3]], mike: ['z', 5, 'm', 9, ['m', 5], 5], will: ['z', 5, 'ap', 6, 10, 5],
                ss: ['z', 6, 13, 6, 13, 5], cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
  'Safety Edge': { show: 'SAFETY EDGE', sk: 'c3', blitz: true, bw: 0.6, j: { ss: ['b', 1.5, ['m', 8.5], 'peel'], sam: ['z', 5, 'ap', 6, 9, 5], mike: ['z', 5, 'm', 9, 'm', 5], will: ['z', 5, 'ap', 6, 10, 5],
                cbS: ['z', 7, 'r1', 15, 9, 9, 1], cbW: ['z', 7, 'r1', 15, 9, 9, 1], fs: ['z', 13, 'm', 16, 'm', 9, 1] } },
});
Object.assign(DCALL, { peel: { yd: 6, depth: 1, t: 0.35, qbYd: 3, laneYd: 6 },   // (qbYd / laneYd: no peel once he is that close to the QB, or has a free lane inside laneYd)
    // (t: POS_RULES.peel: the read window after the snap)
  // disguises: odds of each look (x the men's coverage rating by rateK), spots in yd; learnK = extra show-and-drop in the first quarter (up to learnMax),
  // hideRead = how much a no-tell blitz cuts the QB's read; memMin = net times the protection turned one way before later blitzes come from the other side
  dis: { shell: 0.35, show: 0.18, hide: 0.3, bluff: 0.3, rateK: 0.3, twoX: 12.5, twoY: 17, downX: 7.5, downY: 14, oneX: 13.5, showX: 1.4, gapY: 2.5, learnK: 2, learnMax: 4, hideRead: 0.55, memMin: 2 } });   // a peeler takes the back once he leaks out within yd across of him and at least depth yd past the line
const DC_BLITZ = Object.keys(DEF_CALLS).filter(c => DEF_CALLS[c].blitz);
const covBlitz = c => BLITZ_COVERAGES.includes(c) || !!(DEF_CALLS[c] && DEF_CALLS[c].blitz && dfxLive());
function dcBlitzPick() {   // the blitz roll: the old list off, the table's blitz calls by bw on
  if (!dfxLive()) return pick(BLITZ_COVERAGES);
  let tot = 0;
  for (const c of DC_BLITZ) if (bookCallK(c, 'def') > 0) tot += DEF_CALLS[c].bw;
  let r = Math.random() * tot;
  for (const c of DC_BLITZ) if (bookCallK(c, 'def') > 0 && (r -= DEF_CALLS[c].bw) < 0) return c;
  return DC_BLITZ[0];
}
for (const t in DC_TAGS) for (const c in DC_TAGS[t]) (DEF_CALLS[c].tags || (DEF_CALLS[c].tags = {}))[t] = DC_TAGS[t][c];
const DCS = { sit: null, spill: false };   // this snap's situation (set when the call is picked), spill = the force men wrong-arm (run fits)
Object.assign(DCALL, { fit: { near: 1, look: 0.4, forceYd: 1.5, spillYd: 0.8, alleyYd: 1.2, cutYd: 2, k: 0.7 } });   // run fits: yd off the runner's track, k = share of the pull on the aim, look = s of his sideways run read ahead
function dcSitNow() {
  if (!dfxLive() || patMode || kickoffPlay || goalLineD()) return goalLineD() && dfxLive() ? 'gl' : null;
  const S = DCALL.sit, q = game.quarter, s = game.secs * CLOCK_REF.nfl / QUARTER_SECS, half = q === 2 || q === 4,   // (s = NFL seconds left)
    off = game.blue - game.red;
  const yd = (FIELD - los) / YL, ltg = (Math.min(lineToGain, FIELD) - los) / YL;
  if (half && s <= S.hailSecs && yd >= S.hailYd) return 'hail';
  if (q >= 4 && s <= S.prevSecs && -off >= S.prevLead[0] && -off <= S.prevLead[1] && yd >= S.prevYd) return 'prevent';
  if (shortToGo() && down >= 3) return 'short';
  if (down === 3 && ltg >= S.tlYd) return 'tl';
  if (los <= S.backedYd * YL) return 'backed';
  if (redZone()) return 'rz';
  if (half && s <= S.twoSecs) return 'two';
  return null;
}
function dcSitPick(t, not) {   // a situation's call, at its odds (a crossed-out binder call is never picked)
  const P = t && DC_TAGS[t];
  if (!P || t === 'gl' || Math.random() >= DCALL.sit.odds[t]) return null;
  let tot = 0;
  for (const c in P) if (c !== not && P[c] > 0 && bookCallK(c, 'def') > 0) tot += P[c];
  let r = Math.random() * tot;
  for (const c in P) if (c !== not && P[c] > 0 && bookCallK(c, 'def') > 0 && (r -= P[c]) < 0) return c;
  return null;
}
const dcBlitzK = () => (dfxLive() && DCS.sit && DCALL.sit.blitz[DCS.sit]) || 1;
// ARCADE close games (STYLE.close): the defense blitzes more when the offense on the field (game.blue) leads, less when it trails
const styleBlitzK = () => { if (styleNow() !== 'ARCADE') return 1; const d = game.blue - game.red; return d > 0 ? 1 + STYLE.close.blitz : d < 0 ? 1 - STYLE.close.soft : 1; };
// --- sims (prompt 2 phase 6): a simmed play draws one call by the same shares (blitz roll, then a base call and its family); only its counters move
// the odds: s = sack x, i = incompletion +, g = gain x for [run, pass]. A call's own `sim` overrides its shell's (DC_SIM by sk); blitz calls add DC_SIM.blitz.
const DC_SIM = { c0: { s: 1.15, i: 0.02, g: [1.04, 1.08] }, c1: { s: 1, i: 0.03, g: [1.02, 1.03] }, c2: { s: 0.95, i: -0.01, g: [1.07, 0.93] },
                 c3: { s: 1, i: 0, g: [1, 1] }, c4: { s: 0.95, i: 0.01, g: [0.94, 0.97] }, blitz: { s: 1.3, i: -0.02, g: [0.97, 1.1] }, rate: 0.16 };
function dcSimCall(pass) {   // null with DCALL off (sims exactly as before)
  if (!dfxLive()) return null;
  const c = Math.random() < DC_SIM.rate ? dcBlitzPick() : dcSplit(BASE_COVERAGES[Math.floor(Math.random() * BASE_COVERAGES.length)], null);
  const C = DEF_CALLS[c], K = C.sim || DC_SIM[C.sk] || DC_SIM.c3, B = C.blitz ? DC_SIM.blitz : null, w = pass ? 1 : 0;
  return { c, show: C.show, s: K.s * (B ? B.s : 1), i: K.i + (B ? B.i : 0), g: K.g[w] * (B ? B.g[w] : 1) };
}
const dcLive = c => dfxLive() && !!(DEF_CALLS[c] && DEF_CALLS[c].j);   // (runtime only: dfxOn reads tut / CO)
const covShow = c => (DEF_CALLS[c] && DEF_CALLS[c].show) || String(c || '').toUpperCase();
const covMatch = c => dcLive(c) ? DEF_CALLS[c].match === 'mod' : c === 'Cover 4';
// how often each call comes up: blitzRate = chance of a blitz call; the base calls are weighted
// (press man is the rarest of them)
// defense vs designed runs: the back seven stay in their drops for runRead x read seconds after the
// handoff before flowing to it, and their pursuit angles are off by a random factor in angle
// linebacker drops: extra yards of depth on every underneath zone; a man running vertical (vx above vert x top
// speed) through his zone gets carried out to carry yards; before the throw he never comes up shallower than floor yards
const LB_DROP = { extra: 0.5, vert: 0.5, carry: 20, floor: 3 };
// seam help: a vertical within width yd of the middle, past depth yd, with nobody within open yd of him is carried by the
// nearest underneath zone dropper (if he's within reach yd)
const SEAM = { width: 14, depth: 5, open: 4, reach: 14 };   // (the middle of the field: wider, earlier, quicker to pick up a seam runner)
const RUN_REACT = { read: 0.8, angle: [0.97, 1.1], runOff: 0.6, runOffAwr: 0.3 };   // (slower run reads, looser pursuit angles: running is easier; runOff = x the read window of a defender whose man runs off on a run play, runOffAwr = the share of it his awareness takes off again)
// Running it again and again: each straight run (capped at max) costs the line block share of its hold time
// (and makes quick DL wins quick x likelier), cuts the defense's run read by react and its pursuit-angle error
// by angle, and adds blitz to the blitz chance; each also makes a stuffed run stuff x likelier and a big hole stuff x rarer
// (repeated plays never raise a defender's attributes any more: block/quick/react/angle/stuff/cover are 0. The defense adapts by
// CALLING different schemes, see ADAPT / pickCoverage, and the better the defensive coordinator, the better it adapts)
const RUN_STREAK = { max: 5, react: 0.07, angle: 0.06, blitz: 0.02, stuff: 0.035, wear: 0.35, spd: 0.012 };   // (blitz is per stacked step: see runStack). Run after run (never in block results; stuff = sims only): react / angle = the defense reads it quicker and takes better angles, wear = x(1 + heat x wear) the rb / linemen's stamina and condition cost per play, spd = top speed lost per heat step by the rb / linemen
const ADAPT = { blitz: 1, shell: 1.2 };   // at a 5-star DC (x dcAdapt()): blitz-rate share kept, and extra weight on the shell that counters the repeated play (per heat step, max-normalised)
const dcAdapt = () => tut ? 0 : Math.max(0, Math.min(1, (((STAFF[defTeam()] || STAFF.KC).dc.stars) - 1) / 4));
let runStreak = 0;
const runHeat = () => Math.min(runStreak, RUN_STREAK.max);
// the penalty stacks: the nth straight run costs n steps (1, 3, 6, 10, 15 steps in all), so each run in a row hurts more than the last
const runStack = () => { const h = runHeat(); return h * (h + 1) / 2; };
// Pass after pass in one drive: the defense is geared to the pass and soft against the run. Each straight pass
// (capped at max) widens the run holes (runOpen) by open
// ...and it is also geared up: blitz is added to the blitz chance and cover to the coverage defenders' closing speed per straight pass
const PASS_STREAK = { max: 5, open: 0.2, blitz: 0.05, cover: 0 };
let passStreak = 0;
const passHeat = () => Math.min(passStreak, PASS_STREAK.max);
// repeated QB runs: each adds blitz to the blitz chance and contain yd of width to the edge rush; from spyAt on,
// a linebacker spies the QB from spyDepth yd off the line. Each other play takes cool off the count.
const QB_RUN_STREAK = { max: 4, blitz: 0.06, contain: 0.7, spyAt: 2, spyDepth: 5, cool: 0.5 };
// a scrambling QB (speed rating speed+ steps over average) gets a linebacker spying him this often
// ...but only now and then: base chance on any pass, + mobile (+ run) per mobile QB, + heat per recent QB run (max QB_RUN_STREAK)
// SPY: once he scrambles out, the spy sits deep (yd) behind the line to start, comes up to close yd ahead of the QB as he nears the line,
// and with a receiver within reach yd of him that no one is within open yd of he splits split of the way toward that man
const QB_SPY = { speed: 0.6, base: 0.05, mobile: 0.12, heat: 0.12, short: 0.8 };   // short = extra spy odds on short yardage (SHORT_YARDAGE)
const SPY = { deep: 6, close: 2.5, reach: 9, open: 4, split: 0.45 };
// QB rolled out of the pocket: underneath defenders within range yd of him (sideways) shift squeeze of the way
// from their coverage spot toward his running lane, depth yd past the line (covering both the run and the pass)
const SCRAMBLE_D = { range: 18, depth: 3, squeeze: 0.5, heat: 0.14, toLine: 0.4, deepAt: 2, look: 3, lookV: 0.3, pull: 0.35, pullLook: 0.5 };   // look / lookV = the QB is "looking to run" when he's within this many yards of the line (behind it) and moving up at this speed (YD): the defense reads it before he crosses; pull = the share of zone defenders who leave their drops for a scrambling QB (+ pullLook when he's looking to run); heat = extra squeeze per recent QB run; toLine = extra while he's running at the line; deepAt = QB runs before the deep men squeeze too
// a deep safety with no vertical threat (a receiver past threatX yd going vert x top speed) keeps within depth yd of the line
const SAFETY_SHALLOW = { depth: 9, threatX: 8, vert: 0.4 };
// a QB scrambling for a long time slows down: after `after` s of running (faster than `speed` yd/s) he loses speed over `ramp` s, down to 1 - loss
const QB_TIRE = { speed: 3, after: 2.5, ramp: 5, loss: 0.25, pocket: 0.4, blend: 8 };   // pocket = share of the loss a scramble behind the line takes (running past the line takes all of it)   // scrambling time past `after` s wears the QB's top speed down by up to `loss`
// (the share of the loss grows smoothly with how far he is past the line, over QB_TIRE.blend yards: no jump as he crosses it)
const qbTire = (pocket) => 1 - QB_TIRE.loss * (pocket ? QB_TIRE.pocket : QB_TIRE.pocket + (1 - QB_TIRE.pocket) * Math.max(0, Math.min(1, (qb.x - los) / (QB_TIRE.blend * YL)))) * Math.min(1,Math.max(0, (qb.scrT || 0) - QB_TIRE.after) / QB_TIRE.ramp);
let qbRunStreak = 0;
const qbHeat = () => Math.min(qbRunStreak, QB_RUN_STREAK.max);
// Play action: the first pass after a run streak. Each back-seven defender bites (chance by role x heat / max) and
// comes downhill at the line for time x heat / max seconds before he gets back to his drop or his man
const PLAY_ACTION = { chance: { LB: 0.95, S: 0.3, CB: 0.35 }, time: { LB: 0.9, S: 0.7, CB: 0.45 }, speed: 0.75 };
// short yardage (yards or fewer to go, or inside that far from the goal line): more blitzes
// ...and the defense sells out for the run: linebackers creep up to lbDepth yards, inside runs get stuffed x stuff as
// often and break big x big as often
const SHORT_YARDAGE = { yards: 2, blitz: 0.2, lbDepth: 3, stuff: 1.7, big: 0.55,
                        lateYards: 4, cbDepth: 4, sDepth: 8 };   // 3rd / 4th and lateYards or fewer counts as short too; corners / safeties cheat up for the short pass
const shortToGo = () => Math.min(lineToGain, FIELD) - los <= (down >= 3 ? SHORT_YARDAGE.lateYards : SHORT_YARDAGE.yards) * YL;
// red zone (inside the 20) and two-point tries: press man weighted x man, blitz rate + blitz; nobody in coverage drifts
// out of bounds or out the back of the end zone (edge = yards inside the sideline / end line they stay)
const REDZONE_D = { yards: 20, man: 8, dc: 0.6, blitz: 0.18, edge: 0.6, middle: 0.8 };   // middle = zones' distance from the middle of the field x (red zone)
const redZone = () => patMode === 'two' || los >= FIELD - REDZONE_D.yards * YL;
// pursuit-angle prediction: sim step/horizon s, sideline margin, runner-velocity smoothing per frame, angle error on non-runs;
// chase / lastLine = pursuit speed x top speed (the last man back finds an extra gear)
const FACE_TURN = { lat: 0.2, run: 0.5, flipped: 1, hold: 0.5 };   // (hold = s a cover man keeps his new facing while the ball is up before setVelocity may turn him again)   // setVelocity: a man only turns to face the other way once that share of his speed runs along the field
const PURSUIT = { step: 0.05, horizon: 3.5, edge: 0.6 * YD, smooth: 0.2, passAngle: [1.05, 1.11], chase: 1, lastLine: 1.05, through: 0.45, runAngle: [0.97, 1.1],   // through = s of running he aims past the meeting point (never eases up on arrival); runAngle = the angle range on designed runs (>= ~1: they cut him off, never trail)
                  dbHorizon: 5, dbErr: 0.05, boost: 1.05,   // (passAngle [1, 1.06], dbErr 0.1 before)
                  accel: 1.15,
                  // angle: it assumed full speed at once, so a man who had to turn round arrived behind the carrier); leadMax = the most yd ahead of the carrier anyone aims;
                  // lev = yd to his own side of the meeting point a man in front of the carrier comes in at (his near hip: never across his face, so the cutback behind
                  // him stays shut), from levAhead yd in front; late / lateT = a kick-coverage man's lane / contain / vise shade is dropped for the plain meeting point once
                  // getting to it would take more than late x the carrier's time + lateT s (he has lost that angle)
                  lag: 0.85, leadMax: 22, lev: 0.5, levAhead: 2, late: 1.1, lateT: 0.15,
                  readT: 1, readMax: 2, readRate: 0.4, readOver: false,   // the angle error as a read: gone over the last readT s before the meeting, never more than readMax s of lead; x (1 + readRate x (1 - 2 x btSkill)) by his reads
                  hold: true, cutDeg: 12, replanYd: 0.6, holdNear: 3,   // he commits to his angle: re-plans on a cut over cutDeg, a meeting point moved over replanYd yd, or inside holdNear yd
                  ramp: 1, bend: 0.8,   // the carrier's predicted run: x his accel getting up to his top; s over which his heading bends toward the end zone
                  debug: false };   // debug = dev only: aim points + the carrier's predicted path (test mode) and the 'came out behind %' count in the console (pdbNote)   // boost = x speed chasing a ball carrier (after a catch / on a run), accel = x their accel (sharper angles)   // DBs: look-ahead s, and how much of the usual angle error they make (0.15 = 15%: they take sharp angles)
// --- defensive overhaul (prompt 1): how defenders move and react. Each phase has its own master switch (off = the old game step for step). Off in the
// tutorial and the cold open (dfxOn), never moves the man you steer.
// pursuit angles: headT = s of his displacement read for his heading far from him (a juke doesn't swing the target); closeYd = inside it he tracks
// his near hip (hipK = share of the way from the meeting point across to his hip line, hipYd = shade to that side); cone = deg of cut either way the far aim still covers
// (coneW = how much of that hedge); turn = deg / s the bearing to his aim may swing beyond what the carrier's run swings it, x (1 + turnAgi x his agility z), never under turnMin x that
const PURSUIT2 = { headT: 0.3, closeYd: 6, hipK: 0.3, hipYd: 0.4, cone: 22, coneW: 1, turn: 90, turnAgi: 0.3, turnMin: 0.4 };
const oxLive = () => !tut && !(typeof CO !== "undefined" && CO) && !(typeof campLive === "function" && campLive());   // (the offense rules run: never the tutorial, the cold open or the field tutorial's camp reps; runtime only)
// 0-1: how well this man follows a position rule (his COVERAGE, else PASS RUSH, through CPU / PLAYER AWARENESS); 0.5 = average
function prSkill(d) { const a = attr5(d, 'cov', attr5(d, 'prs', 10)), S = POS_RULES.skill; return Math.max(0, Math.min(1, S.mid + S.k * diffAwrZ(d, (a - 10) / RATING.spread))); }
// defensive overhaul: tackling. gatherYd = inside it (and outside lunge range) a man coming at the carrier from the front or side breaks down: speed x
// (gather - gatherTck x his tackling z); a tackle within gatherT s of a gather misses x (miss - missTck x z). The look follows the angle: from behind at the ankles (lowDive) with a punch at the ball (fumble odds x behindFum). A big hit with no help within
// helpYd of the carrier and no sideline within lineYd stays a big hit only lone share of the time
// tackle / fall / get-up looks (07 `// --- tackle looks`; LOOKS ONLY: picked by a hash of the play + both numbers, never Math.random).
// force = pin a TK_LOOKS id (tackles), fall = pin a FALL_LOOKS id, guF = pin a get-up look; pool = weights among the looks the situation allows; share = how
// often a plain wrap / hit fall gets a tackle look (else a fall look, every time); rgT = s a fumble's ragdoll look runs past the fall (the limbs settle after the torso); lineYd = sideline band for rideOut; goalYd (YL) = stackDrop; fastV / slowV = closing yd/s;
// wtGap lb; propOdds = propeller share of head-on hits in the air (every spin needs a hit within acos(TK_SPIN.headOn) of head on); gu = get-up look odds when its condition holds (pullYd = a free teammate that close)
const TK_SPIN = { headOn: 0.866, keep: 0.25, turns: [0.25, 0.5, 0.75, 1], w: [0.15, 0.62, 0.15, 0.08] };   // a spun-round fall (the corkscrew, the spin at the catch): keep = share of its picks that stay one (the rest fall another way); turns = how far he spins round, w = each one's weight (mostly a half turn, a full one rare)
const FLIP_HIT = { odds: 0.35, hurdle: 0.75 };   // head over heels / full flips: only a hit stick head on (tkHeadOn): odds = the share that flip, hurdle = after a hurdle
const TACKLE_LOOK = { viewCut: 0.25, viewLay: 1, viewAt: 0.7,   // (a toward / away hit's lean is cut by viewCut mid-fall; from viewAt of the look to its settle the cut is taken back by viewLay: the settle is laid flat again)
  pace: 0.82, paceFrom: 0.25, upDeg: 60, diveDown: 0.25, diveDrop: 7, diveArms: 0.15,   // (a low diver who made the tackle: drawn down onto the turf over diveDown s (his laid-out body lowered diveDrop sprite units from the hip line, so it rests on its shadow), hands onto the carrier's ankles over diveArms s; paint only)
    // (drawn clock only: the fall after paceFrom of the look runs so the whole look ends at pace of its time)
  viewSy: 0.15, viewTy: 5, viewW: 0,   // (a toward / away hit shortens a laid-out body along its length by viewSy x how laid out it is DRAWN, shifts it viewTy px; viewW = width squash (old 0.35: shrank both axes))
  legView: 0.8,   // (a toward / away hit's legs follow the cut lean (thighs fully, knees by this share))
  force: null, fall: null, guF: null,
  pool: { thighRoll: 3, chestDrive: 3, dragDown: 4, ankleClip: 4, sideScoop: 3, rideOut: 6, slingDown: 2, standUp: 3, stackDrop: 8, propeller: 1 },
  share: 0.75, rgT: 0.15, lineYd: 2.5, goalYd: 2, fastV: 5.5, slowV: 3, wtGap: 15, propOdds: 0.25, reachGather: 0.33,
  gu: { toKnee: 0.3, kipUp: 0.6, kipAgi: 1.08, helmet: 0.7, point: 0, ref: 0.6, pulled: 0.5, pullYd: 2, pullS: 0.6 } };
// hit in the air (tackleCarrier's wasAir, airLookPick in 07; LOOKS ONLY): z = sprite units * S off the turf that count as airborne (a catch hop, a stumble or the top of a
// jump cut never do); flipZ = a hit stick on a man this high is the one full flip; chest = the hitter's contact height over his own z, low / waist = how far under the
// airborne man's z that contact sits picks legsUp / knockedFlat (sprite units * S)
const AIR_HIT = { z: 14, flipZ: 22, chest: 10, low: -14, waist: -4, tk: 4 };   // (tk = the height tkLookPick's air pool starts at: its pick feeds game state, so it keeps its own)
// punch-out looks (LOOKS ONLY; punchLookPick in 07, a tlH hash of the play + both numbers, made where act.punch is set). on false = today's hammer exactly.
// force = pin one (hammer secureJab ambush uppercut club tugRip / throughHands overChop); w = pool weights (a look enters only when its situation holds);
// tomahawk = share of strip sacks that take the tomahawk sack look (else armChop); react = s the man punched shows it (inS ball stays in, outS ball out), flareS = the elbow flare
const PUNCH_LOOK = { force: null, w: { hammer: 3, secureJab: 4, ambush: 5, uppercut: 5, club: 4, tugRip: 4, throughHands: 4, overChop: 4 }, tallIn: 2, tomahawk: 0.5, react: { inS: 0.6, outS: 0.45, flareS: 0.07 } };
const TACKLE2 = { gatherYd: 2.2, gather: 0.86, gatherTck: 0.03, gatherT: 0.35, miss: 0.85, missTck: 0.05, behindFum: 1.3, helpYd: 3, lineYd: 3, lone: 0.7 };
const BREAKDOWN = { range: 4.5 * YD, k: 0.72 };   // special-teams coverage: inside range yd of the returner, a man slows to k x his speed (breaks down to tackle)
// wrap-up tackles: he falls along runner x his velocity + tackler x the tackler's; met head-on he goes over
// backwards unless his own forward momentum beats backBias x his speed; falls take fast..slow seconds (harder = faster)
// a side hit = tackler more than sideRatio x as far off to the side as ahead/behind, driving him over sideMin yd/s
// sideways: he's carried sideCarry x that drive and goes down on his side
// tackled within range yd of the sideline by a man coming from the infield side at over speed yd/s sideways:
// he's knocked out of bounds, sliding past yd beyond the line
const SIDE_OUT = { range: 2.5, speed: 1.5, past: 1 };
// a tackle from behind or the side (looks only: the game's fall clock, spot and whistle don't move): he is dragged t s bent over, staggering
// (the fall's first `lean` share), then goes down over `fall` s. Head-on hits keep their own fast fall
const TACKLE_DRAG = { t: 0.25, fall: 0.45, lean: 0.15 };
const TACKLE_FALL = { runner: 0.45, tackler: 0.85, backBias: 0.5, fast: 0.3, slow: 0.5, sideRatio: 1.2, sideMin: 2, sideCarry: 1.1,
                      push: 0.95, slideTime: 0.85, speedPush: 0.6, maxSlide: 3.5 };   // maxSlide = most yd a tackled runner skids (sideline knock-outs excepted);   // (visual) the pair is driven push x that momentum, easing off over slideTime s; a tackler near top speed adds speedPush x his speed
const BIG_HIT_PUSH = { base: 2.5 * YD, speed: 0.55, carry: 0.2, slide: 0.6, sideRatio: 1.2, olMass: 1.6 };   // (visual) hit stick: runner launched base + speed x the hitter's speed (+ carry x his own)
const GATOR = { front: 0.06, other: 0.22, roll: 2.4 * YD, time: 0.75, turns: 1 };   // gator roll: tackler wraps the ankles and rolls him down (chance head-on / from side or behind)
const DIVE_TOUCH = { slow: 0.25, stumble: 0.5, fall: 0.1 };   // a dive tackle that missed but touched the carrier: extra slow, stumble s, odds he falls over
const MISS_CONTACT = { slow: 0.3, stumble: 0.35, trip: 0.2 };   // a missed tackle that touched the carrier (no move beat it): extra slow, stumble s, odds he trips (down)
const ANKLE_GRAB = { chance: 0.3, moves: 0.15, slow: 0.25, trip: 0.35, hold: 0.6, len: 0.95 * YD };   // missed tackle that still grabs an ankle: extra slow, chance he trips; hold s; len = drag distance
const BLITZ_MAN = 0.7;     // chance the blitz calls other than Cover 1 Blitz (which already is) play man behind the rush, with a deep free safety, instead of leaving zones empty
const BLITZ_COVER = 1.2;  // x the cover rating of everyone still in coverage when the defense blitzes
const BLITZ_ACCEL =9 * YD * DEF_K;  // a blitzer's acceleration (yd/s^2): about a second to reach full rushing speed
// blitzers pick a gap in the line (each a different one, nearest to where he lines up), run through it, and side-step the
// free blocker in his path: depth = yards behind the line he aims for before turning on the QB, edge = outside gap width, dodge = side-step
const BLITZ_GAP = { depth: 1.2, edge: 1.6, dodge: 1.5, look: 3 };
const COVERAGE_ODDS ={ blitzRate: 0.07, base: { 'Cover 2': 1, 'Cover 3': 1, 'Cover 4': 1, 'Cover 1 Press': 0.35 } };
// goal-line defense: inside `yards` of the goal with the QB under center (the snap is never a shotgun there): two corners
// in out-wide jack zones, everyone else blitzing
const GOAL_LINE = 'Goal Line', GOAL_LINE_D = { yards: 3, rush: 0.7 };   // rush = the blitzers' rush speed x
const goalLineD = () => !tut && !shotgun && FIELD - los <= GOAL_LINE_D.yards * YL;
// the defense's call sheet (Play-Calling Guide part 7): weights per coverage for the down, distance, field and the late-game score (defense's view)
function defSheet() {
  const t = Math.round((lineToGain - los) / YL), goal = (FIELD - los) / YL, own = los / YL, lead = game.red - game.blue, q4 = game.quarter >= 4;
  const pct = game.secs / QUARTER_SECS, late = q4 && pct <= SHEET_BANDS.late, fin = q4 && pct <= SHEET_BANDS.final;
  const W = (o) => o;
  if (late) {   // late-game defense
    if (lead >= 9) return fin ? W({ 'Cover 4': 3, 'Cover 3': 1 }) : W({ 'Cover 3': 3, 'Cover 4': 1 });             // rush 4, never the big play / prevent
    if (lead >= 4) return fin ? W({ 'Cover 4': 3, 'Cover 2': 1 }) : W({ 'Cover 2': 2, 'Cover 3': 2, ...(down === 3 && t <= 2 ? { 'Cover 1 Blitz': 1 } : {}) });
    if (lead >= 1) return W({ 'Cover 4': 2, 'Cover 2': 2 });                                                     // prevent, two deep safeties
    if (lead === 0) return fin ? W({ 'Cover 3': 1, 'Cover 4': 2 }) : down === 3 ? W({ 'Cover 1 Blitz': 1, 'Fire Zone': 1, 'Cover 3': 1 }) : W({ 'Cover 3': 2, 'Cover 2': 1, 'Cover 4': 1 });
    return W({ 'Cover 1 Press': 2, 'Cover 1 Blitz': 2, 'Edge Blitz': 1, 'Corner Blitz': 1, 'Overload': 1 });     // trailing: blitz, man, force a stop
  }
  if (own <= 10) return W({ 'Cover 1 Blitz': 3, 'Cover 1 Press': 1, 'Overload': 1 });                           // backed up: pressure
  if (goal <= 20 && goal > 3) return W({ 'Cover 1 Blitz': 2, 'Cover 1 Press': 2, 'Cover 2': 1 });                // red zone: man + blitz, or Cover 2 man-under
  if (down === 1) return W({ 'Cover 3': 3, 'Cover 2': 1, 'Cover 4': 0.5, 'Cover 1 Press': 0.5 });               // base, 4-man rush
  if (down === 2) return t <= 3 ? W({ 'Cover 1 Press': 2, 'Cover 1 Blitz': 1.5, 'Cover 3': 0.5 })               // stack it, keep a safety deep
                     : t <= 7 ? W({ 'Cover 3': 2, 'Cover 2': 2, 'Sim Pressure': 0.5 })
                     : W({ 'Cover 2': 2, 'Cover 4': 2 });                                                        // expect the screen / draw, rush 4
  if (down >= 3) return t <= 2 ? W({ 'Cover 1 Blitz': 3, 'Cover 1 Press': 1 })
                     : t <= 6 ? W({ 'Cover 1 Press': 2, 'Fire Zone': 2, 'Sim Pressure': 1 })                   // man or a disguised zone blitz
                     : t <= 10 ? W({ 'Sim Pressure': 2, 'Edge Blitz': 1, 'Cover 3': 1, 'Cover 2': 1 })          // 4 + 1 blitzer, contest the marker
                     : W({ 'Cover 4': 3, 'Cover 2': 1 });                                                        // dime / quarters, rush 4
  return {};
}
const pickCoverage = (not, chk) => { DCS.sit = dcSitNow(); if (dfxLive() && DCALL.force && DEF_CALLS[DCALL.force]) return DCALL.force;
  if (dfxLive()) {   // (the coordinator's call engine; hail / prevent / goal line stay forced)
    DCS.form = liveForm; DCS.air = null;
    const f = (DCS.sit === 'hail' || DCS.sit === 'prevent') && dcSitPick(DCS.sit, not);
    if (f) return f;
    if (goalLineD()) return GOAL_LINE;
    const c = dcPick(not, chk);
    if (c) return c;
  }
  return dcSitPick(DCS.sit, not) || dcSplit(pickCoverage0(not), not); };   // (DCALL.force = test override)   // (DEF_CALLS: a picked call may become one of its family, DCALL.w)
const pickCoverage0 = (not) => {
  if (goalLineD()) return GOAL_LINE;
  // (in the red zone and on two-point tries: far more press man, and more blitzes)
  // the other team's coordinator shapes the look: its favourite shell, press or off corners, how often it blitzes, Cover 0
  const inRz = redZone(), T = tut || !defTeam() ? null : tendOf(defTeam());
  const weighted = () => {
    // run after run: man / press (an extra body in the box); pass after pass: deep zone shells (Cover 2 / 4)
    const counter = c => 1 + dcAdapt() * ADAPT.shell * (c === 'Cover 1 Press' ? runHeat() / RUN_STREAK.max : c === 'Cover 2' || c === 'Cover 4' ? passHeat() / PASS_STREAK.max : 0);
    const w = c => COVERAGE_ODDS.base[c] * counter(c) * (inRz && (c === 'Cover 1 Press' || c === COVER_0 || c === GOAL_LINE) ? REDZONE_D.man * Math.max(0.4, 1 + REDZONE_D.dc * dcEdge()) : 1) *
                   (!T ? 1 : c === 'Cover 1 Press' ? (T.press ? TEND_CALL.press : TEND_CALL.off) : c === `Cover ${T.shell}` ? TEND_CALL.own : TEND_CALL.other), total = BASE_COVERAGES.reduce((s, c) => s + w(c), 0);
    let r = Math.random() * total;
    for (const c of BASE_COVERAGES) if ((r -= w(c)) < 0) return c;
    return BASE_COVERAGES[0];
  };
  let c;
  const short = shortToGo();
  // (Play-Calling Guide part 7) the situation's call, used with the same follow odds as the offense's sheet (by the DC's stars)
  const td = yourDefLive() && thirdDownOn();   // (Third Down Specialist: your DC always goes by the sheet on his downs)
  if (!tut && defTeam() && (td || Math.random() < sheetFollow(dcAdapt()))) {
    const w = defSheet(), names = Object.keys(w).filter(n => n !== not && COVERAGES.includes(n) && bookCallK(n, 'def') > 0);
    const tot = names.reduce((s, n) => s + w[n], 0);
    const bk = SIDE.ctl.off === 'cpu' ? 1 : diffX('blitz'), wt = n => w[n] * (BLITZ_COVERAGES.includes(n) ? bk : 1) * bookCallK(n, 'def');   // (CPU BLITZ FREQUENCY; your DC's binder circles / cross-outs)
    const tot2 = names.reduce((s, n) => s + wt(n), 0);
    if (tot2 > 0) { let r = Math.random() * tot2; for (const n of names) if ((r -= wt(n)) < 0) return n; }
  }
  if (T && T.c0 && Math.random() < TEND_CALL.cover0 && COVER_0 !== not) return COVER_0;
  const ad = dcAdapt();   // a sharper coordinator reads the repeated play and calls the scheme to stop it
  const rate = (T ? T.blitzCall : COVERAGE_ODDS.blitzRate) + (short ? SHORT_YARDAGE.blitz : 0) + (inRz ? REDZONE_D.blitz : 0) + ad * ADAPT.blitz * (runStack() * RUN_STREAK.blitz + qbHeat() * QB_RUN_STREAK.blitz + passHeat() * PASS_STREAK.blitz);
  const rateD = rate * (SIDE.ctl.off === 'cpu' ? 1 : diffX('blitz')) * dcBlitzK();   // (CPU BLITZ FREQUENCY; DEF_CALLS situations: fewer in the two-minute drill, more with them backed up)
  let tries = 0;
  do c = Math.random() < rateD ? dcBlitzPick() : weighted(); while ((c === not || (bookCallK(c, 'def') <= 0 && tries < 12)) && ++tries < 40);   // (a crossed-out call is re-rolled; never an empty list)
  return c;
};
// --- the defensive coordinator's call engine (defense prompt 3, phase 1): at the dead ball he guesses the play from what a real coordinator can see
// (down / distance / spot / clock / score; the formation; the offense's season and game tendencies by his stars) and scores every call in his playbook
// = fit vs the guess (DC_CALL.con) x fit with his men x his lean (tendOf) x binder marks (bookCallK); sharp = how hard a better DC leans on the top
// score, noise = the share picked at random. on = false: pickCoverage exactly as before. Never reads the offense's real call.
const DC_CALL = { run0: [0.5, 0.5, 0.45, 0.25, 0.35], ltgK: 0.035, shortYd: 2, shortK: 0.3, runMin: 0.05, runMax: 0.88, behindK: 0.45, aheadK: 0.35, lateSecs: 300,   // situation prior (by down; - ltgK per yd past 5)
  pass0: [0.55, 0.3, 0.15], deepLong: 0.12, inside: 0.6,   // pass split quick / deep / screen; deep +deepLong on 3rd and 8+; run split inside share
  formW: 0.6, seasonW: 0.7, gameW: 0.8, prior: 6, half: 0.5, heatK: 0.12,   // blends: formation (2+ stars), season (4+), game (5; others after halftime x half), x n / (n + prior); run / pass heat
  beatYd: 6, beatN: 2, beatK: 0.8, adMin: 0.25,   // a concept that gained beatYd+ (or a first down) beatN times this game: x (1 + beatK x adapt); adapt = adMin..1 by stars
  sharp: [1.5, 4, 9, 18, 30], noise: [0.35, 0.22, 0.12, 0.06, 0.03], check: 3, rep: [0.12, 0.45], repStars: 3,   // by stars 1..5; check = stars for a pre-snap check
  pressK: 1.6, pressRef: 0.95, prot: 0.35, sitK: 10, sitFit: 0.3, famK: 1.5, blitzMax: 0.5, sheetK: 0.6, c0Min: 0.02, leanK: [1, 0.8, 0.6, 0.45, 0.3],   // leanK = power on the old shares (lean, situation, sheet) by stars: a better DC trusts the fit more
  // fit of a shell vs [quick, deep, screen, inside run, outside run]; blitz = x on top; byCall = a call's own row
  con: { c0: [1.1, 0.75, 0.7, 1.3, 1.0], c1: [1.15, 0.95, 0.85, 1.18, 1.05], c2: [1.05, 0.88, 0.97, 0.85, 1.1], c3: [0.92, 1.1, 1.0, 1.08, 1.0], c4: [0.85, 1.22, 1.0, 0.95, 1.04] },
  blitz: [0.85, 1.2, 0.6, 1.15, 0.9],
  byCall: { 'Tampa 2': [1.0, 0.98, 0.97, 0.9, 1.1], 'Bracket': [1.12, 1.05, 0.85, 1.0, 1.0], 'Short Yardage': [1.0, 0.7, 0.85, 1.4, 1.2], 'Cover 3 Buzz': [1.0, 1.05, 1.0, 1.12, 1.0], 'Cover 6': [0.95, 1.12, 1.0, 1.0, 1.05] },
  only: { 'Prevent': 'prevent', 'Hail Mary': 'hail', 'Short Yardage': 'short', 'Goal Line': 'gl' },   // calls only in their situation
};
const DCG = { run: 0.5, c: [0, 0, 0, 0, 0], k: [0, 0, 0, 0, 0] };   // this snap's guess (run share, concept shares) + scratch
const DC_POOL = [], DCW = new Float64Array(64), DCF = new Float64Array(64), DCR = new Float64Array(64), DC_FAMW = {};
const dcTeam = () => defTeam();   // the defending team (you on defense = your DC)
const dcOffTeam = () => offTeam();
const dcCoach = () => (STAFF[dcTeam()] || STAFF.KC).dc;
const dcStarsN = () => Math.max(1, Math.min(5, Math.round(dcCoach().stars || 3)));
const dcAdK = () => DC_CALL.adMin + (1 - DC_CALL.adMin) * (dcStarsN() - 1) / 4;
function dcGM() { return game.dcG || (game.dcG = { f: {}, beat: [0, 0, 0, 0, 0], last: [], h: 0 }); }   // this game's notes (game is new each newGame)
function dcBlend(row, w, pk = 1) {   // row = [run, pass, -, quick, deep, screen, inside, outside] counts: pull the guess toward it by w x n / (n + prior)
  const n = row[0] + row[1];
  if (n <= 0 || w <= 0) return;
  const P = DC_CALL.prior * pk, k = w * n / (n + P);
  DCG.run += (row[0] / n - DCG.run) * k;
  const np = row[3] + row[4] + row[5], nr = row[6] + row[7];
  if (np > 0) for (let i = 0; i < 3; i++) DCG.k[i] += (row[3 + i] / np - DCG.k[i]) * w * np / (np + P);
  if (nr > 0) DCG.k[3] += (row[6] / nr - DCG.k[3]) * w * nr / (nr + P);
}
function dcGuess() {   // fills DCG from what he can see
  const st = dcStarsN(), C = DC_CALL, ltg = Math.max(1, (Math.min(lineToGain, FIELD) - los) / YL);
  let run = (C.run0[down] || 0.4) - C.ltgK * (ltg - 5) + (ltg <= C.shortYd ? C.shortK : 0);   // (short yardage: the run)
  const q4 = game.quarter >= 4, s = game.secs * CLOCK_REF.nfl / QUARTER_SECS, off = game.blue - game.red;
  if (q4 && s <= C.lateSecs && off < 0) run *= C.behindK;
  else if (q4 && s <= C.lateSecs && off > 0) run += (1 - run) * C.aheadK;
  DCG.k[0] = C.pass0[0]; DCG.k[1] = C.pass0[1] + (down >= 3 && ltg >= 8 ? C.deepLong : 0); DCG.k[2] = C.pass0[2]; DCG.k[3] = C.inside;
  DCG.run = run;
  if (st >= 2 && liveForm && FORM_BY[liveForm]) DCG.run += (1 - FORM_BY[liveForm].pass - DCG.run) * C.formW;
  const fk = liveForm || 'X';
  const cc = dcCoach(), fj = traitOn(cc, 'Film Junkie'), hg = traitOn(cc, 'Halftime Genius'), FJ = TRAIT_BY['Film Junkie'], pk = fj ? FJ.v[fj - 1] : 1;   // (traits: Film Junkie reads sooner, Halftime Genius adjusts harder)
  if (st >= (fj >= 2 ? FJ.season : 4)) { const T = LEAGUE.dcT && LEAGUE.dcT[dcOffTeam()]; if (T && T[fk]) dcBlend(T[fk], C.seasonW, pk); }
  const G = dcGM(), h = G.h || (hg >= 2 && game.quarter >= 2), hk = hg ? TRAIT_BY['Halftime Genius'].v[hg - 1] : 1;
  const gw = (st >= 5 ? C.gameW * (1 + (h ? C.half * hk : 0)) : h ? Math.min(1, C.gameW * C.half * hk * Math.max(hg ? 1 : 0, st - 1) / 4) : 0) * (fj >= 3 ? FJ.game : 1);
  if (G.f[fk]) dcBlend(G.f[fk], gw, pk);
  const ad = dcAdK();
  DCG.run += C.heatK * ad * (runHeat() / RUN_STREAK.max - passHeat() / PASS_STREAK.max);
  DCG.run = Math.max(C.runMin, Math.min(C.runMax, DCG.run));
  const ps = DCG.k[0] + DCG.k[1] + DCG.k[2] || 1, r = DCG.run;
  DCG.c[0] = (1 - r) * DCG.k[0] / ps; DCG.c[1] = (1 - r) * DCG.k[1] / ps; DCG.c[2] = (1 - r) * DCG.k[2] / ps; DCG.c[3] = r * DCG.k[3]; DCG.c[4] = r * (1 - DCG.k[3]);
  let tot = 0;
  for (let i = 0; i < 5; i++) { if (G.beat[i] >= C.beatN) DCG.c[i] *= 1 + C.beatK * ad; tot += DCG.c[i]; }
  for (let i = 0; i < 5; i++) DCG.c[i] /= tot;
}
function dcFitOf(c) {   // fit of a call vs this snap's guess (1 = neutral)
  const D = DEF_CALLS[c], row = DC_CALL.byCall[c] || DC_CALL.con[D.sk] || DC_CALL.con.c3, bz = D.blitz || c === COVER_0;
  let f = 0;
  for (let i = 0; i < 5; i++) f += DCG.c[i] * row[i] * (bz ? DC_CALL.blitz[i] : 1);
  return f;
}
function dcMenFit(c) {   // press man with slow corners against fast receivers fits worse
  const J = DEF_CALLS[c].j;
  if (!J || !cbT || !cbB || !recs || recs.length < 2) return 1;
  const pr = (J.cbS && J.cbS[0] === 'p' ? 0.5 : 0) + (J.cbW && J.cbW[0] === 'p' ? 0.5 : 0);
  if (!pr) return 1;
  let a = 0, b = 0;
  for (const r of recs) { const v = effTop(r, r.top || WR_TOP); if (v > a) { b = a; a = v; } else if (v > b) b = v; }
  const ratio = (effTop(cbT, cbT.top || WR_TOP) + effTop(cbB, cbB.top || WR_TOP)) / Math.max(1e-6, a + b);   // (corners run about pressRef of the two fastest receivers' top)
  return ratio >= DC_CALL.pressRef ? 1 : Math.max(0.5, 1 - DC_CALL.pressK * (DC_CALL.pressRef - ratio) * pr);
}
// --- playbooks (defense prompt 3, phase 2): each DC has a scheme family (from his name) and a playbook = the first n calls of that family's order
// (n by stars: book[0..4]), plus one call for any situation it would miss. Never stored unless the player edits it (c.pbook = his own list).
const DC_FAMS = {
  press: { fav: 'Cover 3', name: 'PRESS MAN', calls: ['Cover 1 Press', 'Cover 1 Blitz', '2 Man', 'Cover 1 Robber', 'Bracket', 'Cover 0', 'Cross Dog', 'Mug Bring', 'Cover 3 Match', 'Mug 0', 'Cover 3', 'Mug Read', 'Cover 4', 'Edge Blitz', 'Slot Fire', 'Cover 2', 'Safety Edge', 'Cover 6', 'Fire Zone', 'Tampa 2', 'Palms', 'Corner Blitz'] },
  match: { fav: 'Cover 4', name: 'TWO-HIGH MATCH', calls: ['Cover 4', 'Palms', 'Cover 6', '2 Man', 'Cover 3 Match', 'Cover 2', 'Sim Pressure', 'Bracket', 'Creeper', 'Tampa 2', 'Cover 3 Cloud', 'Mug Drop', 'Cover 1 Robber', 'Edge Blitz', 'Cover 3', 'Fire Zone Weak', 'Cover 1 Press', 'Safety Edge', 'Cover 3 Buzz', 'Cover 1 Blitz', 'Slot Fire', 'Cover 0'] },
  zblitz: { fav: 'Cover 3', name: 'ZONE BLITZ', calls: ['Cover 3', 'Fire Zone', 'Sim Pressure', 'Cover 3 Buzz', 'Fire Zone Weak', 'Creeper', 'Slot Fire', 'Overload', 'Cover 3 Cloud', 'Corner Blitz', 'Mug Drop', 'Safety Edge', 'Cover 1 Blitz', 'Cover 4', 'Cover 3 Match', 'Cover 2', 'Mug Read', 'Cover 1 Press', 'Edge Blitz', 'Palms', 'Tampa 2', 'Cover 0'] },
  bend: { fav: 'Cover 2', name: "BEND DON'T BREAK", calls: ['Cover 2', 'Tampa 2', 'Cover 3', 'Cover 4', 'Cover 3 Cloud', 'Cover 6', 'Palms', 'Cover 3 Buzz', 'Edge Blitz', 'Cover 3 Match', 'Sim Pressure', 'Cover 1 Robber', 'Creeper', '2 Man', 'Bracket', 'Fire Zone', 'Cover 1 Press', 'Mug Drop', 'Corner Blitz', 'Cover 1 Blitz', 'Safety Edge', 'Overload'] },
};
const DC_FAM_KEYS = Object.keys(DC_FAMS);
Object.assign(DC_CALL, { book: [8, 12, 15, 19, 22], sitAlways: ['Goal Line', 'Short Yardage', 'Prevent', 'Hail Mary'] });   // playbook size by stars; calls every book has (their situations only)
const DC_BOOKS = new Map();   // key -> playbook (rebuilt from the name, never saved)
function dcHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function dcFamOf(c) { return DC_FAM_KEYS[dcHash(String((c && c.name) || 'DC')) % DC_FAM_KEYS.length]; }
function dcBookOf(c) {   // this coordinator's playbook (array of DEF_CALLS names)
  if (c && Array.isArray(c.pbook) && c.pbook.length) return c.pbook;
  const st = Math.max(1, Math.min(5, Math.round((c && c.stars) || 3))), fam = dcFamOf(c), key = fam + '|' + st + '|' + ((c && c.name) || '');
  let B = DC_BOOKS.get(key);
  if (B) return B;
  const order = DC_FAMS[fam].calls, n = DC_CALL.book[st - 1], h = dcHash(key);
  B = order.slice(0, Math.min(3, n));
  const rest = order.slice(B.length);   // (past his family's top three, a light name-seeded shuffle: two coaches of one family still differ a little)
  for (let i = 0; i < rest.length - 1; i++) if ((h >>> (i % 24)) & 1) { const t = rest[i]; rest[i] = rest[i + 1]; rest[i + 1] = t; i++; }
  for (const k of rest) if (B.length < n && DEF_CALLS[k] && !DEF_CALLS[k].todo) B.push(k);
  for (const k of DC_CALL.sitAlways) if (!B.includes(k)) B.push(k);
  for (const t in DC_TAGS) { let has = false, best = null, bw = 0; for (const k in DC_TAGS[t]) { if (B.includes(k)) has = true; if (DC_TAGS[t][k] > bw && !DEF_CALLS[k].todo) { bw = DC_TAGS[t][k]; best = k; } } if (!has && best) B.push(best); }   // (at least one call per situation)
  if (!B.some(k => DEF_CALLS[k].blitz)) B.push(order.find(k => DEF_CALLS[k].blitz) || 'Cover 1 Blitz');
  DC_BOOKS.set(key, B);
  return B;
}
function dcFitAll(c, sit) { const D = DEF_CALLS[c]; return (dcFitOf(c) + (sit && D.tags && D.tags[sit] ? DC_CALL.sitFit * D.tags[sit] : 0)) * dcMenFit(c); }   // (fit vs the guess, the situation's own calls, his men)
function dcPoolAll() { dcPool(); return DC_POOL; }
function dcPool() {   // the calls he may score: the defending DC's playbook
  if (!DC_POOL.length) {
    for (const c in DEF_CALLS) if (!DEF_CALLS[c].todo) DC_POOL.push(c);
    for (const c of BASE_COVERAGES) { DC_FAMW[c] = 1; for (const k in DCALL.w) if (DEF_CALLS[k].like === c) DC_FAMW[c] += DCALL.w[k]; }
  }
  return DC_CALL.books === false ? DC_POOL : dcBookOf(dcCoach());
}
function dcPick(not, chk) {   // the engine's call; chk = a pre-snap check after a shift / audible
  const st = dcStarsN(), C = DC_CALL;
  if (chk && st < C.check) return not;
  const cc = dcCoach(), fam0 = dcFamOf(cc), mm = cc.book && cc.book.memo, favF = mm && mm.shell ? 'Cover ' + mm.shell : DC_FAMS[fam0].fav, sit = DCS.sit, pool = dcPool(), G = dcGM(), T = !defTeam() ? null : tendOf(dcTeam()), ad = dcAdK(), sharp = C.sharp[st - 1];

  dcGuess();
  // blitz share as before (tendencies, short yardage, red zone, heat, CPU BLITZ FREQUENCY, situation), split by bw; base calls by COVERAGE_ODDS + DCALL.w
  const inRz = redZone();
  const rate = Math.min(0.9, ((T ? T.blitzCall : COVERAGE_ODDS.blitzRate) + (shortToGo() ? SHORT_YARDAGE.blitz : 0) + (inRz ? REDZONE_D.blitz : 0) + ad * ADAPT.blitz * (runStack() * RUN_STREAK.blitz + qbHeat() * QB_RUN_STREAK.blitz + passHeat() * PASS_STREAK.blitz)) * (SIDE.ctl.off === 'cpu' ? 1 : diffX('blitz')) * dcBlitzK() * styleX('blitz') * styleBlitzK());
  let bwT = 0, baseT = 0;
  for (const c of DC_BLITZ) bwT += DEF_CALLS[c].bw;
  for (const c of BASE_COVERAGES) baseT += COVERAGE_ODDS.base[c] * DC_FAMW[c];
  const sheet = defSheet(), td = yourDefLive() && thirdDownOn();
  let sheetT = 0;
  for (const k in sheet) sheetT += sheet[k];
  const mem = dcMem(), prot = mem.shows >= DCALL.dis.memMin ? C.prot * ad * Math.min(1, Math.abs(mem.slide) / mem.shows) : 0;
  let tot = 0, n = 0;
  for (let i = 0; i < pool.length; i++) {
    const c = pool[i], D = DEF_CALLS[c];
    DCW[i] = 0; DCF[i] = 0;
    if (c === not || c === GOAL_LINE || (C.only[c] && C.only[c] !== sit)) continue;
    const bk = bookCallK(c, 'def');
    if (bk <= 0) continue;
    const fam = D.like || c, bz = !!D.blitz;
    let w;
    if (bz) w = rate * D.bw / bwT;
    else if (c === COVER_0) w = T && T.c0 ? TEND_CALL.cover0 : C.c0Min;
    else if (C.only[c]) w = 1;
    else {
      if (!COVERAGE_ODDS.base[fam]) continue;
      w = (1 - rate) * COVERAGE_ODDS.base[fam] * (D.like ? DCALL.w[c] || 0 : 1) / baseT;
      if (T) w *= fam === favF ? TEND_CALL.own : fam === 'Cover 1 Press' ? (T.press ? TEND_CALL.press : TEND_CALL.off) : TEND_CALL.other;   // (his favourite shell = his family's, unless your head coach's memo sets one)
      if (inRz && fam === 'Cover 1 Press') w *= REDZONE_D.man * Math.max(0.4, 1 + REDZONE_D.dc * dcEdge());
    }
    if (bz && prot) w *= 1 + prot;
    if (sheetT > 0) w *= 1 + C.sheetK * (td ? 3 : 1) * (sheet[c] || sheet[fam] || 0) / sheetT * 4;
    const f = dcFitAll(c, sit);
    DCF[i] = f;
    const fo = DC_FAMS[fam0].calls.indexOf(c);   // (his scheme family: its first calls are his favourites)
    w = Math.pow(w, C.leanK[st - 1]) * (sit && D.tags && D.tags[sit] ? 1 + C.sitK * D.tags[sit] : 1) * bk * Math.exp(sharp * (f - 1)) * (fo < 0 ? 1 : 1 + C.famK * (1 - fo / DC_FAMS[fam0].calls.length));
    if (st >= C.repStars) { const L = G.last, rk = (st - C.repStars + 1) / (6 - C.repStars); if (L[0] === c) w *= 1 - (1 - C.rep[0]) * rk; else if (L[1] === c || L[2] === c) w *= 1 - (1 - C.rep[1]) * rk; }
    DCW[i] = w; tot += w; n++;
  }
  if (!n || tot <= 0) return null;
  const u = C.noise[st - 1];
  let bt = 0;   // (the blitz share stays within blitzMax x the old rate: blitzes the situation calls for don't count)
  for (let i = 0; i < pool.length; i++) { if (DCF[i] <= 0) continue; DCW[i] = (1 - u) * DCW[i] / tot + u / n; const D = DEF_CALLS[pool[i]]; if ((D.blitz || pool[i] === COVER_0) && !(sit && D.tags && D.tags[sit])) bt += DCW[i]; }
  const bk = bt > rate * C.blitzMax && bt < 1 ? (rate * C.blitzMax / bt) : 1, bn = bk < 1 ? (1 - rate * C.blitzMax) / (1 - bt) : 1;
  let r = Math.random(), pi = -1;
  for (let i = 0; i < pool.length; i++) { if (DCF[i] <= 0) continue; pi = i; const D = DEF_CALLS[pool[i]], ub = (D.blitz || pool[i] === COVER_0) && !(sit && D.tags && D.tags[sit]); if ((r -= DCW[i] * (ub ? bk : bn)) < 0) break; }
  let rank = 0;   // (how many better fit levels the whole table had: tied calls share a level)
  const fp = DCF[pi], A = dcPoolAll();
  for (let i = 0; i < A.length; i++) DCR[i] = C.only[A[i]] && C.only[A[i]] !== sit ? 0 : dcFitAll(A[i], sit);
  for (let i = 0; i < A.length; i++) if (DCR[i] > fp + 1e-9) { let j = 0; while (j < i && Math.abs(DCR[j] - DCR[i]) > 1e-9) j++; if (j === i) rank++; }
  DCS.rank = rank; DCS.guess = DCG.run;
  return pool[pi];
}
function dcCallMade(c) {   // the snap's call is final: this game's repeat list (newest first)
  const L = dcGM().last;
  if (L[0] === c) return;
  L.unshift(c); if (L.length > 3) L.length = 3;
}
function dcThrowNote(aimX) { if (DCS.air == null) DCS.air = (aimX - los) / YL; if (DCS.mr) { const T = TRAIT_BY['Mind Reader'], k = DCS.mr >= 3 ? T.react3 : T.react; for (const d of back7) if (d.react) d.react *= k; DCS.mr = 0; } }
function dcMrRoll() { DCS.mr = 0; const L = dfxLive() && !pracLive() ? traitOn(dcCoach(), 'Mind Reader') : 0; if (L && Math.random() < TRAIT_BY['Mind Reader'].v[L - 1]) DCS.mr = L; }   // (the snap: Mind Reader simply knows run or pass this play; never rolls without the trait)
function dcMrRun() { if (!DCS.mr) return; for (const d of back7) if (d.runRead) d.runRead *= TRAIT_BY['Mind Reader'].read; DCS.mr = 0; }   // (the handoff: his men flow to it at once)   // throwBall: how far downfield the pass went (screen / quick / deep)
function dcPlayNote(gain, first) {   // endPlay (scrimmage plays): what the offense ran from this formation, for the next calls
  if (!dfxLive() || pracLive() || DCS.form === undefined) return;
  const con = isRunPlay ? (rb && rb.runType === 'outside' ? 4 : 3) : DCS.air == null ? 0 : DCS.air < 0.5 ? 2 : DCS.air >= 15 ? 1 : 0;
  const fk = DCS.form || 'X', G = dcGM(), run = isRunPlay;
  const add = o => { const a = o[fk] || (o[fk] = [0, 0, 0, 0, 0, 0, 0, 0]); a[run ? 0 : 1]++; a[3 + con]++; };
  add(G.f);
  if (gain >= DC_CALL.beatYd || first) G.beat[con]++;
  if (window.DC_LOG) window.DC_LOG.push({ c: coverage, g: DCS.guess, run, rank: DCS.rank, con, gain, st: dcStarsN() });
  if (!GAMEMODE.side && MATCH.opp) { const L = LEAGUE.dcT || (LEAGUE.dcT = {}), t = dcOffTeam(); add(L[t] || (L[t] = {})); }
}
// --- sims (defense prompt 3, phase 4): ONE fit number per matchup from the same engine: his stars and how his playbook's best calls fit the offense's
// favourite formation (its run / pass lean); no per-play work. simK = how hard it moves a simmed play (incompletion +, gain x).
Object.assign(DC_CALL, { sim: { starK: 0.03, fitK: 1, fitRef: 1.045, top: 3, inc: 0.25, gain: 0.6 } });   // fitRef = an average book's top-3 fit (so a 3-star DC = about 1)
function dcSimFit(def, off) {   // ~0.9..1.15, 1 = an average coordinator (cached on game per matchup)
  if (!dfxLive() || !STAFF[def]) return 1;
  const M = game.dcSim || (game.dcSim = {}), key = def + '>' + off;
  if (M[key] != null) return M[key];
  const c = STAFF[def].dc, f = typeof ocFavForm === 'function' ? ocFavForm(off) : null, S = DC_CALL.sim;
  DCG.run = f && FORM_BY[f] ? 1 - FORM_BY[f].pass : 0.45;
  for (let i = 0; i < 3; i++) DCG.k[i] = DC_CALL.pass0[i];
  DCG.k[3] = DC_CALL.inside;
  const ps = DCG.k[0] + DCG.k[1] + DCG.k[2], r = DCG.run;
  DCG.c[0] = (1 - r) * DCG.k[0] / ps; DCG.c[1] = (1 - r) * DCG.k[1] / ps; DCG.c[2] = (1 - r) * DCG.k[2] / ps; DCG.c[3] = r * DCG.k[3]; DCG.c[4] = r * (1 - DCG.k[3]);
  const B = dcBookOf(c), fits = [];
  for (const k of B) if (!DC_CALL.only[k] && DEF_CALLS[k]) fits.push(dcFitOf(k));
  fits.sort((a, b) => b - a);
  let top = 0; const n = Math.min(S.top, fits.length);
  for (let i = 0; i < n; i++) top += fits[i];
  return (M[key] = 1 + S.starK * ((c.stars || 3) - 3) + S.fitK * ((n ? top / n : S.fitRef) - S.fitRef));
}
function dcHalf() { if (dfxLive()) dcGM().h = 1; }   // staffHalftime: every DC re-weights by this game's tendencies (5 stars: harder)
// --- coordinators: route calling and defensive logic ---
// ocSkill 0..1: YOUR offensive coordinator's stars (OC_MIX share) and your offense's stars; the tutorial is 0.
const OC_MIX = 0.8;
const ocSkill = () => {
  if (tut) return 0;
  const o = (STAFF[offTeam()] || STAFF.KC).oc.stars, t = teamStars(offTeam()).off;
  return Math.max(0, Math.min(1, ((o - 1) / 4) * OC_MIX + ((t - 1) / 4) * (1 - OC_MIX)));
};
// dcEdge -1..1: the other team's defensive coordinator (DC_MIX share) and defense, 3 stars = 0 = the defense as it always was
const DC_MIX = 0.8;
const dcEdge = () => {
  if (tut) return 0;
  const o = (STAFF[defTeam()] || STAFF.KC).dc.stars, t = teamStars(defTeam()).def;
  return Math.max(-1, Math.min(1, ((o - 3) / 2) * DC_MIX + ((t - STAR_AVG) / 2) * (1 - DC_MIX)));
};
// the shell key the playbook uses for a call (blitzes play the shell behind them)
const shellKey = c => dcLive(c) || (dfxLive() && DEF_CALLS[c]) ? DEF_CALLS[c].sk : c === 'Cover 2' || c === 'Edge Blitz' ? 'c2' : c === 'Cover 4' ? 'c4' : c === 'Cover 1 Press' || c === 'Cover 1 Blitz' ? 'c1'
                    : c === COVER_0 || c === GOAL_LINE ? 'c0' : 'c3';
// Defensive logic (Defensive Logic PDF) at +1 edge (scaled by dcEdge, so a 3-star staff is exactly the old defense; a poor one is worse):
// check = chance the DC checks out of a call the offense just beat (disguise / pattern-match), lag / react = faster reads and breaks,
// seam = bigger seam-help reach and width, pa = quicker recovery from play-action, ball = more breakups, shed = linemen win their lanes sooner
const DC_LOGIC = { check: 0.7, lag: 0.22, react: 0.2, seam: 0.35, pa: 0.4, ball: 0.1, shed: 0.08 };
// position rules (read-and-react by spot): CPU defenders on both teams, never the man you steer, off in the tutorial / cold open (prOn).
// on = master; each group has its own on. How well a man follows one = prSkill (his COVERAGE /
// awareness through diffAwrZ: CPU / PLAYER AWARENESS): good men on time, poor ones late or smaller. Never a speed change, no new random numbers.
// peel = a blitzer with a peel reads the back only in the first DCALL.peel.t s (x late by skill) and only on his own side of the line, then rushes for good
const POS_RULES = { skill: { k: 0.25, mid: 0.5 },
  peel: { late: 0.5 },
  qbAtk: { yd: 2.5, lo: 0.6, cos: 0.5, v: 0.5 },   // (a coverage man the QB moves toward (heading within acos(cos), faster than v yd/s) inside yd x (lo .. 1 by awareness) attacks him; anyone inside SACK_RANGE always does: qbAttack)
  // saf = safeties: lean = yd a splitting deep safety's midpoint leans toward the QB's eyes (QB_EYES' read, your QB only), turn = share of speed across that
  // makes a post / corner (he stays on top of the post when a corner on that side is deep); help = yd an empty strip slides toward the nearest deep threat
  // (the QB's side first); pa = a deep-zone safety never bites on play action (only a down one can); alley = a deep safety holds his depth on a run until the
  // ball is alleyYd past the line (x skill: -0.5..+0.5 around 0), then comes down outside-in
  // gap = interior gap fills: at the snap every lineman / box backer owns one gap (0..7 = D C B A | A B C D, low y first, from the offensive line's spots);
  // a backer fills his gap downhill at the line (fillYL past it: negative = into the backfield) once the read ends and holds it until the carrier crosses the line or comes within commitYd of it,
  // takes the gap a lineman in front was driven outYd out of (exchange), slides one gap toward a puller after pullT s (x 1.5 - skill, x 1 - dcK a DC star over 3),
  // squeezes a block in his gap (wrongYd inside when the call spills). cOut / dOut = yd outside the tackle for C / D, reach = yd a backer looks for an open gap,
  // ownYd = how near its owner a gap counts as filled (T-POS-GAP), k = share of his aim moved to the gap spot
  gap: { cOut: 1.3, dOut: 3.2, reach: 8, fillYL: -0.4, commitYd: 3.5, outYd: 1.4, pullT: 0.35, dcK: 0.08, wrongYd: 0.9, ownYd: 2.5, k: 0.6, flowV: 2, flowYd: 3, shade: 0.25, reachS: 12, readK: 0.7 },   // (shade = share of the way a gap backer slides over his gap when he lines up; reachS = yd the down safety / alley man comes in from for the last gap; readK = share of his top speed he slides with the line while reading)
  saf: { lean: 2.5, turn: 0.3, help: 5, pa: true, alleyYd: 2, down: true,
    // help over the top (prOver in 05): a deep safety with nothing vertical in his strip takes the nearest vertical
    // outside it that has nobody on top (a defender within topYd YL deeper and topW YD across), from minYd field yd past the line, within reach YD
    // (reachHalf for a half-field man). He works inside-over it (inYd YD inside, slide x skill of the way, + eyes when the QB looks there) and keeps
    // deeper than it by its closing time: speed x lead s (x (1.3 - 0.6 skill)) + cushion YL. The same lead keeps him deeper than his own strip's verticals.
    over: { minYd: 7, topYd: 1, topW: 4, reach: 20, reachHalf: 30, inYd: 2, slide: 0.85, eyes: 0.5, eyesYd: 4, lead: 0.55, cushion: 2, ownYd: 0, ownBack: 4, bestLead: 1, side: false } },   // (ownYd: a vertical with another deep-zone man within ownYd YD across, no more than ownBack YL under him, is his; bestLead x the closing lead on his own strip's vertical; side = never across the middle to a vertical on the far half)   // (down = a down safety / robber in an underneath zone carries a vertical like a backer)
  // cb = corners: a flat (underneath) corner holds flatFloor yd before the throw and sinks under a vertical #1 on his side (to sinkMax yd, x skill).
  // (run contain / cutback = DEF_CALLS run fits, dcFitAim: a scripted contain / fold on top measured worse and jerked the pursuit angle)
  cb: { flatFloor: 4, sinkMax: 12 },
  // lb = underneath zone men (backers, a down safety): rel = the back releasing out of the backfield is taken by the nearest free underneath man after relT s
  // (x late by skill) within relReach yd; wall = s of a crosser's path a hook man steps into (x skill), passed on once he leaves the zone; screenT = s before the
  // nearest backer finds a screen catcher sitting behind the line; drawT = s a backer holds before his drop while the back stays in (x skill: a poor one just drops)
  lb: { rel: true, relT: 0.4, relReach: 10, wall: 0.45, screenT: 0.35, screenYd: 18, drawT: 0.3 },
  // dl = the line: nothing new. Already there: edge contain + the backside end staying home on a fake / boot (DE_CONTAIN: wide until level with the QB,
  // measured home 97% at 0.75 s on play action), a dropping lineman = zoneDefend's underneath zone, eyes on the QB. A free lineman's screen read was
  // built and taken out: the offense's line never lets rushers through before a screen throw, so there is no free, easy rush to read (offense side first)
  // all = everyone: pick = on a pick return the defender nearest the intended receiver blocks him, the free men lead 2 yd inside the returner (a wall up the
  // sideline); late = in the last lateS(lateS) s of a half with the defense ahead, a tackler closing on a carrier within sideYd of the sideline takes the
  // sideline away (aim shaded shade yd outside him, x skill): tackled in bounds. Already there: breaking down on a catch in front (TACKLE2's gather),
  // rallying after the throw, no receiver behind the deepest man (DEEP_TOP + the Prevent / two-minute calls)
  all: { pick: true, lead: 2, late: true, lateS: 120, sideYd: 7, shade: 1.5 },
};

let dcK = 0;   // this play's dcEdge (set in rateDefense)
// the defense reads the concepts and checks to a shell that doesn't lose to them
function dcCheck() {
  const e = dcEdge(), key = shellKey(coverage);
  const beaten = sides.some(s => s.beats && s.beats.includes(key));
  if (e <= 0 || !beaten || Math.random() >= DC_LOGIC.check * e) return;
  const keep = sides.map(s => s.beats || []);
  const ok = c => !keep.some(b => b.includes(shellKey(c)));
  const options = COVERAGES.filter(c => c !== coverage && c !== GOAL_LINE && (c !== COVER_0 || !!(defTeam() && tendOf(defTeam()).c0)) && ok(c));
  if (options.length) { coverage = pick(options); if (!patMode && state !== 'kick') popup(qb, 'DEFENSE CHECKS', '#ffd94a'); }   // (no call-out on a try or a field goal)
}
const ROUTE_COLORS = ['#ffffff', '#ffd94a', '#7fe3ff', '#ff9ed2'];
const RB_COLOR = '#b7ff7a';   // every back's route art and pick circle: the halfback, the fullback, both split backs
// the hole marker before the snap (drawRunMark, 07): a pencil arrow at the gap the back's run design crosses the line, pointing downfield.
// col = its fill (no route colour), len = arrow length (YD), out = outside runs sit this far outside the last blocker (YD), teGap = a tight end within this of the end man counts as the last blocker (YD),
// lean = outside runs tilt toward their side (radians), back = the arrow's tail sits this far behind the line (YL), seed = its fixed pencil wobble
const RUN_MARK = { col: '#ff9a3c', flashN: 3, flashS: 1.5, len: 2.6, out: 1.5, teGap: 3, lean: 0.55, back: 0.5, seed: 4242 };

// Each position sees the play differently: lag = how stale his read of the
// receivers is, react = how long before he breaks on a throw. (a cover man watching his receiver lags about 0.6 x lag x CPU DB REACTION)
const DEF_ROLES = {
  CB: { lag: 0.30, react: 0.19, zoneTop: 9.8 * YD, top: 10 * YD,  accel: 18 * YD, pickTry: 0.7,  reachZ: 44 * S, runRead: 0.6 },
  S:  { lag: 0.53, react: 0.13, zoneTop: 9.6 * YD, top: 9.6 * YD, accel: 16 * YD, pickTry: 0.74, reachZ: 44 * S, runRead: 0.42 },  // eyes on the QB
  LB: { lag: 0.50, react: 0.11, zoneTop: 8.5 * YD, top: 9.0 * YD, accel: 15 * YD, pickTry: 0.65,  reachZ: 44 * S, runRead: 0.2, big: true },   // (coverage backers: quicker reads and breaks, a longer reach)
  DE: { top: 7.9 * YD, accel: 12 * YD, rush: 7.0 * YD, push: 1.8 * YD, big: true },   // (a bit faster, but win fewer of the block fights: DL_SHED)
  DT: { top: 7.0 * YD, accel: 10 * YD, rush: 6.0 * YD, push: 1.3 * YD, big: true },
};
for (const r of Object.values(DEF_ROLES)) for (const k of ['top', 'zoneTop', 'accel', 'rush']) if (r[k]) r[k] *= DEF_K;

// --- ratings ------------------------------------------------------------------
// Madden 27 (week 5) star players, attributes 1-15. Each entry: 'TAG NUM Name a b c d', attributes in
// the group's ATTRS order. The league average of each group's stars plays at exactly the old default
// rates; everyone else on the field is a bench player rated RATING.bench points under that average.
const ATTRS = {
  QB: ['str', 'spd', 'acc', 'pow', 'awr'], RB: ['str', 'spd', 'ctc', 'awr', 'bal'], WR: ['str', 'spd', 'ctc', 'agi', 'awr'], TE: ['str', 'spd', 'ctc', 'agi', 'awr'],
  OL: ['blk', 'sta', 'str', 'rbk', 'spd'], DL: ['str', 'tck', 'rst', 'spd', 'prs'], LB: ['str', 'tck', 'ctc', 'spd', 'cov'], CB: ['str', 'tck', 'ctc', 'spd', 'cov'], S: ['str', 'tck', 'ctc', 'spd', 'cov'],
  K: ['spd', 'awr', 'kpw', 'kac', 'poi'],   // kickers: speed, awareness, kick power (range, short kicks, kickoff distance), kick accuracy (a slower accuracy click, onside kicks), poise (big kicks / icing)
};
// the 5th attribute (Madden 27 roster PDF v4, estimated), per team in ROSTERS order: QB/WR/TE awareness, RB balance, OL speed,
// DL pass rush, LB/CB/S coverage. Kickers' poise is in K_POISE. (Applied right after ROSTER is parsed.)
const ATTR5 = {
  ARI: '11 10 11 10 12 9 6 6 12 10 8 8 11 11 10 9', ATL: '10 12 13 10 11 9 6 7 10 11 8 7 13 11 13 10', BAL: '14 13 12 10 12 8 6 5 10 12 9 8 13 12 11 10',
  BUF: '14 10 12 11 11 10 7 6 13 11 8 9 12 11 11 11', CAR: '12 11 12 10 11 9 5 8 12 12 10 10 12 11 10 9', CHI: '14 11 12 11 10 10 6 7 8 12 8 8 13 12 11 11',
  CIN: '13 10 13 12 10 9 6 5 12 10 8 7 12 12 10 9', CLE: '11 10 11 10 10 9 5 6 13 10 10 10 13 11 10 9', DAL: '14 12 13 13 10 9 5 5 12 8 8 8 12 12 10 10',
  DEN: '11 11 12 11 11 9 7 6 12 11 8 9 14 11 10 10', DET: '11 11 13 12 11 9 8 4 13 11 8 8 12 11 12 12', GB: '12 12 12 11 11 10 7 5 13 12 10 8 11 11 12 9',
  HOU: '11 12 12 11 11 9 6 6 13 12 8 8 14 13 12 10', IND: '11 13 11 10 11 9 6 6 12 8 9 7 13 13 10 10', JAX: '13 11 12 11 9 8 5 6 13 12 9 7 13 12 11 8',
  KC: '14 13 12 10 12 9 6 6 12 12 9 7 12 10 11 9', LV: '10 12 10 10 13 10 7 7 13 10 8 7 12 11 11 10', LAC: '13 12 11 11 11 10 7 6 13 12 9 6 12 12 11 9',
  LAR: '13 12 13 14 10 9 5 7 13 12 8 9 13 12 11 9', MIA: '11 10 10 9 9 9 6 6 9 11 8 9 12 10 8 10', MIN: '11 11 13 11 11 9 7 7 12 9 7 8 13 12 11 9',
  NE: '13 10 13 10 11 9 6 6 11 12 8 7 13 12 12 11', NO: '12 11 12 10 10 9 6 5 12 11 8 7 11 11 10 10', NYG: '12 12 12 10 10 10 7 6 12 10 9 8 11 12 12 11',
  NYJ: '11 11 12 10 11 9 6 5 11 8 8 8 11 11 12 10', PHI: '13 12 12 10 12 9 7 5 12 10 10 9 13 13 9 11', PIT: '11 11 12 11 10 10 6 5 13 12 8 8 13 11 13 9',
  SF: '13 12 13 11 12 9 7 5 13 10 11 9 12 11 10 11', SEA: '13 11 13 13 9 8 6 7 11 11 8 9 13 11 12 11', TB: '12 10 11 12 9 8 7 7 12 11 10 7 12 12 13 9',
  TEN: '11 11 11 10 9 9 5 5 12 10 10 9 11 12 11 9', WAS: '12 10 12 12 9 9 7 6 9 11 8 9 11 12 11 11',
};
const K_POISE = { ARI: 10, ATL: 12, BAL: 10, BUF: 10, CAR: 10, CHI: 11, CIN: 11, CLE: 9, DAL: 12, DEN: 11, DET: 10, GB: 10, HOU: 12, IND: 10, JAX: 10, KC: 12,
  LV: 10, LAC: 11, LAR: 10, MIA: 9, MIN: 12, NE: 10, NO: 11, NYG: 9, NYJ: 10, PHI: 11, PIT: 13, SF: 11, SEA: 12, TB: 11, TEN: 10, WAS: 9 };
// a player's star score counts every attribute but is kept on the old four-attribute scale (out of 60): sum x SCORE_K
const SCORE_K = 4 / 5;
// job security (09 `// --- job security`): one meter (0-100) per starter of every team but your franchise, moved each week by his last game against what his
// stars promise. start = base + star x (stars - 3) + pay (his $M, capped); step = points a full-bad (or full-good) game moves it, x leash[group] when bad,
// x up when good; a bad game in a win counts x win[group] (a QB's slump only counts while losing); at = meter under which each stage is the target (noticed,
// split reps, short leash, benched); a stage moves one a week. Benched: the next man of his group takes the job if his rating is within gap of the starter's.
// ex = the line's measure, its expected value at 3 stars (+ per star) and the scale of a full game either way
const JOBSEC = { base: 62, star: 5, pay: 10, step: 24, up: 0.6, at: [60, 45, 30, 15], gap: 6,
  leash: { QB: 0.6, RB: 1.4, WR: 1.1, TE: 1.0, OL: 0.5, DL: 1.0, LB: 0.9, CB: 1.2, S: 1.1, K: 1.6 },
  win: { QB: 0, OL: 0.3, K: 1 }, winK: 0.5,
  ex: { QB: [6.2, 0.5, 2.5], RB: [4.2, 0.3, 1.8], WR: [45, 10, 35], TE: [30, 8, 25], K: [0.8, 0.04, 0.25], DL: [0.5, 0.2, 1], LB: [5, 1, 4], CB: [0.4, 0.1, 0.8], S: [0.4, 0.1, 0.8] },
  say: ['', 'COACH NOTICED YOUR SLUMP', 'SPLITTING REPS THIS WEEK', 'SHORT LEASH', 'BENCHED'] };
// an old save's player who has no 5th attribute yet: gets one near the average of his others (and his ceiling grows to match)
function fill5(p) {
  if (!p || !p.raw || !ATTRS[p.group]) return;
  let added = 0;
  for (const a of ATTRS[p.group]) if (p.raw[a] == null) {
    const o = ATTRS[p.group].filter(b => p.raw[b] != null), v = Math.max(1, Math.min(15, Math.round(o.reduce((t, b) => t + p.raw[b], 0) / Math.max(1, o.length)) - 1));
    p.raw[a] = v; if (p.at) p.at[a] = v; added += v;
  }
  if (added && p.potPts != null) p.potPts = Math.min(60, (p.potPts + added) * SCORE_K);   // (old ceilings were a four-attribute sum)
  if (added && p.stars != null) { p.stars = starsOfScore(scoreOf(p)); if (p.potPts != null) p.potential = starsOfScore(p.potPts); }
}
const TAG_GROUP = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', LT: 'OL', LG: 'OL', C: 'OL', RG: 'OL', RT: 'OL',
                    LE: 'DL', RE: 'DL', DT: 'DL', MLB: 'LB', WLB: 'LB', SLB: 'LB', CB: 'CB', SS: 'S', FS: 'S', K: 'K' };
// spread = attribute points per "step" of a rating's effect; bench = how far under the star average the unnamed guys are
// backup = how much worse again a bench player filling in for one of your stars who's out is
const RATING = { spread: 1.15, bench: 3.0, backup: 4.6 };   // (stricter: every rating counts for more, and the bench is further under the stars)
// how hard each rating pushes each rate: the multiplier is 1 + k * (rating - average) / spread
// (a 15-speed star runs ~15% faster than a bench player at the same spot)
const RATE_K = {
  speed: 0.07, accel: 0.09,                          // top speed / acceleration
  cut: 0.12, moves: 0.32, moveResist: 0.18, hurdle: 0.3,   // agility: cuts, juke / spin success (a higher rating = fewer misses); defender speed resisting them; hurdles clearing
  catch: 0.05, contested: 0.22, jumpBall: 0.24,      // hands: clean catches, catches in traffic, jump balls
  power: 0.28, powerResist: 0.2,                     // strength: broken tackles / trucks / stiff arms, and holding up to them
  tackle: 0.24, fumble: 0.35, bigHit: 0.2,           // tackling: misses, fumbles / strips, big hits
  ball: 0.26,                                        // defender hands: picks, tips, PBUs
  jam: 0.26, jamEvade: 0.3, block: 0.26,                         // jamming receivers; blocking (pancakes)
  accuracy: 0.45, armPower: 0.04, armRange: 0.55,   // QB: throw error, ball speed (lob + bullet), max throw distance (arm = mostly distance)
  shed: 0.16, quickWin: 0.38, sustain: 0.14,         // line play: pass rush vs pass pro
  runHole: 0.26,                                     // run game: holes opened (OL run block, RB awareness) vs closed (DL run stop)
  vision: 0.3,                                       // RB VISION (awr): the base rate for everything in RB_VISION
};
// what a running back's VISION buys (each is a share of the `vision` rate, so 1 = full, 0 = none)
const RB_VISION = {
  runOpen: 1.0,      // holes opened on runs: the biggest lever on the ground game
  gap: 0.8,          // how big/small a gap he'll find and how far downfield he reads it (findHole)
  pickup: 0.8,       // pass pro: how far out he spots a rusher, and how long a blitzer he picks up stays picked up
  catchK: 0.6,       // catching out of the backfield (catchMult) and how fast he reacts to a scramble
  loose: 0.8,        // quickness going for a loose ball / fumble
  fumble: 0.7,       // ball security: fewer fumbles when he carries it
  sim: 0.5,          // simmed drives: bigger gains on your runs
};
const rbVis = share => rm(rb, 'awr', RATE_K.vision * share);   // (the multiplier: 1 at an average back, higher with sharp vision)
// --- the 5th attribute's effects (each number is a RATE_K-style push per rating step: 1 + k * steps over the group's star average)
const A5 = {
  qb: { pocket: 0.18,   // AWARENESS: broken-tackle moves in the pocket (juke / spin / stiff arm escaping a rusher)
        hurry: 0.14,    // how much of a hurried throw's spray he shrugs off (vs the rusher's PASS RUSH)
        pick: 0.06, aiPick: 0.16, ai: 0.22,   // fewer picks (you / the computer's QB), the computer QB's misreads
        sim: 0.1,       // simmed drives: drive edge (in stars) per rating step
        hotPer: 2.5,    // hot routes a play: 1 + (awareness - 9) / hotPer, 1..3
        audPer: 2.5, audMax: 4,   // audibles a play: 2 + (awareness - 10) / audPer, 2..audMax
        audSmart: 0.12,  // per step: odds a re-called play is re-drawn toward a concept that beats the shell
        blitzFrom: 8, blitzSpan: 6,   // your QB sees blitzers (red arrows): share of them shown = (awareness - from) / span
        openFrom: 7, openSpan: 7, openYd: 6, openRun: 0.85, openStem: 8, openAhead: 1 },   // openAhead s = where he's heading must be open too   // OPEN calls: share of open men he spots, yards of room that's "open" (x openRun on the run); only after the route's stem (its first break; a one-leg route once openStem yd deep)
  wr: { zone: 0.16,     // AWARENESS vs zone: PBUs / picks by zone defenders x 1 / this
        space: 0.05,    // a finished route: how well / how often he finds open space (ROUTE_END)
        scramble: 0.2,  // QB out of the pocket: less spray on throws his way
        pick: 0.14,     // adjusts to a bad ball: fewer picks on throws to him
        jam: 0.1,       // off the jam sooner
        feet: 0.32, feetK: 0.6, feetRoom: 0.45,   // a catch just over the sideline (within feetRoom yd): odds he gets his feet in (x his rating)
        sticks: 0.15, sticksK: 0.5, sticksYd: 1,   // 3rd / 4th down: odds a stop route short of the sticks (within sticksYd) is run past them (the same shape, a longer stem; once a play)
        smart: 11 },    // this aware or better: his hot-route list starts with the routes that beat the look
  ol: { speed: 0.015, quick: 0.045 },   // SPEED: top speed (small: linemen were all one speed before), acceleration / change of direction
  rb: { stumble: 0.2, moveSpeed: 0.06, moveTime: 0.08 },   // BALANCE: stumbles (odds, how long, how slow), speed kept through jukes / spins, how quick they are
  dl: { shed: 0.16, quickWin: 0.28, hurry: 0.14, blitz: 0.1 },   // PASS RUSH: getting off the block, winning at the snap, hurrying the throw, the extra push on a blitz call
  cov: { cover: 0.14, sell: 0.25, jam: 0.06, low: 0.4 },       // COVERAGE: staying on him / reading it, biting on double moves, a slightly stickier jam; low = share of the penalty a below-average rating keeps (poor cover men aren't helpless)
};
const AI_STEM = { open: 3.6, minYd: 1, awr: 0.12 };   // awr = how much each awareness step tightens it (a sharp QB waits for the break; a poor one throws in the stem a bit more)   // the computer's QB and a receiver still in his stem (before the first break, past minYd): only a throw when he's open x this much more than usual
// difficulty: PLAYER / CPU AWARENESS scale how much the 5th attribute (AWARENESS / BALANCE / COVERAGE) pays off, never the rating: m > 1 = a good one helps more,
// a poor one hurts less, plus flat x (m - 1) steps (so an average man moves too). The PLAYER's men read youAwr, the CPU's cpuAwr.
const A5_DIFF = { attrs: { awr: 1, bal: 1, cov: 1 }, flat: 1 };
// difficulty hooks' sizes (sliders): rushMvSec = s a CPU rusher's shed comes sooner per +100% CPU PASS RUSH MOVES; retCov = cover speed x (PLAYER / CPU RETURNS)^-retCov
const DIFF_HOOK = { rushMvSec: 1.5, retCov: 0.35, cpuRushSec: 0.2, drop: 0.35, slop: 0.06 };   // drop = x how far a CATCHING slider is under 1: the share of sure catches let go too; slop = a clean CPU throw's miss (share of its length) per 1 of CPU QB ACCURACY error over PRO   // cpuRushSec = s sooner every CPU rusher's move wins on your dropback
function diffMineP(p) { try { return !!p && (p.team === 'off') !== (SIDE.ctl.off === 'cpu'); } catch (e) { return !!p && p.team === 'off'; } }   // (one of the PLAYER's men on the field right now)
const diffRetCov = c => { try { return Math.pow(diffX(diffMineP(c) ? 'youRet' : 'cpuRet'), -DIFF_HOOK.retCov); } catch (e) { return 1; } };   // (cover speed vs this returner)
function diffAwrZ(p, z) {
  let m = 1; try { m = diffX(((p && p.team === 'off') !== (SIDE.ctl.off === 'cpu')) ? 'youAwr' : 'cpuAwr'); } catch (e) {}
  return m === 1 ? z : (z >= 0 ? z * m : z / m) + (m - 1) * A5_DIFF.flat;
}
const balK = c => Math.max(0.6, Math.min(1.6, rm(c, 'bal', A5.rb.stumble)));   // (1 for anyone without BALANCE)
const balMove = (c, k) => Math.max(0.7, Math.min(1.4, rm(c, 'bal', A5.rb[k])));
const attr5 = (p, a, dflt) => p && p.at && p.at[a] != null ? p.at[a] : dflt;
const qbAwr = () => attr5(qb, 'awr', 9) * moraleMulP(qb);   // (his read: a shaken QB sees the field worse; a fired-up one better)
const qbAwrK = () => 10 + diffAwrZ(qb, (qbAwr() - 10) / RATING.spread) * RATING.spread;   // (the same read through PLAYER AWARENESS: audibles, hot routes, reveals)
const pcrCapL = (k, v) => typeof pcrCap === 'function' ? pcrCap(k, v) : v;   // (17-player-career.js loads last: a reset during load has no CAREER yet)
const audMax = () => { const b = Math.max(2, Math.min(A5.qb.audMax, 2 + Math.floor((qbAwrK() - 10) / A5.qb.audPer + 0.5))); const w = abilOn(qb, 'audibleWizard') ? ABIL_FX.audibleWizard.aud : 0; const qw = SIDE.ctl.off !== 'cpu' && stT('Quarterback Whisperer', 'off') >= 2 ? 1 : 0; try { return pcrCapL('aud', Math.max(1, Math.round(b * diffX('audibles'))) + w + qw); } catch (e) { return pcrCapL('aud', b + w + qw); } };   // (CAREER: no more than coach trust allows)   // (+1: Quarterback Whisperer II)   // (Audible Wizard: +2)   // (difficulty: x the awareness limit, yours)
// coverage x (1 - (cut - perD * D)) and pick-over-tip odds x (1 + base + perD * D), D = the difficulty index (0 easiest .. 1 hardest, diffD)
const COV_D = { cut: 0.08, perD: 0.06 }, PICK_D = { base: 0.03, perD: 0.07 };
// fewer picks: the target's awareness (adjusts to a bad ball), the QB's (the computer's QB a lot more)
const pickK = () => {
  let k = 1;
  if (tgt) k /= rm(tgt, 'awr', A5.wr.pick);
  if (qb) k /= rm(qb, 'awr', SIDE.ctl.off === 'cpu' ? A5.qb.aiPick : A5.qb.pick);
  return Math.max(0.5, Math.min(1.6, k)) * styleX('turn') * pcrPerkK(qb, 'qbRead') * (tut ? 1 : 1 + PICK_D.base + PICK_D.perD * diffD());   // (a CAREER QB's FILM JUNKIE)
};
// a zone defender vs an aware receiver (he sat down in the window): 1 = no edge; man coverage gets none
const zoneAwr = d => d && !d.man && tgt ? Math.max(0.7, Math.min(1.4, rm(tgt, 'awr', A5.wr.zone))) : 1;
// the QB is out of the pocket on the move: an aware receiver works back to him (less spray on the throw)
function scrambleAwr(ax, ay) {
  if (state !== 'pocket' || inPocket() > 0.3) return 1;
  const r = catchers().filter(c => c !== qb).sort((a, b) => Math.hypot(a.x - ax, a.y - ay) - Math.hypot(b.x - ax, b.y - ay))[0];
  return r ? Math.max(0.7, Math.min(1.3, 1 / rm(r, 'awr', A5.wr.scramble))) : 1;
}
// a catch just over the line: an aware receiver gets both feet down
function awrFeetIn(p) {
  if (!p || p.team !== 'off' || attr5(p, 'awr', null) == null) return false;
  const L = landingSpot(p), over = Math.max(0, Y_MIN + OOB_FOOT - Math.min(p.y, L.y), Math.max(p.y, L.y) - (Y_MAX - OOB_FOOT), Math.max(p.x, L.x) - (FIELD + ENDZONE - OOB_FOOT));
  if (over <= 0 || over > A5.wr.feetRoom * YD || (!abilOn(p, 'toeTapper') && Math.random() >= Math.min(0.7, A5.wr.feet * rm(p, 'awr', A5.wr.feetK) * pcrPerkK(p, 'wrFeet')) + (abilOn(p, 'sidelineSense') ? ABIL_FX.sidelineSense : 0))) return false;   // (Toe Tapper: always; Sideline Sense: +10%)
  // (no snapping him back inside the line any more: the catch counts where he is, then he's out of bounds at the spot)
  popup(p, 'FEET IN!', '#7dff8a');
  return true;
}
// 3rd / 4th down: an aware receiver runs his stop route past the sticks instead of just short of them
function awrSticks() {
  if (down < 3 || patMode !== null || tut) return;
  for (const r of recs) {
    if (!r.route || !r.route.stop || r.route.screen || !r.path.length) continue;
    const last = r.path[r.path.length - 1][0], short = lineToGain - last;
    if (short <= 0 || short > A5.wr.sticksYd * YL || Math.random() >= Math.min(0.9, A5.wr.sticks * rm(r, 'awr', A5.wr.sticksK))) continue;
    const dx = short + 0.6 * YL;
    r.path = r.path.map(([x, y]) => [Math.min(x + dx, ROUTE_X_MAX), y]);   // (one pass a play, one shift a receiver)
  }
}
// --- hot routes: before the snap, click a receiver to cycle his route. The QB's AWARENESS sets how many men a play (1-3);
// an aware receiver (A5.wr.smart) offers the routes that beat the defense's look first.
const HOT = { routes: ['slant', 'go', 'out', 'curl', 'post', 'hitch', 'drag', 'corner', 'comeback'],
  smart: { man: ['slant', 'comeback', 'whip', 'go'], zone: ['curl', 'dig', 'stick', 'hitch'], blitz: ['slant', 'hitch', 'stick'] } };
let hotUsed = new Set();
const hotMax = () => pcrCapL('hot', Math.max(1, Math.min(3, 1 + Math.floor((qbAwrK() - 9) / A5.qb.hotPer + 0.5))) + (abilOn(qb, 'audibleWizard') ? ABIL_FX.audibleWizard.hot : 0) + (abilOn(qb, 'twoMinute') ? 1 : 0) + (SIDE.ctl.off !== 'cpu' && stT('Quarterback Whisperer', 'off') >= 3 ? 1 : 0));   // (+1: Quarterback Whisperer III)
const HOT_LV = { 3: ['whip', 'pivot'], 4: ['hitchGo'] };   // hot routes your OC's level adds (OC_LV)
function hotList(r) {
  if (SIDE.ctl.off !== 'cpu' && !tut) { const L = ocLevel(offTeam()), ex = []; for (const lv in HOT_LV) if (+lv <= L) ex.push(...HOT_LV[lv]); if (ex.length) return hotList0(r).concat(ex); }
  return hotList0(r);
}
function hotList0(r) {
  if (attr5(r, 'awr', 0) < A5.wr.smart) return HOT.routes;
  const key = shellKey(coverage), sm = back7.some(d => d.blitz) ? HOT.smart.blitz : key === 'c0' || key === 'c1' ? HOT.smart.man : HOT.smart.zone;
  return [...sm, ...HOT.routes.filter(n => !sm.includes(n))];
}
const hotRouteMan = pt => [...recs, ...(rb.split ? [rb] : [])].find(q => inCircle(pt, q));   // the receiver whose ring a press is on (a back lined up as a receiver can be hot-routed too)
function hotRouteClick(pt) {
  if (pcrRbCheck(pt)) return true;   // (a Career QB: a click on the back = his route or BLOCK)
  const r = hotRouteMan(pt);
  if (r && pcrWrOn()) { if (pcrMineP(r)) pcrWrKey('KeyR'); return true; }   // (a CAREER receiver: only his own route, through R's trust gate; a click on anyone else does nothing)
  return !!r && hotRoute(r);
}
function hotRoute(r) {   // his next hot route (a click on him, or a CAREER receiver's own R)
  const s = sides.find(s => s.recs.includes(r));
  if (!s) return false;
  if (!hotUsed.has(r) && hotUsed.size >= hotMax()) { popup(r, `${hotMax()} HOT ROUTE${hotMax() > 1 ? 'S' : ''} MAX`, '#ff6b6b'); return true; }
  const list = hotList(r);
  r.hotI = ((r.hotI ?? -1) + 1) % list.length;
  const name = list[r.hotI];
  hotUsed.add(r); r.teBlock = false;
  setPath(r, { ...ROUTES[name], name: name[0].toUpperCase() + name.slice(1) }, s.dir);
  r.hot = name;
  popup(r, 'HOT: ' + name.toUpperCase(), '#ffd94a');
  if (tut) tutEvent('hot');
  return true;
}
// --- stadium pulse (never shown, except a light shake when you're the road team): a loud home crowd hurts the road offense a little
// (QB spray, drops) and lifts the home team (more on defense). Level 0..1 from the game situation, not the sound settings.
const PULSE = { base: 0.3, tense: 0.45, red: 0.25, third: 0.12, err: 0.07, drop: 0.05, homeDef: 0.04, homeOff: 0.015, calm: 0.1, shake: 2.6, shakeFrom: 0.55, beat: 290,
                crowd: { lo: 0.6, hi: 1.5, tw: 0.5 },   // the shake and the road offense's throw / catch nudge x lo (a quiet home crowd) .. hi (a loud one): CROWD_ST energy, blended tw with the play's tension (pulseCrowdK)
                wrong: { from: 0.7, p: 0.08, cap: 0.06, awr: 0.15, lateS: 300, close: 8 } };   // a road receiver runs the wrong route (pulseBust): only on big downs (3rd / 4th, red zone, late and close: lateS clock s, close points) past pulse level from; p = odds at level 1, x his awareness^-awr steps, capped at cap a snap   // (beat: ms a beat of the crowd's stomp-stomp-clap, crowdChant)
function pulseLvl() {
  if (!MATCH.home || tut || state === 'sim' || game.over || indoorOn()) return 0;   // (no pulse in the gym)
  const imp = Math.max(0, Math.min(1, (gameImpact() - CROWD_IMPACT.min) / (CROWD_IMPACT.max - CROWD_IMPACT.min)));
  const red = !homeOff() ? Math.max(0, Math.min(1, (los - (FIELD - 20 * YL)) / (20 * YL))) : 0;   // (the road team knocking on the door: the place is rocking)
  return Math.max(0, Math.min(1, PULSE.base + PULSE.tense * imp + PULSE.red * red + (down >= 3 ? PULSE.third : 0))) * (typeof wxPulseK === 'function' ? wxPulseK() : 1);   // (thunderstorm: a soaked crowd; after a lightning delay: calm)
}
const roadOff = () => !homeOff();
// the new home edge (crowd-driven nudge, wrong routes): never in a two-player SCRIMMAGE, online, the tutorial, the cold open or camps
const pulseXOn = () => oxLive() && !pvpOn() && !(typeof ONL !== 'undefined' && ONL.on);
const pulseCrowdK = () => { if (!pulseXOn() || !crowdAiLive()) return 1; const C = PULSE.crowd, S = CROWD_ST; return C.lo + (C.hi - C.lo) * Math.max(0, Math.min(1, S.energy * (1 - C.tw) + S.playTension * C.tw)); };   // (what the home crowd is doing now: the crowd's own state, never the game's random numbers)
const pulseLive = () => { const l = pulseLvl(); return l ? Math.min(1, l * pulseCrowdK()) : 0; };
const pulseErr = P => { const l = pulseLive(); return !l ? 1 : roadOff() ? 1 + PULSE.err * l / Math.max(0.7, rm(P, 'awr', PULSE.calm)) : 1 - PULSE.homeOff * l; };
const pulseCatch = () => { const l = pulseLive(); return !l ? 1 : roadOff() ? 1 - PULSE.drop * l : 1 + PULSE.homeOff * l; };
const pulseDef = () => { const l = pulseLvl(); return l && roadOff() ? 1 + PULSE.homeDef * l : 1; };
function stadiumShake() {
  let s = 0;
  if (!pvpOn() && SIDE.ctl.off !== 'cpu' && roadOff() && !indoorOn() && !(rec && rec.replaying) && (state === 'pre' || state === 'drop' || state === 'pocket')) {
    const l = pulseLive(); if (l > PULSE.shakeFrom) s = PULSE.shake * (l - PULSE.shakeFrom) / (1 - PULSE.shakeFrom);
  }
  if (state === 'kick' && kick && kick.nv && (kick.phase === 'power' || kick.phase === 'aim' || kick.phase === 'set' || kick.phase === 'snap')) s = Math.max(s, ICE.shake * kick.nv / kickPoise(rb));
  return s;
}
// --- icing / big kicks: your late field goal or PAT that ties or wins it (any kick in overtime) is a big kick: the screen shakes and,
// after the first click, the meters fade in and out. The computer (or the other player in two-player) can call a timeout to ice you:
// on a big kick the CPU does it on your first click (ICE.cpuOdds). Kicker POISE: less shake, less fade, a slightly bigger green zone.
const ICE = { late: 120, cpuOdds: 0.7, iced: 1.6, shake: 3.5, fade: 0.65, rate: 4.2, poise: 0.14, consist: 0.35, cpuMiss: 0.07 };
// tension sounds (tensionTick, 08): a big kick (bigKick) gets the riser as it lines up, then the recorded heartbeat while its meter is live
// (bpm; iced = after an icing timeout; vol = its level); a 4th down in a one-score game (margin) inside lateS(ICE.late) of Q4 or in OT gets the riser
// before the snap (riserVol; fadeMs = how fast it dies at the snap / kick). Your kicks only, never sims, the tutorial or the cold open
const KICK_TENSE = { bpm: 70, iced: 96, vol: 0.8, riserVol: 0.7, fadeMs: 500, margin: 8 };
const kickPoise = K => Math.max(0.6, Math.min(1.5, rm(kickP(K), 'poi', ICE.poise)));
function bigKick() {
  if (tut || game.over) return false;
  if (game.quarter >= 5) return true;
  if (game.quarter < 4 || game.secs > lateS(ICE.late)) return false;
  const m = game.blue - game.red;   // (the kicking team is the offense, BLUE)
  return patMode === 'kick' ? m >= -1 && m <= 0 : m >= -3 && m <= 0;
}
const iceOpen = () => pvpOn() && state === 'kick' && kick && !kick.punt && !kick.kickoff && !kick.userKo && !kick.iced && kick.phase === 'power' && game.tos[SIDE.def] > 0 && patMode !== 'kick' && bigKick();   // (never on a PAT)
function iceKick(cpu) {
  kick.iced = true; kick.nv = kAb(rb, 'buzzerBeater') ? 0 : ICE.iced * diffX('kIce') * wxXK('ice'); if (kAb(rb, 'buzzerBeater')) kick.window = Math.min(1, (kick.window || 0) * ABIL_FX.goldStar);   // (Buzzer Beater: icing only fires him up) kick.phase = 'power'; kick.t = 0; kick.meter = 0;
  if (game.tos[SIDE.def] > 0) game.tos[SIDE.def]--;
  showBanner(`TIMEOUT  -  ${teamName('RED')}`.toUpperCase(), '#ffffff', '#1b2a3a', 'ICING THE KICKER');
  sndLater(whistle, 0);
  msg = `${cpu ? 'They' : 'The defense'} called timeout to ice the kicker  -  click to lock the power`;
}
// the meters' opacity on a big kick, after the first click (poise keeps more of them on screen)
const kickFade = () => !kick || !kick.nv || kick.phase === 'power' || kAb(rb, 'iceProof') || kAb(rb, 'automatic') ? 1 : Math.max(0.08, 1 - Math.min(0.92, ICE.fade * kick.nv / kickPoise(rb) * 0.5) * (1 + Math.sin(clock * ICE.rate * Math.PI * 2 + 1.3 * Math.sin(clock * 2.1))));
// --- QB awareness you can see: red arrows on the blitzers he reads before the snap, OPEN calls (and a raised arm) on open men after it
function awrReset() {
  for (const d of back7) d.awrSeen = Math.random() < Math.max(0, Math.min(1, (qbAwrK() - A5.qb.blitzFrom) / A5.qb.blitzSpan)) * (SIDE.ctl.off === 'cpu' ? 1 : diffX('info'));   // (difficulty: a share of the reads his awareness gives)
  if (qb && (abilOn(qb, 'cheatSheet') || xfOn(qb, 'popQuiz'))) { const all = xfOn(qb, 'popQuiz'); for (const d of back7) if (d.blitz && !d.awrSeen && !abilOn(d, 'snowDay')) { d.awrSeen = true; if (!all) break; } }   // (Cheat Sheet: one more arrow; Pop Quiz: every one)
  for (const r of recs) { r.openRoll = Math.random(); r.openUntil = 0; r.openCalled = false; r.openOn = false; r.hotI = null; r.hot = null; }
  hotUsed = new Set();
  bptReset();   // (blitz points, BLITZ_PT)
}
// --- blitz points (v0.82 offense job, phase 3)
function bptReset() {
  if (!recs || !rb) return;
  for (const p of recs) p.bpI = -1;
  rb.bpI = -1;
  if (!oxLive() || !back7) return;
  const B = BLITZ_PT, dc = (STAFF[dcTeam()] || STAFF.KC).dc, shave = B.dcShave * Math.max(0, (dc.stars || 3) - 3);
  for (let n = -1; n < recs.length; n++) {
    const p = n < 0 ? rb : recs[n], side = Math.sign(p.y - MID) || 1, awr = Math.max(0, Math.min(1, 0.5 + 0.25 * diffAwrZ(p, rz(p, 'awr'))));
    let pick = -1, ok = false;
    for (let i = 0; i < back7.length; i++) {
      const d = back7[i];
      if (!d || (p !== rb && Math.sign(d.y - MID) !== side) || Math.abs(d.y - p.y) > B.yd * YD || d.x - los > B.depth * YL) continue;
      if (abilOn(d, 'snowDay') || (abilOn(d, 'fireAlarm') && d.blitz)) continue;   // (STAR FACTORS: never pointed out / hidden until the snap)
      const right = Math.max(0.05, Math.min(0.97, B.base + B.per * awr - shave));
      if (d.blitz && abilOn(p, 'hotRead')) { pick = i; ok = true; break; }   // (Hot Read: always)
      if (d.blitz && !d.dsgHide) { if (Math.random() < right) { pick = i; ok = true; break; } }
      else if (d.blitz && d.dsgHide) { if (awr >= B.hideAwr && Math.random() < right * B.hideK) { pick = i; ok = true; break; } }
      else if (d.dsgFake || abilOn(d, 'mugShot')) {
        if (abilOn(p, 'tattletale')) continue;
        const fool = abilOn(d, 'mugShot') ? 1 : (1 - right) * B.fakeK * (abilOn(d, 'pokerFace') ? 1.5 : 1);
        if (Math.random() < fool) { pick = i; ok = false; break; }
      }
    }
    if (pick < 0) continue;
    p.bpI = pick; p.bpOk = ok; p.bpD = B.late + (B.early - B.late) * awr;
    if (abilOn(qb, 'popQuiz') && !ok) p.bpI = -1;   // (Pop Quiz: bluffs exposed)
  }
}
const BPT_DRAW = { pid: -1, t0: 0 };   // (draw only: when this play's points started showing)
function awrTick() {
  if (SIDE.ctl.off === 'cpu' || tut || !(state === 'drop' || state === 'pocket')) return;
  const share = Math.max(0, Math.min(1, (qbAwrK() - A5.qb.openFrom) / A5.qb.openSpan)) * diffX('info'), run = inPocket() < 0.3;
  const room = A5.qb.openYd * YD * (run ? A5.qb.openRun : 1);
  for (const r of catchers()) {
    if (r.openCalled && r.openOn) {   // (called open: the wave stays up while he keeps his room, drops once a man closes on him)
      const nr = Math.min(...[...dl, ...back7].map(d => Math.hypot(d.x - r.x, d.y - r.y)));
      if (nr < room * OPEN_WAVE.keep) r.openOn = false;
      continue;
    }
    if (r === qb || r.openCalled || r.teBlock || r.passBlock || !(r.openRoll < share * (run ? 1.25 : 1))) continue;
    if (r.x < los || clock < 0.6) continue;
    const stemDone = !r.path || r.path.length < 2 ? r.x - los >= A5.qb.openStem * YL : r.leg >= 1;   // (no OPEN call while he's still running his stem)
    if (!stemDone) continue;
    const near = Math.min(...[...dl, ...back7].map(d => Math.hypot((d.x - r.x), d.y - r.y)));
    // (and running into space: where he'll be in A5.qb.openAhead s has room too, not a defender sitting in his path)
    const ax = r.x + (r.vx || 0) * A5.qb.openAhead, ay = r.y + (r.vy || 0) * A5.qb.openAhead;
    const nearAhead = Math.min(...[...dl, ...back7].map(d => Math.hypot(d.x + (d.vx || 0) * A5.qb.openAhead * 0.5 - ax, d.y + (d.vy || 0) * A5.qb.openAhead * 0.5 - ay)));
    if (near >= room && nearAhead >= room * 0.9) { r.openCalled = true; r.openOn = true; r.openT0 = clock; r.openUntil = clock + 1.1; }   // (openT0 on the game clock: online the guest draws it against the host's clock, not its own performance.now) (no OPEN callout: a green waving hand over his head, drawOpenWave)
  }
}
// the open receiver's signal: a green hand waving over his helmet (drawn on top of the players, from drawPopups)
const OPEN_WAVE = { keep: 0.7, up: 78, size: 0.62, rate: 9, swing: 0.45, pop: 0.18 };   // keep = room share he must keep to stay "open"; up = height over his feet (S); size = YD; rate / swing = wave speed (rad/s) / angle; pop = grow-in s
function drawOpenWave() {
  const cf = pcrCfWave();   // (a Career receiver's CALL FOR IT: his green hand, from the call to the throw)
  if (cf) openHand(cf, pcrWG().cfT0);
  if (SIDE.ctl.off === 'cpu' || tut || (rec && rec.replaying) || !(state === 'drop' || state === 'pocket')) return;
  const L = catchers();
  for (let i = 0; i < L.length; i++) { const r = L[i]; if (r.openOn && r !== qb && r !== cf) openHand(r, r.openT0); }
}
function openHand(r, t0) {   // one green hand over a receiver's helmet, grown in from t0 (game clock)
  const now = performance.now(), W0 = OPEN_WAVE;
  {
    const g = Math.min(1, (clock - (t0 ?? clock)) / W0.pop), R = W0.size * YD * (0.4 + 0.6 * g), sw = Math.sin(now / 1000 * W0.rate) * W0.swing;
    ctx.save();
    ctx.translate(r.x, r.y - W0.up * S); ctx.scale(MIRROR, 1);
    ctx.translate(0, R * 0.45); ctx.rotate(sw);   // (just a green hand, rocking from the wrist)
    ctx.fillStyle = '#2fd15a'; ctx.strokeStyle = '#0b3d18'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    const u = R / 7;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-3.2 * u, -7 * u, 6.4 * u, 6 * u, 1.6 * u) : ctx.rect(-3.2 * u, -7 * u, 6.4 * u, 6 * u); ctx.fill(); ctx.stroke();   // palm
    for (let i = 0; i < 4; i++) { const fx = -2.4 * u + i * 1.6 * u, fl = (i === 1 || i === 2 ? 5 : 4.2) * u; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(fx - 0.7 * u, -7 * u - fl, 1.4 * u, fl + 1 * u, 0.7 * u) : ctx.rect(fx - 0.7 * u, -7 * u - fl, 1.4 * u, fl + u); ctx.fill(); ctx.stroke(); }   // fingers
    ctx.save(); ctx.translate(3 * u, -3.5 * u); ctx.rotate(0.7); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-0.7 * u, -3.6 * u, 1.5 * u, 4 * u, 0.7 * u) : ctx.rect(-0.7 * u, -3.6 * u, 1.5 * u, 4 * u); ctx.fill(); ctx.stroke(); ctx.restore();   // thumb
    ctx.restore();
  }
}
const BLITZ_LINE = { share: 0.35, max: 3.5, w: 3.5, dash: 8, head: 9 };   // the offense's pre-snap blitz read: share of the way to the QB, capped at max yd; width, dash px, arrowhead half-width
const blitzArrow = d => state === 'pre' && !!(d.dsgFake ? d.awrSeen : d.blitz && d.awrSeen && d.walked && !d.dsgHide);   // a back-seven man whose red blitz arrow is showing now (drawAwareness, the field tutorial's blitz tip)
function blitzArrowMan() { for (let i = 0; i < back7.length; i++) if (blitzArrow(back7[i])) return back7[i]; return null; }
function drawAwareness() {
  if (SIDE.ctl.off === 'cpu' || tut || (rec && rec.replaying)) return;
  // (the white blitz-point arrows are no longer drawn: the pointer arm + the protection still react)
  for (const d of back7) {
    if (!blitzArrow(d)) continue;   // (read only once he walks up: the disguise hides it until then; DEF_CALLS: a fake shows an arrow to a QB who misses it, a no-tell blitz none)
    const a = Math.atan2(qb.y - d.y, qb.x - d.x), L = Math.min(dist(d, qb) * BLITZ_LINE.share, BLITZ_LINE.max * YD), ex = d.x + Math.cos(a) * L, ey = d.y + Math.sin(a) * L + FOOT, ux = Math.cos(a), uy = Math.sin(a), A = BLITZ_LINE.head;
    ctx.strokeStyle = ctx.fillStyle = '#ff3b30'; ctx.lineWidth = BLITZ_LINE.w;   // (the defense view's look: a red pencil dash ending in a small arrow, shorter)
    ctx.beginPath(); penDashLine(d.x, d.y + FOOT, ex, ey, (d.num | 0) * 13 + 1, BLITZ_LINE.dash, BLITZ_LINE.dash, 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + ux * 1.5 * A, ey + uy * 1.5 * A); ctx.lineTo(ex - uy * A, ey + ux * A); ctx.lineTo(ex + uy * A, ey - ux * A); ctx.closePath(); ctx.fill();
  }
}
// pre-snap legs dot (green / yellow / red) under your QB, back and receivers; pulses for a moment after a timeout
function drawLegsPips() {
  if (state !== 'pre' || !qb || SIDE.ctl.off === 'cpu' || tut || (rec && rec.replaying) || coldHud() || lightGfx()) return;
  const now = performance.now(), fl = Math.max(0, 1 - (now - pipFlash) / (LEGS_PIP.flash * 1000)), k = 1 + LEGS_PIP.grow * fl * (0.5 + 0.5 * Math.sin(now / 70));
  ctx.save(); ctx.lineWidth = 2.5; ctx.strokeStyle = LEGS_PIP.ink;
  for (const p of [qb, ...rbL(), ...recs]) {
    if (!p || p.wear == null) continue;
    const r = LEGS_PIP.r * k, x = p.x + MIRROR * LEGS_PIP.dx * YD, y = p.y + FOOT + LEGS_PIP.dy;
    ctx.fillStyle = LEGS_PIP.col[wearZone(p)];
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 0.6, y - 0.4, r * 1.06, r * 0.86, 0.2, 0.3, Math.PI * 2.08); ctx.stroke();   // (pencil ring, a little off)
  }
  ctx.restore();
}
// route running (a receiver's AGILITY): cut = speed kept through a cut, sell = odds a DB bites on a double move,
// sellTime = how long he keeps drifting the wrong way (all per rating step, like RATE_K)
const ROUTE_RUN = { cut: 0.2, sell: 0.3, sellTime: 0.25 };
// route technique by attribute (routeTechSet at the snap + two hooks in runRoute).
// AGILITY: chopLo / chopHi = x the chop-step distance into a sharp break (low agility = more, longer throttle), cutKeep = share of the break's speed
// loss a top-agility man keeps off (rtK), roundYd = how far a low-agility man drifts upfield through a cut. AWARENESS: depthErr = yd his depth can be off,
// levYd = his stem leans off his man's leverage, manAwr = chance (x awareness) a stop route keeps running vs man (manRun yd on), winYd = a sit slides
// toward the window between the two nearest underneath men, postSkinny / postMid = yd a post bends skinny vs one deep safety / to the middle vs two.
// SPEED: sideYd = a go holds this far off the sideline. Per route: comeback = [stem, back to] yd, stemIn = yd a corner stems inside first.
const ROUTE_TECH = { chopLo: 1.6, chopHi: 0.85, cutKeep: 0.45, roundYd: 1.2, depthErr: 1.2, levYd: 0.8, manAwr: 0.55, manRun: 4, stopStays: true, winYd: 2.5,
                     postSkinny: 2, postMid: 3, sideYd: 5, comeback: [15, 13], stemIn: 0.9, deepYd: 9, underYd: [3, 12],
                     // by break kind, keep = share of today's cut speed loss (and re-accel time), chop = x the chop-step distance (0 = no chop)
                     brk: { roll: { keep: 0.35, chop: 0 }, speed: { keep: 0.3, chop: 0 }, square: { keep: 1, chop: 1, plant: 1 }, stop: { keep: 1, chop: 1, plant: 1 }, pivot: { keep: 0.75, chop: 0.5, plant: 2 } },   // plant = he redirects on the spot (no swing past it); 2 = a whip-back reversal too, at any speed
                     jabYd: 1.8,   // an inside leg shorter than this (yd) is run straight off a plant, not swung through his turning circle
                     wbAcc: 9,   // yd/s/s: a settled stop route's work-back builds up from a standstill
                     stopDec: 12, stopV: 1.2 };   // a come-back stop route slows at stopDec yd/s/s into the top, to stopV yd/s at the turn   // yd/s/s: a settled stop route's work-back builds up from a standstill
// how each route breaks (brk) and stems (stem): speed / square / stop / roll / pivot, in / out / split
const ROUTE_BRK = { speed: ['go', 'seam', 'seamBend', 'skinnyPost', 'wheel', 'drag', 'shallow', 'shallowHi'], square: ['dig', 'out', 'deepOut', 'dig15', 'inShort', 'postDig', 'deepCross', 'overDeep', 'slant', 'slant2'],
  stop: ['hitch', 'curl', 'comeback', 'stick', 'hook', 'sit', 'option', 'snag'], roll: ['speedOut', 'speedOutDeep', 'flat', 'post', 'postShort', 'corner', 'cornerDeep'], pivot: ['whip', 'pivot'] };
const ROUTE_STEM = { in: ['corner', 'cornerDeep', 'out', 'deepOut', 'speedOut'], out: ['slant', 'dig', 'post', 'postShort', 'dig15', 'inShort'], split: ['hitch', 'curl', 'stick', 'option', 'go', 'seam'] };
for (const b in ROUTE_BRK) for (const k of ROUTE_BRK[b]) if (ROUTES[k]) ROUTES[k].brk = b;
for (const b in ROUTE_STEM) for (const k of ROUTE_STEM[b]) if (ROUTES[k]) ROUTES[k].stem = b;
// every other route object (SOLO, double moves, mesh, made-up ones) gets brk / stem from its name's base route, else from its shape
const ROUTE_TAG_BY = { fade: 'go', comebackgo: 'comeback', backshoulder: 'comeback', meshlow: 'shallow', meshhigh: 'shallowHi', space5: 'hitch', space5b: 'hitch', space5c: 'flat' };
function routeTag(rt, key) {
  if (!rt || !rt.pts || rt.brk) return rt;
  const nm = (rt.name || key || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  let base = ROUTE_TAG_BY[nm] ? ROUTES[ROUTE_TAG_BY[nm]] : null;
  if (!base) for (const k in ROUTES) if (k.toLowerCase() === nm && ROUTES[k].brk) { base = ROUTES[k]; break; }
  if (base && base !== rt && base.brk) { if (!rt.brk) rt.brk = base.brk; if (rt.stem === undefined) rt.stem = base.stem || null; return rt; }
  const P = rt.pts, n = P.length;
  if (!rt.brk) {
    if (rt.stop || (rt.dbl && rt.dbl.kind === 'stop')) rt.brk = 'stop';
    else if (n < 2) rt.brk = 'speed';
    else {   // the sharpest turn of the drawn path: under 25 deg = speed, under 60 = roll, else square
      let best = 0, ax = P[0][0], ay = P[0][1];
      for (let i = 1; i < n; i++) {
        const bx = P[i][0] - P[i - 1][0], by = P[i][1] - P[i - 1][1], l1 = Math.hypot(ax, ay), l2 = Math.hypot(bx, by);
        if (l1 > 0 && l2 > 0) best = Math.max(best, Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (l1 * l2)))));
        ax = bx; ay = by;
      }
      rt.brk = best < 0.44 ? 'speed' : best < 1.05 ? 'roll' : 'square';
    }
  }
  if (rt.stem === undefined) {   // breaks out (y < 0) = in stem, breaks in = out stem, stops = split
    const ly = n > 1 ? P[n - 1][1] - P[0][1] : 0;
    rt.stem = rt.brk === 'stop' ? 'split' : rt.brk === 'speed' || Math.abs(ly) < 1 ? null : ly < 0 ? 'in' : 'out';
  }
  return rt;
}
for (const k in ROUTES) routeTag(ROUTES[k], k);
for (const s of SOLO) routeTag(s);
// height / weight (on top of the attributes, smaller than them). Steps: wtStep lb / htStep in over the group's star average.
// weightK = per-step push on a named RATE_K rate: heavier blocks / pancakes / stiff-arms / trucks harder, lighter cuts and jukes better.
// catch = catch radius per height step (receivers); bat = DL bat-down odds per step of the QB's height over average (taller = fewer
// batted balls) and per step of the lineman's height (taller = more)
const BODY = { wtStep: 15, htStep: 2,
  weightK: { power: 0.06, powerResist: 0.05, block: 0.06, shed: 0.04, sustain: 0.04, jam: 0.04, cut: -0.04, moves: -0.06, moveResist: -0.04 },
  catch: 0.06, bat: 0.18 };   // catch = radius per height step (everyone: receivers, backs, DBs)
// a player's catching / reaching radius from his height (1 for anyone without one)
// how thick a "big" sprite is drawn, 0..1 (1 = full lineman build). Linemen are always full; a tight end's build comes from
// his own weight (BULK_LB or lighter = built like a receiver, BULK_LB + BULK_SPAN or heavier = a lineman's frame)
const BULK_LB = 230, BULK_SPAN = 60;   // (the league's tight ends run 231-295 lb)
const bulkOf = p => p.pos === 'TE' ? Math.max(0, Math.min(1, ((p.wt || BULK_LB + BULK_SPAN * 0.4) - BULK_LB) / BULK_SPAN)) : 1;
const reachK = p => Math.max(0.85, Math.min(1.2, 1 + BODY.catch * hz(p)));
// kick returner's top speed (x the back's) by his position: ratings are within a position, so a tagged lineman is still a lineman
const KR_PACE = { RB: 1, WR: 1.02, CB: 1.01, S: 0.98, LB: 0.92, TE: 0.9, QB: 0.88, DL: 0.82, OL: 0.7 };
const JOB_MAX_STARS = 10;  // franchise without a favorite team: teams with this many off + def stars (or more) never hire you
// head coach movement all year (09 `// --- job market`): CPU firings / hires, midseason offers to you, offers pulled for a real reason. force = test hook: null | 'fire:TEAM' | 'offer:TEAM' | 'pull:TEAM:cause' (read at the next week, or jobsForce(s) at once)
const JOBS = { force: null,
  fireMin: 4, fireGap: 0.18, fire: 0.22, fireStreak: 4, streakK: 0.12, maxOpen: 5, expLo: 0.2, expHi: 0.8,   // a CPU coach can go after fireMin games: expected win % = expLo..expHi by roster stars; chance = fire x (gap - fireGap) / 0.3 (+ streakK on a losing streak of fireStreak); at most maxOpen openings at once
  hireWait: 2, hire: 0.14,   // weeks before a team with an opening may really hire, then the weekly chance
  offer: 0.6, outK: 1.8, lastYrK: 1.5, hotStreak: 3, hotK: 1.4, hopYears: 4, hopK: 0.6, dueWk: 3,   // weekly offer chance = offerWant x offer x knobs (name out, last deal year, win streak; x hopK per move in hopYears); due = weeks the offer stands
  interimG: 3, interimPct: 0.67, coolStreak: 3, blowout: 21, coolOdds: 0.35, coolThem: 2, leak: 0.18, leakPull: 0.5, hopMax: 3, hopOdds: 0.25,   // pull rules: the interim's record since the firing / your losing streak or a blowout (x coolThem against them) / name-out leak per week, then each offer's pull odds / too many moves
  cold: { open: 0.6, win: 1.2, perYr: 0.06, yrs: 3, lo: 0.5, hi: 2 },   // DEMAND A MOVE price = offerPrice x security: open job = open; else 1 + win x (their win % - 0.5) + perYr x (coach years - yrs), clamped lo..hi
  cr: [1, 25], histMax: 12 };
const JOB_PREF = { rebuild: [0, 0.34], contender: [0.5, 1], weak: [0, 0.5] };   // a new career's hiring preference / origin catch: the band of the league (0 = worst roster, 1 = best) the first team comes from (the top 4 never hire a rookie)
const ROSTERS = {
  ARI: 'QB 7 Jacoby Brissett 7 10 12 13;RB 4 Jeremiyah Love 9 12 5 10;WR 14 Michael Wilson 8 13 13 12;WR 17 Kendrick Bourne 5 13 12 11;TE 85 Trey McBride 10 13 14 11;TE 84 Elijah Higgins 7 13 11 9;LT 70 Paris Johnson Jr 13 13 13 12;C 72 Hjalte Froholdt 12 14 12 12;RE 10 Josh Sweat 11 12 12 12;DT 97 Walter Nolen III 11 11 11 12;MLB 1 Mack Wilson Sr 9 12 9 12;MLB 50 Jack Gibbens 8 12 8 12;CB 21 Garrett Williams 9 9 10 13;CB 2 Will Johnson 9 8 11 13;SS 3 Budda Baker 10 12 10 13;FS 28 Andrew Wingard 7 10 10 13',
  ATL: 'QB 9 Michael Penix Jr 2 11 11 14;RB 7 Bijan Robinson 11 15 7 14;WR 5 Drake London 9 13 14 13;WR 4 Jahan Dotson 4 14 12 11;TE 8 Kyle Pitts Sr 8 13 12 10;TE 81 Austin Hooper 9 12 11 8;RG 63 Chris Lindstrom 12 14 14 15;LT 70 Jake Matthews 13 14 13 11;DT 95 Gervon Dexter Sr 12 12 12 10;LE 11 Jalon Walker 10 12 11 13;MLB 0 Divine Deablo 10 13 10 12;MLB 45 Christian Harris 9 12 8 13;CB 24 A.J. Terrell Jr 11 8 11 14;CB 12 Avieon Terrell 8 9 10 13;FS 3 Jessie Bates III 7 13 13 13;SS 31 Xavier Watts 8 11 11 12',
  BAL: 'QB 8 Lamar Jackson 8 15 14 14;RB 22 Derrick Henry 12 10 5 15;WR 4 Zay Flowers 5 14 12 14;WR 7 Rashod Bateman 6 13 12 12;TE 89 Mark Andrews 9 13 13 10;TE 80 Durham Smythe 8 11 10 8;LT 79 Ronnie Stanley 13 13 13 13;LG 74 John Simpson 10 13 12 12;DT 92 Nnamdi Madubuike 12 13 13 11;RE 91 Trey Hendrickson 12 13 13 12;MLB 0 Roquan Smith 10 14 10 13;WLB 32 Trenton Simpson 11 12 6 13;CB 44 Marlon Humphrey 12 10 11 13;CB 3 Chidobe Awuzie 10 10 11 13;SS 14 Kyle Hamilton 11 13 11 13;FS 24 Malaki Starks 8 11 10 13',
  BUF: 'QB 17 Josh Allen 12 12 15 15;RB 4 James Cook III 8 12 5 13;WR 2 DJ Moore 9 14 13 12;WR 10 Khalil Shakir 5 13 12 12;TE 86 Dalton Kincaid 8 13 12 10;TE 88 Dawson Knox 8 13 12 9;LT 73 Dion Dawkins 13 14 14 12;RT 79 Spencer Brown 11 13 13 13;LE 15 Greg Rousseau 13 13 13 12;DT 91 Ed Oliver 12 12 12 12;MLB 8 Terrel Bernard 7 13 10 13;WLB 42 Dorian Williams 9 12 8 13;CB 47 Christian Benford 10 9 11 13;CB 1 Maxwell Hairston 8 7 10 14;FS 24 Cole Bishop 8 10 10 13;SS 22 C.J. Gardner-Johnson 10 9 11 13',
  CAR: 'QB 9 Bryce Young 4 13 13 13;RB 30 Chuba Hubbard 9 11 6 13;WR 4 Tetairoa McMillan 7 13 13 13;WR 18 Jalen Coker 6 14 12 11;TE 88 Darren Waller 9 13 12 10;TE 82 Tommy Tremble 7 13 11 9;LG 68 Damien Lewis 13 13 13 13;RT 72 Taylor Moton 12 15 13 13;DT 95 Derrick Brown 14 13 14 10;LE 5 Jaelan Phillips 11 12 11 13;WLB 55 Devin Lloyd 9 13 10 12;MLB 58 Bobby Okereke 9 13 10 12;CB 8 Jaycee Horn 10 9 11 13;CB 2 Mike Jackson 8 9 10 13;FS 7 Tre\'von Moehrig 9 12 10 13;SS 21 Nick Scott 8 11 9 13',
  CHI: 'QB 18 Caleb Williams 7 13 14 15;RB 4 D\'Andre Swift 9 12 7 13;WR 15 Rome Odunze 6 14 13 13;WR 10 Luther Burden III 7 14 11 12;TE 84 Colston Loveland 8 13 12 9;TE 85 Cole Kmet 8 12 12 9;LG 62 Joe Thuney 14 15 14 12;RT 58 Darnell Wright 13 14 14 14;DT 50 Grady Jarrett 12 12 12 9;LE 98 Montez Sweat 11 12 12 13;MLB 12 Devin Bush 9 13 9 13;WLB 53 T.J. Edwards 8 13 9 12;CB 1 Jaylon Johnson 11 8 12 13;CB 6 Kyler Gordon 9 9 10 14;FS 32 Xavier Woods 9 12 10 13;FS 2 Coby Bryant 9 9 11 13',
  CIN: 'QB 9 Joe Burrow 6 11 14 13;RB 30 Chase Brown 9 11 4 12;WR 1 Ja\'Marr Chase 9 15 15 15;WR 5 Tee Higgins 8 13 14 12;TE 88 Mike Gesicki 9 12 12 9;TE 89 Drew Sample 6 11 11 8;RT 71 Amarius Mims 11 13 12 10;RG 66 Dalton Risner 11 13 12 11;DT 97 Dexter Lawrence II 14 13 14 10;DT 93 Jonathan Allen 13 13 12 9;WLB 44 Demetrius Knight Jr 9 12 8 12;MLB 49 Barrett Carter 8 12 7 12;CB 0 DJ Turner II 6 6 10 15;CB 23 Dax Hill 8 10 10 14;FS 6 Bryan Cook 7 12 10 13;SS 27 Jordan Battle 8 11 10 12',
  CLE: 'QB 4 Deshaun Watson 8 12 11 13;RB 10 Quinshon Judkins 10 10 4 12;WR 3 Jerry Jeudy 7 14 12 12;WR 12 Denzel Boston 7 13 12 11;TE 44 Harold Fannin Jr 10 12 12 9;TE 18 Joe Royer 8 12 11 9;C 74 Elgton Jenkins 12 13 13 10;RT 71 Tytus Howard 12 13 12 10;RE 8 Jared Verse 13 12 12 13;DT 94 Mason Graham 12 11 11 11;MLB 49 Carson Schwesinger 9 13 9 13;WLB 6 Jeremiah Owusu-Koramoah 8 13 10 13;CB 21 Denzel Ward 10 8 12 14;CB 7 Tyson Campbell 9 8 10 13;SS 9 Grant Delpit 8 11 11 13;FS 28 Emmanuel McNeil-Warren 7 11 9 13',
  DAL: 'QB 4 Dak Prescott 9 12 14 14;RB 33 Javonte Williams 11 11 5 13;WR 88 CeeDee Lamb 9 13 14 15;WR 3 George Pickens 5 14 15 13;TE 87 Jake Ferguson 9 11 12 9;TE 86 Luke Schoonmaker 7 12 11 8;LG 73 Tyler Smith 12 13 14 13;RG 52 Tyler Booker 11 13 13 13;DT 92 Quinnen Williams 13 13 14 11;DT 97 Kenny Clark 12 12 11 9;MLB 0 DeMarvion Overshown 10 13 8 13;WLB 55 Jaishawn Barham 8 12 8 13;CB 25 Joey Porter Jr 11 10 9 14;CB 2 Cobie Durant 6 7 12 14;SS 34 Jalen Thompson 8 11 11 13;SS 13 Caleb Downs 9 12 10 14',
  DEN: 'QB 10 Bo Nix 3 11 12 14;RB 27 J.K. Dobbins 10 11 5 12;WR 14 Courtland Sutton 9 13 14 12;WR 17 Jaylen Waddle 5 15 12 13;TE 1 Evan Engram 9 13 12 10;TE 82 Adam Trautman 8 11 11 8;LT 72 Garett Bolles 15 15 13 13;RG 77 Quinn Meinerz 13 14 14 15;RE 15 Nik Bonitto 11 12 13 13;DT 99 Zach Allen 13 13 13 10;MLB 49 Alex Singleton 8 13 8 12;WLB 40 Justin Strnad 9 12 8 12;CB 2 Pat Surtain II 11 10 13 14;CB 29 Ja\'Quan McMillian 8 8 11 13;SS 9 Talanoa Hufanga 8 12 11 13;FS 22 Brandon Jones 8 11 10 13',
  DET: 'QB 16 Jared Goff 2 9 13 13;RB 0 Jahmyr Gibbs 9 13 8 13;WR 14 Amon-Ra St. Brown 7 13 14 14;WR 1 Jameson Williams 5 15 11 13;TE 87 Sam LaPorta 9 13 12 10;TE 83 Tyler Conklin 8 12 11 8;LT 58 Penei Sewell 13 15 15 15;RG 69 Tate Ratledge 11 13 12 11;LE 97 Aidan Hutchinson 13 13 14 12;DT 54 Alim McNeill 12 12 13 10;MLB 46 Jack Campbell 10 13 9 13;SLB 55 Derrick Barnes 9 12 9 11;CB 4 D.J. Reed 9 8 11 13;CB 21 Roger McCreary 10 9 10 13;SS 32 Brian Branch 8 13 12 13;FS 31 Kerby Joseph 8 11 13 13',
  GB: 'QB 10 Jordan Love 6 11 13 14;RB 8 Josh Jacobs 11 11 5 13;WR 9 Christian Watson 5 15 13 13;WR 11 Jayden Reed 4 14 12 13;TE 85 Tucker Kraft 9 13 11 10;TE 18 Jonnu Smith 9 13 12 9;RT 50 Zach Bako-Bewele 13 13 12 13;RG 70 Kevin Zeitler 13 14 14 12;RE 1 Micah Parsons 13 13 13 14;LE 90 Lukas Van Ness 12 12 11 13;WLB 56 Edgerrin Cooper 10 12 10 13;SLB 58 Isaiah McDuffie 8 12 8 12;CB 25 Keisean Nixon 8 10 10 13;CB 21 Benjamin St-Juste 9 8 9 14;SS 29 Xavier McKinney 9 12 12 13;FS 33 Evan Williams 8 11 10 12',
  HOU: 'QB 7 C.J. Stroud 2 11 13 14;RB 32 David Montgomery 11 11 6 13;WR 12 Nico Collins 8 14 14 12;WR 14 Kayshon Boutte 6 14 12 12;TE 86 Dalton Schultz 8 12 12 10;TE 87 Foster Moreau 8 12 11 9;RT 71 Braden Smith 11 13 13 13;RT 77 Trent Brown 11 13 13 12;LE 51 Will Anderson Jr 14 13 14 13;RE 55 Danielle Hunter 12 12 13 12;MLB 0 Azeez Al-Shaair 9 13 8 12;SLB 45 E.J. Speed 8 12 8 13;CB 24 Derek Stingley Jr 10 8 13 14;CB 5 Jalen Pitre 8 11 12 14;FS 2 Calen Bullock 7 11 11 13;SS 6 Reed Blankenship 7 11 10 13',
  IND: 'QB 17 Daniel Jones 6 11 12 13;RB 28 Jonathan Taylor 12 11 6 15;WR 14 Alec Pierce 4 14 12 12;WR 2 Josh Downs 3 13 12 12;TE 84 Tyler Warren 8 12 12 10;TE 81 Mo Alie-Cox 8 12 11 8;LG 56 Quenton Nelson 13 13 14 15;LT 79 Bernhard Raimann 13 13 14 13;DT 99 DeForest Buckner 13 13 14 11;DT 90 Grover Stewart 12 12 13 8;MLB 51 Akeem Davis-Gaither 9 12 8 13;MLB 53 CJ Allen 8 12 8 13;CB 1 Sauce Gardner 11 9 12 14;CB 7 Charvarius Ward Sr 11 9 12 13;FS 0 Camryn Bynum 9 11 11 13;SS 25 A.J. Haulcy 9 9 9 13',
  JAX: 'QB 16 Trevor Lawrence 8 13 13 14;RB 33 Bhayshul Tuten 9 11 6 11;WR 11 Parker Washington 6 13 13 13;WR 3 Jakobi Meyers 5 13 13 12;TE 85 Brenton Strange 9 12 11 8;TE 87 Nate Boerkircher 8 11 10 8;RG 76 Ezra Cleveland 12 14 12 11;LT 77 Anton Harrison 12 13 12 11;RE 41 Josh Hines-Allen 12 12 13 13;LE 44 Travon Walker 12 12 11 13;MLB 23 Foyesade Oluokun 10 14 10 13;MLB 31 Jahlani Tavai 9 12 8 12;CB 12 Travis Hunter 9 10 12 14;CB 2 Jourdan Lewis 10 9 10 13;SS 6 Antonio Johnson 8 12 10 13;FS 29 Eric Murray 9 9 8 12',
  KC: 'QB 15 Patrick Mahomes 10 12 14 15;RB 9 Kenneth Walker 11 11 4 14;WR 4 Rashee Rice 8 13 12 13;WR 1 Xavier Worthy 4 15 10 12;TE 87 Travis Kelce 10 12 13 10;TE 83 Noah Gray 8 13 11 8;C 52 Creed Humphrey 14 14 14 15;RG 65 Trey Smith 12 13 14 14;DT 95 Chris Jones 14 13 14 10;LE 56 George Karlaftis 12 12 12 12;WLB 23 Drue Tranquill 10 13 8 13;MLB 32 Nick Bolton 9 13 8 12;CB 5 Mansoor Delane 9 8 10 14;CB 8 Kristian Fulton 8 6 9 13;FS 17 Alohi Gilman 7 10 10 13;SS 27 Chamarri Conner 9 10 9 13',
  LV: 'QB 8 Kirk Cousins 1 9 12 13;RB 2 Ashton Jeanty 11 12 7 13;WR 1 Tre Tucker 4 15 11 12;WR 9 Jalen Nailor 3 13 12 11;TE 89 Brock Bowers 9 13 14 12;TE 87 Michael Mayer 8 12 12 8;LT 74 Kolton Miller 14 14 13 12;C 65 Tyler Linderbaum 12 14 12 14;LE 98 Maxx Crosby 13 14 15 13;RE 95 Kwity Paye 12 12 11 12;WLB 7 Quay Walker 9 13 7 13;MLB 17 Nakobe Dean 5 13 8 13;CB 3 Taron Johnson 10 8 11 13;CB 5 Eric Stokes 9 6 9 14;SS 11 Jeremy Chinn 10 12 10 13;FS 31 Treydan Stukes 8 9 8 14',
  LAC: 'QB 10 Justin Herbert 7 11 13 15;RB 8 Omarion Hampton 11 10 7 12;WR 15 Ladd McConkey 4 14 12 13;WR 1 Quentin Johnston 9 14 12 12;TE 83 David Njoku 9 13 13 9;TE 86 Oronde Gadsden 7 13 12 9;LT 70 Rashawn Slater 14 13 14 12;RT 76 Joe Alt 13 13 13 13;RE 52 Khalil Mack 13 13 13 12;RE 90 Akheem Mesidor 12 12 11 13;WLB 0 Daiyan Henley 9 13 9 13;MLB 6 Denzel Perryman 10 13 6 11;CB 26 Donte Jackson 6 7 11 14;CB 4 Tarheeb Still 9 7 12 13;SS 3 Derwin James Jr 12 13 12 13;SS 23 Tony Jefferson 9 12 10 12',
  LAR: 'QB 9 Matthew Stafford 3 9 14 15;RB 23 Kyren Williams 12 11 7 14;WR 12 Puka Nacua 8 14 15 14;WR 17 Davante Adams 8 14 14 14;TE 89 Tyler Higbee 9 12 12 8;TE 84 Colby Parkinson 7 12 11 8;RG 69 Kevin Dotson 11 13 13 14;LT 77 Alaric Jackson 12 13 13 13;RE 95 Myles Garrett 14 14 15 13;DT 99 Aaron Donald 14 13 14 12;MLB 53 Nate Landman 10 13 8 12;WLB 48 Omar Speights 10 12 7 12;CB 22 Trent McDuffie 10 10 12 14;CB 35 Jaylen Watson 9 9 10 13;SS 37 Quentin Lake 7 10 11 13;SS 3 Kam Curl 9 12 9 13',
  MIA: 'QB 2 Malik Willis 10 13 11 14;RB 28 De\'Von Achane 8 12 6 12;WR 1 Jalen Tolbert 4 14 12 11;WR 6 Malik Washington 5 13 11 11;TE 85 Greg Dulcich 7 12 11 9;TE 80 Justin Joly 7 12 11 9;C 55 Aaron Brewer 12 13 12 15;LT 52 Patrick Paul 12 13 13 11;DT 92 Zach Sieler 11 12 12 10;RE 9 Joshua Uche 10 11 9 13;WLB 20 Jordyn Brooks 9 14 7 12;MLB 10 Jacob Rodriguez 9 13 9 13;CB 3 Chris Johnson 8 8 11 14;CB 22 Darrell Baker Jr 8 9 8 13;SS 19 Kyle Louis 6 11 8 13;FS 16 Michael Taaffe 7 9 9 13',
  MIN: 'QB 1 Kyler Murray 4 13 12 13;RB 33 Aaron Jones Sr 9 11 7 13;WR 18 Justin Jefferson 8 14 15 15;WR 3 Jordan Addison 4 13 13 13;TE 87 T.J. Hockenson 9 12 12 10;TE 84 Josh Oliver 8 12 11 8;LT 71 Christian Darrisaw 14 13 14 13;RT 75 Brian O\'Neill 13 14 13 13;RE 43 Andrew Van Ginkel 11 12 13 12;DT 61 Jalen Redmond 12 12 13 11;MLB 51 Blake Cashman 8 13 7 13;WLB 55 Eric Wilson 9 12 8 13;CB 7 Byron Murphy Jr 9 9 12 14;CB 2 Isaiah Rodgers Sr 7 8 11 14;FS 22 Harrison Smith 10 12 12 12;SS 44 Josh Metellus 8 12 9 12',
  NE: 'QB 10 Drake Maye 6 12 13 14;RB 32 TreVeyon Henderson 9 11 4 11;WR 1 A.J. Brown 10 14 14 13;WR 87 Romeo Doubs 3 14 12 12;TE 85 Hunter Henry 8 12 13 9;TE 82 Eli Raridon 8 12 11 8;RG 71 Mike Onwenu 13 15 14 12;LG 75 Alijah Vera-Tucker 12 13 13 12;DT 97 Milton Williams 12 12 12 12;RE 2 Harold Landry III 11 12 12 12;MLB 14 Robert Spillane 8 13 10 12;WLB 53 Christian Elliss 9 12 6 12;CB 0 Christian Gonzalez 10 8 12 14;CB 7 Carlton Davis III 11 9 11 13;FS 31 Kevin Byard III 9 11 11 13;SS 4 Craig Woodson 8 11 10 13',
  NO: 'QB 6 Tyler Shough 4 11 13 14;RB 3 Travis Etienne Jr 9 12 7 12;WR 12 Chris Olave 3 14 13 13;WR 14 Devaughn Vele 4 13 12 11;TE 83 Juwan Johnson 7 13 12 10;TE 87 Noah Fant 7 13 11 9;C 78 Erik McCoy 13 13 13 13;LG 76 David Edwards 12 13 11 12;LE 99 Chase Young 12 12 11 12;RE 94 Cameron Jordan 12 12 12 10;WLB 55 Kaden Elliss 9 13 7 12;MLB 20 Pete Werner 9 12 7 12;CB 1 Kool-Aid McKinstry 8 8 9 14;CB 22 Martin Emerson Jr 10 7 10 13;FS 21 Justin Reid 9 12 10 13;SS 7 Jonas Sanker 7 10 10 13',
  NYG: 'QB 6 Jaxson Dart 7 12 12 13;RB 44 Cam Skattebo 11 10 6 12;WR 1 Malik Nabers 6 15 13 13;WR 82 Calvin Austin 4 14 11 12;TE 9 Isaiah Likely 8 12 11 10;TE 84 Theo Johnson 8 13 12 9;LT 78 Andrew Thomas 15 14 14 13;RT 72 Jermaine Eluemunor 13 13 13 11;RE 0 Brian Burns 11 12 12 13;DT 98 D.J. Reader 12 12 13 7;WLB 52 Arvell Reese 10 13 8 13;MLB 49 Tremaine Edmunds 8 13 10 12;CB 22 Dru Phillips 9 9 9 14;CB 20 Greg Newsome II 9 7 10 14;FS 8 Jevon Holland 8 11 12 13;FS 24 Ar\'Darius Washington 7 10 10 12',
  NYJ: 'QB 7 Geno Smith 5 11 12 13;RB 20 Breece Hall 10 12 7 13;WR 5 Garrett Wilson 6 14 13 13;WR 15 Adonai Mitchell 4 14 11 12;TE 16 Kenyon Sadiq 8 14 12 10;TE 85 Mason Taylor 8 12 12 8;RT 70 Armand Membou 12 13 13 12;RG 66 Joe Tippmann 11 13 13 12;RE 31 David Bailey 11 12 11 13;DT 99 T\'Vondre Sweat 12 12 11 8;MLB 56 Demario Davis 9 14 9 12;WLB 44 Jamien Sherwood 10 13 8 12;CB 21 Brandon Stephens 10 9 10 13;CB 2 Jarvis Brownlee Jr 8 10 10 13;SS 29 Minkah Fitzpatrick 9 12 12 14;SS 8 Andre Cisco 9 10 10 13',
  PHI: 'QB 1 Jalen Hurts 10 13 13 13;RB 26 Saquon Barkley 10 12 8 13;WR 6 DeVonta Smith 5 14 13 14;WR 13 Dontayvion Wicks 5 13 12 12;TE 88 Dallas Goedert 10 13 12 10;TE 87 Eli Stowers 7 13 11 10;LT 68 Jordan Mailata 13 14 14 14;LG 69 Landon Dickerson 11 13 13 12;DT 98 Jalen Carter 13 12 13 12;RE 52 Jonathan Greenard 11 12 12 12;WLB 53 Zack Baun 10 14 10 13;MLB 11 Jihaad Campbell 9 13 9 13;CB 27 Quinyon Mitchell 10 9 12 14;CB 33 Cooper DeJean 9 10 12 14;SS 29 Marcus Epps 8 11 9 13;FS 24 Andrew Mukuba 8 11 9 13',
  PIT: 'QB 8 Aaron Rodgers 2 10 12 14;RB 30 Jaylen Warren 10 11 7 14;WR 4 DK Metcalf 10 14 13 12;WR 11 Michael Pittman 8 13 13 12;TE 88 Pat Freiermuth 9 12 12 9;TE 80 Darnell Washington 10 12 11 9;C 54 Zach Frazier 13 14 13 13;LG 66 Mason McCormick 11 13 13 12;LE 90 T.J. Watt 13 14 15 12;DT 97 Cam Heyward 14 14 14 9;MLB 6 Patrick Queen 10 13 8 13;WLB 55 Cole Holcomb 8 12 8 13;CB 35 Jamel Dean 11 10 11 13;CB 27 Sean Murphy-Bunting 8 7 10 13;FS 5 Jalen Ramsey 12 11 12 14;SS 25 DeShon Elliott 8 12 10 12',
  SF: 'QB 13 Brock Purdy 4 12 14 13;RB 23 Christian McCaffrey 10 13 10 15;WR 5 Mike Evans 10 13 15 12;WR 1 Ricky Pearsall 5 14 13 12;TE 85 George Kittle 11 13 13 11;TE 88 Jake Tonges 6 13 11 9;LT 71 Trent Williams 14 14 15 15;RG 77 Dominick Puni 11 13 13 13;LE 97 Nick Bosa 14 13 14 12;RE 98 Mykel Williams 12 12 11 12;MLB 54 Fred Warner 10 14 12 13;WLB 57 Dre Greenlaw 9 14 10 12;CB 2 Deommodore Lenoir 9 10 11 13;CB 0 Renardo Green 9 8 9 13;SS 36 Marques Sigle 8 11 9 13;FS 27 Ji\'Ayir Brown 8 11 11 13',
  SEA: 'QB 14 Sam Darnold 4 11 14 14;RB 26 Zach Charbonnet 11 10 5 12;WR 11 Jaxon Smith-Njigba 6 14 15 15;WR 10 Cooper Kupp 8 13 13 13;TE 88 A.J. Barner 7 11 12 9;TE 18 Elijah Arroyo 7 13 10 8;LT 67 Charles Cross 13 13 12 12;RT 72 Abraham Lucas 12 14 12 13;DT 99 Leonard Williams 13 13 14 10;LE 0 DeMarcus Lawrence 12 13 13 11;MLB 13 Ernest Jones IV 9 14 9 12;WLB 32 Drake Thomas 8 12 8 12;CB 21 Devon Witherspoon 9 12 11 14;CB 29 Josh Jobe 9 9 9 13;FS 20 Julian Love 8 10 11 13;SS 3 Nick Emmanwori 9 12 10 13',
  TB: 'QB 6 Baker Mayfield 10 12 12 15;RB 7 Bucky Irving 8 12 6 12;WR 14 Chris Godwin Jr 9 13 13 12;WR 2 Emeka Egbuka 5 13 12 13;TE 88 Cade Otton 8 11 11 8;TE 41 Ko Kieft 7 9 9 7;LT 78 Tristan Wirfs 14 14 14 13;RT 67 Luke Goedeke 13 13 13 13;DT 50 Vita Vea 14 13 14 10;RE 0 Yaya Diaby 11 12 12 13;WLB 34 Alex Anzalone 8 13 9 12;MLB 45 Josiah Trotter 9 12 7 13;CB 27 Zyon McCollum 8 9 10 14;CB 25 Jacob Parrish 9 9 10 14;FS 31 Antoine Winfield Jr 8 12 12 14;SS 23 Tykee Smith 7 11 11 13',
  TEN: 'QB 1 Cam Ward 4 12 12 14;RB 20 Tony Pollard 9 11 7 13;WR 4 Wan\'Dale Robinson 5 14 11 13;WR 0 Calvin Ridley 5 14 12 12;TE 84 Gunnar Helm 8 11 11 9;TE 82 Daniel Bellinger 7 12 11 8;LG 77 Peter Skoronski 13 13 13 12;RT 55 JC Latham 11 12 13 12;DT 98 Jeffery Simmons 14 13 14 11;DT 91 John Franklin-Myers 12 12 12 10;WLB 33 Cedric Gray 10 12 9 12;MLB 50 Cody Barton 9 12 10 12;CB 18 Cor\'Dale Flott 7 7 9 13;CB 24 Alontae Taylor 8 9 10 14;SS 37 Amani Hooker 8 10 11 13;FS 23 Kevin Winston Jr 8 11 9 13',
  WAS: 'QB 5 Jayden Daniels 4 13 12 14;RB 22 Jacory Croskey-Merritt 9 10 5 12;WR 17 Terry McLaurin 6 15 14 13;WR 3 Stefon Diggs 6 13 13 13;TE 85 Chigoziem Okonkwo 9 13 11 9;TE 82 Ben Sinnott 8 12 10 9;LT 78 Laremy Tunsil 14 13 14 12;RG 76 Sam Cosmi 12 13 12 13;DT 94 Daron Payne 12 11 12 10;LE 98 Odafe Oweh 11 12 11 13;MLB 54 Leo Chenal 10 13 7 13;MLB 52 Sonny Styles 9 12 9 13;CB 2 Amik Robertson 7 7 11 13;CB 29 Rasul Douglas 11 9 12 13;SS 25 Nick Cross 9 12 10 14;FS 20 Quan Martin 8 10 10 14',
};
// parsed: ROSTER[team] = [{ tag, group, num, name, short, at: { str, spd, ... } }, ...]
const ROSTER = {};
for (const [team, s] of Object.entries(ROSTERS)) ROSTER[team] = s.split(';').map(e => {
  const [, tag, num, name, ...v] = e.match(/^(\S+) (\d+) (.+) (\d+) (\d+) (\d+) (\d+)$/);
  const group = TAG_GROUP[tag], at = {};
  ATTRS[group].forEach((a, i) => at[a] = +v[i]);
  const parts = name.replace(/ (Jr|Sr|II|III|IV)$/, '').split(' ');
  return { tag, group, num, name, short: `${name[0]}.${parts.slice(1).join(' ')}`, at, raw: { ...at } };
});
for (const [team, s] of Object.entries(ATTR5)) s.split(' ').forEach((v, i) => {
  const p = ROSTER[team][i]; if (!p) return;
  const a = ATTRS[p.group][4]; p.at[a] = p.raw[a] = +v;
});
// which hand each quarterback throws with (Madden 27 roster PDF): only Michael Penix Jr. is a lefty. Made-up QBs are lefties now and then.
for (const p of Object.values(ROSTER).flat()) if (p.group === 'QB') p.hand = /Penix/.test(p.name) ? 'L' : 'R';
// Madden 27 height / weight and a look from each headshot, in ROSTERS order. 19 chars a player:
// height (in) 2, weight (lb) 3, skin hex 6, hair hex 6, hair style 1 (unused: the haircut is the card face's), beard 1.
// No headshot = dashes (a look is made up from the name).
const PHYS = {
  ARI: '762357d4b400c0c0c2172212613f33372a241174213aa84710e09061073203------------0076246c99997271b0f10752459d5f4a140c0a1078325824f3e150c0f2177310c88d89cc8a7a0177265724a42100e1111763009a624b19131330732407545311b15151175242bda291351d13107019271463f29110d10742008757410c0b1010701957f4b3e1704061072209d9a993574e4530',
  ATL: '742167c412fecebf0017121578493715100c1076213c07e680e100b1171182714d412c1f171078246764d3b27140e1176254b57b633f1e0f1075307bc7a6c371a0c1077309b86c522a0e021178326714c3c3a241710732436a4e430706022175226724333110c0811732325d3c331612111073195814c3e2311051171184------------0073210a26351ac583c0172205a76950241f1b10',
  BAL: '74205733e2c0f0f111075247825349140d071069182663e3406080510731978f5e50221d191077247a36b5c2b15081177248a2786a17100a107831573382824110a1076330663a3147393801753056a4c4248352f1076265b17769120a082073232623c2f0d09081074234673d2d0b050510722059a6b4d1b1d1a20722025b3f340808061176221955e4a0705081073203653b2b04090521',
  BUF: '77237c484851b0b0b10711909c59491d19181172213905e450f0f111072190b171580a0a0a2176246c5726c1e07011076254d39296241f1b2077320a8685f86523c1080311ca817b130f10107826691625c6e70ab1173287875f572116141173224c87d771212121174230914f2f230c043073205a04f3c22181610711928c452f0e0c113074207cc8d7e210e0710712087652440e121310',
  CAR: '70204b77e610908032073210bd7a5d050a041076213cd8680220a001073210a5634b0707072078238be674c83493e1076250c1867405080f1074327724236412f2b11773255c2d253f1f1400773207e47332511101077263c18874140f1510752356c46432019131073235------------00732006f504b05050530732106e37233b20151074202c38473060604107120067322010111330',
  CHI: '73226c28569110d0a2168204af6a432e10061175214b3827119160f1172210c7876e18140b3078241d6a2970300001078257d09279110d0c1077301dcaa9f140f0b1178325bd7e5304000011722947e5249351e181178270be81623e2b1a1071234975c3e06050b3072228b8816217181010721957e4430432b1f1071200ab6a540f0b023071200724b3a4d2b1f11731939b654d06060631',
  CIN: '76215ed8c83251a141070210b47a540e0e0c1072205ae63441c0f061076219af654817120f1078245cd94805d270d1077260c5836919150a10803507a473620130a3077312c084796a473411763509b684d9c5f4d0075300b45c441313132174240803e1c170f0d1072231a75d440f0f0d1071185aa6651160e0b10721959a4c252e17051073206b17052583e2f1173215754d33251b1210',
  CLE: '75223975e430d101511722219060320a0b0d3073193653e2fa5a4b63076212------------007524171492f0304091177247------------0077311a85e39b97a4f0077322876f6523160e31762658853431c150f1176315dbad96190e081175242d1a894553f271074221634746190c061071190774d370402031173195986053100b0711752088c634f0e0a091076201------------00',
  DAL: '74238a06c567e402b10702207d554d1918161174200965d5417080531752007d504d1a1b163077244a06a682f26211177250cc968c2b1e16107833284575136212010773216939231c19141075303704e44110c1010753147f594615140f1074220834e3c191e1a107624097512d0e0f0a307419386502c17161c1071180b1735c3f221a11711907d493b2614101072206a6665a0c0c0c20',
  DEN: '74217dc8d7e341b051070212885b3c2a21181076216806b5ae0522c3070182c27a54130a051175240b7765a0f06071177253d7907e2b271c1077300c9977c2f1e141075320d48f7f1d140b11752409c65512e2c313077285dd977d331d081074240cd83783321151175235b87e680a0c071174202b67148391c0c3070183695650ea68362172200aa7e63abb4c51172191a472570a090511',
  DET: '76217c1928045342a1069199a46252b8bbc41072202aa715d1b12131074180834f410e100d3075245d897852e180d1075254ba7f772116141178335ad7b6207060b1179315b483742920173078265d7ac9c412c1b10743157e524726140a1077249d49c8d713e2d1073245ad5b4313140f10691888247410b110f10711905e3d3810100e1072203ad74570e0d0b207321062362910101020',
  GB: '762199e5739290f021070220a159312f12001076208dd9c7c3016093071187753d260f0d103077259e195711d100a1075248774836100c091076304b55e400d09001076332dda596382b2210752457e4a321c12061077272cf977e2a190f10742309a4d330b0d0a1073227cd7f68b86a431070200955843211a0a3175200ab6a4e04040410722019b64501806003071200d58e72100a0a20',
  HOU: '75218a269600709061070230914f2c4f2f2010762228b73691c13141172195854c2f281f161177244cca29211100c1176250b78471291a171078315c5826f624d3c1180380af5c4c2e281810762436141321c1819207726387635313111210742288156435d322210752246732241b100e11721908e55441915123071198de9e851610102074188815041100c093073203c790891b140e10',
  IND: '77230c48d862016141070226b885662e1d131075211d08b7b432d1f10701759868510717161078256d49e944842343077267544a401717193077330e9bca9221e1f1178303c0938d542a1c1079295925a490e0f1310763158f7368100e11107423855342b2318161073230704a3d050505117519068383606050a20731967656411607001072200c68764000b0710722157a422913111410',
  JAX: '78220c48f892c231c3069206764f3e0d0f0e1170204c98f79140b0410742007b4f46140c0a3175253af82630c0c0e1178245c7a18e120c0c1078312a97f730f0b0a10773154b322e0a0b0d01772555b3a2906040511772727146351411081174230552f2e140a091174255------------007318877554b16161610701955f443b2016171175195834f37140f0c3171199704a3d150b0931',
  KC: '74225b570601b171610692116134214d30220074203ad5b43cb30343071165883a2e672c1e0077250bc8775723a2b1075240bd7d61180d091076302d68478180d091078321805b4113131110783108b5742603e321076263dd867c0e0a071074234ca7151110d0e1071237774a451a191530721828e5252120d1411711978c412e0c0d073070201bb695d0f0b0c1172206712f194c241811',
  LV: '752059c6f6a322423106921162403614121531691858e52381c130c1072190b27c561b1a181075235c289767443321076256c284794322111180325b5816c3020131174305a7787e1313151077255c58e870d0d0d11742614439350809031176241725452301b18107123169423b0d080c1171192b58f8229211f107219476554c17180a117522081512b140b0411732008962530d0d0f31',
  LAC: '78236bb8c7a190b0a1072220b770521e0f0c1072185d2938a1c18152075208a66b65141416107624668413a0c0e0d1077241b97a6914130f2076315b67b731311141180322e3968c261c1310752699860511914111175275bc6b340a0a0a1172225b7735c2723241071240944a311415171170180695151140f163073196b7683f2f2a301074215974a2c3e2c2a10712127b544d22202510',
  LAR: '75214cc958038271d1069207a36c45110c091173216bf90742a211a10732046e45333920191178255bb83682417111079265c08c742d241f1076330543c324c39320079338c789644a281c10762726b4d4520202010732658557362a221f1075235cf97723c20141073234906747985c400171193cd86682e1c12107419776361a0f131210732019460483e24131074207764c34190b0b11',
  MIA: '732259b5c4d281d1b30691886442361d14171073195d38c600909092169191824c40160f161076245c69680371a0c3076241b9835f0909092173295604844583f3b01803315f3d3b120d113078305c289781711131175226794c35874f4000722408e5a4d1b15151173231ce9a852618151072193a47557180b03107319086614f1d18141172220a1604c40281c3172190c589814a2e2210',
  MIN: '70207975d4f33160810692089f5e341d120c307319581574133190a00711756a3b33060b052077248ae6f4457371e3077259a8745c2a10001077315995d390c0b091079310b07b6923140d3076242b379655d2f1730743056f44312811091073237a36e601e0f0a11732309a5c4311070510711909e6a542c231e1170180815236321a021074211a06c562b211f107120787462820141420',
  NE: '76223ca927924130b1070202ac633a7b4a3910732265940391d131130742045d3c2d160e0b1077250d191752b201e1078245d9a3811f130710753505a382f33251c0177308a3765708080a1175290703e3363423301742529c6a510b090a1173229cea48b160c241075231b26b41241c1a1174201a3664a41200d1073206955f43854b330171218915f44422e231072200744126070d0d10',
  NO: '77219bc947a60412d107021576453416151310721879a69581415191177210a0705a0b0b0920762316b49401716141176249a2735f2517161076303bb7c6a1e0b051178308b88783552f261077264a76a5813131530762877659515753520074238c08e732618151075242d9aea734292710721967147370a090410742016f46320b0b0330732078e60501b0d0410732069a736267503e10',
  NYG: '74221c87a6627160e1070216a5847b080808107219960453a16160e106916293564127191610762416e3e320c0b061078264e19c7b2113101077315814e3b331b111076338b9806daf553310772507b4d3d0b0b0911753357b422e442e231176241955b451b16123076251b56e50412b1d30711809560412c23261072192b277670d0c0a207321091573f6830151068176965c4433130410',
  NYJ: '75221775237402d2710712205b3d3315151511721838a655513120e107420589695e1f20243175241b0816337342f1077246ad888025201d1076332543835090d0e1078317a28a7e13100b3176251643b350d0f0e1077366744c40222222307423959392e120c0c0074216825e502d1e1b1073215704f3c3b2317107019468474024191530732079463520f0f0d11722108e65531a0c0b11',
  PHI: '73223a45c462b1a101072227926353231a1b1072170a05d4a18191b10732069e4f26170f0d1077256a981771d100a1176239------------00803659e6353190f051178332c89882231e1b1175314895d501c14113075263824d2e150b0910742259f867f8e5b3c10752358c726517131010721957a53443128211072202cb928b2d241d2073198bc826e553421107118679483a0f0f0f10',
  PIT: '74223b57c752d1b171068215b98a6e1b120b11762296d524b0a0c0b1076223cd888b1c1e191077258d29c9268473410792958955402118191075310da8b911212101077315d5a196a373651176252e093892315121077295997b71150f1100722378a4e431110152173240c2a0962e242311732067f4e3f51342e1072195ac7b5d28231f10732088f5b5f2d140f3073210a3633f22232510',
  SF: '73220c38475251d1b1071205c78e7a3123201077231b87a612e16121173191b57c712b1d141176250b686707554411076240d18a76090601107732094553208070f1177313b7786f2c1e111176266b8826624170f10772676747381f150c1175230935b4a19101120722307b4224100a0e30702006d4c39100e131072186733d231311123071199946a5408090d1071202784b2c17171530',
  SEA: '75225f4b5a63d30201073220cc926a0606041073200c388681c0d101174208cd9e8e19120a1078251fb9e991a15111077254b7866808070210773178f55414c32231078322db9e810d120e11773108f634a10120f317525485573f43271b1174230b16a4e6540301071228eeab8e251e1610721807e5a442210061171190ac70540f0f0f1071195a27d6a10130c1175220945e4614141420',
  TB: '73215cb9b91241c1a11701957c48320d11141073209653f36110c081173205aa715e0606062177247d49c81231c161077265d3b1a8945c373077320be7f5c0808061177312d9a99b1a0f091076347aa7b5d0b070610762707946332b1c171075240c68569754c3630742378c5447150a081074199d68b7825180f11701989b624705060a1069203bc875f0f0f0f117020288523815111000',
  TEN: '74219643521160e0c1172209964b244825111168185865131311a0a10731904d362e0d04001077241ca927b2210041077253c08a72190e081076313c68f712813021078342814c2a0f0500117630595512c632d1111762887b564446230d10742348f554a23160e1174237be7d6b8f614910731758243201a130b10731998c5d410b05051071210ab6d46182015117421386492a07070710',
  WAS: '762109564531e100310712069e664b230e093072210884f3c311b0e107219184442b19151411752385d454111100e0076250d9a492110c091077313884f3e85553e0078309d7a8961b100e3175320a1745d643e2710772516e52442316101175250c193790709081077244ab6c490505051068187694c3a0b0d0c1174209bc7c603b2323107221284635a150f0f10721956241320f0f0f10',
};
for (const [team, s] of Object.entries(PHYS)) ROSTER[team].forEach((p, i) => {
  let h = [...p.name].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const e = s.substr(i * 19, 19), r = () => (h = (h * 16807 + 11) % 2147483647) / 2147483647;
  p.ht = +e.slice(0, 2); p.wt = +e.slice(2, 5);
  p.look = e[5] === '-'
    ? { skin: ['#6b4433', '#8a5a40', '#a8714f', '#c8906e', '#e0b49a'][Math.floor(r() * 5)], hair: '#17110d', style: 1 + Math.floor(r() * 2), beard: r() < 0.4 }
    : { skin: '#' + e.slice(5, 11), hair: '#' + e.slice(11, 17), style: +e[17], beard: e[18] === '1' };
});
// --- faces
// Cartoon faces (the style of the coordinator cards) for every player, coach and your own coach, built from features so
// they're not drawn from scratch: skin, head shape, hair (style + colour, dreads and braids included), facial hair,
// eye colour, expression and accessories. A face is a code, one char a feature (hex): skin shape hair hairColour facial eyes
// expr acc [cap beard]. Players' codes come from their headshots (FACES, in ROSTERS order, '-' = no headshot: a face is made
// up from the name); coaches' from the coordinator cards (COACH_FACE). The on-field players keep their own look.
//   shape 0 round, 1 oval, 2 square, 3 long | hair 0 bald, 1 buzz, 2 short, 3 swept, 4 afro, 5 long, 6 dreads, 7 braids,
//   8 high-top, 9 curly top | hairColour 0 black, 1 dark brown, 2 brown, 3 dirty blond, 4 blond, 5 red, 6 gray
//   facial 0 none, 1 stubble, 2 mustache, 3 goatee, 4 short beard, 5 full beard, 6 long beard, 7 chin strap
//   eyes 0 dark brown, 1 brown, 2 hazel, 3 blue, 4 green | expr 0 smile, 1 neutral, 2 grin, 3 stern
//   acc bits: 1 skull cap / hat, 2 headband, 4 glasses, 8 headset, 16 earrings (your coach only) | cap = hat colour, beard = beard colour (default: the hair's)
//   (face objects only, never in the codes): hv hair variant (HAIR_VARS), tip, skins 8-11 /
//   hair colours 7-11 appended, facial 8-13, eyeSh 4-8, brow 4-6, nose 5-7, frk 4-6, lip, ear, chin, bag, tat (neck tattoo, made-up only), hl (hairline
//   override: 0 rounded / 1 line-up / 2 widow's peak / 3 receding), bcs (beard colour picked apart from the hair in the creator). Coach gear: hat
//   (FACE_NAMES.hat; cap = FACE_CAPS.length = team colour), gl glasses style, hs headset, mth mouth, fit outfit (coaches only; players keep the jersey),
//   xt bits 1 pencil behind the ear / 2 whistle on a lanyard / 4 towel / 8 chain, er earring type. Names / ranges: FACE_NAMES, FACE_N.
const FACE_SKINS = ['#f6d9c0', '#eec39d', '#dba679', '#c68a5e', '#a56b43', '#8a5233', '#6d3e25', '#4a2a19',
  '#c49d6c', '#e2b47c', '#7c4f47', '#3c2826'];   // (8-11 appended, never reorder: olive, golden, cool brown, cool deep)
const FACE_HAIRS = ['#17110d', '#3a2414', '#6b4423', '#b58a4a', '#d8b865', '#a8431f', '#b8b8b8',
  '#6e6a66', '#e4e0d8', '#7c3420', '#3d5fcf', '#8a3fb5', '#8c6239'];   // (7-12 appended, never reorder: salt and pepper, white, auburn, dyed blue, dyed violet, light brown)
const FACE_SKIN_N0 = 8, FACE_HAIR_N0 = 7;   // (the old ramps' lengths: on-field looks without a face pick from these only)
const FACE_SKIN_D = [0, 1, 2, 3, 4, 5, 6, 7, 3, 2, 5.5, 7.5];   // how deep each tone is (the appended ones sit between the old steps)
const skD = s => FACE_SKIN_D[s] ?? s;
// f.sx = an exact skin colour ('#rrggbb', optional); f.skin stays the nearest tone and drives skD. Every read of a face's skin colour goes through faceSkin
const faceSkin = f => f && typeof f.sx === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.sx) ? f.sx : FACE_SKINS[f && f.skin];
const faceHasBeard = f => f.facial >= 3 && f.facial !== 15;   // (the look's beard flag: 3-14 and 16 yes, 0-2 and the pencil mustache no)
// the field face: what of a card's FACE the small drawings (07 faceDraw / facePath) read. Built once a look and kept on it as look.fc, not
// enumerable: it never reaches a save or an online message and is rebuilt from the face after a load
const fieldFace = f => ({ shape: f.shape ?? 1, jaw: f.jaw ?? 1, chin: f.chin ?? 0, ear: f.ear ?? 1, eyeSh: f.eyeSh ?? 0, brow: f.brow ?? 7, nose: f.nose ?? 8, lip: f.lip ?? 1,
  hair: f.hair | 0, hv: hvOf(f), facial: f.facial | 0, bc: FACE_HAIRS[f.bc ?? f.hc] || FACE_HAIRS[f.hc] || FACE_HAIRS[0], er: f.er || (f.stud ? 2 : 0), gl: f.gl | 0,
  tip: f.tip | 0, gr: f.gr ? 1 : 0, fem: f.fem | 0, half: f.half | 0, bow: f.bow || '' });
const setLookFace = (look, f) => { const fc = fieldFace(f); Object.defineProperty(look, 'fc', { value: fc, writable: true, configurable: true }); return fc; };
const fieldLook = s => { const lk = s.look; if (lk && !lk.fc && s.face) setLookFace(lk, s.face); return lk; };   // (a roster man's look, his card's face on it)
const faceRng = key => { let h = Math.floor(slHash(key) * 2147483646) + 1; return () => (h = (h * 16807) % 2147483647) / 2147483647; };
const MADE_FC = new Map();
function lookFC(p) {   // the face to draw: his card's, else one made up from his name (or number) that keeps his look's beard and hair colour
  const lk = p.look; if (lk && lk.fc) return lk.fc; if (lk && typeof p.face === 'object' && p.face) return setLookFace(lk, p.face);   // (a card's face: on a field player p.face is which way he faces)
  const key = (p.name || p.num || 0) + '|' + (lk ? lk.hair + (lk.beard ? 1 : 0) : '');
  let fc = MADE_FC.get(key); if (fc) return fc;
  fc = fieldFace(makeFace(faceRng(key)));
  if (lk) { fc.bc = lk.hair; if (lk.beard !== faceHasBeard(fc)) fc.facial = lk.beard ? 4 : 0; }
  MADE_FC.set(key, fc); return fc;
}
const FACE_TIPS = [null, '#ecd98c', '#4f8fe6', '#d4503c', '#e07ac8'];   // f.tip: bleached / dyed tips (made-up faces and coaches only)
const FACE_BEADS = ['#e8c040', '#f4f2ec', '#c84a3a', '#3a8ad8'];
// f.hv = the variant inside the hair FAMILY f.hair (the hex code only knows the family; a headshot player gets a variant of his own family)
const HAIR_VARS = [['CLEAN', 'SHAVED', 'HORSESHOE'], ['LOW FADE', 'MID FADE', 'HIGH FADE', 'LINE-UP', '360 WAVES'], ['CREW CUT', 'SIDE PART', 'TEXTURED CROP', "WIDOW'S PEAK", 'RECEDING'],
  ['SLICK BACK', 'SIDE SWEEP', 'CURTAINS', 'POMPADOUR'], ['ROUND', 'TAPERED', 'FROHAWK', 'SPONGE CURLS'], ['STRAIGHT', 'WAVY', 'SHAGGY', 'MULLET', 'MAN BUN', 'PONYTAIL'],
  ['SHORT LOCS', 'SHOULDER LOCS', 'TIED BACK', 'HIGH BUN', 'LOCS + FADE', 'LONG LOCS'], ['CORNROWS', 'BOX BRAIDS', 'BEADS', 'TWO BRAIDS'], ['CLASSIC', 'SLANTED', 'PART LINE'], ['LOOSE CURLS', 'TIGHT COILS', 'TWISTS']];
const HV_W = [[5, 3, 1], [3, 3, 2, 2, 1.2], [4, 2.5, 2.5, 1.2, 1.2], [3, 3, 2, 1.2], [4, 3, 1, 2], [3, 3, 2, 0.6, 1.5, 1.5], [2, 4, 1.5, 1, 1.5, 0], [4, 3, 1.5, 1.2], [4, 1.5, 1.5], [3, 3, 2]];
const hvOld = f => f.hair === 5 && f.hx === 3 ? 4 : f.hair === 9 && f.hx === 4 ? 2 : f.hair === 1 && f.hx === 1 ? 1 : null;   // (old hx extras that became variants)
const hvOf = f => { const n = (HAIR_VARS[f.hair] || [0]).length; return f.hv != null ? Math.min(n - 1, Math.max(0, f.hv | 0)) : hvOld(f) ?? 0; };
const hatOf = f => f.hat ?? (f.acc & 1 ? 1 : 0);   // (old faces: acc bit 1 = the skull cap)
// names for the coach creator; also the ranges coachClamp keeps a face inside (FACE_N = how many choices a small-int field has)
const FACE_NAMES = {
  shape: ['ROUND', 'OVAL', 'SQUARE', 'LONG', 'HEART', 'DIAMOND'], chin: ['PLAIN', 'CLEFT', 'POINTED', 'WIDE'], jaw: ['SLIM', 'MEDIUM', 'THICK', 'SQUARE'], ear: ['SMALL', 'NORMAL', 'LARGE', 'CAULIFLOWER'],
  frk: ['NONE', 'FRECKLES', 'DIMPLES', 'CHEEK SHADOW', 'MOLE', 'CHEEK SCAR', 'BROW SCAR'], tat: ['NONE', 'NECK SCRIPT', 'NECK STAR'],
  hair: ['BALD', 'BUZZ', 'SHORT', 'SWEPT', 'AFRO', 'LONG', 'DREADS', 'BRAIDS', 'HIGH-TOP', 'CURLY TOP'], tip: ['NONE', 'BLEACHED', 'BLUE', 'RED', 'PINK'],
  eyeSh: ['ROUND', 'NARROW', 'HOODED', 'WIDE-SET', 'MONOLID', 'ALMOND', 'UPTURNED', 'DOWNTURNED', 'DEEP-SET'], brow: ['THIN', 'THICK', 'ARCHED', 'FLAT', 'BUSHY', 'SLIT', 'UNIBROW', 'NATURAL'],
  nose: ['POINTED', 'BUTTON', 'BROAD', 'LONG', 'BRIDGE', 'NARROW', 'WIDE', 'CROOKED', 'STRAIGHT'], lip: ['THIN', 'MEDIUM', 'FULL'], expr: ['SMILE', 'NEUTRAL', 'GRIN', 'STERN'],
  mo: ['PLAIN', 'SMIRK', 'GAP-TOOTH', 'MOUTHGUARD'], bag: ['NONE', 'LIGHT', 'HEAVY'], ln: ['NONE', 'SOME', 'DEEP'],
  facial: ['CLEAN', 'STUBBLE', 'MUSTACHE', 'GOATEE', 'SHORT BEARD', 'FULL BEARD', 'LONG BEARD', 'CHIN STRAP', 'SOUL PATCH', 'HANDLEBAR', 'MUTTON CHOPS', 'CHIN GOATEE', 'PATCHY', 'BRAIDED BEARD', 'HEAVY STUBBLE', 'PENCIL MUSTACHE', 'VAN DYKE'],
  hat: ['NONE', 'SKULL CAP', 'BALL CAP', 'VISOR', 'BUCKET HAT', 'BEANIE', 'BANDANA', 'CHAMP CAP', 'POM BEANIE', 'PLAY VISOR'], gl: ['NONE', 'THIN', 'ROUND', 'AVIATOR', 'THICK', 'SUNGLASSES', 'READERS'],
  hs: ['NONE', 'BOTH EARS', 'ONE EAR', 'LEGEND SET'], mth: ['NONE', 'TOOTHPICK', 'GUM', 'WHISTLE', 'PLAY SHEET'], fit: ['V-NECK', 'HOODIE', 'CUT-OFF', 'QUARTER-ZIP', 'POLO', 'SUIT', 'SWEATER VEST', 'RAIN PONCHO'],
  er: ['OFF', 'HOOPS', 'STUDS', 'DIAMONDS', 'ONE HOOP', 'DANGLES', 'LEFT STUD', 'RIGHT STUD'],
};
const FACE_N = { mo: 4, hx: 5, gr: 5, eb: 6, stud: 2, xt: 1 << 10, mk: 2, co: 2, bcs: 2, acc: 32 };
for (const k in FACE_NAMES) FACE_N[k] = FACE_NAMES[k].length;
const FACE_EYES = ['#2b1a10', '#5a3a1c', '#8a6a2a', '#3a74c8', '#3a8a4a', '#6f7f6a', '#7d8a96', '#9a6a3a'];   // (5-7 appended: green-hazel, grey, light brown; 0-4 keep their meaning)
const FACE_CAPS = ['#1c1c24', '#2a3c66', '#7a7a80', '#4a6a3a', '#7a5130', '#b83a3a', '#e8e8e8'];
const FACE_LINE = '#2b2630', FACE_BG = '#e5e1d6';
const FACES = {
  ARI: '52905010,51101020,31201120,-,01330320,50101020,50401010,02255320,62105010,51600010,62104000,11311100,51804020,51100020,52105010,11534220',
  ATL: '500000116,51203020,31904110,51601000,62103010,21214120,02221120,22224110,62100010,51403020,52105010,51601000,51603010,-,32105100,51100020',
  BAL: '51703010,52105011,51900020,51105010,22204110,11214100,50104010,52105010,60101020,12210120,51101000,52104010,41901020,51104010,31200020,51403010',
  BUF: '12324320,51703010,51104000,51404010,21224110,02325322,40905020,12232310,51604012,62105010,21904110,51601000,51105021,51601010,10210120,51101020',
  CAR: '31900010,41101010,31201020,40900020,31101000,31901110,52105010,52104010,52104010,21203110,51605010,-,51603010,61101010,31204120,51104011',
  CHI: '31904010,41105010,41204000,51601010,11210110,11211110,01255310,42105010,50104010,41105010,51603010,32205110,51104000,41903010,51104010,51604010',
  CIN: '11320110,31104110,41104010,51104000,01220310,12211110,60601010,02125110,50004000,51405010,51804020,51901020,51903010,51104010,41703010,51101010',
  CLE: '51203000,5163301000,51601012,-,51901010,-,40105000,50605010,51105010,11311110,01330320,51103010,51904010,51103010,51703010,-',
  DAL: '41105010,51604010,41601000,51601010,11224120,01930310,50104010,51104010,50101000,50105010,51601010,51600010,51104010,31703010,51601000,50900010',
  DEN: '01320100,51104010,51104022,41104010,31201000,11224110,02220310,02255310,41601012,12231310,11215110,31205010,41102010,50105022,311050116,41901010',
  DET: '11320100,51901012,41104000,51604010,11212100,21205110,30204010,02522110,01241310,60105010,01331310,51104000,51104010,51104000,41903010,61904000',
  GB: '31701010,51105010,31701000,51704010,11234320,51104010,40104020,00321310,51104010,01224310,51903020,40006000,51704010,41104010,41604010,41903010',
  HOU: '31201010,51101010,51105010,51105010,11224310,11214110,02255310,30101010,51405020,52105010,31105010,51104010,41603010,31904010,51601020,01220310',
  IND: '11211110,51703010,11230310,41701010,00544310,51604010,02215110,02230310,41105010,50405000,51104010,51104010,51404010,51604010,31104010,51104011',
  JAX: '01530300,51604010,31201000,41604010,31901010,00210110,11222110,51605010,51105010,51104010,51104000,-,41701020,41104010,51604010,41604010',
  KC: '31201020,60104010,51604012,51100020,10225100,21214110,12225110,52105010,50104020,12204110,11204110,51601000,51903010,41615010,31203010,51101010',
  LV: '11210100,51614010,51704010,31701010,11221110,12224110,11255310,00220110,11155311,61404010,51104010,51103020,31100010,41704010,51104010,31403010',
  LAC: '11210100,41601000,11210120,51103010,61104020,41903000,31205110,01320300,50103010,51905010,41101020,51104010,51604000,41701010,51104010,51104010',
  LAR: '11920110,31905010,31201020,51104010,11214110,11222100,50104020,42104010,51105012,40105020,11234310,51105010,31103020,51105010,41104020,51104010',
  MIA: '51604020,51101010,31903010,51104020,11512110,31403000,41604010,51600020,01225110,51104020,51105010,10212110,41900020,41104010,51601010,01230310',
  MIN: '31704020,41614010,51701020,51401020,00545310,31704020,51105010,02324310,00541320,60104010,11205110,41401010,31704010,51104010,11201110,51601020',
  NE: '11320100,41101010,51603020,51104010,11220110,01220310,50105010,31403010,50105010,51105010,001213211,41104010,31901010,51105010,51105010,51101010',
  NO: '11331110,51101010,41104012,31901020,51603020,31104010,21205110,01234310,51601020,51665010,21204110,01234320,51701010,51604000,51704020,31704010',
  NYG: '11330100,11215110,51701010,41704010,51701010,31201010,50105010,30005010,51104010,50105010,51601020,41604010,41704010,41901010,31104020,51701010',
  NYJ: '41104010,51101011,41901020,51601010,41903010,11201110,51101010,12525110,51601010,50604021,51606011,51105010,51104010,50605020,41903010,41104010',
  PHI: '41104020,50103020,51101011,51900010,11215110,-,30205010,02225310,51604020,51104010,10003110,51104000,51101010,01320300,31105010,51104010',
  PIT: '13261130,41205010,51104020,31204110,11225310,60604010,12205110,00134310,11211100,30205010,51905010,11224110,50104020,51700020,41604010,51104010',
  SF: '11210100,01244310,30205010,21325110,00555320,11911110,50105010,30105010,11214120,61101010,41903020,51605010,51901010,51601010,41101010,51704010',
  SEA: '11234120,31200110,41104010,01345310,11921110,31204010,51103010,31205010,41605010,51104010,41705010,00920110,51104010,41401020,31105010,51901010',
  TB: '11215110,51603020,41104010,31903010,11221110,00554310,30904110,00232310,40104010,51701010,00544320,51104010,31923110,51901022,31904010,51604012',
  TEN: '51601020,41104000,41604010,51904010,01220110,11214110,00224310,50105010,50105010,40105010,51604010,01142310,51705020,31104010,31105010,51604010',
  WAS: '41703010,51603020,51104010,51604010,51601010,11214110,50001000,12525110,40204010,51104010,11203110,41101010,51105010,41703000,51703010,51104010',
};
const COACH_FACE = {
  "Nathaniel Hackett": "411051150",
  "Tommy Rees": "3220511c0",
  "Declan Doyle": "210001300",
  "Pete Carmichael Jr.": "212021140",
  "Brad Idzik": "2116211d1",
  "Press Taylor": "5110311d2",
  "Dan Pitcher": "412041140",
  "Travis Switzer": "212441140",
  "Klayton Adams": "4211511d4",
  "Davis Webb": "321651152",
  "Drew Petzing": "2110311d0",
  "Adam Stenavich": "3116211d3",
  "Nick Caley": "5120511c0",
  "Jim Bob Cooter": "610001300",
  "Grant Udinski": "111001196",
  "Eric Bieniemy": "110031180",
  "Andrew Janocko": "310131100",
  "Mike McDaniel": "213201100",
  "Nate Scheelhaase": "3116211d2",
  "Bobby Slowik": "511001116",
  "Wes Phillips": "2106511c0",
  "Josh McDaniels": "4111311d4",
  "Doug Nussmeier": "4111111d4",
  "Matt Nagy": "3111411d3",
  "Frank Reich": "312601040",
  "Sean Mannion": "212111180",
  "Brian Angelichio": "412251180",
  "Klay Kubiak": "412051100",
  "Brian Fleury": "110001100",
  "Zac Robinson": "5124411c0",
  "Brian Daboll": "610621180",
  "David Blough": "311021190",
  "Nick Rallis": "310001180",
  "Jeff Ulbrich": "511001192",
  "Anthony Weaver": "3100311c0",
  "Jim Leonhard": "111641196",
  "Ejiro Evero": "510001300",
  "Dennis Allen": "412021100",
  "Al Golden": "1124411c0",
  "Mike Rutenberg": "1120411c06",
  "Christian Parker": "3100511c0",
  "Vance Joseph": "212601040",
  "Kelvin Sheppard": "3111311d3",
  "Jonathan Gannon": "512001180",
  "Matt Burke": "311001116",
  "Lou Anarumo": "211121194",
  "Anthony Campanile": "611021192",
  "Steve Spagnuolo": "3110511d3",
  "Rob Leonard": "6110411d2",
  "Chris O'Leary": "211441111",
  "Chris Shula": "112031120",
  "Sean Duggan": "111121190",
  "Brian Flores": "212451140",
  "Zak Kuhr": "1121411006",
  "Brandon Staley": "111401194",
  "Dennard Wilson": "211401194",
  "Brian Duker": "3110010d3",
  "Vic Fangio": "212031180",
  "Patrick Graham": "411151194",
  "Raheem Morris": "312021180",
  "Aden Durde": "3121411a0",
  "Todd Bowles": "112021180",
  "Gus Bradley": "311631192",
  "Daronte Jones": "211001013",
};
const decodeFace = c => {
  const d = i => parseInt(c[i], 16);
  return { skin: d(0), shape: d(1), hair: d(2), hc: d(3), facial: d(4), eyes: d(5), expr: d(6), acc: d(7), cap: c.length > 8 ? d(8) : 0, bc: c.length > 9 && c[9] !== 'x' ? d(9) : d(3) };
};
const faceWPick = (r, w) => { let t = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((t -= w[i]) < 0) return i; return w.length - 1; };
// --- face extras (looks only) new traits, small ints on the face object (saved with it), filled ONCE per face by faceMore from a hash of the
// player's name (made-up faces: from makeFace's own random stream); a missing one is derived from the face's own fields (faceDer), so old saves
// and coach faces never break. Headshot players only get neutral features + eye black (no invented hair, scars or tattoos): hair extras (hx) are
// for made-up faces only (f.mk). brow 0 thin / 1 thick / 2 arched / 3 flat | eyeSh 0 round / 1 narrow / 2 hooded / 3 wide-set | nose 0-4 |
// mo 0 by expression / 1 smirk / 2 gap-tooth grin / 3 mouthguard bite | frk 0 none / 1 freckles / 2 dimples / 3 cheek shadow | hx 0 / 1 fade lines /
// 2 mohawk / 3 bun / 4 twists | jaw 0 slim / 1 / 2 thick (PHYS weight) | ln 0-2 forehead lines, gr grey temples (BIO age) | eb eye black 0 none /
// 1 strips / 2 smeared / 3 sticker / 4 triangles / 5 one side (players only, portraits only) | stud = earring studs instead of hoops.
// added (same rule, appended picks): eyeSh 4-8, brow 4-6, nose 5-7, frk 4-6 (scars made-up only), hv (a variant of HIS OWN hair family, every
// face), lip, ear (cauliflower weighted to OL / DL; filled once the group is known), chin, bag (age), tat (made-up only). Old hx 1 / 3 / 4 read as
// variants where they fit (hvOld). Coordinators: coachGear (gear styles from the name). Drawing: drawAvatar0 (hair behind the head -> ears / head ->
// eyes, brows, nose, marks -> beards -> chin patches -> mouth -> mustache -> hair on top (cap / stubble / loc / braid / curl helpers) -> what hangs
// below a hat -> hats -> glasses, headset (rides over hairTop / hatTop), earrings, extras, mouth items). New drawn field = add it to FACE_KEYS.
const FACE_MORE = { eb: 0.21, ebW: { LB: 2.1, CB: 2.1, S: 2.1, WR: 1.7, RB: 1.7, QB: 0.6, TE: 0.9, DL: 1, OL: 0.4, K: 0.08 },   // eye black: share x group weight
  ebKinds: [5, 1.4, 2, 1.3, 0.35], ebSmearDef: 3,   // strips / smeared / sticker / triangles / one side (rare); smeared x this on defenders
  heavy: 270, slim: 200, old: 32, older: 36, pen: 0.55 };   // jaw by weight (lb), forehead lines / grey by age; pen = width share of the uneven second pencil pass
// On-field gear (looks only): small ints rolled once from his name (gearFill, its own seeded stream), packed into f.gear on his face (saved with it)
// and copied to the on-field man as one int p.gear (+ the portrait's eye black f.eb), drawn by plArm / drawLeg / dpUpperBody / drawPlayer0.
// Kinds, 0 = the kit look: glove 0 kit / bare / white / black / two-tone; wrist 0 / tape one / tape both / band one / band both; sleeve 0 / one / both,
// sleeveC team / black / white; tat 0 / forearm / upper arm / both; cleat 0 kit / white / black / high-top spat; towel; visor 0 / clear / smoke.
// grp = a group's weight on every non-zero kind (missing / 0 = never rolled, no field eye black): other groups are one number away.
const GEAR = { keys: ['glove', 'wrist', 'sleeve', 'sleeveC', 'tat', 'cleat', 'towel', 'visor', 'eb'],
  bits: { glove: [0, 3], wrist: [3, 3], sleeve: [6, 2], sleeveC: [8, 2], tat: [10, 2], cleat: [12, 2], towel: [14, 1], visor: [15, 2], eb: [17, 3], towelC: [20, 1], patch: [21, 1], chain: [22, 1], cleatH: [23, 1], sleeveT: [24, 1], towelC2: [25, 1], towelX: [26, 3] },
  // CAREER sticker items past the first word: their own int f.gy (never rolled), read by gearOf / gearSet, on the field as p.gearY (drawPlayer's GEAR_Y)
  ybits: { cleatX: [0, 2], visorG: [2, 1], sleeveX: [3, 2], pass: [5, 1], patchX: [6, 2], title: [8, 5], foil: [13, 3], decS: [16, 1], decF: [17, 1], decG: [18, 1], brace: [19, 2], chainS: [21, 4], towelS: [25, 3], patchL: [28, 3] },   // (decS / decF / decG: old saves' decals, moved once into f.gz's spots by gzRaw)   // (chainS: the CHAIN row's style past THIN GOLD; towelS: the towel's style; patchL: the PATCH row's patches past the captain's C / GOLD C / FOUNDER)   // (brace: a CAREER injury's look for the season, 1 = knee brace, 2 = taped forearm)
  // HELMET (CAREER picks; 0 = his team issue: shell / mask rolled from his name by group in gzRoll, cap / decals / stripe / chin strap plain): their own int f.gz, on the field p.gearZ
  zbits: { shell: [0, 3], mask: [3, 3], maskC: [6, 3], cap: [9, 3], dec1: [12, 4], dec2: [16, 4], dec3: [20, 4], stripe: [24, 2], chin: [26, 2], visorT: [28, 2] },   // (visorT: a CAREER visor tint past the 2-bit visor, 1 red / 2 purple / 3 blue; 0 = the plain visor field, so old saves read the same)
  shells: ['CLASSIC', 'FLEX', 'VENT', 'PLATE', 'BUCKET', 'LEATHER'], masks: ['OPEN', 'WIRE', 'TWO BAR', 'CAGE', 'BULL', 'KICKER'],   // (drawn by 07's HELM; f.gz holds 1-up indices)
  shellW: [5, 4, 2, 2, 0.4, 0], heavy: 320,   // (rolled shells: LEATHER never; heavy = a lineman's weight from which a BULL cage is twice as likely)
  maskW: { QB: [2, 5, 1, 0, 0, 0], WR: [5, 2, 1.5, 0, 0, 0], CB: [5, 2, 1.5, 0, 0, 0], S: [5, 1.5, 2, 0, 0, 0], RB: [1.5, 0.5, 5, 1, 0.3, 0], TE: [1, 0, 5, 1.5, 0.4, 0],
    LB: [1, 0, 5, 2, 0.6, 0], OL: [0, 0, 1, 5, 2, 0], DL: [0, 0, 1.2, 5, 2, 0], K: [0.5, 1, 0, 0, 0, 5] },
  xkeys: ['towelC', 'patch', 'chain', 'cleatH', 'sleeveT', 'towelC2', 'towelX'], xAt: 20,   // (towelX: a towel colour from col.towel, 1-up; 0 = white / team by towelC)   // (towelC2: the towel row's TEAM 2, with towelC on)   // (CAREER reward items: kept in f.gx, never rolled for anyone)
  grp: { QB: 1, WR: 1, RB: 1, TE: 1, CB: 1, S: 1, LB: 1, OL: 1, DL: 1, K: 1 },
  odds: { glove: [5, 1.2, 1, 1.2, 0.8], wrist: [5, 1.2, 1.6, 1, 1.2], sleeve: [6, 1.6, 0.9], sleeveC: [2, 1.4, 1], tat: [6, 1.4, 1, 1.2],
    cleat: [5, 1.5, 1.2, 0.7], towel: [5, 1.3], visor: [6, 0.8, 1] },
  by: { QB: { glove: [5, 3, 0.6, 0.8, 0.4], towel: [5, 2], visor: [7, 0.6, 0.5] }, WR: { glove: [2, 0.2, 1.4, 1.8, 1.6], sleeve: [4, 1.8, 1.2] } },   // a group's own weights for an item
  col: { white: '#ffffff', black: '#151517', tat: 'rgba(24,14,20,0.85)', eb: '#121212', gold: '#e0b021', goldArm: '#f7c71c', goldShoe: '#e8b923', edge: 'rgba(24,20,16,0.9)',
    towel: ['#151517', '#c62828', '#1f4fa8', '#e0b021', '#2e8b57', '#ef7fb0', '#f08a24'] } };   // (towelX 1..7: black, red, blue, gold, green, pink, orange)
const GEAR_INK = {};   // (a colour -> dark or white ink that reads on it, worked out once a colour)
function gearInk(c) { let v = GEAR_INK[c]; if (v) return v; const n = parseInt(String(c).slice(1, 7), 16) || 0, l = 0.3 * (n >> 16 & 255) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); v = GEAR_INK[c] = l > 140 ? '#18181a' : '#ffffff'; return v; }
const gearBit = (v, k) => { const b = GEAR.bits[k]; return (v >> b[0]) & ((1 << b[1]) - 1); };
// his packed gear (roster entry s): f.gear once rolled / picked, else a roll for a geared group (stored on the face), else 0; + f.eb for the field
function gearFill(s, grp) {
  if (!s) return 0;
  const f = s.face, gw = GEAR.grp[grp || s.group] || 0;
  let v = f && f.gear != null ? f.gear : null;
  if (v == null) {
    if (!gw) return 0;
    const name = s.name || s.short || '';
    let h = [...name].reduce((t, ch) => (t * 37 + ch.charCodeAt(0)) % 2147483647, 7919) + 104729;
    const rr = () => (h = (h * 16807 + 11) % 2147483647) / 2147483647, by = GEAR.by[grp || s.group] || {};
    v = 0;
    for (let i = 0; i < GEAR.keys.length - 1; i++) {
      const k = GEAR.keys[i], w = (by[k] || GEAR.odds[k]).map((x, j) => j ? x * gw : x);
      v |= faceWPick(rr, w) << GEAR.bits[k][0];
    }
    if (f) f.gear = v;
  }
  return v | (f ? (Math.min(7, f.eb | 0) << GEAR.bits.eb[0]) | ((f.gx | 0) << GEAR.xAt) : 0);
}
// the CAREER creator's hooks: gearOf(p) = { glove, wrist, ... eb } of a roster entry or on-field man; gearSet(p, key, v) = pick one kind
const gearY = s => (s && s.face && s.face.gy) | 0, gearYBit = (v, k) => { const b = GEAR.ybits[k]; return (v >> b[0]) & ((1 << b[1]) - 1); };
function gearOf(p) { const s = p && (p.src || p), z = gzRaw(s), v = gearFill(s), y = gearY(s), o = {}; for (const k of GEAR.keys) o[k] = gearBit(v, k); for (const k of GEAR.xkeys) o[k] = gearBit(v, k); for (const k in GEAR.ybits) o[k] = gearYBit(y, k); for (const k in GEAR.zbits) o[k] = gzBit(z, k); return o; }
function gearSet(p, key, v) {
  const s = p && (p.src || p), yb = GEAR.ybits[key], b = GEAR.bits[key], zb = GEAR.zbits[key], f = s && s.face;
  if (f && zb) { const m = ((1 << zb[1]) - 1) << zb[0]; f.gz = (gzRaw(s) & ~m) | ((v << zb[0]) & m); if (p.src) p.gearZ = gearZ(s); return; }
  if (f && yb) { const m = ((1 << yb[1]) - 1) << yb[0]; f.gy = ((f.gy | 0) & ~m) | ((v << yb[0]) & m); if (p.src) p.gearY = f.gy; return; }
  if (!f || !b) return;
  if (key === 'eb') f.eb = v | 0;
  else if (GEAR.xkeys.includes(key)) { const m = ((1 << b[1]) - 1) << (b[0] - GEAR.xAt); f.gx = ((f.gx | 0) & ~m) | ((v << (b[0] - GEAR.xAt)) & m); }
  else { const m = ((1 << b[1]) - 1) << b[0]; f.gear = ((gearFill(s) & ((1 << GEAR.bits.eb[0]) - 1)) & ~m) | ((v << b[0]) & m); }
  if (p.src) p.gear = gearFill(s);
}
// the helmet int: gzRaw = f.gz as picked (an old save's decal bits in f.gy moved once into the first DECAL spots), gearZ = with a rolled shell / mask in any 0 slot
const gzBit = (v, k) => { const b = GEAR.zbits[k]; return (v >> b[0]) & ((1 << b[1]) - 1); };
function gzRaw(s) {
  const f = s && s.face; if (!f) return 0;
  const old = (f.gy | 0) & (7 << 16);
  if (old) { let z = f.gz | 0, at = 12; for (let i = 0; i < 3; i++) if (old & (1 << (16 + i))) { while (at <= 20 && ((z >> at) & 15)) at += 4; if (at <= 20) { z |= (i + 1) << at; at += 4; } } f.gz = z; f.gy &= ~(7 << 16); }
  return f.gz | 0;
}
function gzRoll(name, grp, wt, num) {   // { shell, mask } 1-up packed like f.gz: a hash of his name (or number), never Math.random
  let h = [...String(name || num || '')].reduce((t, ch) => (t * 41 + ch.charCodeAt(0)) % 2147483647, 7907) + 15485863;
  const rr = () => (h = (h * 16807 + 11) % 2147483647) / 2147483647, mw = GEAR.maskW[grp] || GEAR.maskW.WR;
  const sh = faceWPick(rr, GEAR.shellW), m = faceWPick(rr, wt >= GEAR.heavy && (grp === 'OL' || grp === 'DL') ? mw.map((x, i) => i === 4 ? x * 2 : x) : mw);
  return (sh + 1) | ((m + 1) << 3);
}
function gearZ(s, grp, num) {
  let z = gzRaw(s);
  if (!(z & 7) || !(z & 0x38)) { const r = gzRoll(s && (s.name || s.short), grp || (s && s.group), s && s.wt, num); if (!(z & 7)) z |= r & 7; if (!(z & 0x38)) z |= r & 0x38; }
  return z;
}
const faceDer = f => ((f.skin * 7 + f.shape * 13 + f.hair * 17 + f.hc * 19 + f.facial * 23 + f.eyes * 29 + f.expr * 31 + (f.acc | 0) * 37 + 5) * 2654435761) >>> 0;
function faceMore(f, name, grp, p, r) {
  if (!f) return f;
  let h = name ? [...name].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) % 2147483647, 17) : (faceDer(f) % 2147483646) + 1;
  const rr = r || (() => (h = (h * 16807 + 11) % 2147483647) / 2147483647), M = FACE_MORE, pl = grp && grp !== 'COACH', sd = skD(f.skin), co = grp === 'COACH' || f.co;
  if (f.brow == null) f.brow = faceWPick(rr, [4, 3, 2, 3, 1.5, f.mk ? 0.5 : 0, 0.3]);
  if (f.eyeSh == null) f.eyeSh = faceWPick(rr, [5, 2, 2, 2, 1, 1.5, 1, 1, 0.8]);
  if (f.nose == null) f.nose = faceWPick(rr, [3, 3, 3, 2, 2, 1.5, sd >= 4 ? 2 : 0.8, 0.5]);
  if (f.mo == null) f.mo = faceWPick(rr, [12, 2, 1, pl ? 1.3 : 0]);
  if (f.frk == null) f.frk = faceWPick(rr, [7, sd <= 2.2 ? 1.6 : 0, 1.3, 1.2, 0.9, f.mk ? 0.5 : 0, f.mk ? 0.4 : 0]);   // (scars: made-up faces only)
  if (f.stud == null) f.stud = rr() < 0.4 ? 1 : 0;
  if (f.hx == null) f.hx = f.mk ? faceWPick(rr, [7, [1, 2, 8, 9].includes(f.hair) ? 2.2 : 0, f.hair <= 1 && !f.hc ? 0.8 : 0, f.hair === 5 ? 1.5 : 0, [2, 9].includes(f.hair) ? 1.2 : 0]) : 0;
  if (f.jaw == null && p && p.wt) f.jaw = p.wt >= M.heavy ? 2 : p.wt <= M.slim ? 0 : 1;
  if (f.ln == null && p && p.age) f.ln = p.age >= M.older ? 2 : p.age >= M.old ? 1 : 0;
  if (f.gr == null && p && p.age) f.gr = p.age >= M.older && f.hc !== 6 && f.hair > 0 && rr() < 0.45 ? 1 : 0;
  if (f.eb == null && grp) {
    if (!pl) f.eb = 0;
    else { const def = ['LB', 'CB', 'S', 'DL'].includes(grp); f.eb = rr() < Math.min(0.9, M.eb * (M.ebW[grp] ?? 1)) ? 1 + faceWPick(rr, M.ebKinds.map((k, i) => i === 1 && def ? k * M.ebSmearDef : k)) : 0; }
  }
  // (appended so the older picks above keep their values): hair variant inside his own family, lips, ears, chin, eye bags, neck tattoo
  if (f.hv == null) { const o = hvOld(f); if (o != null) f.hv = o; else { const old = co || (p && p.age >= M.old), w = (HV_W[f.hair] || [1]).map((v, i) => (f.hair === 0 && i === 2) || (f.hair === 2 && i === 4) ? v * (old ? 2 : p && p.age && p.age < 28 ? 0 : 0.2) : v); f.hv = faceWPick(rr, w); } }
  if (f.lip == null) f.lip = faceWPick(rr, sd >= 4 ? [1, 3, 3] : [2.5, 3, 1.2]);
  if (f.ear == null && (grp || f.co)) f.ear = faceWPick(rr, [2, 6, 2, grp === 'OL' || grp === 'DL' ? 1.4 : pl ? 0.25 : 0]);   // (cauliflower ears: mostly linemen)
  if (f.chin == null) f.chin = faceWPick(rr, [7, 1.3, 1.2, f.jaw === 2 ? 2 : 1]);
  if (f.bag == null) f.bag = p && p.age ? (p.age >= M.older ? 2 : p.age >= M.old + 2 ? 1 : 0) : co ? faceWPick(rr, [3, 3, 2]) : 0;
  if (f.tat == null) f.tat = f.mk ? faceWPick(rr, [co ? 30 : 14, 1, 1]) : 0;
  if (f.gear == null && name && GEAR.grp[grp]) gearFill({ face: f, name }, grp);   // (on-field gear: rolled here too, so the portrait has it before his first game)
  return f;
}
// --- aging (v0.66): staff ages read from their looks, and a yearly "picture day" that moves the age marks UP (never down) ---
// gr: 0 none / 1 grey temples (as before) / 2 salt and pepper / 3 grey / 4 white (coaches only); the beard runs one grey level ahead. Genes from the
// name (agingGenes): when he greys (early / normal / late / never), whether his hairline goes and when, how much he weathers. Marks set here are
// remembered in f.ag (the stage's target), so a value lowered by hand in the coach creator stays until his next stage. f.hv0 = his first hair variant.
const AGING = {
  base: { oc: 44, dc: 44, so: 38, sd: 38, to: 36, td: 36, hc: 46, me: 40 },   // a staff member's starting age by role, before what his face shows
  mark: { ln: 4, gr: 5, bag: 2, greyHair: 8, whiteHair: 14, recede: 5, gl: 2 },   // years added per mark (gr per level; grey / white hair colour, receding hairline, glasses)
  spread: 4, min: 28, max: 70,   // name-hash spread (+-), clamp
  stages: {   // ages each level is reached at (genes shift them); players keep faceMore's 32 / 36 anchors, coaches run older
    pl: { ln: [32, 36], bag: [34, 36], gr: [36, 41, 47], first: 29 },   // first = the earlier "first lines" a weathered man gets
    co: { ln: [40, 50], bag: [44, 54], gr: [42, 50, 58, 66], gl: 52, jaw: 60 },
  },
  greyK: { early: -5, normal: 0, late: 6 }, greyW: [2, 5, 2, 1],   // early / normal / late / never (weights)
  recede: 0.45, recedeAt: { pl: [31, 37], co: [42, 58] },   // share whose hairline goes, and the age range it goes in
  weather: [0.75, 1.3],   // how fast lines / bags come (x the years past each stage)
  glOdds: 0.55, jawOdds: 0.3,   // coaches: share who need glasses late / get a heavier jaw
};
// player decline + longer careers (engine in 09-season `// --- player decline`). SETTINGS.decline 'off' | 'on' (none = on; old 'mine' / 'league' = on), per save.
// Mileage p.mi (0-999) = how hard his body has been used; age past his position's prime end decides when decline may start, mileage how fast.
const DECLINE = {
  prime: 30,                 // prime end = this + RETIRE_POS[group] (+ KICKER_LATE for K): RB 27, CB 28, QB 33, K 36
  mi: { game: 1, hurtK: 1.5, sat: 0.5, med: 0.08, tr: 0.1, max: 999,   // a full game = game; x hurtK when he played under INJURY.whyCond; + sat a week out hurt; - med a Medical level / - tr a Bone Setter level
        cpuGame: 0.8, cpuStar: [4, 8, 12, 15, 16], seed: 11, seedK: [0.5, 0.75, 1, 1.15, 1.25] },   // other teams: x cpuGame a game on file (no file: cpuStar by stars); old saves seed (age - 22) x seed x seedK by stars
  roll: { base: 0.25, perYr: 0.1, miRef: 90, miK: 0.006, max: 0.92,   // chance a year past prime = base + perYr x (years past - 1), x (1 + miK x mileage over miRef)
          moraleK: [1.3, 0.7], condK: [[80, 0.9], [60, 1], [0, 1.15]],   // morale 0 -> 100 = x 1.3 -> 0.7; season-average condition band
          loss: [1, 2], yrMax: 3, kK: 0.25, paidK: 0.4,   // attribute points lost a hit (+1 past miRef mileage, cap yrMax); the ceiling follows
          phys: ['spd', 'str', 'agi', 'sta', 'bal', 'acc', 'pow'], never: ['awr', 'cov', 'poi'] },   // physical first; awareness-type never
  rust: { weeks: 6, pts: [1, 2], game: 0.6, week: 0.25 },   // out 6+ weeks: a -1 / -2 dip on every attribute (like condShift), worn off a game played / a week
  force: null,               // test: 'roll' = every eligible player rolls a hit, 'letter' = the retirement letter shows every tab
  ext: {                     // longer careers (extOptions / retireShift): years taken off his retire age, odds, costs
    ring: 1, rec: 1, mentor: 0.75,           // automatic (yours + 'league' CPU): ring chasing (made the playoffs, no title with this team), near a career record, mentoring a kid
    top: 0.35, topStars: 3.5, topAge: 32,    // just won the Paper Bowl: this share of old stars go out on top (retire age past topAge)
    recNear: 1,                              // a career record within this many seasons of his pace
    mentorGap: 3, mentorGrow: 0.15, mentorMi: 0.5,   // kid at least mentorGap years younger with a higher ceiling; his growth x (1 + mentorGrow); the mentor's mileage x mentorMi
    oneMore: { cost: [3, 5, 8, 12, 16], base: 0.35, morale: 0.4, starter: 0.15, team: 0.3, max: 0.9 },   // credits by stars; odds = base + morale (-0.5..+0.5 x) + starter + team win% x
    farewell: { stars: 4, yrs: 8, odds: 0.35, morale: 6 },   // offered before the season to a 4+ star or 8+ years with you whose retire odds are at least `odds`; team morale + this
    lon: { max: 2, xp: [60, 90, 130, 180, 240] },   // LONGEVITY PROGRAM: bank XP by stars for one year off his retire age, max 2
    unret: { stars: 3, yrs: 1, weeks: 6, odds: 0.12, pay: 0.6 },   // a 3+ star gone within a year phones (odds a week) on a 6+ week injury at his spot; salary = his ask x pay, 1 year
  },
  ask: true,                 // your retirees wait for the retirement letter (dlLettersShow); false = they go at once
};
// development types (offTick's growth): each player is one, from a hash of his name (devType, no saved field). Potential is his best case:
// share of the league, x the yearly growth share, odds a year gives nothing (late = before lateAge, then lateK to lateEnd), close = room he closes in one go
// playstyles (SETTINGS.playstyle per save, settings row next to difficulty): how the game FEELS, the same for both teams. Difficulty decides who wins.
// Each key is an x at its hook (CLASSIC has none = 1: today's game). Online, the tutorial, the cold open, camps and practice always play CLASSIC (styleNow).
// moves = break-tackle / move win odds and windows, aiMoves = how often the computer tries one, iconic = iconic miss reels, pursuit = pursuit angle error,
// jump = jump-ball catches AND picks, reel = highlight bar + the replays' big-gain bar, injWk = weeks out, celeb = celebration odds, wear = stamina drain + in-play fade, inj = injury odds, flags = penalties,
// wx = extreme weather's effects (pulled toward 1), turn = fumbles + pick odds, runoff = clock between plays, shots / go = the sheet's deep calls / 4th-down tries,
// blitz = the DC's blitz share, sim = simmed drives' gains (wider scores)
const STYLE = {
  ARCADE: { moves: 1.25, aiMoves: 1.35, iconic: 2.5, pursuit: 1.3, jump: 1.15, reel: 0.7, celeb: 1.5, wear: 0.6, inj: 0.6, injWk: 0.6, flags: 0.15, wx: 0.4, turn: 1.3, runoff: 0.6, shots: 1.4, go: 1.6, blitz: 1.25, sim: 1.3 },
  CLASSIC: {},
  SIM: { moves: 0.85, aiMoves: 0.9, iconic: 0.35, pursuit: 0.75, jump: 0.8, reel: 1.5, celeb: 0.6, shots: 0.9, go: 0.85 },
  // ARCADE close games, play calling only (no ratings, speed or dice by score): the offense that trails takes shots / goes for it (x 1 + trail), the one
  // that leads goes conservative (x 1 - lead); the defense blitzes more when the offense leads (x 1 + blitz) and less when it trails (x 1 - soft)
  close: { trail: 0.5, lead: 0.35, blitz: 0.5, soft: 0.3 },
};
const STYLES = ['ARCADE', 'CLASSIC', 'SIM'], STYLE_TXT = { ARCADE: 'ARCADE', CLASSIC: 'CLASSIC', SIM: 'SIMULATION' };
const styleNow = () => { const s = SETTINGS.playstyle; return (s === 'ARCADE' || s === 'SIM') && oxLive() && !ONL.on && !pracLive() ? s : 'CLASSIC'; };   // (runtime only)
const styleX = key => { const v = STYLE[styleNow()][key]; return v == null ? 1 : v; };
// ARCADE: x on the offense's shot / 4th-down calls from its deficit (trail > 0 = behind); 1 in the other styles
const styleClose = trail => styleNow() !== 'ARCADE' || !trail ? 1 : trail > 0 ? 1 + STYLE.close.trail : 1 - STYLE.close.lead;
const GROW = {
  types: [['bust', 0.1], ['slow', 0.2], ['steady', 0.5], ['late', 0.2]],
  k: { bust: 0.25, slow: 0.5, steady: 1, late: 0.3 }, zero: { bust: 0.55, slow: 0.3, steady: 0.05, late: 0.35 },
  lateAge: 25, lateEnd: 29, lateK: 0.35, lateZero: 0.05, close: 3, closeOf: ['steady', 'late'],
  playK: 0.4, moodK: 0.3, spot: 0.12,   // a full season played = x (1 + playK / 2 .. 1 - playK / 2) on the zero odds; morale the same for yours; a trainer star = spot odds a year to read one of yours
  word: { bust: 'BUST RISK', slow: 'SLOW GROWER', steady: 'STEADY', late: 'LATE BLOOMER' },
};
const ageHash = (s, salt) => { let h = 2166136261 ^ salt; for (const ch of String(s || '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };
function agingGenes(f, name) {   // his own clock, from his name (or the face itself when nameless)
  const key = name || String(faceDer(f)), A = AGING, w = A.greyW, tot = w.reduce((a, b) => a + b, 0);
  let g = ageHash(key, 1) * tot, gi = 0; while (gi < w.length - 1 && g >= w[gi]) g -= w[gi++];
  const kind = pl => { const [a, b] = A.recedeAt[pl]; return a + ageHash(key, 3) * (b - a); };
  return { grey: ['early', 'normal', 'late', 'never'][gi], recede: ageHash(key, 2) < A.recede, recedeAt: kind, weather: A.weather[0] + ageHash(key, 4) * (A.weather[1] - A.weather[0]), gl: ageHash(key, 5) < A.glOdds, jaw: ageHash(key, 6) < A.jawOdds };
}
function staffAge(f, role, name) {   // a staff member / coach with no age yet: a base by role + years for what his face already shows
  const A = AGING, M = A.mark; let a = A.base[role] ?? A.base.oc;
  if (f) {
    a += (f.ln | 0) * M.ln + (f.gr | 0) * M.gr + (f.bag | 0) * M.bag;
    if (f.hc === 6 || f.hc === 7) a += M.greyHair; else if (f.hc === 8) a += M.whiteHair;
    const hv = hvOf(f); if ((f.hair === 0 && hv === 2) || (f.hair === 2 && hv === 4) || f.hl === 3) a += M.recede;
    if (f.gl ?? (f.acc & 4 ? 1 : 0)) a += M.gl;
  }
  a += Math.round((ageHash(name || (f ? faceDer(f) : role), 7) * 2 - 1) * A.spread);
  return Math.max(A.min, Math.min(A.max, Math.round(a)));
}
const staffAged = (o, role) => { if (o && o.age == null) o.age = staffAge(o.face, role, o.name); return o; };
function faceAge(f, age, name, kind = 'pl') {   // once a year (offTick / hireOffseason / ageStaffYear); kind 'pl' player, 'co' staff / coaches
  if (!f || !age) return f;
  const A = AGING, S = A.stages[kind === 'pl' ? 'pl' : 'co'], G = agingGenes(f, name), made = !!f.mk || kind !== 'pl';
  f.ag = f.ag || {};
  const raise = (k, t) => { if (t > (f.ag[k] ?? 0)) { f[k] = Math.max(f[k] | 0, t); f.ag[k] = t; } };   // (only when his stage moved past the last one set: a hand-lowered value stays)
  const lvl = (ages, a) => ages.reduce((n, s) => n + (a >= s ? 1 : 0), 0);
  const wa = S.ln[0] + (age - S.ln[0]) * G.weather;   // (weathered men line up faster)
  raise('ln', Math.min(2, Math.max(lvl(S.ln, wa), S.first && G.weather > 1.15 && age >= S.first ? 1 : 0)));
  raise('bag', Math.min(2, lvl(S.bag, S.bag[0] + (age - S.bag[0]) * G.weather)));
  if (G.grey !== 'never' && f.hc !== 6 && f.hc !== 7 && f.hc !== 8 && f.hair > 0) raise('gr', Math.min(kind === 'pl' ? 3 : 4, lvl(S.gr, age - A.greyK[G.grey])));
  if (G.recede) {   // the hairline: the receding variant of HIS OWN family (headshot players: only where faceMore already allows one)
    if (f.hv0 == null) f.hv0 = hvOf(f);
    if (age >= G.recedeAt(kind === 'pl' ? 'pl' : 'co')) {
      if (f.hair === 2 && hvOf(f) !== 4) { f.hv = 4; f.ag.hv = 1; }
      else if (made && [1, 3, 5, 9].includes(f.hair) && f.hl == null) { f.hl = 3; f.ag.hl = 1; }
    }
  }
  if (kind !== 'pl') {
    if (G.gl && age >= S.gl && !(f.gl ?? (f.acc & 4 ? 1 : 0)) && !f.ag.gl) { f.gl = 6; f.acc = (f.acc | 0) | 4; f.ag.gl = 1; }   // (readers)
    if (G.jaw && age >= S.jaw && (f.jaw ?? 1) < 2 && !f.ag.jaw) { f.jaw = (f.jaw ?? 1) + 1; f.ag.jaw = 1; }
    if (age >= S.bag[1] + 6) raise('bag', 2);
  }
  return f;
}
const faceYoung = f => {   // his rookie photo: the same face before the years (no stored copy)
  if (!f) return f;
  const g = { ...f, ln: 0, gr: 0, bag: 0 }, a = f.ag || {};
  if (f.hv0 != null) g.hv = f.hv0;
  if (a.hl) delete g.hl;
  if (a.gl) { g.gl = 0; g.acc = (f.acc | 0) & ~4; }
  if (a.jaw) g.jaw = Math.max(0, (f.jaw ?? 1) - 1);
  return g;
};
// a made-up face (r = a random function): players without a headshot, and a random coach (+ his gear: hat, glasses, headset, mouth, outfit, extras)
function makeFace0(r, coach = false) {
  const skin = faceWPick(r, [3, 5, 6, 8, 9, 11, 7, 3, 3, 3, 3, 2]), sd = skD(skin), light = sd <= 2.2;
  const hair = faceWPick(r, coach ? [18, 9, 30, 22, 3, 3, 2, 2, 1, 7] : [3, 30, 20, 5, 8, 2, 12, 5, 5, 10]);
  const hc = light ? faceWPick(r, coach ? [3, 3, 4, 3, 2, 1, 4, 3, 1.5, 0.5, 0, 0] : [3, 4, 5, 4, 3, 1, 0, 0, 0, 0.6, 0.15, 0.15])
                   : faceWPick(r, coach ? [8, 1, 0, 0, 0, 0, 3, 3, 1.5, 0, 0, 0] : [10, 1.5, 0.3, 0, 0, 0, 0, 0, 0, 0.1, 0.12, 0.12]);
  let acc = 0, cap = 0, bc = hc;
  const F = { skin, shape: faceWPick(r, [4, 4, 3, 2]), hair, hc,
    facial: faceWPick(r, coach ? [30, 10, 8, 8, 18, 16, 2, 2, 1.5, 1.5, 1, 1.5, 1, 0.3] : [10, 3, 1, 2, 1.6, 0.8, 0.1, 1.2, 0.5, 0.15, 0.1, 0.6, 1.2, 0.05]),   // (players: clean-shaven most often, heavy beards rare)
    eyes: faceWPick(r, sd >= 4 ? [6, 4, 0, 0, 0, 0, 0, 1] : [1, 4, 2, 4, 2, 1, 1.4, 1.4]), expr: faceWPick(r, [30, 30, 22, 18]), acc, cap, bc, mk: 1 };
  if (r() < (coach ? 0.02 : 0.08) && hair > 0) F.tip = 1 + faceWPick(r, [4, 1.5, 1, 1]);
  if (coach) {
    F.co = 1;
    if (hc < 6 && r() < 0.22) F.bc = r() < 0.5 ? 6 : 7;   // (grey beard, dark hair)
    F.gl = r() < 0.5 ? 1 + faceWPick(r, [4, 2, 1.5, 2, 1.2, 1]) : 0; if (F.gl) acc |= 4;
    F.hs = r() < 0.55 ? (r() < 0.8 ? 1 : 2) : 0; if (F.hs) acc |= 8;
    F.hat = r() < 0.45 ? 1 + faceWPick(r, [3, 4, 2, 0.8, 1.2, 0.6]) : 0; if (F.hat === 1) acc |= 1;
    F.cap = cap = faceWPick(r, [3, 2, 3, 2, 2, 0.5, 2, 3]);   // (the last = the team colour)
    F.mth = faceWPick(r, [10, 1, 1.2, 0.8, 1]); F.fit = faceWPick(r, [3, 3, 0.6, 3, 3, 1.5, 1]);
    F.xt = (r() < 0.15 ? 1 : 0) | (r() < 0.25 ? 2 : 0) | (r() < 0.1 ? 4 : 0) | (r() < 0.08 ? 8 : 0);
    if (r() < 0.12) { acc |= 16; F.er = 1 + faceWPick(r, [2, 3, 1, 1, 0.5]); }
  } else { const a = r(); acc = a < 0.05 ? 1 : a < 0.08 ? 2 : 0; }
  F.acc = acc;
  return F;
}
const makeFace = (r, coach = false) => faceMore(makeFace0(r, coach), null, coach ? 'COACH' : null, null, r);   // (+ the face extras; eye black is filled later where the group is known)
// a coordinator card's face (COACH_FACE code) gets its gear styles from his name: the code's hat / glasses / headset stay on, only their style,
// the outfit, mouth item and extras are rolled (never his skin, hair family or beard)
function coachGear(f, name) {
  if (!f) return f;
  let h = [...(name || '')].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) % 2147483647, 29);
  const r = () => (h = (h * 16807 + 11) % 2147483647) / 2147483647;
  f.co = 1;
  if (f.gl == null) f.gl = f.acc & 4 ? 1 + faceWPick(r, [4, 2, 1.5, 2, 1.2, 1]) : 0;
  if (f.hs == null) f.hs = f.acc & 8 ? (r() < 0.8 ? 1 : 2) : 0;
  if (f.hat == null) f.hat = f.acc & 1 ? 1 + faceWPick(r, [3, 4, 2, 0.8, 1.2, 0.6]) : 0;
  if (f.mth == null) f.mth = faceWPick(r, [10, 1, 1.2, 0.8, 1]);
  if (f.fit == null) f.fit = faceWPick(r, [3, 3, 0.6, 3, 3, 1.5, 1]);
  if (f.xt == null) f.xt = (r() < 0.15 ? 1 : 0) | (r() < 0.25 ? 2 : 0) | (r() < 0.1 ? 4 : 0) | (r() < 0.08 ? 8 : 0);
  return faceMore(f, name, 'COACH');
}
for (const [team, s] of Object.entries(FACES)) ROSTER[team].forEach((p, i) => {
  const c = s.split(',')[i];
  if (c && c !== '-') p.face = decodeFace(c);
  else { let h = [...p.name].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) % 2147483647, 11); p.face = makeFace(() => (h = (h * 16807 + 11) % 2147483647) / 2147483647); }
  faceMore(p.face, p.name, p.group, p);   // (face extras from his name; age-based ones once BIO is in)
});
// the on-field look follows the roster-card face, so both show the same skin, hair and beard
for (const t of Object.keys(FACES)) for (const p of ROSTER[t]) {
  const f = p.face; if (!f) continue;
  p.look = { skin: faceSkin(f), hair: FACE_HAIRS[f.hc], beard: faceHasBeard(f) };
}
// head and shoulders in a circle, centred at (cx, cy), radius R; o = { shirt, trim, num, bg, expr (morale: 2 grin / 1 flat / 4 frown; the stored
// face is never changed), hurt (a band-aid doodle), sq (a rectangle crop for the yearbook photo, no circle) }
// cached: each face + size + options is drawn once into a small canvas (AV_CACHE, bounded, freed with freeCanvas) and blitted; the roster, trade and
// draft screens draw dozens a frame. drawAvatar0 = the real drawing (swaps the global ctx while it bakes, so it never reads ctx's font patch: HAND_FONT)
const AV_CACHE = new Map(), AV = { minPx: 6, maxPx: 300 };
let AV_B = 0;   // (bytes of AV_CACHE's faces: past CANVAS_MEM.facesMB(Touch) the least recently used go)
function avFree() { for (const c of AV_CACHE.values()) freeCanvas(c); AV_CACHE.clear(); AV_B = 0; }
const FACE_KEYS = ['skin', 'shape', 'hair', 'hc', 'facial', 'eyes', 'expr', 'acc', 'cap', 'bc', 'brow', 'eyeSh', 'nose', 'mo', 'frk', 'hx', 'jaw', 'ln', 'gr', 'eb', 'stud',
  'sx', 'hv', 'tip', 'lip', 'ear', 'chin', 'bag', 'tat', 'hl', 'hat', 'gl', 'hs', 'mth', 'fit', 'xt', 'er', 'gear'];   // (every field drawAvatar0 reads: the cache key; a new drawn field goes here)
const faceMix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function drawAvatar(f, cx, cy, R, o = {}) {
  const t = ctx.getTransform(), k = Math.hypot(t.a, t.b) || 1, pr = R * k;
  uiObstT(cx - R, cy - R * 1.15, 2 * R, 2.15 * R);   // (a title clears it)
  if (pr < AV.minPx || pr > AV.maxPx) return drawAvatar0(f, cx, cy, R, o);
  const key = FACE_KEYS.map(k => f[k]).join(',') + '|' + [Math.round(pr * 2), o.shirt, o.trim, o.num, o.bg, o.expr, o.hurt ? 1 : 0, o.sq ? 1 : 0, o.noEb ? 1 : 0].join(',');
  let c = AV_CACHE.get(key);
  if (c) { AV_CACHE.delete(key); AV_CACHE.set(key, c); }   // (most recently used last)
  else {
    const avT = SETTINGS.perfHud ? PERF_NOW() : 0;   // (a face drawn into the cache, d.avNew (nested inside the d.* part that drew it))
    const side = Math.ceil(106 * pr / 50) + 2; c = cvMake('faces'); c.width = c.height = side;
    const g = c.getContext('2d'), old = ctx; g.translate(side / 2, side / 2);
    ctx = g; try { drawAvatar0(f, 0, 0, pr, o); } finally { ctx = old; }
    AV_CACHE.set(key, c); AV_B += side * side * 4; if (avT) perfMark('d.avNew', avT);
    const capB = (cvTouch() ? CANVAS_MEM.facesMBTouch : CANVAS_MEM.facesMB) * 1048576;
    while (AV_B > capB && AV_CACHE.size > 1) { const [k0, c0] = AV_CACHE.entries().next().value; AV_CACHE.delete(k0); AV_B -= c0.width * c0.height * 4; freeCanvas(c0); }
  }
  const s2 = c.width / k; ctx.drawImage(c, cx - s2 / 2, cy - s2 / 2, s2, s2);
}
function drawAvatar0(f, cx, cy, R, o = {}) {
  const grL = f.gr | 0, greyTo = (c, l) => l <= 1 ? c : faceMix(c, l === 2 ? FACE_HAIRS[7] : l === 3 ? FACE_HAIRS[6] : FACE_HAIRS[8], l === 2 ? 0.5 : l === 3 ? 0.78 : 0.9);   // (gr 2-4 grey the hair, the beard one level ahead; 0 / 1 draw as before)
  const u = R / 50, skin = faceSkin(f) || FACE_SKINS[3], dark = mixHex(skin, 0.2), hair = greyTo(FACE_HAIRS[f.hc] || FACE_HAIRS[0], grL), beard = greyTo(FACE_HAIRS[f.bc ?? f.hc] || FACE_HAIRS[f.hc] || FACE_HAIRS[0], grL >= 2 ? Math.min(f.co ? 4 : 3, grL + 1) : 0);
  const line = FACE_LINE, TAU = Math.PI * 2, D = faceDer(f), dv = (k, n) => ((D >>> k) % n), sd = skD(f.skin);
  const brow = f.brow ?? dv(2, 4), eyeSh = f.eyeSh ?? (dv(5, 3) ? 0 : dv(7, 4)), nose = f.nose ?? dv(9, 5), mo = f.mo ?? 0, frk = f.frk ?? 0, hx = f.hx ?? 0;
  const jaw = f.jaw ?? 1, ln = f.ln ?? (f.hc === 6 ? 1 : 0), gr = f.gr ?? 0, eb = f.eb ?? 0, expr = o.expr ?? f.expr;
  const ys = f.hair, hv = hvOf(f), ear = f.ear ?? 1, chn = f.chin ?? 0, bag = f.bag ?? 0, tat = f.tat ?? 0, fh = f.facial;
  const hat0 = hatOf(f), hat = ACH_HAT_BASE[hat0] ?? hat0, hatC = (f.cap ?? 0) >= FACE_CAPS.length ? (o.shirt || '#2a62b0') : FACE_CAPS[f.cap ?? 0] || FACE_CAPS[0];
  const gl = f.gl ?? (f.acc & 4 ? 1 : 0), hs = ACH_HS_BASE[f.hs] ?? f.hs ?? (f.acc & 8 ? 1 : 0), mth = f.mth ?? 0, xt0 = f.xt ?? 0, xt = xt0 | (xt0 & 16 ? 2 : 0) | (xt0 & 32 ? 8 : 0) | (xt0 & 64 ? 4 : 0) | (xt0 & 256 ? 1 : 0), tipC = FACE_TIPS[f.tip ?? 0] || null;
  const capped = hat > 0 && hat !== 3;   // (a visor shows the hair on top)
  const rx = [20, 18, 21, 17, 20, 18.5][f.shape] + (jaw - 1) * 0.8, ry = [22, 25, 23, 27, 25, 26][f.shape], top = -4 - ry, chin = -4 + ry, my = chin - 9;   // head (units: the circle's radius is 50)
  ctx.save(); ctx.translate(cx, cy); ctx.scale(u, u);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 1.7; ctx.strokeStyle = line;
  const dash = [3 + dv(3, 5), 2 + dv(11, 4), 6 + dv(13, 5), 2 + dv(17, 3)];   // (this face's own pencil wobble: static, faces never boil)
  const pen = () => { const w = ctx.lineWidth; ctx.lineWidth = w * 0.82; ctx.stroke(); ctx.setLineDash(dash); ctx.lineWidth = w * (0.82 + FACE_MORE.pen); ctx.globalAlpha *= 0.55; ctx.stroke(); ctx.globalAlpha /= 0.55; ctx.setLineDash([]); ctx.lineWidth = w; };
  const fin = (fill, stroke = true) => { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) pen(); };
  const ell = (x, y, a, b, fill, stroke = true) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, TAU); fin(fill, stroke); };
  const rr = (x, y, w, h, r, fill, stroke = true) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); fin(fill, stroke); };
  const reset = () => { ctx.strokeStyle = line; ctx.lineWidth = 1.7; };
  const headPath = (e = 0) => {   // (chin 2 pointed / 3 wide reshape the lower half; the square head keeps its box)
    ctx.beginPath();
    if (f.shape === 2) { if (ctx.roundRect) ctx.roundRect(-rx - e, top - e, 2 * rx + 2 * e, 2 * ry + 2 * e, 11); else ctx.rect(-rx - e, top - e, 2 * rx + 2 * e, 2 * ry + 2 * e); return; }
    const a = rx + e, b = ry + e, cs = chn === 2 || jaw < 2 ? chn : 3;   // (a heavy jaw = the wide chin: one outline, no double chin)
    if (f.shape === 4) {   // heart: wide temples, the sides tapering to a narrow chin
      ctx.ellipse(0, -7, a, b - 3, 0, Math.PI, TAU);
      ctx.bezierCurveTo(a, -4 + b * 0.38, a * 0.4, -4 + b * 0.86, 0, -4 + b + 0.6); ctx.bezierCurveTo(-a * 0.4, -4 + b * 0.86, -a, -4 + b * 0.38, -a, -7); ctx.closePath();
    } else if (f.shape === 5) {   // diamond: a narrow forehead and chin, widest at the cheekbones
      ctx.moveTo(0, top - e); ctx.bezierCurveTo(a * 0.5, top - e, a, -4 - b * 0.55, a, -2); ctx.bezierCurveTo(a, -2 + b * 0.5, a * 0.4, -4 + b * 0.82, 0, -4 + b + 0.6);
      ctx.bezierCurveTo(-a * 0.4, -4 + b * 0.82, -a, -2 + b * 0.5, -a, -2); ctx.bezierCurveTo(-a, -4 - b * 0.55, -a * 0.5, top - e, 0, top - e); ctx.closePath();
    } else if (jaw === 3) {   // square jaw: straight sides to flat corners on the jaw line
      ctx.ellipse(0, -4, a, b, 0, Math.PI, TAU); ctx.lineTo(a, -4 + b - 5); ctx.quadraticCurveTo(a, -4 + b, a - 4, -4 + b); ctx.lineTo(-a + 4, -4 + b); ctx.quadraticCurveTo(-a, -4 + b, -a, -4 + b - 5); ctx.closePath();
    } else if (cs === 2 || cs === 3) {
      ctx.ellipse(0, -4, a, b, 0, Math.PI, TAU);
      if (cs === 2) { ctx.bezierCurveTo(a, -4 + b * 0.55, a * 0.42, -4 + b * 0.94, 0, -4 + b + 1.2); ctx.bezierCurveTo(-a * 0.42, -4 + b * 0.94, -a, -4 + b * 0.55, -a, -4); }
      else { ctx.bezierCurveTo(a, -4 + b * 0.78, a * 0.78, -4 + b, 0, -4 + b); ctx.bezierCurveTo(-a * 0.78, -4 + b, -a, -4 + b * 0.78, -a, -4); }
      ctx.closePath();
    } else ctx.ellipse(0, -4, a, b, 0, 0, TAU);
  };
  const hatch = (x0, y0, x1, y1, col, a, gap = 3.2, w = 1, slant = 0.6) => {   // (coloured-pencil strokes over a fill; caller clips)
    ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha *= a; ctx.lineWidth = w; ctx.beginPath();
    for (let x = x0 - Math.abs(y1 - y0) * Math.abs(slant), i = 0; x < x1 + Math.abs(y1 - y0) * Math.abs(slant); x += gap, i++) { const j = ((D >>> (i % 23)) & 3) * 0.35; ctx.moveTo(x + j, y1); ctx.lineTo(x + (y1 - y0) * slant - j, y0); }
    ctx.stroke(); ctx.restore();
  };
  const shp = (P, fill, tex, w) => { P(); ctx.fillStyle = fill; ctx.fill(); if (tex) { ctx.save(); P(); ctx.clip(); tex(); ctx.restore(); } P(); const w0 = ctx.lineWidth; if (w) ctx.lineWidth = w; pen(); ctx.lineWidth = w0; };   // fill, texture inside, then the pencil outline
  const lightH = f.hc === 3 || f.hc === 4 || f.hc === 8, texA = f.hc === 7 ? 1.5 : 1;
  const hairTex = f.hc === 7 ? '#ddd8cf' : mixHex(hair, lightH ? (f.hc === 8 ? 0.24 : 0.3) : 0.38, lightH ? 0 : 255);
  const tipBand = (y0, y1, up) => {   // dyed / bleached tips over whatever is clipped (up = fade above y0 instead of below y1)
    if (!tipC) return; ctx.save(); ctx.fillStyle = tipC; ctx.globalAlpha *= 0.62; ctx.fillRect(-60, y0, 120, y1 - y0); ctx.globalAlpha *= 0.45; ctx.fillRect(-60, up ? y0 - 3 : y1, 120, 3); ctx.restore();
    hatch(-60, up ? y0 - 3 : y0, 60, up ? y1 : y1 + 3, mixHex(tipC, 0.3, 255), 0.35, 2.4, 0.8, 0.3);
  };
  const coils = (x0, y0, x1, y1, g, a = 0.38) => {   // coil texture: little open spirals instead of straight strokes
    ctx.save(); ctx.strokeStyle = hairTex; ctx.globalAlpha *= a * texA; ctx.lineWidth = 0.7; ctx.beginPath();
    for (let y = y0, i = 0; y < y1; y += g * 0.85, i++) for (let x = x0 + (i % 2) * g / 2, k = 0; x < x1; x += g, k++) {
      const r = g * (0.24 + ((D >>> ((i * 7 + k) % 27)) & 3) * 0.05), a0 = (i * 5 + k * 3) % 6;
      ctx.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); ctx.arc(x, y, r, a0, a0 + 4.4);
    }
    ctx.stroke(); ctx.restore();
  };
  const bumpy = (x, y, a, b, n, amp) => {   // a scalloped ellipse (afros)
    ctx.beginPath(); ctx.moveTo(x + a, y);
    for (let i = 1; i <= n; i++) { const t = i / n * TAU, tm = (i - 0.5) / n * TAU, j = 1 + ((D >>> (i % 23)) & 3) * 0.2; ctx.quadraticCurveTo(x + Math.cos(tm) * (a + amp * 2 * j), y + Math.sin(tm) * (b + amp * 2 * j), x + Math.cos(t) * a, y + Math.sin(t) * b); }
    ctx.closePath();
  };
  const qpt = (x0, y0, mx, my_, x1, y1, t) => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return [a * x0 + b * mx + c * x1, a * y0 + b * my_ + c * y1, 2 * (1 - t) * (mx - x0) + 2 * t * (x1 - mx), 2 * (1 - t) * (my_ - y0) + 2 * t * (y1 - my_)]; };
  const loc = (x0, y0, x1, y1, bend, w0, w1, col = hair, seg = true) => {   // a tapered, slightly curved strand with a rounded end (locs, long-hair strands); segment marks along it
    const mx = (x0 + x1) / 2 + bend, my_ = (y0 + y1) / 2, N = 7, P = [];
    for (let i = 0; i <= N; i++) { const q = qpt(x0, y0, mx, my_, x1, y1, i / N), L = Math.hypot(q[2], q[3]) || 1; P.push([q[0], q[1], (w0 + (w1 - w0) * i / N) / 2, -q[3] / L, q[2] / L]); }
    const path = () => { ctx.beginPath(); P.forEach((q, i) => i ? ctx.lineTo(q[0] + q[3] * q[2], q[1] + q[4] * q[2]) : ctx.moveTo(q[0] + q[3] * q[2], q[1] + q[4] * q[2]));
      const e = P[N], a0 = Math.atan2(e[4], e[3]); ctx.arc(e[0], e[1], e[2], a0, a0 + Math.PI, true);
      for (let i = N; i >= 0; i--) ctx.lineTo(P[i][0] - P[i][3] * P[i][2], P[i][1] - P[i][4] * P[i][2]); ctx.closePath(); };
    path(); ctx.fillStyle = col; ctx.fill();
    if (tipC) { ctx.save(); path(); ctx.clip(); ctx.fillStyle = tipC; ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.arc(P[N][0], P[N][1], Math.hypot(x1 - x0, y1 - y0) * 0.22, 0, TAU); ctx.fill(); ctx.restore(); }
    path(); ctx.lineWidth = 0.9; pen(); ctx.lineWidth = 1.7;
    if (seg) { ctx.save(); ctx.strokeStyle = hairTex; ctx.globalAlpha *= 0.75 * texA; ctx.lineWidth = 0.65; ctx.beginPath();
      for (let i = 1; i < N; i++) { const q = P[i], w = q[2] * 0.85; ctx.moveTo(q[0] + q[3] * w, q[1] + q[4] * w); ctx.quadraticCurveTo(q[0] - q[4] * 0.9, q[1] + q[3] * 0.9, q[0] - q[3] * w, q[1] - q[4] * w); }
      ctx.stroke(); ctx.restore(); }
  };
  const braid = (x0, y0, x1, y1, bend, w, bead, col = hair) => {   // a braid: a chain of small tilted bumps (beads at the end)
    const mx = (x0 + x1) / 2 + bend, my_ = (y0 + y1) / 2, n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 0.9)));
    ctx.lineWidth = 0.6; ctx.strokeStyle = line;
    for (const tp of tipC ? [0, 1] : [0]) {   // (all the bumps of one colour in one path: one fill, one stroke)
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const t = i / n; if ((tipC && t > 0.78 ? 1 : 0) !== tp) continue; const q = qpt(x0, y0, mx, my_, x1, y1, t), a = Math.atan2(q[3], q[2]) + (i % 2 ? 0.55 : -0.55);
        ctx.moveTo(q[0] + Math.cos(a) * w * 0.62, q[1] + Math.sin(a) * w * 0.62); ctx.ellipse(q[0], q[1], w * 0.62, w * 0.42, a, 0, TAU); }
      ctx.fillStyle = tp ? tipC : col; ctx.fill(); ctx.stroke();
    }
    if (bead) { const q = qpt(x0, y0, mx, my_, x1, y1, 1), L = Math.hypot(q[2], q[3]) || 1; ell(x1 + q[2] / L * w * 0.9, y1 + q[3] / L * w * 0.9, w * 0.5, w * 0.55, FACE_BEADS[Math.round(Math.abs(x0) * 3) & 3], false); }
    ctx.lineWidth = 1.7;
  };
  const clipOuter = () => { ctx.beginPath(); if (o.sq) ctx.rect(-46, -50, 92, 100); else ctx.arc(0, 0, 50, 0, TAU); };
  clipOuter(); ctx.fillStyle = o.bg || FACE_BG; ctx.fill();
  ctx.save(); clipOuter(); ctx.clip();
  // --- hair behind the head (before the shoulders and neck: it falls behind him, never over his collar or chin)
  let hairTop = top - 1.3, hairW = rx + 1.3, capH = 11, capE = 1.3, hatTop = top - 2.4;
  if (ys === 4 && !capped && hv !== 3) {   // afro body: scalloped, coil texture (tapered = narrower, frohawk = the ridge)
    const P = hv === 1 ? [0, -19, rx + 5, 24, 15] : hv === 2 ? [0, top - 2, 8, 15, 9] : [0, -17, rx + 9, 25, 18];
    shp(() => bumpy(P[0], P[1], P[2], P[3], P[4], 1.8), hair, () => { coils(-P[2] - 4, P[1] - P[3] - 4, P[2] + 4, P[1] + P[3], 4); tipBand(P[1] - P[3] - 5, P[1] - P[3] + 7); });
    hairTop = P[1] - P[3] - 3; hairW = P[2] + 3;
  }
  if (ys === 5) {
    if (hv <= 2) {   // long: narrow at the crown, wider past the jaw, an uneven bottom edge (wavy / shaggy)
      const wav = hv === 1 ? 2.5 : 0, yb = chin + 12, W2 = 2 * rx + 16;
      const lp = () => { ctx.beginPath(); ctx.moveTo(0, top - 2.5); ctx.bezierCurveTo(-rx - 2, top - 2, -rx - 4, -14, -rx - 5.5, 2); ctx.bezierCurveTo(-rx - 7 - wav, 14, -rx - 9 - wav, yb - 8, -rx - 8, yb);
        for (let i = 1; i <= 7; i++) { const x = -rx - 8 + W2 * i / 7; ctx.quadraticCurveTo(x - W2 / 14, yb + (hv === 2 ? (i % 2 ? 6 : -1) : 2.5 + dv(i * 2, 3)), x, yb + (hv === 2 ? (i % 2 ? -2 : 2) : dv(i * 3, 3) - 1)); }
        ctx.bezierCurveTo(rx + 9 + wav, yb - 8, rx + 7 + wav, 14, rx + 5.5, 2); ctx.bezierCurveTo(rx + 4, -14, rx + 2, top - 2, 0, top - 2.5); ctx.closePath(); };
      shp(lp, hair, () => {
        if (hv === 1) { ctx.save(); ctx.strokeStyle = hairTex; ctx.globalAlpha *= 0.45 * texA; ctx.lineWidth = 0.9; ctx.beginPath(); for (let x = -rx - 10; x < rx + 10; x += 3.4) { ctx.moveTo(x, top); for (let y = top; y < yb + 8; y += 2.5) ctx.lineTo(x + Math.sin(y * 0.4 + x) * 1.5, y); } ctx.stroke(); ctx.restore(); }
        else hatch(-rx - 10, top, rx + 10, yb + 8, hairTex, 0.35 * texA, 3.2, 0.9, 0.08);
        tipBand(yb - 6, yb + 8, true); });
    } else if (hv === 3) {   // mullet: short top, long at the back of the neck
      const mp = () => { ctx.beginPath(); ctx.moveTo(-rx + 1, -3); ctx.quadraticCurveTo(-rx - 3, chin, -rx + 1, chin + 14); for (let i = 1; i <= 6; i++) { const x = -rx + 1 + (2 * rx - 2) * i / 6; ctx.lineTo(x - (rx - 1) / 6, chin + 17 + dv(i * 3, 3)); ctx.lineTo(x, chin + 13.5); } ctx.quadraticCurveTo(rx + 3, chin, rx - 1, -3); ctx.closePath(); };
      shp(mp, hair, () => { hatch(-rx - 8, -8, rx + 8, chin + 20, hairTex, 0.35 * texA, 3.2, 0.9, 0.08); tipBand(chin + 10, chin + 22, true); });
    } else if (hv === 5) loc(rx - 2, -6, rx + 7, chin + 17, 3, 7, 3.5, hair, false);   // (ponytail behind, past the neck)
  }
  if (ys === 6 && hv !== 3) {   // locs behind the head: from the crown, varied lengths (tied back = a bundle down the back)
    const yEnd = hv === 0 ? chin - 4 : hv === 4 ? chin + 3 : hv === 5 ? chin + 28 : chin + 17;
    for (const s of [-1, 1]) for (let k = 0; k < (hv === 2 ? 4 : 5); k++) {
      const L = dv(k * 4 + (s > 0 ? 2 : 0), 7);
      if (hv === 2) loc(s * (rx - 7 + k * 1.3), top + 8, s * (rx + 1 + k * 1.2), chin + 12 + L, s * 1.5, 4.2, 3.2);
      else loc(s * (rx - 5 + k * 2.2), top + 7 + k * 1.4, s * (rx + 2.5 + k * 1.4), yEnd + L - 3, s * (1.5 + k * 0.6), 4.4, 3.4);
    }
    hairW = rx + 8;
  }
  if (ys === 7 && (hv === 1 || hv === 2)) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) braid(s * (rx - 4 + k * 2), top + 9 + k, s * (rx + 2 + k * 1.6), chin + 14 + dv(k * 3 + (s > 0 ? 1 : 0), 6), s * 1.2, 3.2, hv === 2);
  // --- shoulders: the jersey (players: v-neck + number) or a coach's outfit (f.fit; missing = the old v-neck)
  const shirt = f.fit === 7 ? ACH_PONCHO : o.shirt || '#2a62b0', nw = [7, 8, 10.5, 11][jaw], fit = ACH_FIT_BASE[f.fit] ?? f.fit ?? 0;   // (fit 7 = the rain poncho: a yellow hoodie)
  const shPath = () => { ctx.beginPath(); ctx.moveTo(-50, 52); ctx.quadraticCurveTo(-46, 26, -14, 22); ctx.lineTo(14, 22); ctx.quadraticCurveTo(46, 26, 50, 52); ctx.closePath(); };
  if (fit === 1 || fit === 2) ell(0, 12, rx + 7, 15, mixHex(shirt, 0.28));   // (the hood, behind the neck)
  shPath(); fin(fit === 5 ? '#2b2d37' : fit === 6 ? '#efece4' : shirt);
  ctx.save(); shPath(); ctx.clip(); hatch(-50, 22, -10, 52, '#000', 0.12, 4); ctx.restore();
  if (fit === 2) for (const s of [-1, 1]) {   // (cut-off sleeves: the arms show, a frayed edge)
    ctx.beginPath(); ctx.moveTo(s * 50, 52); ctx.lineTo(s * 50, 36); ctx.quadraticCurveTo(s * 45, 28, s * 37, 30); ctx.lineTo(s * 35, 52); ctx.closePath(); fin(skin);
    ctx.save(); ctx.strokeStyle = mixHex(shirt, 0.3, 255); ctx.lineWidth = 0.8; ctx.beginPath(); for (let y = 31; y < 52; y += 2.4) { ctx.moveTo(s * 36.2, y); ctx.lineTo(s * 34, y + 1); } ctx.stroke(); ctx.restore();
  }
  rr(-nw, 8, 2 * nw, 18, 2, dark);   // neck (thicker on a heavy man)
  if (fit === 0) {
    ctx.beginPath(); ctx.moveTo(-8, 22); ctx.lineTo(0, 34); ctx.lineTo(8, 22); ctx.closePath(); fin('#ffffff');
    if (o.num != null) { ctx.fillStyle = o.trim || '#fff'; ctx.font = 'bold 11px ' + HAND_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.num, 0, 43); }
  } else if (fit === 1 || fit === 2) {   // hoodie: the hood rolled round the neck, drawstrings
    ctx.beginPath(); ctx.moveTo(-nw - 9, 16); ctx.quadraticCurveTo(0, 44, nw + 9, 16); ctx.lineTo(nw + 3, 20); ctx.quadraticCurveTo(0, 28, -nw - 3, 20); ctx.closePath(); fin(mixHex(shirt, 0.15));
    ctx.strokeStyle = '#f2f0ea'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, 29); ctx.lineTo(-5, 42); ctx.moveTo(4, 29); ctx.lineTo(5.5, 41); ctx.stroke(); reset();
    ctx.fillStyle = '#c8c4bc'; ctx.fillRect(-5.8, 41.5, 1.6, 2.6); ctx.fillRect(4.7, 40.5, 1.6, 2.6);
  } else if (fit === 3) {   // quarter-zip: collar up the neck, zip a little open
    rr(-nw - 3, 11, 2 * nw + 6, 14, 4, mixHex(shirt, 0.12));
    ctx.beginPath(); ctx.moveTo(-2.6, 11); ctx.lineTo(0, 19); ctx.lineTo(2.6, 11); ctx.closePath(); ctx.fillStyle = dark; ctx.fill();
    ctx.strokeStyle = '#c9c9cf'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 19); ctx.lineTo(0, 52); ctx.stroke(); reset(); rr(-1.3, 19, 2.6, 4.5, 0.8, '#d8d8de');
  } else if (fit === 4) {   // polo: collar points, placket, two buttons
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (nw + 2), 18); ctx.lineTo(s * 1, 23); ctx.lineTo(s * 6, 31); ctx.lineTo(s * (nw + 7), 24); ctx.closePath(); fin(mixHex(shirt, 0.22, 255)); }
    rr(-2.2, 23, 4.4, 15, 1, mixHex(shirt, 0.1)); ctx.fillStyle = '#f4f2ec'; for (const y of [27, 33]) { ctx.beginPath(); ctx.arc(0, y, 0.9, 0, TAU); ctx.fill(); }
  } else if (fit === 5) {   // suit and tie (the tie in the team colour)
    ctx.beginPath(); ctx.moveTo(-10, 21); ctx.lineTo(10, 21); ctx.lineTo(0, 46); ctx.closePath(); fin('#f6f4ee');
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 1.5, 21); ctx.lineTo(s * 9, 20); ctx.lineTo(s * 5.5, 27); ctx.closePath(); fin('#ffffff'); }
    ctx.beginPath(); ctx.moveTo(-2.4, 22.5); ctx.lineTo(2.4, 22.5); ctx.lineTo(1.8, 26.5); ctx.lineTo(-1.8, 26.5); ctx.closePath(); fin(shirt);
    ctx.beginPath(); ctx.moveTo(-1.8, 26.5); ctx.lineTo(1.8, 26.5); ctx.lineTo(3.2, 40); ctx.lineTo(0, 44); ctx.lineTo(-3.2, 40); ctx.closePath(); fin(shirt);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 10, 21); ctx.lineTo(s * 16, 23.5); ctx.lineTo(s * 11, 31); ctx.lineTo(s * 13.5, 33); ctx.lineTo(s * 3, 52); ctx.lineTo(s * 1.2, 46); ctx.closePath(); fin('#363946'); }
  } else if (fit === 6) {   // sweater vest over a collared shirt
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (nw + 1), 18); ctx.lineTo(s * 1, 23); ctx.lineTo(s * 7, 29); ctx.lineTo(s * (nw + 6), 23); ctx.closePath(); fin('#ffffff'); }
    const vp = () => { ctx.beginPath(); ctx.moveTo(-36, 52); ctx.lineTo(-31, 33); ctx.quadraticCurveTo(-27, 25, -14, 23.5); ctx.lineTo(0, 42); ctx.lineTo(14, 23.5); ctx.quadraticCurveTo(27, 25, 31, 33); ctx.lineTo(36, 52); ctx.closePath(); };
    shp(vp, shirt, () => { hatch(-36, 22, 36, 52, mixHex(shirt, 0.3, 255), 0.3, 2.6, 0.8, 0.5); hatch(-36, 22, 36, 52, mixHex(shirt, 0.3), 0.2, 3.4, 0.8, -0.5); });
  }
  if (fit === 0 && f.gear) {   // (GEAR: the upper arm under each jersey sleeve's edge: an arm sleeve, or bare skin with his upper-arm tattoo; one-arm gear = his right)
    const g = f.gear, sl = gearBit(g, 'sleeve'), sc = gearBit(g, 'sleeveC'), tu = gearBit(g, 'tat') >= 2;
    if (sl || tu) for (const s of [-1, 1]) {
      const on = sl === 2 || (sl === 1 && s > 0);
      ctx.beginPath(); ctx.moveTo(s * 50, 52); ctx.lineTo(s * 50, 23); ctx.quadraticCurveTo(s * 36, 25, s * 28, 33.5); ctx.lineTo(s * 24, 52); ctx.closePath();
      fin(on ? (sc === 1 ? GEAR.col.black : sc === 2 ? '#f2f2ee' : sc === 3 ? mixHex(shirt, 0.6, 255) : mixHex(shirt, 0.3)) : skin);
      ctx.save(); ctx.strokeStyle = mixHex(shirt, 0.35); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s * 50, 23); ctx.quadraticCurveTo(s * 36, 25, s * 28, 33.5); ctx.stroke(); ctx.restore();   // (the jersey sleeve's hem)
      if (!on && tu) { ctx.save(); ctx.strokeStyle = GEAR.col.tat; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(s * 31, 34.5); ctx.bezierCurveTo(s * 32.5, 32.5, s * 34.5, 34.5, s * 37, 30.5); ctx.moveTo(s * 32, 38); ctx.lineTo(s * 35.5, 35.8); ctx.moveTo(s * 38.5, 28.5); ctx.lineTo(s * 40.5, 27.5); ctx.stroke(); ctx.restore(); }   // (a few pencil tattoo marks)
    }
  }
  // neck tattoo (made-up faces), chain, whistle on a lanyard, towel on the shoulder
  if (tat) { ctx.save(); ctx.strokeStyle = '#2e4a6a'; ctx.globalAlpha = 0.6; ctx.lineWidth = 0.8; const x = (dv(3, 2) ? 1 : -1) * (nw - 3.4); ctx.beginPath();
    if (tat === 1) for (let k = 0; k < 3; k++) { ctx.moveTo(x - 2.4, 13 + k * 2.6); ctx.bezierCurveTo(x - 1, 11.8 + k * 2.6, x + 0.6, 14.2 + k * 2.6, x + 2.4, 12.6 + k * 2.6); }
    else { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * TAU * 2 / 5; ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 3, 17 + Math.sin(a) * 3); } ctx.closePath(); }
    ctx.stroke(); ctx.restore(); }
  if (xt & 8) { const thick = (((f.gy | 0) >> 21) & 15) === 10; ctx.save(); ctx.strokeStyle = thick ? '#d8dde3' : '#d9a82a'; ctx.lineWidth = thick ? 2.2 : 1.3; ctx.setLineDash([1.4, 0.9]); ctx.beginPath(); ctx.moveTo(-nw - 1, 20); ctx.quadraticCurveTo(0, 36, nw + 1, 20); ctx.stroke(); ctx.restore(); ell(0, 28.6, 1.8, 2.2, '#e8bd3a', false); }
  if (xt & 2) { ctx.strokeStyle = '#1c1c24'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-nw + 1, 20); ctx.lineTo(-1.4, 40); ctx.moveTo(nw - 1, 20); ctx.lineTo(1.4, 40); ctx.stroke(); reset(); ctx.lineWidth = 1.1; rr(-2.6, 39.5, 7, 4.2, 1.6, '#c9ccd2'); ell(4.4, 41.6, 1.2, 1.2, '#8a8e96', false); reset(); }
  if (xt & 4) { const tw = () => { ctx.beginPath(); ctx.moveTo(17, 23); ctx.quadraticCurveTo(30, 21.5, 40, 30); ctx.lineTo(45, 52); ctx.lineTo(30, 52); ctx.quadraticCurveTo(28, 36, 15, 29); ctx.closePath(); };
    shp(tw, '#f4f2ec', () => { ctx.strokeStyle = mixHex(shirt, 0.1); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(22, 24.5); ctx.quadraticCurveTo(33, 28, 37, 52); ctx.moveTo(25, 23.5); ctx.quadraticCurveTo(36, 27, 40, 52); ctx.stroke(); }); }
  // --- ears (small / normal / large / cauliflower) and head (+ a heavier jaw)
  const ew = [2.8, 3.4, 4.2, 4.3][ear] ?? 3.4, eh = [4.2, 5, 6.2, 5.4][ear] ?? 5;
  for (const s of [-1, 1]) {
    ell(s * rx, -4, ew, eh, skin);
    ctx.strokeStyle = mixHex(skin, 0.35); ctx.lineWidth = 0.8; ctx.beginPath(); if (s > 0) ctx.arc(rx + 0.6, -4, eh * 0.48, -1.2, 1.2); else ctx.arc(-rx - 0.6, -4, eh * 0.48, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke(); reset();
    if (ear === 3) { ctx.lineWidth = 0.6; for (let k = 0; k < 3; k++) ell(s * (rx + 1), -6.5 + k * 2.4, 1.6, 1.3, mixHex(skin, 0.08)); reset(); }
  }
  headPath(); fin(skin);
  ctx.save(); headPath(); ctx.clip();   // (skin: pencil shading down the shadow side and under the jaw, a light stroke on the far cheek)
  hatch(-rx - 2, top, -rx * 0.35, chin + 2, mixHex(skin, 0.32), 0.2, 2.8, 1.1);
  hatch(-rx, chin - 6, rx, chin + 2, mixHex(skin, 0.3), 0.16, 2.6, 1, 0.25);
  ctx.strokeStyle = mixHex(skin, 0.35, 255); ctx.globalAlpha = 0.35; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(rx * 0.55, -14); ctx.quadraticCurveTo(rx * 0.75, -6, rx * 0.6, 2); ctx.stroke(); ctx.globalAlpha = 1;
  if (frk === 3) { ctx.fillStyle = mixHex(skin, 0.25); ctx.globalAlpha = 0.22; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * rx * 0.6, 3, 4.5, 6, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore(); reset();
  if (chn === 1) { ctx.strokeStyle = mixHex(skin, 0.38); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, chin - 4.2); ctx.quadraticCurveTo(0.6, chin - 2.6, 0, chin - 1.2); ctx.stroke(); reset(); }   // (cleft chin)
  // --- face: eyes (shapes, a highlight), bags, brows, nose
  const frown = expr === 4, stern = expr === 3, lens = eyeSh >= 4 && eyeSh <= 7;
  const ex = eyeSh === 3 ? 9.5 : 8, ewy = [3.7, 2.4, 3, 3.7, 2.6, 3, 3, 3, 3.2][eyeSh] ?? 3.7, ewx = eyeSh === 1 ? 5 : lens ? 5.2 : 4.8, tilt = eyeSh === 6 ? -0.17 : eyeSh === 7 ? 0.17 : 0;
  const eyeP = (s, upper) => {
    ctx.beginPath();
    if (!lens) { if (upper) ctx.ellipse(s * ex, -6, ewx, ewy, 0, Math.PI * 1.05, Math.PI * 1.95); else ctx.ellipse(s * ex, -6, ewx, ewy, 0, 0, TAU); return; }
    ctx.save(); ctx.translate(s * ex, -6); ctx.rotate(tilt * s); const up = eyeSh === 4 ? 1.4 : 2;
    ctx.moveTo(-ewx, 0); ctx.quadraticCurveTo(0, -ewy * up, ewx, 0); if (!upper) ctx.quadraticCurveTo(0, ewy * 1.7, -ewx, 0);
    ctx.restore();
  };
  const bcol = f.hair === 0 && f.hc === 6 ? '#888' : f.hc === 8 ? '#c8c4bc' : f.hc === 7 ? '#4f4a46' : f.hc >= 10 ? '#2b1d14' : (f.hc === 4 || f.hc === 3 ? '#8a6a30' : hair);
  for (const s of [-1, 1]) {
    eyeP(s); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.save(); eyeP(s); ctx.clip();
    ell(s * ex, -5.8, 2.9, 2.9, FACE_EYES[f.eyes] || FACE_EYES[0], false); ell(s * ex, -5.8, 1.35, 1.35, '#111', false); ell(s * ex - 0.9, -6.9, 0.75, 0.75, '#ffffff', false);
    if (eyeSh === 2 || eyeSh === 8) { ctx.beginPath(); ctx.rect(s * ex - 6, -11, 12, eyeSh === 8 ? 3.6 : 4.4); ctx.fillStyle = skin; ctx.fill(); }   // (hooded / deep-set: the lid over the top)
    ctx.restore();
    eyeP(s, true); ctx.lineWidth = eyeSh === 4 ? 1.3 : 1; ctx.strokeStyle = line; ctx.stroke();   // (upper lid line)
    if (eyeSh === 8) { ctx.strokeStyle = mixHex(skin, 0.38); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(s * ex, -6.4, ewx + 0.6, ewy + 1.6, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.globalAlpha = 1; }   // (deep-set: shadow under the brow bone)
    if (bag) { ctx.strokeStyle = mixHex(skin, 0.36); ctx.globalAlpha = 0.6; ctx.lineWidth = 0.7; ctx.beginPath(); for (let k = 0; k < bag; k++) { const y = -6 + ewy + 1.3 + k * 1.5; ctx.moveTo(s * ex - 3.6 + k, y); ctx.quadraticCurveTo(s * ex, y + 1.6, s * ex + 3.6 - k, y); } ctx.stroke(); ctx.globalAlpha = 1; }
    const by = eyeSh === 2 || eyeSh === 8 ? -12.4 : -12, bw = [1.4, 2.9, 1.9, 2.2, 3.6, 2.6, 2.8, 0.5][brow] ?? 2, in0 = frown ? by - 1.8 : stern ? by + 1.5 : by - 0.5, out0 = frown ? by + 0.6 : stern ? by - 1.5 : by;
    const bc = gr && f.hc !== 6 ? mixHex(bcol, 0.3, 255) : bcol;
    ctx.beginPath(); ctx.moveTo(s * (ex + 4.5), out0);
    if (brow === 7) { ctx.quadraticCurveTo(s * (ex + 0.8), by - 2.3, s * (ex - 4), in0 - 0.9); ctx.lineTo(s * (ex - 4), in0 + 1); ctx.quadraticCurveTo(s * (ex + 0.8), by - 0.1, s * (ex + 4.5), out0 + 0.1); ctx.closePath(); ctx.fillStyle = bc; ctx.fill(); }   // (natural: thick at the inner end, tapering to the tail along the brow bone)
    else if (brow === 2) ctx.quadraticCurveTo(s * (ex + 0.5), by - 3.4, s * (ex - 4), in0); else if (brow === 3) ctx.lineTo(s * (ex - 4), out0 + (in0 - out0) * 0.4); else ctx.quadraticCurveTo(s * ex, by - 1.4, s * (ex - 4), in0);
    ctx.lineWidth = bw; ctx.strokeStyle = bc; ctx.stroke();
    if (brow === 4) { ctx.lineWidth = 0.7; ctx.beginPath(); for (let k = 0; k < 6; k++) { const x = s * (ex + 4 - k * 1.5), y = out0 + (in0 - out0) * k / 6 - 0.6; ctx.moveTo(x, y + 1.6); ctx.lineTo(x - s * 0.8, y - 1.4); } ctx.stroke(); }   // (bushy: stray hairs)
    if ((brow === 5 && s === (dv(4, 2) ? 1 : -1)) || (frk === 6 && s === (dv(6, 2) ? 1 : -1))) {   // (a shaved slit / a scar through the brow)
      ctx.strokeStyle = skin; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(s * (ex + 1.6), by - 2.6); ctx.lineTo(s * (ex + 0.6), by + 1.4); ctx.stroke();
      if (frk === 6) { ctx.strokeStyle = faceMix(skin, '#b05a5a', 0.4); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(s * (ex + 1.9), by - 4); ctx.lineTo(s * (ex + 0.3), by + 2.6); ctx.stroke(); }
    }
    if (brow === 6 && s > 0) { ctx.strokeStyle = bc; ctx.lineWidth = bw * 0.6; ctx.beginPath(); ctx.moveTo(-ex + 4, in0 + 0.2); ctx.quadraticCurveTo(0, in0 + 0.8, ex - 4, in0 + 0.2); ctx.stroke(); }   // (unibrow)
  }
  ctx.lineWidth = 1.2; ctx.strokeStyle = mixHex(skin, 0.42); ctx.beginPath();
  if (nose === 0) { ctx.moveTo(0, -5); ctx.lineTo(-1.8, 2); ctx.lineTo(1.6, 2.4); }
  else if (nose === 1) { ctx.moveTo(-2.4, 1.2); ctx.quadraticCurveTo(0, 3.6, 2.4, 1.2); ctx.moveTo(-0.6, -3); ctx.lineTo(-1, 0); }   // (button)
  else if (nose === 2) { ctx.moveTo(-1, -4); ctx.lineTo(-2, 0.5); ctx.moveTo(-4, 1); ctx.quadraticCurveTo(-3.6, 3.2, -1.4, 2.6); ctx.quadraticCurveTo(0, 3.6, 1.4, 2.6); ctx.quadraticCurveTo(3.6, 3.2, 4, 1); }   // (broad)
  else if (nose === 3) { ctx.moveTo(0.4, -8); ctx.lineTo(-0.6, 1.6); ctx.quadraticCurveTo(0.6, 3.2, 2.2, 2); }   // (long, straight)
  else if (nose === 5) { ctx.moveTo(0.2, -8); ctx.lineTo(-0.2, 1.4); ctx.quadraticCurveTo(0.8, 2.4, 1.6, 1.6); }   // (narrow)
  else if (nose === 6) { ctx.moveTo(-1.4, -3); ctx.lineTo(-2.4, 0.4); ctx.moveTo(-5, 1); ctx.quadraticCurveTo(-4.8, 3.8, -1.8, 3); ctx.quadraticCurveTo(0, 4, 1.8, 3); ctx.quadraticCurveTo(4.8, 3.8, 5, 1); }   // (wide)
  else if (nose === 7) { ctx.moveTo(-0.4, -8); ctx.quadraticCurveTo(1.6, -4, 0.2, -1.4); ctx.lineTo(-1.6, 1.8); ctx.quadraticCurveTo(0.4, 3.2, 2, 2); }   // (crooked: a bent bridge)
  else if (nose === 8) { ctx.moveTo(0.2, -7); ctx.lineTo(-0.5, 1.4); ctx.quadraticCurveTo(0.1, 3.3, 2.1, 2.2); ctx.moveTo(-2, 2.2); ctx.quadraticCurveTo(-1.4, 3, -0.5, 2.6); }   // (straight: a medium straight bridge, a modest rounded tip)
  else { ctx.moveTo(-0.6, -7); ctx.quadraticCurveTo(-3, -1, -1.4, 1.8); ctx.quadraticCurveTo(0.5, 3, 2, 1.8); }   // (bridge)
  ctx.stroke();
  if (nose === 2 || nose === 6) { ctx.fillStyle = mixHex(skin, 0.45); ctx.globalAlpha = 0.4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 2, 2.4, 1, 0.6, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }   // (a nostril hint)
  if (frk === 1) { ctx.fillStyle = mixHex(skin, 0.35); for (let k = 0; k < 9; k++) { const s = k % 2 ? 1 : -1, a = dv(k * 3, 7), b = dv(k * 3 + 1, 5); ctx.beginPath(); ctx.arc(s * (5 + a), -0.5 + b * 0.9, 0.55, 0, TAU); ctx.fill(); } }
  if (frk === 4) { const s = dv(8, 2) ? 1 : -1; ctx.fillStyle = mixHex(skin, 0.55); ctx.beginPath(); ctx.arc(s * (ex + 2.5), my - 3 + dv(10, 4), 0.9, 0, TAU); ctx.fill(); }   // (mole)
  if (frk === 5) { const s = dv(9, 2) ? 1 : -1, x = s * rx * 0.55; ctx.strokeStyle = faceMix(skin, '#9a4a4a', 0.35); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - s * 1.6, -1); ctx.lineTo(x + s * 1.4, 5); for (let k = 0; k < 3; k++) { const y = 0.2 + k * 1.9, xx = x - s * 1 + s * k; ctx.moveTo(xx - 1, y + 0.4); ctx.lineTo(xx + 1, y - 0.4); } ctx.stroke(); }   // (cheek scar, stitched)
  if (ln) {   // (age: lines on the forehead, a little crow's-foot at 2)
    ctx.strokeStyle = mixHex(skin, 0.3); ctx.lineWidth = 0.8; ctx.beginPath();
    ctx.moveTo(-8, top + 10.5); ctx.quadraticCurveTo(0, top + 9.5, 8, top + 10.5); if (ln > 1) { ctx.moveTo(-6, top + 13.5); ctx.quadraticCurveTo(0, top + 12.6, 6, top + 13.5); for (const s of [-1, 1]) { ctx.moveTo(s * (ex + 5.2), -7); ctx.lineTo(s * (ex + 7.4), -8.4); ctx.moveTo(s * (ex + 5.2), -5.4); ctx.lineTo(s * (ex + 7.4), -4.6); } }
    ctx.stroke();
  }
  reset();
  // eye black (portraits only): strips / smeared / sticker / triangles / one side
  if (eb && !o.noEb) {
    ctx.fillStyle = '#16161a';
    for (const s of eb === 5 ? [dv(4, 2) ? 1 : -1] : [-1, 1]) {
      const x = s * ex, y = -6 + ewy + 1.8;
      if (eb === 1 || eb === 5) { ctx.beginPath(); ctx.moveTo(x - 4.2, y); ctx.lineTo(x + 4.2, y + 0.3); ctx.lineTo(x + 4, y + 2.6); ctx.lineTo(x - 4, y + 2.4); ctx.closePath(); ctx.fill(); }
      else if (eb === 2) { ctx.beginPath(); ctx.moveTo(x - 4.6, y - 0.4); ctx.lineTo(x + 4.6, y); ctx.lineTo(x + 3.2, y + 5.2); ctx.lineTo(x + 1.4, y + 4); ctx.lineTo(x - 0.4, y + 7); ctx.lineTo(x - 2.4, y + 4.2); ctx.lineTo(x - 4.4, y + 5); ctx.closePath(); ctx.fill(); }
      else if (eb === 3) { ctx.fillRect(x - 4.4, y, 8.8, 3.6); if (o.num != null && o.num !== '') { ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 3px ' + HAND_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.num, x, y + 1.9); ctx.fillStyle = '#16161a'; } }
      else { ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 5.4); ctx.closePath(); ctx.fill(); }
    }
  }
  // --- facial hair: beards and stubble first, then the chin patches, the mouth, the mustache on top
  const bardy = (fh >= 4 && fh <= 6) || fh === 13, bTex = mixHex(beard, 0.35, 255);
  const beardFill = (up, a = 1) => {
    ctx.save(); headPath(); ctx.clip(); ctx.beginPath();
    ctx.moveTo(-rx - 2, up); ctx.lineTo(-rx - 2, chin + 3); ctx.lineTo(rx + 2, chin + 3); ctx.lineTo(rx + 2, up);
    ctx.quadraticCurveTo(rx * 0.55, my - 6.5, 0, my - 6); ctx.quadraticCurveTo(-rx * 0.55, my - 6.5, -rx - 2, up); ctx.closePath();
    ctx.globalAlpha = a; ctx.fillStyle = beard; ctx.fill(); ctx.globalAlpha = 1;
    if (a >= 1) { ctx.clip(); hatch(-rx - 2, up, rx + 2, chin + 3, bTex, 0.3, 2.6, 0.8, 0.15); }
    ctx.restore();
  };
  if (fh === 1) beardFill(my - 6, 0.3);
  if (fh === 14) beardFill(my - 9, 0.58);   // heavy stubble: the same area, denser and darker, no strands
  if (fh === 12) {   // patchy stubble: clumps with skin between
    ctx.save(); headPath(); ctx.clip(); ctx.fillStyle = beard; ctx.globalAlpha = 0.5;
    for (const [qx, qy, n] of [[-rx * 0.62, my - 1, 9], [rx * 0.6, my - 2, 7], [0, my + 6.5, 10], [-4, my - 4.6, 5], [4.5, my - 4.6, 4], [-rx * 0.8, my - 9, 5], [rx * 0.8, my - 7, 3]])
      for (let k = 0; k < n; k++) { const a = k * 2.4 + qx, r = 0.8 + (k % 4) * 0.9; ctx.beginPath(); ctx.arc(qx + Math.cos(a) * r, qy + Math.sin(a) * r * 0.8, 0.5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if (bardy) {
    beardFill(fh === 4 ? my - 12 : my - 15);
    if (fh !== 4) { ctx.beginPath(); ctx.moveTo(-rx * 0.8, chin - 5); ctx.bezierCurveTo(-rx * 0.62, chin + 5.5, rx * 0.62, chin + 5.5, rx * 0.8, chin - 5); ctx.fillStyle = beard; ctx.fill(); pen(); }   // (rounded under the jaw, never wider than the chin's line)
  }
  if (fh === 6) {   // long beard: grows out of the jaw line, tapers to a rounded, wispy bottom; strokes follow the fall
    const lb = () => { ctx.beginPath(); ctx.moveTo(-rx * 0.95, chin - 9); ctx.bezierCurveTo(-rx * 1.0, chin + 2, -rx * 0.82, chin + 11, -rx * 0.5, chin + 16);
      const n = 7; for (let i = 1; i <= n; i++) { const t = i / n, x = -rx * 0.5 + rx * t, dip = Math.sin(t * Math.PI) * 4.5;   // (wisps: a small point every other step, deepest in the middle)
        ctx.quadraticCurveTo(x - rx * 0.07, chin + 17 + dip + (i % 2 ? 2.4 : 0.4) + dv(i * 3, 2), x, chin + 15.5 + dip * 0.8 + (i === n ? 0 : dv(i * 5, 3) * 0.6)); }
      ctx.bezierCurveTo(rx * 0.82, chin + 11, rx * 1.0, chin + 2, rx * 0.95, chin - 9); ctx.closePath(); };
    shp(lb, beard, () => { ctx.strokeStyle = bTex; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.8;
      for (let i = 0; i <= 12; i++) { const t = i / 12 - 0.5, x0 = t * rx * 1.9; ctx.beginPath(); ctx.moveTo(x0, chin - 8); ctx.quadraticCurveTo(x0 * 1.02, chin + 6, x0 * 0.55, chin + 22 - Math.abs(t) * 6); ctx.stroke(); }
      ctx.globalAlpha = 1; });
  }
  if (fh === 13) { braid(0, chin + 1, 0.6, chin + 16, 0.8, 4.2, false, beard); rr(-2.2, chin + 14, 4.4, 1.8, 0.8, '#c8a040', false); }   // (braided beard: the braid hanging from the chin)
  if (bardy) { ctx.beginPath(); ctx.ellipse(0, my + 0.5, 5.5, 2.6, 0, 0, TAU); ctx.fillStyle = mixHex(skin, 0.15); ctx.fill(); }   // lips
  if (fh === 7) { ctx.save(); headPath(); ctx.clip(); ctx.beginPath(); ctx.ellipse(0, -4, rx - 1, ry - 1, 0, 0.15, Math.PI - 0.15); ctx.lineWidth = 2.6; ctx.strokeStyle = beard; ctx.stroke(); ctx.restore(); reset(); }
  if (fh === 10) {   // mutton chops: down the cheeks to the jaw corners, chin clear
    ctx.save(); headPath(); ctx.clip();
    for (const s of [-1, 1]) shp(() => { ctx.beginPath(); ctx.moveTo(s * (rx + 2), -14); ctx.lineTo(s * (rx + 2), chin - 3); ctx.quadraticCurveTo(s * rx * 0.72, chin, s * 9.5, my + 1.5); ctx.quadraticCurveTo(s * rx * 0.55, my - 7, s * (rx - 4.2), -8); ctx.lineTo(s * (rx - 3.8), -14); ctx.closePath(); }, beard, () => hatch(-rx - 2, -14, rx + 2, chin, bTex, 0.3, 2.6, 0.8, 0.15));
    ctx.restore();
  }
  if (frk === 2 && expr !== 4) { ctx.strokeStyle = mixHex(skin, 0.35); ctx.lineWidth = 0.9; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 8.6, my + 0.4, 1.4, s > 0 ? 2.2 : -0.4, s > 0 ? 3.6 : 1, false); ctx.stroke(); } reset(); }
  const my2 = my;
  if (fh === 3) {   // goatee: chin patch joined to the mustache by thin lines round the mouth (drawn before the mouth, so a grin sits on top of it)
    ctx.beginPath(); ctx.moveTo(-7, my2 - 3); ctx.lineTo(-8.5, my2 + 3); ctx.quadraticCurveTo(-7, my2 + 12.5, 0, my2 + 13); ctx.quadraticCurveTo(7, my2 + 12.5, 8.5, my2 + 3); ctx.lineTo(7, my2 - 3);
    ctx.lineTo(5.6, my2 - 0.5); ctx.quadraticCurveTo(0, my2 + 5.2, -5.6, my2 - 0.5); ctx.closePath(); ctx.fillStyle = beard; ctx.fill();
  }
  if (fh === 11 || fh === 16) { ctx.beginPath(); ctx.moveTo(-5.8, my2 + 1.4); ctx.quadraticCurveTo(-7.6, my2 + 11, 0, my2 + 12.6); ctx.quadraticCurveTo(7.6, my2 + 11, 5.8, my2 + 1.4); ctx.quadraticCurveTo(0, my2 + 5.6, -5.8, my2 + 1.4); ctx.closePath(); ctx.fillStyle = beard; ctx.fill(); }   // (chin goatee, no mustache)
  if (fh === 8) { ctx.beginPath(); ctx.moveTo(-1.8, my2 + 3.4); ctx.quadraticCurveTo(0, my2 + 2.8, 1.8, my2 + 3.4); ctx.lineTo(0, my2 + 7.6); ctx.closePath(); ctx.fillStyle = beard; ctx.fill(); }   // (soul patch)
  // mouth (o.expr = morale: 2 grin, 1 flat, 4 frown; mo only flavours the face's own expression); lips (thin / medium / full) under it
  const m = o.expr != null ? 0 : mo, grin = expr === 2 || m === 2;
  if (f.lip && !bardy && m !== 3 && !grin) {
    ctx.save(); ctx.fillStyle = faceMix(skin, '#9c3f3f', sd >= 5 ? 0.16 : 0.28); ctx.globalAlpha = f.lip === 2 ? 0.75 : 0.5;
    const ly = my2 + (expr === 0 ? 3.4 : expr === 4 ? 1 : 2.2); ctx.beginPath(); ctx.ellipse(0, ly, f.lip === 2 ? 5 : 3.8, f.lip === 2 ? 2.1 : 1.3, 0, 0, TAU); ctx.fill();
    if (f.lip === 2) { ctx.beginPath(); ctx.ellipse(-2, my2 - 1.3, 2.6, 1.1, 0.1, 0, TAU); ctx.ellipse(2, my2 - 1.3, 2.6, 1.1, -0.1, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if (m === 3) { ctx.beginPath(); ctx.moveTo(-7, my2 - 1.5); ctx.quadraticCurveTo(0, my2 + 7, 7, my2 - 1.5); ctx.closePath(); fin(o.trim && o.trim !== '#ffffff' ? o.trim : '#3a7ad8'); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-4.5, my2 + 0.8); ctx.lineTo(4.5, my2 + 0.8); ctx.stroke(); reset(); }   // (mouthguard bite)
  else if (grin) { ctx.beginPath(); ctx.moveTo(-7, my2 - 1); ctx.quadraticCurveTo(0, my2 + 9, 7, my2 - 1); ctx.closePath(); fin('#ffffff'); if (m === 2) { ctx.fillStyle = '#5a1f1f'; ctx.fillRect(-0.7, my2 - 0.8, 1.4, 3.2); } }
  else { ctx.beginPath(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#5a1f1f';
    if (m === 1) { ctx.moveTo(-5, my2 + 0.6); ctx.quadraticCurveTo(1, my2 + 2.4, 6, my2 - 2); }   // (smirk)
    else if (expr === 0) { ctx.moveTo(-6, my2 - 1); ctx.quadraticCurveTo(0, my2 + 5, 6, my2 - 1); }
    else if (expr === 1) { ctx.moveTo(-4.5, my2); ctx.lineTo(4.5, my2); }
    else if (expr === 4) { ctx.moveTo(-5.5, my2 + 2.6); ctx.quadraticCurveTo(0, my2 - 3, 5.5, my2 + 2.6); }   // (frown)
    else { ctx.moveTo(-5, my2 + 1); ctx.quadraticCurveTo(0, my2 - 1.5, 5, my2 + 1); }
    ctx.stroke(); reset(); }
  if (fh === 15) { ctx.beginPath(); ctx.moveTo(-6.6, my2 - 3.3); ctx.quadraticCurveTo(-3, my2 - 5.6, 0, my2 - 4); ctx.quadraticCurveTo(3, my2 - 5.6, 6.6, my2 - 3.3); ctx.lineWidth = 1.3; ctx.strokeStyle = beard; ctx.stroke(); reset(); }   // (pencil mustache: a thin line just above the lip)
  if (fh === 2 || fh === 3 || fh === 16 || bardy) {   // mustache
    ctx.beginPath(); ctx.moveTo(-7, my2 - 3.5); ctx.quadraticCurveTo(-3, my2 - 7, 0, my2 - 3.8); ctx.quadraticCurveTo(3, my2 - 7, 7, my2 - 3.5);
    ctx.quadraticCurveTo(3, my2 - 1.5, 0, my2 - 2.6); ctx.quadraticCurveTo(-3, my2 - 1.5, -7, my2 - 3.5); ctx.closePath(); ctx.fillStyle = beard; ctx.fill();
  }
  if (fh === 9) for (const s of [-1, 1]) {   // handlebar: curled up at the ends
    ctx.beginPath(); ctx.moveTo(0, my2 - 3.8); ctx.quadraticCurveTo(s * 4, my2 - 7.2, s * 8, my2 - 3.4); ctx.quadraticCurveTo(s * 10.6, my2 - 1.6, s * 11.4, my2 - 5.6);
    ctx.quadraticCurveTo(s * 12, my2 - 1.4, s * 8.4, my2 - 1.4); ctx.quadraticCurveTo(s * 4, my2 - 1.8, 0, my2 - 2.6); ctx.closePath(); ctx.fillStyle = beard; ctx.fill(); ctx.lineWidth = 0.7; pen(); reset();
  }
  // --- hair on top (skipped under a hat, except what hangs below it)
  const hlK = f.hl ?? (ys === 2 ? [0, 0, 0, 2, 3][hv] : ys === 1 && hv === 3 ? 1 : ys === 8 ? 1 : ys === 7 && (hv === 0 || hv === 3) ? 1 : 0);
  const hairline = (h, k = hlK, open = false) => {   // the region above the hairline (open = just the forehead edge, for the pencil line)
    const y = top + h, tx = rx - 3.2; ctx.beginPath();
    if (!k) { if (open) { ctx.moveTo(-rx - capE, y - 1); ctx.quadraticCurveTo(0, y + 6, rx + capE, y - 1); } else { ctx.moveTo(-60, -60); ctx.lineTo(60, -60); ctx.lineTo(60, y); ctx.quadraticCurveTo(0, y + 6, -60, y); ctx.closePath(); } return; }
    const st = (a, b) => { if (open) ctx.moveTo(a, b); else { ctx.moveTo(-60, -60); ctx.lineTo(60, -60); ctx.lineTo(60, b); ctx.lineTo(a, b); } };
    const end = b => { if (!open) { ctx.lineTo(-60, b); ctx.closePath(); } };
    if (k === 1) { st(tx + 0.8, y + 9); ctx.lineTo(tx, y + 0.6); ctx.lineTo(-tx, y + 0.6); ctx.lineTo(-tx - 0.8, y + 9); end(y + 9); }   // (line-up: square temples)
    else if (k === 2) { st(tx + 1, y + 7); ctx.quadraticCurveTo(tx * 0.55, y - 1.8, 0, y + 4.6); ctx.quadraticCurveTo(-tx * 0.55, y - 1.8, -tx - 1, y + 7); end(y + 7); }   // (widow's peak)
    else { st(tx + 1, y + 6); ctx.quadraticCurveTo(tx * 0.7, y - 8, tx * 0.3, y - 1.5); ctx.quadraticCurveTo(0, y + 2.6, -tx * 0.3, y - 1.5); ctx.quadraticCurveTo(-tx * 0.7, y - 8, -tx - 1, y + 6); end(y + 6); }   // (receding)
  };
  const capClip = () => { hairline(capH); ctx.clip(); headPath(capE); ctx.clip(); };
  const cap = (h, e = 1.3, fill = hair, k = hlK, tex = 'h') => {   // the hair over the skull down to the hairline (tex: h strokes / c coils / b pulled back / l loc roots / g braid parting / n none)
    capH = h; capE = e;
    ctx.save(); hairline(h, k); ctx.clip(); headPath(e); fin(fill); headPath(e); ctx.clip();
    if (tex === 'h') hatch(-rx - e, top - e, rx + e, top + h + 9, hairTex, 0.42 * texA, 2.6, 0.85, 0.35);
    else if (tex === 'c') coils(-rx - e, top - e, rx + e, top + h + 8, 3.8);
    else if (tex === 'b') { ctx.strokeStyle = hairTex; ctx.globalAlpha = 0.5 * texA; ctx.lineWidth = 0.8; ctx.beginPath(); for (let x = -rx; x <= rx; x += 3.4) { ctx.moveTo(x, top + h + 6); ctx.quadraticCurveTo(x * 1.05, top + 4, x * 0.15, top - 2); } ctx.stroke(); ctx.globalAlpha = 1; }
    else if (tex === 'l') { ctx.strokeStyle = hairTex; ctx.globalAlpha = 0.6 * texA; ctx.lineWidth = 0.7; ctx.beginPath(); for (let y = top, i = 0; y < top + h + 6; y += 3, i++) for (let x = -rx - 2 + (i % 2) * 2; x < rx + 2; x += 4) { ctx.moveTo(x - 1.6, y); ctx.quadraticCurveTo(x, y + 1.8, x + 1.6, y); } ctx.stroke(); ctx.globalAlpha = 1; }
    else if (tex === 'g') { ctx.strokeStyle = mixHex(skin, 0.25); ctx.globalAlpha = 0.7; ctx.lineWidth = 0.7; ctx.beginPath(); for (let x = -rx * 0.6; x <= rx * 0.61; x += rx * 0.3) { ctx.moveTo(x, top + h + 2); ctx.lineTo(x * 0.6, top - 2); } for (const y of [top + 3, top + 7.5]) { ctx.moveTo(-rx, y + 2); ctx.quadraticCurveTo(0, y - 1, rx, y + 2); } ctx.stroke(); ctx.globalAlpha = 1; }
    tipBand(top - e - 1, top + 3.5); ctx.restore();
    ctx.save(); headPath(e + 0.6); ctx.clip(); hairline(h, k, true); ctx.lineWidth = 0.9; pen(); ctx.restore(); reset();
  };
  const stubble = (h, a, y0 = -60, y1 = 60, k = hlK) => {   // short ticks with the skin showing through (buzz cuts, fades, shaved heads)
    capH = h; capE = 0.6;
    ctx.save(); hairline(h, k); ctx.clip(); headPath(0.6); ctx.clip(); ctx.beginPath(); ctx.rect(-60, y0, 120, y1 - y0); ctx.clip();
    ctx.globalAlpha = a * 0.35; ctx.fillStyle = hair; ctx.fillRect(-rx - 2, top - 2, 2 * rx + 4, 2 * ry); ctx.globalAlpha = Math.min(1, a * texA);
    ctx.strokeStyle = hair; ctx.lineWidth = 0.75; ctx.beginPath();
    for (let y = top - 1, i = 0; y < top + h + 10; y += 1.6, i++) for (let x = -rx - 1 + (i % 2) * 0.8, k2 = 0; x < rx + 1; x += 1.7, k2++) { const j = ((D >>> ((i + k2 * 3) % 29)) & 3) * 0.3; ctx.moveTo(x + j, y); ctx.lineTo(x + j + 0.5, y - 0.75); }
    ctx.stroke(); ctx.restore();
  };
  const fadeSides = (y, a = 0.7) => stubble(14, a, y, 60);   // (short faded sides below y)
  const curl = (x, y, r, fill) => { ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.92, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); ctx.save(); ctx.strokeStyle = hairTex; ctx.globalAlpha *= 0.7 * texA; ctx.lineWidth = 0.7; ctx.beginPath(); const a0 = Math.abs(x * 7 + y) % 6; ctx.arc(x + 0.3, y + 0.3, r * 0.52, a0, a0 + 4.2); ctx.stroke(); ctx.restore(); reset(); };
  if (!capped && ys > 0) {
    if (ys === 1) {   // buzz: stubble (fades lighten below their line), line-up, 360 waves
      const fy = top + [17, 13, 9, 40, 40][hv]; stubble(9, 1, -60, fy); if (hv <= 2) stubble(9, 0.3, fy, 60);
      if (hv === 3) { ctx.save(); headPath(0.6); ctx.clip(); hairline(9, 1, true); ctx.lineWidth = 0.8; ctx.strokeStyle = mixHex(hair, 0.2); ctx.stroke(); ctx.restore(); reset(); }
      if (hv === 4) { ctx.save(); capClip(); ctx.strokeStyle = mixHex(hair, 0.4, 255); ctx.globalAlpha = 0.6; ctx.lineWidth = 0.75; ctx.beginPath(); for (let j = 0; j < 4; j++) { const y0 = top + 1.5 + j * 2.6; for (let x = -rx, i = 0; x <= rx; x += 0.9, i++) { const y = y0 + (x / rx) * (x / rx) * 4 + Math.sin(x * 1.3 + j) * 0.55; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } } ctx.stroke(); ctx.restore(); }
    } else if (ys === 2) {   // short: crew / side part / textured crop / widow's peak / receding
      cap(hv === 4 ? 9 : 11, hv === 0 ? 1.2 : 1.4);
      if (hv === 0) { ctx.strokeStyle = hair; ctx.lineWidth = 1.3; ctx.beginPath(); for (let k = 0; k <= 12; k++) { const a = Math.PI * 1.1 + k * Math.PI * 0.8 / 12, px = Math.cos(a) * (rx + 1.2), py = -4 + Math.sin(a) * (ry + 1.2); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * 1.8 + Math.sin(a) * 0.5, py + Math.sin(a) * 1.8); } ctx.stroke(); reset(); hairTop = top - 3; }
      if (hv === 1) { const s = dv(12, 2) ? 1 : -1; ctx.save(); capClip(); ctx.strokeStyle = skin; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(s * rx * 0.45, top + capH + 2); ctx.lineTo(s * rx * 0.3, top + 0.5); ctx.stroke(); ctx.strokeStyle = hairTex; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.6; ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.moveTo(s * rx * 0.3, top + 1.5 + k * 2.4); ctx.quadraticCurveTo(-s * rx * 0.2, top + k * 2.6, -s * (rx + 1), top + 5 + k * 2.6); } ctx.stroke(); ctx.restore(); }
      if (hv === 2) { const y = top + capH, n = 9, st = (2 * rx - 4) / n; shp(() => { ctx.beginPath(); ctx.moveTo(-rx + 2, y - 4); for (let i = 0; i < n; i++) { const x = -rx + 2 + i * st; ctx.lineTo(x + st / 2, y + 2.8 + ((D >>> i) & 1) * 1.2); ctx.lineTo(x + st, y + 0.4); } ctx.lineTo(rx - 2, y - 4); ctx.closePath(); }, hair, () => hatch(-rx, y - 5, rx, y + 5, hairTex, 0.45 * texA, 1.8, 0.8, -0.2), 1.1); }
    } else if (ys === 3) {   // swept: slick back / side sweep / curtains / pompadour
      cap(hv === 2 ? 10 : 13, 2.2);
      if (hv === 0) { ctx.save(); capClip(); ctx.strokeStyle = hairTex; ctx.globalAlpha = 0.6 * texA; ctx.lineWidth = 0.9; ctx.beginPath(); for (const x of [-11, -6, -1, 4, 9]) { ctx.moveTo(x, top + 13); ctx.quadraticCurveTo(x * 1.15, top + 3, x * 0.5, top - 2); } ctx.stroke(); ctx.restore(); }
      if (hv === 1) { const s = dv(12, 2) ? 1 : -1; shp(() => { ctx.beginPath(); ctx.moveTo(-s * rx * 0.4, top + 1); ctx.quadraticCurveTo(-s * rx * 0.15, top + 11, s * (rx - 0.5), top + 14.5); ctx.quadraticCurveTo(s * (rx + 1.8), top + 4, s * rx * 0.3, top - 2); ctx.quadraticCurveTo(-s * rx * 0.1, top - 2.2, -s * rx * 0.4, top + 1); ctx.closePath(); }, hair, () => hatch(-rx - 3, top - 5, rx + 3, top + 15, hairTex, 0.45 * texA, 2.4, 0.85, -s * 0.6), 1.1); hairTop = top - 3; }
      if (hv === 2) for (const s of [-1, 1]) shp(() => { ctx.beginPath(); ctx.moveTo(s * 0.6, top + 1); ctx.quadraticCurveTo(s * rx * 0.5, top + 3, s * (rx - 0.5), top + 15); ctx.lineTo(s * (rx - 3.4), top + 17.5); ctx.quadraticCurveTo(s * rx * 0.45, top + 10.5, s * 1.4, top + 6.5); ctx.closePath(); }, hair, () => hatch(-rx, top, rx, top + 18, hairTex, 0.45 * texA, 2.4, 0.85, -s * 0.5), 1.1);
      if (hv === 3) { shp(() => { ctx.beginPath(); ctx.moveTo(-rx + 0.5, top + 9); ctx.bezierCurveTo(-rx - 1, top - 4, -rx * 0.2, top - 12, rx * 0.35, top - 10); ctx.quadraticCurveTo(rx + 2.5, top - 6, rx + 0.8, top + 7); ctx.quadraticCurveTo(rx * 0.3, top + 0.5, -rx * 0.3, top + 3); ctx.quadraticCurveTo(-rx * 0.8, top + 4.5, -rx + 0.5, top + 9); ctx.closePath(); }, hair, () => { ctx.strokeStyle = hairTex; ctx.globalAlpha = 0.55 * texA; ctx.lineWidth = 0.85; ctx.beginPath(); for (let k = 0; k < 5; k++) { ctx.moveTo(-rx + 3 + k, top + 11 - k); ctx.bezierCurveTo(-rx + k * 2, top - 3 + k * 2, rx * 0.2, top - 8 + k * 2.4, rx - k, top + 6 - k * 0.5); } ctx.stroke(); ctx.globalAlpha = 1; tipBand(top - 12, top - 4); }); hairTop = top - 11; }
    } else if (ys === 4) {   // afro front: coils over the skull; tapered / frohawk sides faded; sponge curls = small coil clumps
      if (hv === 1 || hv === 2) fadeSides(top + (hv === 2 ? 4 : 13), hv === 2 ? 0.75 : 0.9);
      if (hv === 2) { stubble(10, 0.7); shp(() => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-6.5, top - 3, 13, 16, 6); else ctx.rect(-6.5, top - 3, 13, 16); }, hair, () => coils(-8, top - 4, 8, top + 14, 3)); }
      else if (hv === 3) { cap(9, 1.3, hair, 0, 'c'); for (let r = 0; r < 2; r++) for (let k = 0; k < 7 - r; k++) { const x = -rx * 0.8 + (k + r * 0.5) * rx * 0.27, y = top - 1 + r * 4 + Math.abs(x) * 0.12; for (let j = 0; j < 3; j++) curl(x + (j - 1) * 1.3, y - (j === 1 ? 1.2 : 0), 1.6 + dv(k + j, 2) * 0.3, r === 0 && tipC ? faceMix(hair, tipC, 0.7) : hair); } hairTop = top - 4; }
      else cap(9, 1.5, hair, 0, 'c');
    } else if (ys === 5) {   // long on top: a part; man bun / ponytail pulled back
      cap(hv === 3 ? 10 : 12, hv >= 4 ? 1.5 : 1.8, hair, 0, hv >= 4 ? 'b' : 'h');
      if (hv <= 2) { const s = dv(14, 3) - 1; ctx.save(); capClip(); ctx.strokeStyle = skin; ctx.globalAlpha = 0.8; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(s * rx * 0.25, top + capH + 2); ctx.lineTo(s * rx * 0.12, top + 0.5); ctx.stroke(); ctx.restore(); }
      if (hv === 4) { ell(0, top - 4.5, 7, 5.8, hair); ctx.save(); ctx.strokeStyle = hairTex; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.7 * texA; ctx.beginPath(); ctx.arc(0, top - 4.5, 3.6, 0.5, 4.6); ctx.stroke(); ctx.restore(); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-4, top + 0.6); ctx.quadraticCurveTo(0, top + 1.8, 4, top + 0.6); ctx.stroke(); reset(); hairTop = top - 11; }
      if (hv === 5) { ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(rx - 3, -9); ctx.lineTo(rx + 0.5, -7); ctx.stroke(); reset(); }
    } else if (ys === 6) {   // locs: roots on the skull, locs falling from the crown over the forehead / temples; high bun; fade sides
      if (hv === 4) fadeSides(top + 12, 0.8);
      cap(hv === 4 ? 9 : 11, 2.2, hair, 0, 'l');
      if (hv === 3) { const bp = () => { ctx.beginPath(); ctx.ellipse(0, top - 6, 10, 7.5, 0, 0, TAU); }; shp(bp, hair, () => { ctx.strokeStyle = hairTex; ctx.globalAlpha = 0.65 * texA; ctx.lineWidth = 0.75; ctx.beginPath(); for (let k = 0; k < 6; k++) { ctx.moveTo(-9 + k * 3.4, top - 12); ctx.quadraticCurveTo(-7 + k * 3, top - 4, -8 + k * 3.2, top - 0.5); } ctx.stroke(); ctx.globalAlpha = 1; tipBand(top - 14, top - 9); }); ctx.strokeStyle = '#c84a3a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, top + 0.6); ctx.quadraticCurveTo(0, top + 2.2, 6, top + 0.6); ctx.stroke(); reset(); hairTop = top - 14; }
      else if (hv !== 2) { const sh = hv === 0 ? 0.8 : 1; for (const i of [-3, 3, -2, 2, -1, 1, 0]) { if (hv === 4 && Math.abs(i) === 3) continue; const a = Math.abs(i), s = Math.sign(i) || 1, xi = i / 3 * (rx - 1); loc(xi * 0.4, top - 0.5, xi * 1.14 + s * (hv === 0 ? 2 : 1), top + ([11, 14, 17, 26][a] + dv(a * 3 + (s > 0 ? 1 : 0), 3)) * sh, s * (1.4 + a * 0.4), 4.2, 3.3); } hairTop = top - 2.5; }
    } else if (ys === 7) {   // braids: cornrows following the skull back from the hairline; box braids / beads over a parted base
      if (hv === 0 || hv === 3) { cap(10, 1.4, mixHex(skin, 0.3), 1, 'n'); const n = hv === 3 ? 4 : 7; for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5, xi = t * 1.7 * (rx - 2); braid(xi, top + capH + 1, xi * 0.42, top - 0.5, xi * 0.14, hv === 3 ? 3.8 : 3); } }
      else cap(11, 1.6, hair, 0, 'g');
    } else if (ys === 8) {   // high-top: flared sides, a soft textured top, faded sides below it (slanted / a part line)
      fadeSides(top + 9, 0.75);
      const w0 = rx - 1.2, w1 = rx + 2.4, yb = top + 11, yl = top - (hv === 1 ? 8 : 11), yr = top - (hv === 1 ? 15 : 11), yt = Math.min(yl, yr);
      const htP = () => { ctx.beginPath(); ctx.moveTo(-w0, yb); ctx.quadraticCurveTo(-w0 - 0.4, yb - 8, -w1, yl + 2.5); ctx.quadraticCurveTo(-w1, yl, -w1 + 2, yl);
        for (let i = 1; i <= 9; i++) { const x = -w1 + 2 + (2 * w1 - 4) * i / 9, yy = yl + (yr - yl) * i / 9; ctx.quadraticCurveTo(x - (w1 - 2) / 9, yy - 1.6 - ((D >>> i) & 1) * 0.8, x, yy); }
        ctx.quadraticCurveTo(w1, yr, w1, yr + 2.5); ctx.quadraticCurveTo(w0 + 0.4, yb - 8, w0, yb); ctx.quadraticCurveTo(0, yb + 3, -w0, yb); ctx.closePath(); };
      shp(htP, hair, () => { hatch(-w1, yt - 3, w1, yb + 3, hairTex, 0.4 * texA, 2.4, 0.85, 0.05); coils(-w1, yt - 2, w1, top, 3.2, 0.35); tipBand(yt - 3, yt + 3); });
      if (hv === 2) { ctx.strokeStyle = skin; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(w0 - 3.6, yb - 0.5); ctx.lineTo(w0 - 5.8, yl + 4); ctx.stroke(); reset(); }
      capH = 11; capE = 1.3; hairTop = yt - 2.4; hairW = w1 + 0.5;
    } else if (ys === 9) {   // curly top: curls only on top (loose / tight coils / twists), short sides
      fadeSides(top + 10, 0.8); cap(hv === 0 ? 8 : 9, 1.2, hair, 0, 'n');
      if (hv === 2) for (let k = 0; k < 7; k++) { const x = -rx * 0.75 + k * rx * 0.25; braid(x, top + 6.5, x + 0.6, top - 4 + Math.abs(x) * 0.15, 0.4, 3.4); }
      else { const rows = hv === 0 ? [[5, top - 1, 4.6], [4, top + 5.5, 4.2]] : [[8, top - 2, 2.5], [7, top + 2, 2.4], [6, top + 6, 2.3]];
        rows.forEach(([n, y, r], ri) => { for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * (2 * rx * 0.86 / n) + (dv(k + ri * 7, 3) - 1) * 0.5, r2 = r * (0.85 + dv(k * 2 + ri, 4) * 0.08); curl(x, y + Math.abs(x) * 0.18 + (dv(k + ri, 2) - 0.5), r2, ri === 0 && tipC ? faceMix(hair, tipC, 0.7) : hair); } }); }
      hairTop = top - 6; hairW = rx + 2;
    }
    if (ys === 2 || ys === 3 || ys === 5) { ctx.beginPath(); ctx.strokeStyle = mixHex(hair, 0.35, 255); ctx.lineWidth = 1.3; ctx.moveTo(-5, top + 1); ctx.lineTo(-8, top + 6); ctx.stroke(); reset(); }   // (a shine)
    if (gr && ![4, 6, 7].includes(ys)) {   // grey at the temples, inside the hair, blended with strokes
      ctx.save(); capClip(); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(s * (rx - 1) + 4.4, top + capH - 1); ctx.ellipse(s * (rx - 1), top + capH - 1, 4.4, 7, 0, 0, TAU); } ctx.clip();
      ctx.fillStyle = FACE_HAIRS[6]; ctx.globalAlpha = 0.3; ctx.fillRect(-60, -60, 120, 120); ctx.globalAlpha = 1; hatch(-rx - 5, top, rx + 5, top + capH + 8, '#dcdcdc', 0.75, 1.5, 0.8, 0.5); ctx.restore();
    }
    if (hx === 1 && (ys === 2 || ys === 8)) { ctx.strokeStyle = mixHex(skin, 0.15); ctx.lineWidth = 0.8; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (rx - 0.5), top + 9); ctx.lineTo(s * (rx - 5), top + 6.5); ctx.stroke(); } reset(); }   // (old fade lines)
    if (hx === 4 && ys === 2) for (let k = 0; k < 5; k++) { const x = -10 + k * 5; ctx.beginPath(); ctx.arc(x, top + 1, 2.2, 0, TAU); ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = hairTex; ctx.lineWidth = 0.7; ctx.stroke(); reset(); }   // (old twists)
  }
  if (!capped && ys === 0) {   // bald: clean / a shaved shadow / horseshoe
    if (hv === 1) stubble(9, 0.45);
    if (hv === 2) { ctx.save(); headPath(1); ctx.clip(); for (const s of [-1, 1]) shp(() => { ctx.beginPath(); ctx.moveTo(s * (rx + 2), -1.5); ctx.lineTo(s * (rx + 2), top + 12); ctx.quadraticCurveTo(s * rx * 0.86, top + 12.5, s * rx * 0.76, top + 16); ctx.quadraticCurveTo(s * rx * 0.8, -6, s * (rx - 2), -1.5); ctx.closePath(); }, hair, () => hatch(-rx - 2, top + 8, rx + 2, 0, hairTex, 0.4 * texA, 2.6, 0.85, 0.35)); ctx.restore(); reset(); }
    ctx.beginPath(); ctx.moveTo(-6, top + 4); ctx.quadraticCurveTo(-3, top + 2, 0, top + 2.6); ctx.lineWidth = 1.5; ctx.strokeStyle = mixHex(skin, 0.45, 255); ctx.stroke(); reset();
  }
  if (ys <= 1 && hx === 2 && !capped) rr(-3.4, top - 5, 6.8, 18, 3, hair);   // (old mohawk)
  // what hangs below a hat too: long hair over the ears + strands in front of the shoulders, side locs, side braids, two long braids, sideburns
  if (ys === 5 && hv <= 2) for (const s of [-1, 1]) {
    shp(() => { ctx.beginPath(); ctx.moveTo(s * rx * 0.45, top + 11); ctx.quadraticCurveTo(s * (rx - 1), top + 11.5, s * (rx - 2.8), top + 20); ctx.quadraticCurveTo(s * (rx - 3.2), -2, s * (rx - 1.8), chin - 6); ctx.quadraticCurveTo(s * (rx + 0.5), chin, s * (rx + 1.5), chin + 2);
      ctx.lineTo(s * (rx + 6), chin + 1); ctx.quadraticCurveTo(s * (rx + 4.5), -8, s * (rx + 1.6), top + 6); ctx.quadraticCurveTo(s * rx * 0.75, top + 4, s * rx * 0.45, top + 11); ctx.closePath(); }, hair,
      () => hatch(-rx - 8, top, rx + 8, chin + 4, hairTex, 0.38 * texA, 2.8, 0.85, 0.06), 1.1);
    loc(s * (rx + 2.5), chin - 5, s * (rx + 9.5), chin + 22 + dv(s > 0 ? 5 : 6, 4), s * (hv === 1 ? 3 : 1.5), 7, hv === 2 ? 2.4 : 3.6, hair, false);
  }
  if (ys === 6 && (hv === 0 || hv === 1 || hv === 5)) for (const s of [-1, 1]) loc(s * (rx - 1.2), top + 12, s * (rx + 1.8), hv === 5 ? chin + 14 : hv ? chin + 4 : chin - 7, s * 1, 4, 3.2);
  if (ys === 7 && (hv === 1 || hv === 2)) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) braid(s * (rx - 2.5 + k * 2), top + 12 + k, s * (rx + 0.5 + k * 1.5), chin + 8 + k * 4, s, 3.2, hv === 2);
  if (ys === 7 && hv === 3) for (const s of [-1, 1]) braid(s * (rx + 0.5), -3, s * (rx + 5), chin + 26, s * 2.4, 5);
  if ([1, 2, 3, 8, 9].includes(ys) || (ys === 4 && hv !== 2) || (ys === 6 && hv === 4)) {   // sideburns (joining a beard)
    const joined = (fh >= 4 && fh <= 7) || fh === 10 || fh === 13, y0 = capped ? top + 15 : top + capH + 3;
    ctx.save(); headPath(); ctx.clip(); ctx.fillStyle = hair; ctx.globalAlpha = ys === 1 ? 0.6 : 1;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (rx + 1), y0); ctx.lineTo(s * (rx - 3.6), y0 + 1); ctx.lineTo(s * (rx - 3.2), joined ? my - 8 : -1.5); ctx.lineTo(s * (rx + 1), joined ? my - 6 : -1); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // --- hats (skull cap / ball cap / visor / bucket / beanie / bandana), then the other accessories
  if (hat) {
    const hc = hatC, hl2 = mixHex(hc, 0.35, 255), sh = mixHex(hc, 0.3);
    const dome = yb => { ctx.save(); ctx.beginPath(); ctx.rect(-60, -60, 120, yb + 60); ctx.clip(); headPath(2.4); fin(hc); headPath(2.4); ctx.clip(); hatch(-rx - 3, top - 3, rx + 3, yb, hl2, 0.25, 3, 0.8); ctx.restore(); };
    const fShadow = y => { ctx.save(); headPath(); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-rx - 2, y, 2 * rx + 4, 2.6); ctx.restore(); };
    const brim = (y0, y1, w) => { ctx.beginPath(); ctx.moveTo(-rx - w, y0); ctx.quadraticCurveTo(0, y0 - 3.5, rx + w, y0); ctx.quadraticCurveTo(rx + w - 1, y1 - 0.5, 0, y1); ctx.quadraticCurveTo(-rx - w + 1, y1 - 0.5, -rx - w, y0); ctx.closePath(); fin(mixHex(hc, 0.15));
      ctx.strokeStyle = hl2; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-rx - w + 2, y0 + 0.6); ctx.quadraticCurveTo(0, y0 - 2.2, rx + w - 2, y0 + 0.6); ctx.stroke(); reset(); };
    if (hat === 1) {   // skull cap: a dome, a folded band and its shadow on the forehead
      dome(top + 15); fShadow(top + 15.5);
      rr(-rx - 2.6, top + 10.5, 2 * rx + 5.2, 5.6, 2, sh, true);
      ctx.beginPath(); ctx.moveTo(-rx - 1, top + 13.2); ctx.quadraticCurveTo(0, top + 14.2, rx + 1, top + 13.2); ctx.lineWidth = 0.6; ctx.strokeStyle = mixHex(hc, 0.5, 255); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, top + 3); ctx.lineTo(-9, top + 8); ctx.lineWidth = 1.3; ctx.strokeStyle = mixHex(hc, 0.4, 255); ctx.stroke(); reset();
    } else if (hat === 2) {   // ball cap: crown, seams, button, the brim toward us
      dome(top + 12); fShadow(top + 15.6);
      ctx.strokeStyle = sh; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, top - 2); ctx.lineTo(0, top + 11); ctx.moveTo(-rx * 0.55, top + 1); ctx.quadraticCurveTo(-rx * 0.4, top + 6, -rx * 0.45, top + 11); ctx.moveTo(rx * 0.55, top + 1); ctx.quadraticCurveTo(rx * 0.4, top + 6, rx * 0.45, top + 11); ctx.stroke(); reset();
      ctx.lineWidth = 1; ell(0, top - 2.2, 1.6, 1.1, sh); reset(); brim(top + 11, top + 15.6, 4);
    } else if (hat === 3) { fShadow(top + 15.6); rr(-rx - 2.2, top + 8.5, 2 * rx + 4.4, 5, 2, hc); brim(top + 11.5, top + 15.8, 4); }   // visor: band + brim, the hair shows on top
    else if (hat === 4) {   // bucket hat: soft crown, band, a drooping brim
      const cp = () => { ctx.beginPath(); ctx.moveTo(-rx - 1.5, top + 12); ctx.bezierCurveTo(-rx - 1, top - 10, rx + 1, top - 10, rx + 1.5, top + 12); ctx.closePath(); };
      shp(cp, hc, () => { hatch(-rx - 3, top - 6, rx + 3, top + 12, hl2, 0.25, 3, 0.8); ctx.fillStyle = sh; ctx.fillRect(-rx - 3, top + 8, 2 * rx + 6, 3); });
      ctx.beginPath(); ctx.moveTo(-rx - 9, top + 16); ctx.quadraticCurveTo(-rx - 2, top + 8.5, 0, top + 9.5); ctx.quadraticCurveTo(rx + 2, top + 8.5, rx + 9, top + 16); ctx.quadraticCurveTo(0, top + 12.5, -rx - 9, top + 16); ctx.closePath(); fin(mixHex(hc, 0.12));
      ctx.save(); ctx.setLineDash([1.2, 1.4]); ctx.strokeStyle = hl2; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-rx - 6, top + 14.2); ctx.quadraticCurveTo(0, top + 9, rx + 6, top + 14.2); ctx.stroke(); ctx.restore(); reset(); hatTop = top - 4.5;
    } else if (hat === 5) {   // beanie: taller dome, a ribbed cuff
      const bp = () => { ctx.beginPath(); ctx.moveTo(-rx - 2.6, top + 15); ctx.lineTo(-rx - 2.2, top + 6); ctx.bezierCurveTo(-rx - 1.5, top - 11, rx + 1.5, top - 11, rx + 2.2, top + 6); ctx.lineTo(rx + 2.6, top + 15); ctx.closePath(); };
      shp(bp, hc, () => hatch(-rx - 3, top - 8, rx + 3, top + 15, hl2, 0.25, 2.2, 0.8, 0.05));
      rr(-rx - 3, top + 8, 2 * rx + 6, 7, 2.4, mixHex(hc, 0.12)); ctx.strokeStyle = sh; ctx.lineWidth = 0.7; ctx.beginPath(); for (let x = -rx - 1.5; x < rx + 2; x += 2.2) { ctx.moveTo(x, top + 9); ctx.lineTo(x, top + 14); } ctx.stroke(); reset(); hatTop = top - 6.5;
    } else if (hat === 6) {   // bandana: a dotted cloth tied at the side
      dome(top + 13); ctx.save(); ctx.beginPath(); ctx.rect(-60, -60, 120, top + 73); ctx.clip(); headPath(2.4); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let y = top - 1, i = 0; y < top + 13; y += 3.4, i++) for (let x = -rx + (i % 2) * 2.2; x < rx + 2; x += 4.4) { ctx.beginPath(); ctx.arc(x, y, 0.6, 0, TAU); ctx.fill(); } ctx.restore();
      ctx.beginPath(); ctx.moveTo(-rx - 2.2, top + 12.6); ctx.quadraticCurveTo(0, top + 14, rx + 2.2, top + 12.6); ctx.lineWidth = 0.9; pen(); reset();
      for (const a of [0.5, 1.1]) { ctx.beginPath(); ctx.moveTo(rx + 1.5, top + 10); ctx.lineTo(rx + 1.5 + Math.cos(a) * 7, top + 10 + Math.sin(a) * 7); ctx.lineTo(rx + 1.5 + Math.cos(a + 0.35) * 6, top + 10 + Math.sin(a + 0.35) * 6); ctx.closePath(); ctx.lineWidth = 1; fin(hc); reset(); }
    }
  }
  if (f.acc & 2) {   // headband: follows the skull's curve, a little sheen
    const hb = o.trim && o.trim !== '#ffffff' ? o.trim : '#f2f2f2';
    ctx.beginPath(); ctx.moveTo(-rx - 1.4, top + 9); ctx.quadraticCurveTo(0, top + 6, rx + 1.4, top + 9); ctx.lineTo(rx + 1.4, top + 14); ctx.quadraticCurveTo(0, top + 11, -rx - 1.4, top + 14); ctx.closePath(); fin(hb);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-rx * 0.6, top + 9.6); ctx.quadraticCurveTo(0, top + 7.4, rx * 0.4, top + 9); ctx.stroke(); reset();
  }
  if (gl) {   // glasses: thin / round / aviator / thick frames / sunglasses / readers low on the nose
    const gy = gl === 6 ? -1.6 : -6;
    ctx.strokeStyle = gl === 4 || gl === 5 ? '#1e1e24' : gl === 3 ? '#b8963a' : '#4a3420'; ctx.lineWidth = gl === 4 ? 2.1 : 1.05;
    const lensP = s => { const x = s * (ex + 0.5); ctx.beginPath();
      if (gl === 2) ctx.arc(x, gy, 5, 0, TAU);
      else if (gl === 3) { ctx.moveTo(x - s * 5.4, gy - 3.6); ctx.lineTo(x + s * 5.8, gy - 3.8); ctx.quadraticCurveTo(x + s * 6.2, gy + 4.8, x + s * 0.6, gy + 4.6); ctx.quadraticCurveTo(x - s * 5.6, gy + 3.4, x - s * 5.4, gy - 3.6); }
      else if (gl === 6) { ctx.moveTo(x - 4.6, gy - 1.2); ctx.lineTo(x + 4.6, gy - 1.2); ctx.quadraticCurveTo(x + 4.4, gy + 3.2, x, gy + 3.4); ctx.quadraticCurveTo(x - 4.4, gy + 3.2, x - 4.6, gy - 1.2); }
      else if (ctx.roundRect) ctx.roundRect(x - 5.6, gy - 4.2, 11.2, 8.2, gl === 1 ? 2.8 : 1.8); else ctx.rect(x - 5.6, gy - 4.2, 11.2, 8.2); };
    for (const s of [-1, 1]) { lensP(s); ctx.fillStyle = gl === 5 ? 'rgba(20,22,30,0.88)' : gl === 3 ? 'rgba(90,120,140,0.3)' : 'rgba(255,255,255,0.22)'; ctx.fill(); pen(); }
    const bx = ex + 0.5 - (gl === 2 ? 5 : gl === 6 ? 4.6 : 5.6);
    ctx.beginPath(); ctx.moveTo(-bx, gy - 0.6); ctx.quadraticCurveTo(0, gy - 2, bx, gy - 0.6); if (gl === 3) { ctx.moveTo(-bx, gy - 3.4); ctx.lineTo(bx, gy - 3.4); }
    ctx.moveTo(-ex - 6, gy - 1); ctx.lineTo(-rx, -6); ctx.moveTo(ex + 6, gy - 1); ctx.lineTo(rx, -6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (ex + 0.5) - 3.5, gy - 2.6); ctx.lineTo(s * (ex + 0.5) - (gl === 5 ? 0.5 : 1.6), gy - (gl === 5 ? 0.2 : 2.6)); ctx.stroke(); }
    reset();
  }
  if (hs) {   // headset: the band rides over the hair / hat, cups on the ears (or one), a boom mic with its foam
    const rb = Math.max(rx + 3.2, hairW + 1.2), qb = Math.max(ry + 3.2, -4 - (capped ? hatTop : hairTop) + 1.4);
    ctx.beginPath(); ctx.ellipse(0, -4, rb, qb, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.lineWidth = 2.6; ctx.strokeStyle = '#2a2a30'; ctx.stroke();
    if (rb > rx + 4.5) { const ey = -4 + qb * Math.sin(Math.PI * 1.04), exx = rb * Math.cos(Math.PI * 1.04); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(exx, ey); ctx.lineTo(-rx - 3, -9); if (hs === 1) { ctx.moveTo(-exx, ey); ctx.lineTo(rx + 3, -9); } ctx.stroke(); }
    ctx.strokeStyle = line; ctx.lineWidth = 1.2; rr(-rx - 6.2, -9.5, 6.4, 12.5, 2.4, '#2a2a30'); if (hs === 1) rr(rx - 0.2, -9.5, 6.4, 12.5, 2.4, '#2a2a30'); else rr(rx - 1.5, -14, 4, 7, 2, '#3a3a40');
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-rx - 5, -8, 1.4, 9);
    ctx.beginPath(); ctx.moveTo(-rx - 3, 3); ctx.quadraticCurveTo(-rx + 1, my + 4, -5, my + 3.5); ctx.lineWidth = 1.3; ctx.strokeStyle = '#2a2a30'; ctx.stroke();
    ell(-5, my + 3.5, 2.2, 1.8, '#3a3a40', false); reset();
  }
  if (f.acc & 16) {   // earrings (bit 16: face objects only): hoops / studs / diamonds / one hoop / dangles (old faces: stud picks)
    const er = f.er || (f.stud ? 2 : 1), ly = -4 + eh - 1;
    ctx.strokeStyle = '#d9a82a'; ctx.fillStyle = '#e8bd3a'; ctx.lineWidth = 1.1;
    for (const s of er === 4 || er === 7 ? [-1] : er === 6 ? [1] : [-1, 1]) { const x = s * (rx + 0.6); ctx.beginPath();   // (6 his left = the viewer's right, 7 his right)
      if (er === 2 || er >= 6) { ctx.arc(x, ly - 2.4, 1.1, 0, TAU); ctx.fill(); }
      else if (er === 3) { ctx.fillStyle = '#eaf4ff'; ctx.arc(x, ly - 2.4, 1.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - 2.2, ly - 2.4); ctx.lineTo(x + 2.2, ly - 2.4); ctx.moveTo(x, ly - 4.6); ctx.lineTo(x, ly - 0.2); ctx.stroke(); ctx.fillStyle = '#e8bd3a'; ctx.strokeStyle = '#d9a82a'; ctx.lineWidth = 1.1; }
      else if (er === 5) { ctx.moveTo(x, ly - 1); ctx.lineTo(x, ly + 3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, ly + 2.4); ctx.lineTo(x, ly + 6); ctx.moveTo(x - 1.4, ly + 3.6); ctx.lineTo(x + 1.4, ly + 3.6); ctx.stroke(); }
      else { ctx.arc(x, ly + 0.6, 1.8, 0, TAU); ctx.stroke(); } }
    reset();
  }
  if (xt & 1) { ctx.save(); ctx.translate(rx + 1.2, -10.5); ctx.rotate(-0.85); ctx.lineWidth = 0.7; rr(-8, -1.2, 13, 2.4, 0.4, '#f2c230'); ctx.beginPath(); ctx.moveTo(5, -1.2); ctx.lineTo(8, 0); ctx.lineTo(5, 1.2); ctx.closePath(); fin('#e9cfa2'); rr(-9.6, -1.2, 1.8, 2.4, 0.5, '#e98a9a'); ctx.restore(); reset(); }   // (pencil behind the ear)
  if (mth === 1) { ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(3, my + 0.4); ctx.lineTo(11.5, my - 2.6); ctx.stroke(); reset(); }   // (toothpick)
  else if (mth === 2) { ctx.lineWidth = 1; ell(1, my + 1.4, 4.6, 4.2, '#f39ac6'); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-0.6, my - 0.2, 1.1, 0, TAU); ctx.fill(); reset(); }   // (a gum bubble)
  else if (mth === 3) { ctx.lineWidth = 1; rr(-1.4, my - 1.6, 9, 3.6, 1.4, '#c9ccd2'); ell(6.6, my + 0.3, 2.2, 2.2, '#c9ccd2'); ctx.strokeStyle = '#1c1c24'; ctx.beginPath(); ctx.moveTo(8, my + 1.6); ctx.quadraticCurveTo(10, chin + 4, 9, chin + 12); ctx.stroke(); reset(); }   // (whistle)
  else if (mth === 4) {   // play sheet held up over the mouth
    ctx.save(); ctx.translate(-2, my + 5.5); ctx.rotate(-0.12); ctx.lineWidth = 1.1; rr(-12, -9.5, 22, 17, 1.2, '#fbfaf4');
    ctx.strokeStyle = '#7a8aa8'; ctx.lineWidth = 0.5; ctx.beginPath(); for (let y = -6; y < 7; y += 3) { ctx.moveTo(-10, y); ctx.lineTo(8, y); } ctx.stroke();
    ctx.strokeStyle = '#c83a3a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-7, -5); ctx.lineTo(-4, -2); ctx.moveTo(-4, -5); ctx.lineTo(-7, -2); ctx.moveTo(-5, 1); ctx.quadraticCurveTo(0, -4, 5, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(4, 3.5, 1.6, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.1; ctx.strokeStyle = line; rr(-15, 2, 7, 9, 3, skin); ctx.restore(); reset();
  }
  if (o.hurt) {   // a band-aid doodle (the INJ / TIRED tags stay the readable source)
    const s = dv(6, 2) ? 1 : -1, fore = !!eb || dv(8, 3) === 0, bx = fore ? s * 5 : s * (ex + 2), by = fore ? top + 9 : 2;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(s * (fore ? 0.35 : -0.5));
    rr(-6, -2, 12, 4, 2, '#e9c39a', false); ctx.lineWidth = 0.7; ctx.strokeStyle = '#9a6a3a'; ctx.stroke();
    ctx.fillStyle = '#f6e2c8'; ctx.fillRect(-2, -1.6, 4, 3.2);
    ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-1, -1.6); ctx.lineTo(-1, 1.6); ctx.moveTo(1, -1.6); ctx.lineTo(1, 1.6); ctx.moveTo(-2, 0); ctx.lineTo(2, 0); ctx.stroke();
    ctx.restore(); reset();
  }
  if (hat0 >= 7 || f.hs === 3 || f.fit === 7 || xt0 >= 16) {   // achievement gear (appended options drawn over their base look; achUnlocked gates them in the creator)
    ctx.save(); ctx.strokeStyle = line; ctx.lineWidth = 0.9;
    if (hat0 === 7) drawStar(0, top + 6, 3.6, '#ffd23f', '#8a5a00', 0.7);   // champ cap: a star on the front
    if (hat0 === 8) { ell(0, top - 5.5, 4.6, 4.2, '#f4f1ea'); ctx.fillStyle = '#ffffff'; for (let x = -rx * 0.7; x <= rx * 0.71; x += rx * 0.2) ctx.fillRect(x, top + 13.6, 1.4, 1.1); }   // pom-pom beanie + frost on the brow
    if (hat0 === 9) { ctx.save(); ctx.translate(rx * 0.5, top + 7); ctx.rotate(0.25); rr(-3.4, -8, 6.8, 9, 0.6, '#fffdf4'); ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-2.2, -6 + i * 2.2); ctx.lineTo(2.2, -6 + i * 2.2); } ctx.stroke(); ctx.restore(); }   // play visor: a play sheet in the band
    if (f.hs === 3) { rr(-rx - 6.2, -9.5, 6.4, 12.5, 2.4, '#c8ccd4'); rr(rx - 0.2, -9.5, 6.4, 12.5, 2.4, '#c8ccd4'); ctx.fillStyle = '#f4f0dc'; ctx.fillRect(-rx - 6.6, -5, 7.2, 2.6); }   // legend headset: silver cups, a tape strip
    if (f.fit === 7) { ctx.strokeStyle = 'rgba(80,120,170,0.7)'; ctx.beginPath(); for (const [x, y] of [[-30, 34], [-20, 44], [24, 36], [33, 46], [-36, 47]]) { ctx.moveTo(x, y); ctx.lineTo(x - 1.2, y + 3.4); } ctx.stroke(); ctx.strokeStyle = line; }   // poncho: rain streaks
    if (xt0 & 16) { ctx.lineWidth = 1.1; rr(-2.6, 39.5, 7, 4.2, 1.6, '#f2c84b'); }   // gold whistle
    if (xt0 & 32) { ctx.strokeStyle = '#e8bd3a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 32, 2.4, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(3, 27); ctx.lineTo(3, 31); ctx.moveTo(1, 29); ctx.lineTo(5, 29); ctx.stroke(); ctx.strokeStyle = line; }   // champion's ring on the chain, a glint
    if (xt0 & 64) { ctx.lineWidth = 0.9; rr(-46, 36, 14, 17, 1, '#b07a3c'); rr(-43.5, 37.5, 9, 14, 0.5, '#fffdf4'); rr(-41, 35, 4, 2.6, 0.6, '#c9ccd2'); }   // clipboard corner (with the towel)
    if (xt0 & 128) { ell(-13, 32, 2.8, 2.8, '#e94f4f'); ell(-13.6, 31.4, 1.2, 1.2, '#3d8fd6', false); }   // suitcase-sticker lapel pin
    if (xt0 & 256) { ctx.save(); ctx.translate(rx + 1.2, -10.5); ctx.rotate(-0.85); ctx.lineWidth = 0.7; rr(-8, -1.2, 13, 2.4, 0.4, '#d93a3a'); ctx.restore(); }   // the pencil behind the ear, in red
    if (xt0 & 512) { ctx.save(); ctx.translate(rx + 3.5, 8); ctx.rotate(0.5); rr(-2.6, -7, 5.2, 13, 1.2, '#26262c'); ctx.restore(); }   // a phone pinned to the shoulder
    if (xt0 & 1024) { ctx.lineWidth = 0.9; rr(30, 34, 15, 19, 1, '#b07a3c'); rr(32.5, 36.5, 10, 15, 0.5, '#fffdf4'); ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(34, 39.5 + i * 3); ctx.lineTo(41, 39.5 + i * 3); } ctx.stroke(); }   // clipboard of backups: a depth sheet, every line filled
    if (xt0 & 2048) { ctx.strokeStyle = '#3d8fd6'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-9, 24); ctx.lineTo(-2, 42); ctx.moveTo(9, 24); ctx.lineTo(2, 42); ctx.stroke(); rr(-4, 41, 8, 9, 0.8, '#fffdf4'); ctx.fillStyle = '#d93a3a'; ctx.fillRect(-3, 42.5, 6, 1.6); ctx.strokeStyle = line; }   // substitute lanyard: a badge on a blue cord
    ctx.restore();
  }
  ctx.restore();
  if (!o.sq) { ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.lineWidth = 2.4; ctx.strokeStyle = line; pen(); }
  ctx.restore();
}

// Age (Madden 27), contract (Over The Cap: $M a year, years; '-' = not listed), trade value (draft round), stars
// (current, from Madden overall) and potential (most stars he can reach), in ROSTERS order: 'age $M yrs round stars potential'
const BIO = {
  ARI: '33 16 1 5 1 1;21 13 4 3 3 5;26 25 3 3 3 4;31 5.0 2 5 2 2;26 19 4 1 5 5;25 1.0 4 5 1 2;25 7.0 4 2 4 5;30 10 2 4 3 3;29 19 4 3 4 4;22 4.8 4 3 2 4;28 4.2 3 4 3 3;27 3.8 2 5 1 1;25 1.4 4 3 2 3;23 2.4 4 3 2 4;30 18 3 3 4 4;29 3.0 1 5 2 2',
  ATL: '26 5.7 4 3 2 3;24 22 3 1 5 5;25 35 4 1 5 5;26 7.5 2 4 1 2;25 18 3 3 3 4;31 3.2 1 5 1 1;29 20 5 2 5 5;34 22 2 4 4 4;24 20 4 3 3 4;22 5.1 4 3 2 4;28 7.0 2 4 3 3;25 2.8 1 5 1 2;27 20 4 2 4 4;21 2.6 4 3 2 4;29 16 4 2 5 5;24 1.6 4 3 2 3',
  BAL: '29 52 5 1 5 5;32 15 2 3 5 5;25 35 4 2 5 5;26 12 3 4 2 3;30 13 3 3 5 5;31 3.0 1 5 1 1;32 20 3 3 4 4;29 10 3 5 3 3;28 24 4 2 5 5;31 28 4 3 4 4;29 20 5 2 5 5;25 1.4 4 4 2 3;30 20 5 3 4 4;31 5.0 1 4 3 3;25 25 4 1 5 5;22 4.1 4 3 2 4',
  BUF: '30 55 6 1 5 5;26 12 4 2 5 5;29 28 4 3 3 3;26 13 4 3 3 4;26 3.4 4 3 3 4;29 6.7 3 5 2 2;32 20 3 3 4 4;28 18 4 3 4 4;26 - 0 1 5 5;28 17 4 3 3 3;27 10 4 3 3 3;25 1.4 4 4 1 2;25 17 4 3 3 4;23 3.8 4 3 2 4;23 1.6 4 3 2 4;28 - 0 5 2 2',
  CAR: '25 9.5 4 2 3 4;27 8.3 4 4 3 3;23 7.0 4 2 4 5;24 11 3 3 2 3;33 1.3 1 5 3 3;26 5.2 2 5 1 2;29 13 4 3 4 4;32 22 2 4 3 3;28 24 4 1 5 5;27 30 4 3 3 3;27 15 3 3 4 4;30 1.5 1 4 3 3;26 25 4 2 4 5;29 - 0 4 3 3;27 17 3 4 3 3;31 2.0 1 5 2 2',
  CHI: '24 9.9 4 1 5 5;27 11 3 3 4 4;24 5.7 4 2 3 4;22 2.7 4 3 2 4;22 6.7 4 3 3 5;27 12 4 4 2 2;33 18 2 3 5 5;25 29 4 2 5 5;33 14 3 5 3 3;29 24 4 4 3 3;28 10 3 3 4 4;30 10 2 4 3 3;27 19 4 2 4 4;26 13 3 3 3 4;31 1.4 1 5 2 2;27 13 3 4 2 2',
  CIN: '29 55 5 1 5 5;26 1.0 4 3 3 4;26 40 4 1 5 5;27 29 4 2 4 4;30 8.5 3 5 2 2;30 3.5 3 5 1 1;23 3.8 4 3 2 4;31 3.2 1 5 2 2;28 28 1 2 5 5;31 12 2 4 4 4;26 2.2 4 5 1 2;23 1.3 4 5 1 3;25 1.5 4 2 3 4;25 - 0 3 2 3;26 13 3 4 3 4;25 1.3 4 4 2 3',
  CLE: '30 46 5 5 1 1;22 2.9 4 3 3 5;27 18 3 4 2 2;22 3.1 4 3 2 4;22 1.7 4 3 3 5;24 1.2 4 5 1 2;30 12 2 4 3 3;30 22 2 4 3 3;25 3.8 4 1 4 5;22 10 4 3 3 5;23 3.0 4 3 3 5;26 12 3 3 3 4;29 31 2 2 5 5;26 19 4 3 2 3;27 15 3 4 3 3;22 2.1 4 4 2 4',
  DAL: '33 60 4 2 5 5;26 8.0 3 3 4 5;27 34 4 1 5 5;25 27 1 2 4 5;27 12 4 4 2 2;27 1.6 4 5 1 1;25 24 4 2 4 5;22 5.6 4 3 3 5;28 35 3 2 5 5;30 21 3 4 2 2;26 1.4 4 5 2 3;22 1.7 4 4 1 3;26 2.4 4 2 4 5;28 4.0 1 3 3 3;28 11 3 3 3 3;21 7.2 4 3 3 5',
  DEN: '26 4.7 4 2 3 4;27 8.0 2 4 3 3;30 23 4 3 4 4;27 28 3 3 4 4;31 12 2 5 2 2;29 5.7 3 5 1 1;34 20 4 2 5 5;27 18 4 2 5 5;26 26 4 1 5 5;29 26 4 3 4 4;32 7.5 2 4 4 4;30 6.0 3 5 1 1;26 - 0 1 5 5;26 5.8 1 3 2 3;26 13 3 2 4 5;28 6.7 3 3 3 3',
  DET: '31 53 4 2 4 4;24 22 3 1 5 5;26 30 4 1 5 5;25 27 3 2 4 5;25 2.4 4 2 4 5;31 1.3 1 5 1 1;25 28 4 1 5 5;25 1.9 4 4 2 3;26 45 4 1 5 5;26 24 4 2 4 5;26 20 4 3 4 5;27 8.0 3 5 2 2;29 16 3 4 3 3;26 1.4 1 4 2 3;24 2.0 4 1 5 5;25 21 4 2 4 5',
  GB: '27 55 4 2 4 4;28 12 4 3 4 4;27 23 4 3 4 4;26 17 3 3 3 4;25 19 4 3 4 5;31 2.0 1 5 2 2;27 22 4 2 4 4;36 4.3 1 5 4 4;27 46 4 1 5 5;25 4.3 4 2 3 4;24 2.1 4 3 3 4;27 4.8 1 4 2 2;29 6.0 3 4 2 2;28 5.0 2 4 2 2;27 17 4 2 5 5;25 1.2 4 3 3 4',
  HOU: '24 9.1 4 2 2 3;29 8.2 2 4 3 3;27 30 2 2 5 5;24 1.0 4 3 3 4;30 13 1 3 4 4;29 3.1 2 5 1 1;30 10 2 4 3 3;33 5.5 1 5 2 2;24 50 3 1 5 5;31 40 1 2 5 5;29 18 3 4 3 3;31 5.0 2 5 2 2;25 30 3 1 5 5;27 13 3 2 4 4;23 1.5 4 3 3 5;27 8.2 3 4 2 2',
  IND: '29 44 2 4 2 2;27 22 2 2 5 5;26 28 4 2 3 4;25 1.4 4 3 3 4;24 5.2 4 2 3 4;32 2.7 1 5 1 1;30 20 4 2 5 5;28 25 4 2 4 4;32 23 2 3 5 5;32 13 3 4 3 3;28 2.7 1 5 1 1;21 2.3 4 4 1 3;25 - 0 2 4 5;30 18 3 3 4 4;28 - 0 3 3 3;22 1.8 4 4 1 3',
  JAX: '26 55 5 1 4 5;24 1.3 4 3 3 4;24 1.0 4 2 3 4;29 20 3 4 3 3;25 12 3 4 2 3;24 2.1 4 5 1 2;28 8.0 3 4 3 3;24 3.3 4 3 2 3;29 28 5 2 4 4;25 28 4 3 3 4;31 10 3 4 4 4;29 1.4 1 5 2 2;23 12 4 2 3 5;31 10 3 4 3 3;24 1.0 4 3 3 4;32 6.5 3 5 1 1',
  KC: '30 64 7 1 5 5;25 14 3 2 5 5;26 1.6 4 2 4 5;23 3.5 4 3 2 4;36 12 1 3 5 5;27 6.0 3 5 1 1;28 18 4 2 5 5;27 24 4 2 5 5;32 32 5 2 5 5;25 22 4 2 3 4;31 3.5 1 4 4 4;26 15 3 4 3 4;22 10 4 3 3 5;27 10 2 4 2 2;28 8.0 3 4 3 3;26 1.1 4 4 2 3',
  LV: '38 11 1 5 2 2;22 9.0 4 3 4 5;25 1.3 4 3 2 3;27 12 3 4 2 2;23 4.5 4 1 5 5;25 15 3 4 2 3;30 22 3 2 5 5;26 27 3 2 4 5;29 36 3 1 5 5;27 16 3 4 2 2;26 14 3 4 3 4;25 12 3 4 2 3;30 10 3 3 3 3;27 10 3 4 2 2;28 8.1 2 4 3 3;24 3.1 4 4 2 3',
  LAC: '28 52 5 2 3 3;23 4.4 4 3 3 5;24 2.5 4 2 3 4;24 3.5 4 3 3 4;30 3.0 1 5 2 2;23 1.1 4 4 2 4;27 28 4 2 5 5;23 8.3 4 2 4 5;35 18 1 4 4 4;25 5.1 4 3 3 4;26 1.4 4 4 3 4;33 2.8 1 5 2 2;30 6.5 2 4 3 3;24 1.1 4 2 3 4;30 25 3 2 5 5;34 1.5 1 5 3 3',
  LAR: '38 - 0 1 5 5;26 11 3 2 5 5;25 1.0 4 1 5 5;33 22 2 3 5 5;33 3.0 2 5 2 2;27 7.5 3 5 1 1;29 16 3 3 5 5;28 19 3 3 4 4;30 40 4 1 5 5;35 20 1 3 5 5;27 7.5 3 3 4 4;25 0.9 3 4 2 3;25 31 4 1 5 5;27 17 3 3 3 3;27 13 3 3 3 3;27 - 0 3 3 3',
  MIA: '27 22 3 4 1 1;24 16 4 2 4 5;27 1.4 1 5 1 1;25 1.1 4 4 1 2;26 3.2 1 5 1 2;22 1.2 4 5 1 3;28 18 3 2 5 5;24 1.7 4 2 3 4;30 21 3 4 3 3;27 1.4 1 4 2 2;28 16 3 3 4 4;23 2.9 4 3 3 5;21 4.8 4 3 2 4;28 1.4 1 4 1 1;22 1.3 4 5 1 3;23 1.2 4 5 1 3',
  MIN: '29 1.3 1 4 2 2;31 5.6 1 5 3 3;27 35 4 1 5 5;24 3.4 4 2 3 4;29 10 1 4 3 3;29 7.8 3 5 1 1;27 26 4 2 5 5;30 24 4 3 4 4;31 23 1 4 3 3;27 1.1 1 3 3 3;30 7.5 3 4 3 3;31 7.5 3 5 2 2;28 18 3 2 4 4;28 5.5 2 2 4 4;37 12 1 4 4 4;28 12 3 3 3 3',
  NE: '24 9.2 4 1 4 5;23 2.8 4 3 3 5;29 32 3 2 4 4;26 17 4 3 2 3;31 8.0 2 4 4 4;22 1.7 4 5 1 3;28 - 0 3 4 4;27 14 3 4 3 3;27 26 4 3 4 4;30 14 3 3 3 3;30 11 3 4 3 3;27 6.8 2 5 2 2;24 34 4 1 5 5;29 18 3 3 4 4;33 7.0 1 5 4 4;25 1.3 4 3 3 4',
  NO: '26 2.7 4 2 3 4;27 12 4 4 3 3;26 31 4 2 4 5;28 1.0 4 4 2 2;29 10 3 4 3 3;28 4.4 2 5 1 1;29 12 5 3 4 4;29 15 4 5 2 2;27 17 3 3 3 3;37 7.5 1 5 2 2;31 11 3 5 3 3;28 7.5 3 5 2 2;23 2.3 4 3 2 4;25 1.5 1 4 2 3;29 10 3 4 3 3;23 1.6 4 4 2 4',
  NYG: '23 4.2 4 2 2 4;24 1.3 4 3 3 4;23 7.3 4 2 4 5;27 1.5 1 4 2 2;26 13 3 3 3 4;25 1.2 4 4 2 3;27 24 5 1 5 5;31 13 3 4 3 3;28 28 5 2 4 4;32 6.2 2 4 3 3;21 12 4 3 3 5;28 12 3 4 3 3;24 - 0 3 2 3;26 8.0 1 3 2 3;26 15 3 3 4 5;26 3.0 1 4 2 3',
  NYJ: '35 3.3 1 5 1 1;25 14 3 3 4 5;26 32 4 2 4 5;23 1.9 4 3 2 4;21 5.6 4 4 2 4;22 2.6 4 4 1 3;22 8.0 4 2 3 5;25 16 4 3 3 4;23 14 4 3 3 5;25 2.4 4 3 2 3;37 11 2 4 5 5;26 15 3 4 2 3;28 12 3 4 2 2;25 1.1 4 3 2 3;29 13 3 3 5 5;26 2.5 1 4 2 3',
  PHI: '28 51 5 3 3 3;29 21 2 3 5 5;27 25 3 1 5 5;25 10 1 3 2 3;31 7.0 1 3 4 4;23 2.2 4 4 1 3;29 22 3 2 5 5;27 21 4 4 3 3;25 38 4 2 4 5;29 30 2 3 4 4;29 17 3 2 5 5;22 3.7 4 3 2 4;25 3.7 4 1 5 5;23 2.3 4 2 4 5;30 1.6 1 5 2 2;23 1.8 4 4 1 3',
  PIT: '42 22 1 5 2 2;27 6.0 2 3 4 4;28 33 4 3 3 3;28 18 2 3 3 3;27 12 4 4 2 2;25 10 4 4 2 3;25 1.9 4 2 4 5;26 1.2 4 4 3 4;31 41 3 2 5 5;37 - 0 3 5 5;27 14 3 4 2 2;30 2.5 2 5 2 2;29 12 3 3 4 4;29 1.3 1 4 2 2;31 24 3 3 5 5;29 6.2 2 4 3 3',
  SF: '26 53 5 1 5 5;30 19 2 2 5 5;33 14 3 3 5 5;25 3.1 4 3 3 4;32 19 4 2 5 5;27 4.0 2 5 1 1;38 25 2 2 5 5;26 1.4 4 3 3 4;28 34 5 1 5 5;22 6.2 4 3 2 4;29 21 3 2 5 5;29 6.0 1 4 4 4;26 18 5 3 3 4;25 1.6 4 3 2 3;24 1.1 4 4 2 3;26 1.4 4 5 1 2',
  SEA: '29 34 3 2 4 4;25 1.7 4 3 3 4;24 42 4 1 5 5;33 15 3 5 3 3;24 1.2 4 4 2 3;23 2.2 4 5 1 3;25 26 4 2 4 5;27 15 3 3 3 3;32 30 3 3 5 5;34 11 3 4 4 4;26 9.5 3 3 4 5;26 4.0 2 4 2 3;25 33 4 1 5 5;28 8.0 3 4 2 2;28 11 3 3 4 4;22 2.9 4 2 4 5',
  TB: '31 55 3 4 3 3;24 1.2 4 2 4 5;30 22 3 4 3 3;23 4.5 4 2 3 5;27 10 3 5 2 2;28 1.6 1 5 1 1;27 28 5 1 5 5;27 22 4 3 3 3;31 30 1 2 5 5;27 1.4 4 3 2 2;31 8.5 2 5 3 3;21 2.7 4 4 2 4;27 16 3 3 3 3;22 1.6 4 3 2 4;28 21 4 2 5 5;25 1.4 4 3 2 3',
  TEN: '24 12 4 3 1 2;29 7.2 3 4 3 3;25 18 4 3 3 4;31 18 2 5 2 2;23 1.3 4 5 1 3;25 7.0 3 5 1 2;25 25 4 3 3 4;23 6.5 4 3 3 5;29 35 3 2 5 5;29 21 3 4 3 3;23 1.2 4 4 2 4;29 7.0 3 5 2 2;25 15 3 3 3 4;27 19 3 4 2 2;28 14 3 4 3 3;22 1.6 4 4 2 4',
  WAS: '25 9.4 4 3 2 3;25 1.1 4 4 3 4;30 29 3 2 4 4;32 8.0 1 3 4 4;26 9.0 3 5 1 2;24 1.8 4 5 1 2;32 30 2 2 5 5;27 - 0 3 4 4;29 22 4 4 3 3;27 24 4 3 3 3;25 8.2 3 3 3 4;21 9.3 4 4 3 5;28 7.5 2 4 2 2;31 1.8 1 5 2 2;24 6.5 2 3 3 4;26 1.9 4 4 2 3',
};
for (const [team, s] of Object.entries(BIO)) s.split(';').forEach((e, i) => {
  const p = ROSTER[team][i], [age, sal, yrs, rnd, stars, pot] = e.split(' ');
  Object.assign(p, { age: +age, salary: sal === '-' ? null : +sal, years: Math.max(1, Math.min(5, +yrs)), trade: +rnd, stars: +stars, potential: +pot });   // (contracts run 1-5 years)
  if (p.face) faceMore(p.face, p.name, p.group, p);   // (forehead lines / grey from his age)
});
// --- kickers (Madden 27 + Over The Cap): one starter a team, appended to every roster. 'TEAM:name,age,height in,weight,spd,awr,kpw,kac,contract years,$M a year'.
// No headshots came with the data (just links), so each face is made up from his name. They last much longer than anyone else (see retireOdds).
const KICKERS = `ARI:Chad Ryland,27,72,195,10,7,14,12,1,1.85;ATL:Nick Folk,42,73,222,8,8,14,15,2,4.5;BAL:Tyler Loop,25,71,191,10,8,15,12,4,1.11;BUF:Tyler Bass,29,70,183,12,7,15,11,2,3.38;
CAR:Ryan Fitzgerald,26,71,194,9,7,14,13,3,0.99;CHI:Cairo Santos,35,68,173,9,8,14,12,4,3.9;CIN:Evan McPherson,27,71,185,10,8,15,14,3,5.5;CLE:Andre Szmyt,28,72,200,10,7,14,10,1,1.0;
DAL:Brandon Aubrey,31,75,218,11,9,15,15,4,7.0;DEN:Wil Lutz,32,71,184,9,7,15,12,3,5.37;DET:Jake Bates,27,70,202,9,7,15,13,1,1.07;GB:Trey Smack,23,73,188,10,7,14,12,4,1.15;
HOU:Ka'imi Fairbairn,32,72,183,11,9,15,13,2,6.64;IND:Spencer Shrader,27,74,201,8,8,14,12,2,1.25;JAX:Cam Little,23,74,172,10,7,15,14,4,1.04;KC:Harrison Butker,31,76,205,10,9,15,13,4,6.4;
LV:Matt Gay,32,72,232,10,6,15,12,1,1.6;LAC:Cameron Dicker,26,73,216,10,8,15,14,4,5.5;LAR:Blake Grupe,28,67,160,10,7,14,11,1,1.15;MIA:Riley Patterson,28,72,190,10,6,14,12,1,1.4;
MIN:Will Reichard,25,73,194,11,9,15,14,4,1.05;NE:Andres Borregales,23,71,202,10,7,14,12,4,1.11;NO:Daniel Carlson,31,77,215,9,8,15,12,1,1.49;NYG:Dominic Zvada,23,75,187,9,6,15,11,3,1.04;
NYJ:Jason Sanders,31,71,190,10,7,14,12,1,1.3;PHI:Jake Elliott,31,69,167,10,8,15,13,3,5.67;PIT:Chris Boswell,35,74,185,9,10,15,15,4,7.0;SF:Eddy Pineiro,31,71,190,10,7,14,13,4,4.25;
SEA:Jason Myers,35,70,190,9,9,15,14,4,5.28;TB:Chase McLaughlin,30,72,190,10,8,15,12,3,4.1;TEN:Joey Slye,30,71,213,9,6,15,12,1,2.0;WAS:Drew Stevens,23,73,213,9,6,14,11,3,1.03`;
KICKERS.replace(/\n/g, '').split(';').forEach(e => {
  const [team, rest] = e.split(':'), [name, age, ht, wt, spd, awr, kpw, kac, yrs, apy] = rest.split(','), R = ROSTER[team];
  const parts = name.split(' '), at = { spd: +spd, awr: +awr, kpw: +kpw, kac: +kac, poi: K_POISE[team] || 10 };
  let h = [...name].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) % 2147483647, 11);
  const used = new Set(R.map(q => q.num)); let num = 1 + (h % 19); while (used.has(String(num))) num = num % 19 + 1;
  const p = { tag: 'K', group: 'K', num: String(num), name, short: `${name[0]}.${parts.slice(1).join(' ')}`, at, raw: { ...at }, age: +age, salary: +apy, years: Math.max(1, Math.min(5, +yrs)),
    ht: +ht, wt: +wt, face: makeFace(() => (h = (h * 16807 + 11) % 2147483647) / 2147483647) };
  const s = (+spd + +awr + +kpw + +kac + at.poi) * SCORE_K;
  p.stars = Math.max(1, Math.min(5, 1 + Math.floor((s - 20) / 4) / 2));   // (the same scale as scoreOf / starsOfScore, which come later)
  p.trade = p.stars >= 4.5 ? 3 : p.stars >= 3.5 ? 4 : 5; p.potential = p.stars;
  p.look = { skin: faceSkin(p.face), hair: FACE_HAIRS[p.face.hc], beard: faceHasBeard(p.face) };
  R.push(p);
});
// --- potential: a player's rating is the sum of his four attributes (out of 60), in half stars: 1 star from 20, a half star
// every 4 points, 5 stars from 52 (anything under 20 is still 1 star). Potential = the most that sum can reach (p.potPts, hidden
// for drafted rookies until you draft them); p.potential = the stars of that. Both are always at least his current score.
const STAR_AT = 20, STAR_HALF = 4, ATTR_TOTAL = 60;
const scoreOf = p => ATTRS[p.group].reduce((t, a) => t + (p.raw[a] || 0), 0) * SCORE_K;   // (all five attributes, on the old /60 scale)
const starsOfScore = s => Math.max(1, Math.min(5, 1 + Math.floor((s - STAR_AT) / STAR_HALF) / 2));
const scoreOfStars = st => STAR_AT + (st - 1) * 2 * STAR_HALF;   // the lowest score with that many stars
const POT_MIN_GAP = 3;   // a player whose potential stars beat his rating always has at least this many attribute points to gain (a few boxes, not one)
const ptsOf = p => {
  const s = scoreOf(p), v = Math.max(s, p.potPts != null ? p.potPts : scoreOfStars(p.potential || p.stars));
  return Math.min(ATTR_TOTAL, !p.potFixed && v > s && v < s + POT_MIN_GAP && starsOfScore(v) > starsOfScore(s) ? s + POT_MIN_GAP : v);   // (potFixed: upgraded players keep their ceiling, see upgradeAttr)
};
const nameHash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h / 9973; };
// move a player's attribute total by n points (one point at a time from his best attribute down, so a specialist stays one)
function shiftAttrs(p, n) {
  const A = [...ATTRS[p.group]].sort((x, y) => p.raw[y] - p.raw[x]), d = Math.sign(n);
  for (let k = Math.round(Math.abs(n) / SCORE_K), g = 0; k > 0 && g < 400; g++) {
    const a = A[g % A.length], v = p.raw[a] + d;
    if (v < 1 || v > 15) continue;
    p.raw[a] = v; p.at[a] += d; k--;
  }
}
// where his attributes would top out at `pts` of potential (the empty boxes on his page)
function potAttrs(p, pts) {
  const A = [...ATTRS[p.group]].sort((x, y) => p.raw[y] - p.raw[x]), o = {};
  A.forEach(a => o[a] = Math.round(p.raw[a]));
  const pc = p.potCaps;   // (set by an upgrade: the ceilings stay where they were, spending a point never lifts that attribute's potential box)
  if (pc && pc.pts === pts && A.every(a => pc.o[a] >= o[a])) return { ...pc.o };
  for (let k = Math.round(pts / SCORE_K) - A.reduce((t, a) => t + o[a], 0), g = 0; k > 0 && g < 400; g++) { const a = A[g % A.length]; if (o[a] < 15) { o[a]++; k--; } }
  return o;
}
// younger players have more room to grow: extra potential points (4 = a half star) by age
const youthPts = p => p.age <= 21 ? 7 : p.age <= 22 ? 5 : p.age <= 23 ? 4 : p.age <= 24 ? 3 : p.age <= 25 ? 2 : 0;
// update stars / potential stars from the attributes
const rate =p => { p.stars = starsOfScore(scoreOf(p)); p.potPts = ptsOf(p); p.potential = starsOfScore(p.potPts); };
// a made-up set of four attributes adding up to `score` (each 1-15)
function attrsForScore(group, score, spread = 2.2) {
  const tot = score / SCORE_K;   // (score is on the /60 scale: the attribute total is bigger)
  const A = ATTRS[group], at = A.map(a => Math.max(1, Math.min(15, Math.round((group === 'K' ? tot * WALKON.share[a] : tot / A.length) + (Math.random() * 2 - 1) * (group === 'K' ? spread * 0.6 : spread)))));   // (a kicker is mostly leg: power and accuracy get the big share)
  for (let d = Math.round(tot) - at.reduce((t, x) => t + x, 0), g = 0; d && g < 200; g++) {
    const i = Math.floor(Math.random() * A.length);
    if (d > 0 && at[i] < 15) { at[i]++; d--; } else if (d < 0 && at[i] > 1) { at[i]--; d++; }
  }
  const o = {}; A.forEach((a, i) => o[a] = at[i]); return o;
}
// existing players: a star rating (whole stars) covers 4 points of score; a player outside his star's band meets it halfway
// (the attributes move half the gap, the stars follow the rest). Players already in their band aren't touched.
for (const p of Object.values(ROSTER).flat()) {
  const s0 = scoreOf(p), st = p.stars, lo = st <= 1 ? 0 : scoreOfStars(st), hi = st >= 5 ? ATTR_TOTAL : scoreOfStars(st) + STAR_HALF - 1;
  if (s0 > hi) shiftAttrs(p, -Math.floor((s0 - hi) / 2)); else if (s0 < lo) shiftAttrs(p, Math.floor((lo - s0) / 2));
  const s = scoreOf(p), room = Math.max(0, p.potential - st), r = nameHash(p.name);   // (room = the whole stars he could still gain)
  p.stars = starsOfScore(s);
  p.potPts = Math.min(ATTR_TOTAL, s + youthPts(p) + (room ? Math.round(room * 2 * STAR_HALF * (0.75 + 0.5 * r)) : p.age <= 25 ? Math.round(r * 3) : p.age <= 28 ? Math.round(r * 1.5) : 0));
  p.potential = starsOfScore(p.potPts);
}
// depth charts: the better player first at every position (the first STARTERS[group] of a group start), on every team
for (const R of Object.values(ROSTER)) {
  const gi = {}; R.forEach(p => { if (!(p.group in gi)) gi[p.group] = Object.keys(gi).length; });
  R.sort((a, b) => gi[a.group] - gi[b.group] || scoreOf(b) - scoreOf(a));
}
// each group's average height / weight among the stars (bench players count as average)
const BODY_AVG = {};
for (const g of Object.keys(ATTRS)) {
  const ps = Object.values(ROSTER).flat().filter(p => p.group === g && p.wt);
  BODY_AVG[g] = { ht: ps.reduce((t, p) => t + p.ht, 0) / ps.length, wt: ps.reduce((t, p) => t + p.wt, 0) / ps.length };
}
// the star average of each group / attribute: plays at the old default rates
const RATING_AVG = {};
for (const g of Object.keys(ATTRS)) {
  const stars = Object.values(ROSTER).flat().filter(p => p.group === g);
  RATING_AVG[g] = {};
  for (const a of ATTRS[g]) RATING_AVG[g][a] = stars.reduce((t, p) => t + p.at[a], 0) / stars.length;
}
// Signature abilities (Madden 27, week 5): never activated, just attribute points added on top of the ratings
// (after the league averages, so they're a real edge). Points are for a SUPERSTAR; SIG_TIER scales them.
// 'cut' = the change-of-direction attribute: agi for receivers, spd for backs / QBs / defenders.
const SIG_TIER = { X: 1.5, S: 1, F: 0.5 };   // X-FACTOR, SUPERSTAR, FIT (no official ability: his best-matching one)
const SIG_BOOST = {
  // QB
  'Inside Deadeye': { acc: 2 }, 'Sideline Deadeye': { acc: 2 }, 'Pocket Deadeye': { acc: 2 }, 'Dots': { acc: 2 },
  'Gift-Wrapped': { acc: 2 }, 'Run & Gun': { acc: 1, spd: 1 }, 'Fearless': { acc: 1, str: 1 }, 'Pro Reads': { acc: 1, str: 1 },
  'Bazooka': { pow: 2 }, 'Truzz': { str: 2 }, 'Brick Wall': { str: 2 },
  // RB
  'Reach For It': { str: 2 }, 'Freight Train': { str: 2 }, 'Bruiser': { str: 2 }, 'Arm Bar': { str: 2 },
  'First One Free': { cut: 2 }, 'Juke Box': { cut: 2 }, 'Ankle Breaker': { cut: 2 }, 'Phenom': { str: 1, cut: 1 },
  'Backfield Mismatch': { ctc: 2 },
  // WR / TE
  'Acrobat': { ctc: 2 }, 'Double Me': { ctc: 2 }, 'Short In Elite': { ctc: 2 }, 'Mid In Elite': { ctc: 2 },
  'Short Out Elite': { ctc: 2 }, 'Mid Out Elite': { ctc: 2 }, 'Deep Out Elite': { ctc: 2 },
  'Matchup Nightmare': { ctc: 1, str: 1 }, 'Slot-O-Matic': { ctc: 1, cut: 1 }, 'Route Technician': { cut: 2 },
  'Runoff Elite': { spd: 1, cut: 1 }, 'Quick Jump': { spd: 2 }, 'YAC \'Em Up': { str: 2 }, 'Out My Way': { str: 2 },
  // OL (blk = pass pro, rbk = run block)
  'Pass Protector': { blk: 2 }, 'Secure Protector': { blk: 2 }, 'Edge Protector': { blk: 2 }, 'Tough Nut': { blk: 2 },
  'Run Protector': { rbk: 2 }, 'Puller Elite': { rbk: 2 }, 'Screen Protector': { rbk: 1, str: 1 }, 'Post Up': { str: 2 },
  'Linchpin': { blk: 1, rbk: 1 }, 'All Day': { blk: 1, sta: 1 },
  // DL (rst = run stop)
  'Edge Threat': { spd: 2 }, 'El Toro': { str: 2 }, 'Unpredictable': { str: 2 }, 'Inside Stuff': { rst: 2 },
  'Run Stopper': { rst: 2 }, 'No Outsiders': { rst: 2 }, 'Swim Club': { str: 1, spd: 1 }, 'Max Effort': { str: 1, spd: 1 },
  'B.O.G.O.': { str: 1, spd: 1 }, 'Under Pressure': { str: 1, spd: 1 }, 'Fearmonger': { str: 1, spd: 1 },
  'Unstoppable Force': { str: 1, spd: 1 }, 'Relentless': { str: 1, spd: 1 }, 'Momentum Shift': { str: 1, spd: 1 },
  'Dual Threat': { str: 1, spd: 1 },
  // LB / CB / S (ctc = ball skills)
  'Enforcer': { str: 1, tck: 1 }, 'Reinforcement': { str: 1, tck: 1 }, 'Demoralizer': { str: 2 }, 'Bottleneck': { str: 2 },
  'Secure Tackler': { tck: 2 }, 'Lurker': { ctc: 2 }, 'Universal Coverage': { ctc: 2 }, 'Mid Zone KO': { ctc: 2 },
  'Deep Out Zone KO': { ctc: 2 }, 'Short Route KO': { ctc: 2 }, 'Medium Route KO': { ctc: 2 }, 'Deep Route KO': { ctc: 2 },
  'Shutdown': { ctc: 1, spd: 1 }, 'On The Ball': { spd: 2 }, 'Inside Shade': { spd: 2 }, 'Ironman': { tck: 1, ctc: 1 },
};
// each team's abilities in ROSTERS order: 'Ability TIER'
const SIGS = {
  ARI: 'Inside Deadeye F;Reach For It F;Acrobat F;Mid In Elite F;YAC \'Em Up X;Mid In Elite F;Pass Protector F;Post Up F;Edge Threat S;Quick Jump S;Inside Stuff F;Lurker F;Mid Zone KO F;On The Ball F;Reinforcement X;Enforcer F',
  ATL: 'Inside Deadeye F;First One Free X;Acrobat S;Mid In Elite F;Mid In Elite F;Matchup Nightmare F;Tough Nut S;Pass Protector F;El Toro F;Swim Club F;Enforcer F;Enforcer F;Inside Shade S;On The Ball F;Shutdown X;Lurker F',
  BAL: 'Truzz X;Freight Train X;Route Technician F;Acrobat F;Matchup Nightmare S;Out My Way F;Secure Protector S;Post Up F;Inside Stuff S;Edge Threat S;Reinforcement X;Enforcer F;On The Ball F;Mid Zone KO F;Out My Way S;Secure Tackler F',
  BUF: 'Bazooka X;Juke Box S;Acrobat F;Route Technician F;Short In Elite F;Out My Way F;Run Protector S;Run Protector F;B.O.G.O. S;El Toro F;Inside Stuff F;Lurker F;Mid Zone KO F;Deep Route KO F;Deep Out Zone KO F;Lurker F',
  CAR: 'Sideline Deadeye F;Backfield Mismatch F;Quick Jump S;Mid In Elite F;Short In Elite F;Out My Way F;Pass Protector F;Puller Elite F;Swim Club S;Swim Club F;Short Route KO S;Lurker F;Medium Route KO S;Short Route KO F;Enforcer F;Enforcer F',
  CHI: 'Brick Wall X;Backfield Mismatch F;Slot-O-Matic F;Slot-O-Matic F;Short In Elite F;Matchup Nightmare F;Post Up S;Post Up F;Run Stopper F;Swim Club F;Inside Stuff F;Secure Tackler F;On The Ball S;On The Ball F;Lurker F;Deep Out Zone KO F',
  CIN: 'Run & Gun X;Juke Box F;Double Me X;Deep Out Elite S;Mid In Elite F;Out My Way F;Post Up F;Puller Elite F;El Toro S;Run Stopper S;Enforcer F;Enforcer F;Deep Route KO F;Deep Route KO F;Secure Tackler F;Enforcer F',
  CLE: 'Fearless F;Reach For It F;Slot-O-Matic F;Mid In Elite F;Short In Elite F;Out My Way F;Edge Protector F;Pass Protector F;Max Effort S;Quick Jump S;Lurker F;Lurker F;Lurker S;Deep Route KO F;Enforcer F;Enforcer F',
  DAL: 'Run & Gun X;Bruiser F;YAC \'Em Up X;Acrobat S;Mid In Elite S;Out My Way F;Post Up F;Post Up F;Unpredictable S;Inside Stuff S;Enforcer F;Enforcer F;Short Route KO F;Mid Zone KO F;Secure Tackler F;Enforcer F',
  DEN: 'Sideline Deadeye F;Arm Bar F;Short Out Elite S;Mid In Elite F;Mid In Elite F;Out My Way F;Secure Protector S;Run Protector S;Edge Threat S;El Toro S;Secure Tackler F;Lurker F;Shutdown X;Short Route KO F;Enforcer F;Secure Tackler F',
  DET: 'Pocket Deadeye S;First One Free X;Double Me X;Route Technician F;Mid In Elite S;Out My Way F;Screen Protector S;Post Up F;Unstoppable Force X;El Toro F;Secure Tackler F;Enforcer F;Mid Zone KO F;Short Route KO F;Mid Zone KO S;Lurker S',
  GB: 'Gift-Wrapped S;Bruiser S;Deep Out Elite F;Slot-O-Matic F;Short In Elite F;Short In Elite F;Edge Protector F;Pass Protector F;Dual Threat X;El Toro F;Lurker F;Secure Tackler F;Deep Route KO F;Deep Route KO F;Shutdown X;Secure Tackler F',
  HOU: 'Pocket Deadeye F;Bruiser F;Ankle Breaker X;Deep Out Elite F;Short In Elite F;Out My Way F;Post Up F;Post Up F;Edge Threat S;Edge Threat S;Enforcer F;Enforcer F;Shutdown X;Mid Zone KO F;Lurker F;Lurker F',
  IND: 'Fearless F;Freight Train X;Deep Out Elite F;Slot-O-Matic F;Mid Out Elite S;Out My Way F;Puller Elite S;Post Up F;Under Pressure S;Run Stopper F;Lurker F;Enforcer F;Inside Shade S;Short Route KO S;Secure Tackler F;Deep Out Zone KO F',
  JAX: 'Inside Deadeye F;Bruiser F;Mid In Elite F;Mid In Elite F;Out My Way F;Out My Way F;Pass Protector F;Edge Protector F;Unstoppable Force X;Quick Jump S;Secure Tackler S;Enforcer F;Ironman S;On The Ball F;Mid Zone KO F;Secure Tackler F',
  KC: 'Bazooka X;Arm Bar S;Slot-O-Matic F;Deep Out Elite F;Deep Out Elite S;Out My Way F;Linchpin S;Screen Protector S;Momentum Shift X;Under Pressure F;Secure Tackler F;Enforcer F;Deep Route KO F;On The Ball F;Mid Zone KO F;Enforcer F',
  LV: 'Pocket Deadeye F;Arm Bar F;Deep Out Elite F;Mid In Elite F;Double Me X;Matchup Nightmare F;Pass Protector F;Puller Elite F;Relentless X;Run Stopper F;Secure Tackler F;Enforcer F;On The Ball F;Deep Route KO F;Deep Out Zone KO F;Deep Out Zone KO F',
  LAC: 'Sideline Deadeye S;Bruiser F;Slot-O-Matic S;Acrobat F;Matchup Nightmare F;Short In Elite F;Secure Protector S;Pass Protector F;Edge Threat S;Swim Club F;Secure Tackler F;Enforcer F;Deep Route KO F;Mid Zone KO F;Reinforcement X;Enforcer F',
  LAR: 'Dots X;Reach For It S;Double Me X;Route Technician S;Out My Way F;Mid In Elite F;Run Protector F;Puller Elite F;Unstoppable Force X;El Toro F;Inside Stuff F;Lurker F;Deep Route KO S;Deep Route KO F;Mid Zone KO F;Secure Tackler F',
  MIA: 'Sideline Deadeye F;Backfield Mismatch S;Acrobat F;Mid In Elite F;Mid In Elite F;Short In Elite F;Puller Elite F;Post Up F;Run Stopper F;Swim Club F;Secure Tackler F;Lurker F;Deep Route KO F;Deep Route KO F;Secure Tackler F;Deep Out Zone KO F',
  MIN: 'Fearless F;Backfield Mismatch F;Double Me X;Deep Out Elite F;Mid In Elite F;Out My Way F;Edge Protector S;Edge Protector F;Swim Club F;Run Stopper F;Secure Tackler F;Inside Stuff F;On The Ball F;Deep Route KO F;Enforcer S;Secure Tackler F',
  NE: 'Pro Reads X;Reach For It F;Short In Elite S;Deep Out Elite F;Matchup Nightmare F;Matchup Nightmare F;Pass Protector F;Puller Elite F;Quick Jump S;Under Pressure F;Inside Stuff F;Enforcer F;Universal Coverage X;On The Ball F;Lurker F;Deep Out Zone KO F',
  NO: 'Inside Deadeye F;Reach For It F;Deep Out Elite F;Mid In Elite F;Matchup Nightmare F;Mid In Elite F;Edge Protector F;Edge Protector F;Swim Club F;Under Pressure F;Inside Stuff F;Secure Tackler F;Short Route KO F;Mid Zone KO F;Enforcer F;Deep Out Zone KO F',
  NYG: 'Inside Deadeye F;Bruiser F;Mid Out Elite S;Deep Out Elite F;Mid In Elite F;Matchup Nightmare F;Pass Protector S;Post Up F;Max Effort S;Under Pressure F;Enforcer F;Inside Stuff F;Short Route KO F;Deep Route KO F;Mid Zone KO F;Mid Zone KO F',
  NYJ: 'Inside Deadeye F;Juke Box F;Slot-O-Matic S;Deep Out Elite F;Matchup Nightmare F;Matchup Nightmare F;Edge Protector F;Puller Elite F;Quick Jump S;Run Stopper F;Reinforcement X;Secure Tackler F;On The Ball F;Deep Route KO F;Deep Out Zone KO S;Deep Out Zone KO F',
  PHI: 'Run & Gun X;Phenom X;Runoff Elite S;Deep Out Elite F;Arm Bar S;Mid In Elite F;All Day S;Post Up F;Unpredictable S;Secure Tackler S;Demoralizer S;Lurker F;Lurker S;On The Ball F;Enforcer F;Deep Out Zone KO F',
  PIT: 'Pocket Deadeye F;Backfield Mismatch F;Deep Out Elite S;Acrobat F;Matchup Nightmare F;Out My Way F;Edge Protector F;Post Up F;Unstoppable Force X;Fearmonger X;Enforcer F;Secure Tackler F;Short Route KO F;On The Ball F;Bottleneck X;Secure Tackler F',
  SF: 'Fearless S;Ankle Breaker X;Double Me X;Mid In Elite F;YAC \'Em Up X;Mid In Elite F;Edge Protector S;Post Up F;Relentless X;Run Stopper F;Universal Coverage X;Enforcer F;Mid Zone KO F;Short Route KO F;Deep Out Zone KO F;Lurker F',
  SEA: 'Sideline Deadeye F;Reach For It F;Double Me X;Route Technician F;Matchup Nightmare F;Mid In Elite F;Edge Protector F;Puller Elite F;El Toro S;No Outsiders S;Secure Tackler F;Lurker F;Short Route KO S;On The Ball F;Mid Zone KO F;Deep Out Zone KO F',
  TB: 'Inside Deadeye S;Juke Box S;Slot-O-Matic F;Route Technician F;Out My Way F;Out My Way F;Tough Nut S;Puller Elite F;Fearmonger X;Quick Jump S;Lurker F;Enforcer F;Deep Route KO F;Deep Route KO F;Shutdown X;Enforcer F',
  TEN: 'Fearless F;Backfield Mismatch F;Slot-O-Matic F;Acrobat F;Matchup Nightmare F;Out My Way F;Edge Protector F;Post Up F;El Toro S;Swim Club F;Lurker F;Lurker F;Mid Zone KO F;Deep Route KO F;Lurker F;Secure Tackler F',
  WAS: 'Fearless S;Backfield Mismatch F;Double Me X;Slot-O-Matic F;Mid In Elite F;Short In Elite F;Screen Protector S;Puller Elite F;Run Stopper F;El Toro F;Enforcer F;Lurker F;Mid Zone KO F;Mid Zone KO F;Deep Out Zone KO F;Deep Out Zone KO F',
};
for (const [team, s] of Object.entries(SIGS)) s.split(';').forEach((e, i) => {
  const p = ROSTER[team][i], [, ability, tier] = e.match(/^(.+) ([XSF])$/), boost = SIG_BOOST[ability];
  if (!p || !boost) { console.warn('signature ability not applied:', team, i, e); return; }
  Object.assign(p, { ability, tier });
  for (const [k, v] of Object.entries(boost)) {
    const a = k !== 'cut' ? k : ATTRS[p.group].includes('agi') ? 'agi' : 'spd';
    if (a in p.at) { p.at[a] += v * SIG_TIER[tier]; (p.boost ||= {})[a] = (p.boost[a] || 0) + v * SIG_TIER[tier]; }
  }
});
// --- abilities (v0.36 overhaul) ----------------------------------------------------------------------------
// ONE table for every Fit (F, small, always on), Ability (S, bigger, always on; `gate` = only in its situation) and
// Star Factor (X, activated: `on` / `off` conditions counted by xfEvent, a big effect + XF_BOOST.amt on `attr` while lit).
// Ids are camelCase (old saves hold the old Madden names: abilMigrate turns them into these). `up` = the id one tier
// higher (string, or { group: id }); `pos` = groups that can roll it ('*' = any). Effect sizes live in ABIL_FX.
// Conditions: { e: event, n: count, v: min value, sum (count adds v), c (in a row: a miss / any `r` event resets it), r: [reset events],
// drive (reset at a change of possession), all (e is a list: each needs n) }. On = any condition met; off = any met.
const ABIL_ANY = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'];
const ab = (tier, pos, name, tip, o = {}) => ({ tier, pos: pos === '*' ? ABIL_ANY : pos.split(' '), name, tip, ...o });
const ABIL_DEFS = {
  // QB
  quickRelease: ab('F', 'QB', 'Quick Release', 'Throw motion 10% faster.', { up: 'clutchGene' }),
  tightSpiral: ab('F', 'QB', 'Tight Spiral', 'Bullets fly 5% faster.', { up: 'moonball' }),
  pocketFeel: ab('F', 'QB', 'Pocket Feel', 'Pressure hurts his accuracy 10% less.', { up: 'iceVeins' }),
  iceVeins: ab('S', 'QB', 'Ice Veins', 'Last 2 min of a half or OT: pressure never hurts his accuracy.', { gate: 'late2', up: 'untouchable' }),
  offPlatform: ab('S', 'QB', 'Off-Platform', 'No accuracy lost throwing on the run or across his body.', { up: 'untouchable' }),
  moonball: ab('S', 'QB', 'Moonball', 'Lobs of 40+ yd give his target a bigger catch radius.', { up: 'armCannon' }),
  audibleWizard: ab('S', 'QB', 'Audible Wizard', '+2 audibles and +1 hot route a game.', { up: 'tunnelVision' }),
  clutchGene: ab('S', 'QB', 'Clutch Gene', '4th down: his target catches 10% more, defenders break up 10% less.', { gate: 'fourth', up: 'laserMode' }),
  laserMode: ab('X', 'QB', 'Laser Mode', 'Every throw is perfectly accurate.', { attr: 'acc', clutch: true,
    on: [{ e: 'comp', n: 4, c: true, r: ['inc', 'int', 'sackT'] }], off: [{ e: 'int', n: 2 }, { e: 'inc', n: 2, c: true, r: ['comp'] }],
    onT: '4 completions in a row or late in a close game', offT: '2 interceptions or 2 incompletions in a row' }),
  untouchable: ab('X', 'QB', 'Untouchable', 'The first sack attempt every play becomes an escape.', { attr: 'awr',
    on: [{ e: 'escape', n: 2 }, { e: 'scramble', n: 1, v: 15 }], off: [{ e: 'sackT', n: 3 }],
    onT: '2 escaped sacks or a 15+ yd scramble', offT: '3 sacks' }),
  tunnelVision: ab('X', 'QB', 'Tunnel Vision', 'His open receiver glows and defenders react a beat late.', { attr: 'awr',
    on: [{ e: 'conv3', n: 2 }], off: [{ e: 'int', n: 1 }], onT: '2 third downs converted passing', offT: '1 interception' }),
  armCannon: ab('X', 'QB', 'Arm Cannon', '+15 yd of throw range, and his bullets can\'t be tipped.', { attr: 'pow',
    on: [{ e: 'comp', n: 1, v: 40 }], off: [{ e: 'deepInc', n: 3, c: true, r: ['comp'] }], onT: 'one 40+ yd completion', offT: '3 deep incompletions in a row' }),
  // WR
  cleanBreaks: ab('F', 'WR', 'Clean Breaks', 'Loses 10% less speed on his cuts.', { up: 'deepThreat' }),
  softHands: ab('F', 'WR', 'Soft Hands', 'Catch odds +3%.', { up: 'mosser' }),
  sidelineSense: ab('F', 'WR', 'Sideline Sense', 'Gets his feet in 10% more often.', { up: 'toeTapper' }),
  mosser: ab('S', 'WR', 'Mosser', 'Contested catches +15% when he is taller or jumps higher.', { up: 'mossMode' }),
  toeTapper: ab('S', 'WR', 'Toe Tapper', 'Always gets his feet in on sideline and end-line catches.', { up: 'viseGrip' }),
  redZoneThreat: ab('S', 'WR', 'Red Zone Threat', 'Inside the 20: contested catches +15%.', { gate: 'rz20', up: 'mossMode' }),
  deepThreat: ab('S', 'WR', 'Deep Threat', '+5% top speed once he is 20+ yd downfield.', { up: 'afterburner' }),
  yacMonster: ab('S', 'WR', 'YAC Monster', 'First tackle after a catch: +20% to break it.', { up: 'stepAhead' }),
  mossMode: ab('X', 'WR', 'Moss Mode', 'Wins every jump ball against a shorter defender.', { attr: 'ctc',
    on: [{ e: 'contWin', n: 1 }], off: [{ e: 'contLoss', n: 2 }], onT: 'win a contested catch', offT: '2 contested catches lost' }),
  viseGrip: ab('X', 'WR', 'Vise Grip', 'No drops, even when hit at the catch.', { attr: 'ctc', clutch: true,
    on: [{ e: 'catch', n: 3, drive: true }], off: [{ e: 'drop', n: 2 }, { e: 'tgtInc', n: 3, c: true, r: ['catch'] }], onT: '3 catches in one drive or late in a close game', offT: '2 drops or 3 targets in a row without a catch' }),
  stepAhead: ab('X', 'WR', 'Step Ahead', 'A free step of separation on every route break.', { attr: 'agi',
    on: [{ e: 'catch', n: 2, v: 15 }], off: [{ e: 'tgtInc', n: 4, c: true, r: ['catch'] }], onT: '2 catches of 15+ yd', offT: '4 targets in a row without a catch' }),
  firstStep: ab('X', 'WR', 'First Step', 'Wins a step off the line against every press man.', { attr: 'str',
    on: [{ e: 'catch', n: 2, v: 10 }], off: [{ e: 'tgtInc', n: 3, c: true, r: ['catch'] }], onT: '2 catches of 10+ yd', offT: '3 targets in a row without a catch' }),
  afterburner: ab('X', 'WR', 'Afterburner', 'A speed burst for 3 s after every catch.', { attr: 'spd',
    on: [{ e: 'recYds', n: 50, sum: true }], off: [{ e: 'catchStuff', n: 2 }], onT: '50 receiving yd', offT: 'tackled for no gain after a catch twice' }),
  // TE
  sealBlock: ab('F', 'TE', 'Seal Block', 'Run blocks 5% better.', { up: 'kickWall' }),
  bigTarget: ab('F', 'TE', 'Big Target', 'Catch radius +5%.', { up: 'seamBuster' }),
  chipAndGo: ab('F', 'TE', 'Chip and Go', 'No release delay after a chip block.', { up: 'securityBlanket' }),
  securityBlanket: ab('S', 'TE', 'Security Blanket', '3rd down: always open on routes under 8 yd against zone.', { gate: 'third', up: 'goalLineMagnet' }),
  seamBuster: ab('S', 'TE', 'Seam Buster', 'Contested catches over the middle +10%.', { up: 'matchupNightmare' }),
  kickWall: ab('S', 'TE', 'Kick Wall', 'Better pass protection, and holds up FG / PAT protection.', { up: 'humanWall' }),
  rumbler: ab('S', 'TE', 'Rumbler', 'Stiff arms +20% after a catch.', { up: 'goalLineMagnet' }),
  matchupNightmare: ab('X', 'TE', 'Matchup Nightmare', 'Linebackers and safeties can\'t win a catch battle against him.', { attr: 'ctc',
    on: [{ e: 'catchVsLbS', n: 3 }], off: [{ e: 'incVsLbS', n: 2 }], onT: '3 catches against an LB / S', offT: '2 incompletions with an LB / S on him' }),
  goalLineMagnet: ab('X', 'TE', 'Goal Line Magnet', 'Inside the 10: open on the first read every play.', { attr: 'awr',
    on: [{ e: 'rzCatch', n: 1 }], off: [{ e: 'rzFail', n: 1 }], onT: 'a red zone catch', offT: 'a red zone turnover' }),
  humanWall: ab('X', 'TE', 'Human Wall', 'His man never pressures the QB or makes the run tackle.', { attr: 'str',
    on: [{ e: 'cleanBlock', n: 6, c: true, r: ['blockFail'] }], off: [{ e: 'blockFail', n: 1 }], onT: '6 clean blocks in a row', offT: 'allows a sack or a tackle for loss' }),
  // RB
  ballSecurity: ab('F', 'RB', 'Ball Security', 'Fumbles 10% less.', { up: 'bellCow' }),
  vision: ab('F', 'RB', 'Vision', 'Sees holes earlier.', { up: 'patientEyes' }),
  burst: ab('F', 'RB', 'Burst', 'Acceleration +5%.', { up: 'jukeBox' }),
  bellCow: ab('S', 'RB', 'Bell Cow', 'Breaks more tackles with every carry in a drive.', { up: 'freightTrain' }),
  jukeBox: ab('S', 'RB', 'Juke Box', 'Juke and spin cooldowns are halved.', { up: 'jukeMachine' }),
  goalLineBack: ab('S', 'RB', 'Goal Line Back', 'Inside the 3: his truck always beats one defender.', { gate: 'in3', up: 'freightTrain' }),
  closer: ab('S', 'RB', 'Closer', 'Q4 with the lead: no in-play fatigue and half the fumbles.', { gate: 'q4lead', up: 'secondWind' }),
  hurdler: ab('S', 'RB', 'Hurdler', 'Always clears a low-diving defender.', { up: 'jukeMachine' }),
  patientEyes: ab('S', 'RB', 'Patient Eyes', 'His holes stay open longer.', { up: 'unstoppable' }),
  screenSpecialist: ab('S', 'RB', 'Screen Specialist', 'Blockers hold longer on screens and his routes.', { up: 'secondWind' }),
  unstoppable: ab('X', 'RB', 'Unstoppable', 'The first tackle attempt every carry misses.', { attr: 'bal', clutch: true,
    on: [{ e: 'brk', n: 3 }], off: [{ e: 'runShort', n: 3, c: true, r: ['runOk'] }], onT: '3 broken tackles or late in a close game', offT: '3 carries in a row of 2 yd or less' }),
  jukeMachine: ab('X', 'RB', 'Juke Machine', 'No move cooldowns, and every move fools tacklers more.', { attr: 'spd',
    on: [{ e: 'moveMiss', n: 2 }], off: [{ e: 'tflT', n: 2 }], onT: '2 jukes / spins that make a tackler miss', offT: '2 tackles for loss' }),
  freightTrain: ab('X', 'RB', 'Freight Train', 'Wins every truck against DBs, and his stiff arms always work.', { attr: 'str',
    on: [{ e: 'run', n: 1, v: 15 }], off: [{ e: 'fumT', n: 1 }, { e: 'tflT', n: 1 }], onT: 'a 15+ yd run', offT: 'a fumble or a tackle for loss' }),
  secondWind: ab('X', 'RB', 'Second Wind', 'No stamina drain or in-play fatigue, and he can\'t fumble.', { attr: 'bal',
    on: [{ e: 'rushYds', n: 40, sum: true }], off: [{ e: 'fumT', n: 1 }, { e: 'tflT', n: 2 }], onT: '40 rushing yd', offT: 'a fumble or 2 tackles for loss' }),
  // OL
  strongBase: ab('F', 'OL', 'Strong Base', 'Bull rushes against him work 10% less.', { up: 'anchor' }),
  quickFeet: ab('F', 'OL', 'Quick Feet', 'Speed rushes against him work 10% less.', { up: 'brickWall' }),
  roadGrader: ab('F', 'OL', 'Road Grader', 'Pancake odds +5%.', { up: 'pancakeMachine' }),
  brickWall: ab('S', 'OL', 'Brick Wall', 'Never loses to a quick win.', { up: 'fortress' }),
  anchor: ab('S', 'OL', 'Anchor', 'A bull rush never drives him back.', { up: 'fortress' }),
  puller: ab('S', 'OL', 'Puller', 'Faster on pulls (pin & pull, counter, trap).', { up: 'leadWall' }),
  captain: ab('S', 'OL', 'Captain', 'His line always picks up stunts and blitzes.', { up: 'fortress' }),
  pancakeMachine: ab('S', 'OL', 'Pancake Machine', 'Double pancake odds on runs.', { up: 'bulldozer' }),
  fortress: ab('X', 'OL', 'Fortress', 'His man never pressures the QB.', { attr: 'blk',
    on: [{ e: 'noPress', n: 6, c: true, r: ['pressA'] }], off: [{ e: 'sackA', n: 1 }], onT: '6 plays in a row without allowing pressure', offT: 'allows a sack' }),
  bulldozer: ab('X', 'OL', 'Bulldozer', 'Every run block he wins is a pancake.', { attr: 'rbk',
    on: [{ e: 'pancake', n: 2 }], off: [{ e: 'tflA', n: 2 }], onT: '2 pancakes', offT: 'allows 2 tackles for loss' }),
  leadWall: ab('X', 'OL', 'Lead Wall', 'Blocks two men on pulls and at the second level.', { attr: 'str',
    on: [{ e: 'teamRush', n: 50, sum: true }], off: [{ e: 'manStop', n: 2 }], onT: '50 team rushing yd', offT: 'his man makes 2 run stops' }),
  // DL
  getOff: ab('F', 'DL', 'Get-Off', 'Faster off the ball at the snap.', { up: 'speedRusher' }),
  longArms: ab('F', 'DL', 'Long Arms', 'Sheds blocks 5% sooner.', { up: 'runStuffer' }),
  motor: ab('F', 'DL', 'Motor', 'Never fades late in the game.', { up: 'finisher' }),
  speedRusher: ab('S', 'DL', 'Speed Rusher', 'His first rush move each drive always wins.', { up: 'unblockable' }),
  stripSack: ab('S', 'DL', 'Strip Sack', 'Triple fumble odds on his sacks.', { up: 'ballPunch' }),
  battedBall: ab('S', 'DL', 'Batted Ball', 'Tips more passes at the line, even more against short QBs.', { up: 'wallSwatter' }),
  runStuffer: ab('S', 'DL', 'Run Stuffer', 'Sheds run blocks faster: more tackles for loss.', { up: 'doubleTeamMagnet' }),
  finisher: ab('S', 'DL', 'Finisher', '3rd and long, and the last 2 min: a stronger rush.', { gate: 'finish', up: 'unblockable' }),
  kickSwatter: ab('S', 'DL', 'Kick Swatter', 'Much better odds to block field goals and extra points.', { up: 'wallSwatter' }),
  unblockable: ab('X', 'DL', 'Unblockable', 'Wins every rush move inside 1.5 s.', { attr: 'prs', clutch: true,
    on: [{ e: 'sack', n: 1 }, { e: 'press', n: 3 }], off: [{ e: 'rushNone', n: 6, c: true, r: ['press', 'sack'] }], onT: 'a sack or 3 pressures or late in a close game', offT: '6 rushes in a row without pressure' }),
  ballPunch: ab('X', 'DL', 'Ball Punch', 'Every hit on the QB or the carrier has big fumble odds.', { attr: 'str',
    on: [{ e: 'forcedFum', n: 1 }, { e: 'qbHit', n: 2 }], off: [{ e: 'runAt10', n: 3 }], onT: 'force a fumble or 2 QB hits', offT: '3 runs of 10+ yd at him' }),
  wallSwatter: ab('X', 'DL', 'Wall Swatter', 'Tips every pass thrown through his lane.', { attr: 'prs',
    on: [{ e: 'bat', n: 1 }], off: [{ e: 'compOver', n: 5, c: true, r: ['bat'] }], onT: 'a batted pass', offT: '5 completions in a row over his lane' }),
  doubleTeamMagnet: ab('X', 'DL', 'Double Team Magnet', 'Always draws a double team, freeing another rusher.', { attr: 'prs',
    on: [{ e: 'tfl', n: 1 }, { e: 'press', n: 2 }], off: [{ e: 'rushAllowed', n: 100, sum: true }], onT: 'a tackle for loss or 2 pressures', offT: '100 rushing yd allowed' }),
  // LB
  downhill: ab('F', 'LB', 'Downhill', 'Fills run gaps faster.', { up: 'goalLineStand' }),
  sureTackler: ab('F', 'LB', 'Sure Tackler', 'Misses 10% fewer arm tackles.', { up: 'thumper' }),
  zoneEyes: ab('F', 'LB', 'Zone Eyes', 'Reacts faster to throws into his zone.', { up: 'greenDot' }),
  thumper: ab('S', 'LB', 'Thumper', 'His hit sticks have big fumble odds and stun the carrier.', { up: 'boneCrusher' }),
  greenDot: ab('S', 'LB', 'Green Dot', 'Reads run or pass a beat early.', { up: 'heatSeeker' }),
  blitzGhost: ab('S', 'LB', 'Blitz Ghost', 'His blitz is never picked up on the first try.', { up: 'freeBlitz' }),
  goalLineStand: ab('S', 'LB', 'Goal Line Stand', 'Inside the 5: run tackles in his reach always stick.', { gate: 'in5', up: 'boneCrusher' }),
  sidelineToSideline: ab('S', 'LB', 'Sideline to Sideline', 'Better pursuit angles.', { up: 'heatSeeker' }),
  heatSeeker: ab('X', 'LB', 'Heat Seeker', 'Reads run or pass at once and takes perfect pursuit angles.', { attr: 'cov',
    on: [{ e: 'stop2', n: 2 }], off: [{ e: 'runAt10', n: 3 }], onT: '2 run stops of 2 yd or less', offT: '3 runs of 10+ yd' }),
  boneCrusher: ab('X', 'LB', 'Bone Crusher', 'Every tackle is a hit stick with fumble odds.', { attr: 'tck',
    on: [{ e: 'tkl', n: 5 }], off: [{ e: 'missTk', n: 3 }], onT: '5 tackles', offT: '3 missed tackles' }),
  freeBlitz: ab('X', 'LB', 'Free Blitz', 'His blitzes are never picked up.', { attr: 'spd',
    on: [{ e: 'sack', n: 1 }, { e: 'blitzHit', n: 1 }], off: [{ e: 'blitzComp', n: 3, c: true, r: ['blitzHit', 'sack'] }], onT: 'a sack, or a QB hit on a blitz', offT: '3 completions in a row against his blitz' }),
  // CB
  mirror: ab('F', 'CB', 'Mirror', 'Man coverage +5%.', { up: 'shutdown' }),
  clickAndClose: ab('F', 'CB', 'Click and Close', 'Breaks on throws faster.', { up: 'ballhawk' }),
  strongJam: ab('F', 'CB', 'Strong Jam', 'Wins 10% more press jams.', { up: 'jammer' }),
  shutdown: ab('S', 'CB', 'Shutdown', 'In man coverage his receiver catches 10% less.', { up: 'lockdown' }),
  ballhawk: ab('S', 'CB', 'Ballhawk', 'More breakups become pick tries, and he can pick it one-handed.', { up: 'magnetHands' }),
  jammer: ab('S', 'CB', 'Jammer', 'His press jams always delay the release.', { up: 'lockdown' }),
  antiMoss: ab('S', 'CB', 'Anti-Moss', 'No height penalty on jump balls.', { up: 'magnetHands' }),
  pickSix: ab('S', 'CB', 'Pick Six', 'A speed boost on interception returns.', { up: 'houseCall' }),
  lockdown: ab('X', 'CB', 'Lockdown', 'His receiver can\'t catch: every throw at him is a breakup / pick roll.', { attr: 'cov', clutch: true,
    on: [{ e: 'covInc', n: 3, c: true, r: ['covCatch'] }], off: [{ e: 'tdA', n: 1 }, { e: 'allowed', n: 60, sum: true }], onT: '3 targets in a row without a catch allowed or late in a close game', offT: 'a TD or 60 yd allowed' }),
  magnetHands: ab('X', 'CB', 'Magnet Hands', 'Every ball he touches becomes a pick try.', { attr: 'ctc',
    on: [{ e: 'int', n: 1 }, { e: 'pbu', n: 2 }], off: [{ e: 'covCatch', n: 2, v: 20 }], onT: 'an interception or 2 breakups', offT: '2 catches of 20+ yd allowed' }),
  houseCall: ab('X', 'CB', 'House Call', 'Every return gets a speed burst and breaks the first tackle.', { attr: 'spd',
    on: [{ e: 'int', n: 1 }, { e: 'pbu', n: 2 }], off: [{ e: 'retStuff', n: 1 }], onT: 'an interception or 2 breakups', offT: 'tackled on a return for no gain' }),
  // S
  range: ab('F', 'S', 'Range', 'Covers more ground on deep balls.', { up: 'centerFielder' }),
  alleyFill: ab('F', 'S', 'Alley Fill', 'Run support speed +5%.', { up: 'enforcer' }),
  ballEyes: ab('F', 'S', 'Ball Eyes', 'Reads the QB\'s eyes faster.', { up: 'robber' }),
  robber: ab('S', 'S', 'Robber', 'In zone, jumps short routes over the middle.', { up: 'jumpTheRoute' }),
  centerFielder: ab('S', 'S', 'Center Fielder', 'A bigger defend radius on deep balls.', { up: 'eraser' }),
  enforcer: ab('S', 'S', 'Enforcer', 'Catches in his area: +20% to be hit loose.', { up: 'bigHitter' }),
  eraser: ab('X', 'S', 'Eraser', 'Every deep ball into his half is defended.', { attr: 'cov',
    on: [{ e: 'deepDef', n: 3 }], off: [{ e: 'covCatch', n: 1, v: 30 }], onT: '3 deep incompletions in his zone', offT: 'a 30+ yd catch over him' }),
  bigHitter: ab('X', 'S', 'Big Hitter', 'Every catch in his zone is hit loose at high odds.', { attr: 'tck',
    on: [{ e: 'bigHit', n: 1 }, { e: 'forcedFum', n: 1 }], off: [{ e: 'missTk', n: 3 }], onT: 'a big hit or a forced fumble', offT: '3 missed tackles' }),
  jumpTheRoute: ab('X', 'S', 'Jump the Route', 'Jumps every short route he reads.', { attr: 'cov',
    on: [{ e: 'int', n: 1 }, { e: 'pbu', n: 1 }], off: [{ e: 'dblMove', n: 2 }], onT: 'an interception or a breakup', offT: 'beaten by 2 double moves' }),
  // K / P / returners
  smoothSwing: ab('F', 'K', 'Smooth Swing', 'Kick meter 5% slower.', { up: 'bigLeg' }),
  hangTime: ab('F', 'K', 'Hang Time', 'His punts hang longer.', { up: 'coffinCorner' }),
  windRead: ab('F', 'K', 'Wind Read', 'Wind moves his kicks 10% less.', { up: 'weatherman' }),
  bigLeg: ab('S', 'K', 'Big Leg', '+8 yd of field goal range and no long-kick fade.', { up: 'moonShot' }),
  iceProof: ab('S', 'K', 'Ice Proof', 'Icing does nothing; a steady meter in the last 2 min and OT.', { up: 'automatic' }),
  weatherman: ab('S', 'K', 'Weatherman', 'Rain and wind affect his kicks half as much.', { up: 'automatic' }),
  coffinCorner: ab('S', 'K', 'Coffin Corner', 'Better odds to down his punts inside the 10.', { up: 'pinPoint' }),
  returnMan: ab('S', 'WR RB CB S', 'Return Man', 'Returning a kick: the first cover man always misses.', { up: { WR: 'afterburner', RB: 'unstoppable', CB: 'houseCall', S: 'jumpTheRoute' } }),
  automatic: ab('X', 'K', 'Automatic', 'A perfect meter: wind and icing are ignored.', { attr: 'kac', clutch: true,
    on: [{ e: 'fgMade', n: 2 }, { e: 'fgMade', n: 1, v: 45 }], off: [{ e: 'fgMiss', n: 2 }], onT: '2 made field goals or one from 45+ or late in a close game', offT: '2 misses' }),
  moonShot: ab('X', 'K', 'Moon Shot', '+10 yd of range and every kickoff is a touchback.', { attr: 'kpw',
    on: [{ e: 'fgMade', n: 1, v: 45 }, { e: 'fgMade', n: 2, v: 40 }], off: [{ e: 'kickBlocked', n: 1 }], onT: 'a 45+ yd field goal or two from 40+', offT: 'a blocked kick' }),
  pinPoint: ab('X', 'K', 'Pin Point', 'His punts land on the yard line he aims at.', { attr: 'poi',
    on: [{ e: 'puntIn10', n: 1 }], off: [{ e: 'puntTB', n: 1 }, { e: 'puntRet', n: 1, v: 15 }], onT: 'a punt downed inside the 10', offT: 'a touchback or a 15+ yd return' }),
  // any position (Abilities)
  homeCooking: ab('S', '*', 'Home Cooking', 'Plays better the louder the home crowd gets.', { gate: 'home', any: true }),
  revengeGame: ab('S', '*', 'Revenge Game', 'Plays better against a team he used to play for.', { gate: 'revenge', any: true }),
  primeTime: ab('S', '*', 'Prime Time', 'Playoffs and the Paper Bowl: plays much better (his Star Factor starts on).', { gate: 'playoff', any: true }),
  rainMan: ab('S', '*', 'Rain Man', 'Plays better in rain and snow.', { gate: 'wet', any: true }),
  chemistry: ab('S', 'QB WR TE', 'Chemistry', 'A QB and a receiver who both have it: catch bonus on throws between them.', { any: true }),
};
// --- v0.82 offense job, phase 5: 94 new fits, abilities and STAR FACTORS (effect sizes in ABIL_FX below; events fired in xfLive / xfKickEnd)
const ON = (e, n, o) => Object.assign({ e, n }, o || {});
const ABIL_PRE82 = new Set(Object.keys(ABIL_DEFS));   // (the ids: abilUp keeps their results exactly)
Object.assign(ABIL_DEFS, {
  // QB
  sharpPencil: ab('F', 'QB', 'Sharpened Pencil', 'First throw of every drive is extra accurate.', { up: 'twoMinute' }),
  cheatSheet: ab('F', 'QB', 'Cheat Sheet', 'Spots one extra blitzer before the snap.', { up: 'lookOff' }),
  lookOff: ab('S', 'QB', 'Look-Off', 'Snap the aim late and eye readers bite.', { up: 'popQuiz' }),
  twoMinute: ab('S', 'QB', 'Two-Minute Drill', 'Last two minutes: one more hot route.', { gate: 'late2', up: 'extraCredit' }),
  honorRoll: ab('X', 'QB', 'Honor Roll', 'His receivers run every route to the inch.', { attr: 'awr', on: [ON('comp', 4, { c: true, r: ['inc', 'int'] })], off: [ON('inc', 2, { c: true, r: ['comp'] }), ON('int', 1)], onT: '4 completions in a row', offT: '2 incompletions in a row or a pick' }),
  popQuiz: ab('X', 'QB', 'Pop Quiz', 'Every blitzer shown, every bluff exposed.', { attr: 'awr', on: [ON('blitzBeat', 2)], off: [ON('sackT', 1)], onT: '2 completions against a blitz', offT: 'sacked' }),
  paperAirplane: ab('X', 'QB', 'Paper Airplane', 'His lobs drop right into stride.', { attr: 'pow', on: [ON('comp', 2, { v: 30 })], off: [ON('int', 1), ON('deepInc', 3, { c: true, r: ['comp'] })], onT: '2 completions of 30+ air yards', offT: 'a pick or 3 straight deep misses' }),
  whiteOut: ab('X', 'QB', 'White-Out', 'His next would-be pick gets dropped.', { attr: 'acc', on: [ON('int', 1)], off: [ON('int', 1)], onT: 'his own interception', offT: 'used once' }),
  extraCredit: ab('X', 'QB', 'Extra Credit', 'Third downs: sharper throws, surer hands.', { attr: 'acc', on: [ON('conv3', 3)], off: [ON('fail3', 1)], onT: '3 third downs converted through the air', offT: 'a failed third down' }),
  // RB
  softMitts: ab('F', 'RB', 'Soft Mitts', 'Never drops a swing or a screen.', { up: 'recess' }),
  blitzPupil: ab('F', 'RB', 'Blitz Pupil', 'Picks up blitzers better.', { up: 'texasTwoStep' }),
  recess: ab('S', 'RB', 'Recess', 'Nobody within 5 yards: a little more top speed.', { up: 'fieldTrip' }),
  cutbackKid: ab('S', 'RB', 'Cutback Kid', 'No speed lost cutting back against the flow.', { up: 'pencilPusher' }),
  texasTwoStep: ab('S', 'RB', 'Texas Two-Step', 'A free step on backers out of his break.', { up: 'screenDoor' }),
  fieldTrip: ab('X', 'RB', 'Field Trip', 'His first cut every run is free.', { attr: 'spd', on: [ON('run', 1, { v: 20 }), ON('run', 2, { v: 10 })], off: [ON('tflT', 1)], onT: 'a 20+ run or two 10+ runs', offT: 'tackled for a loss' }),
  pencilPusher: ab('X', 'RB', 'Pencil Pusher', 'Always falls forward for 2 more yards.', { attr: 'str', on: [ON('run', 3, { v: 4, c: true })], off: [ON('runShort', 2, { c: true, r: ['runOk'] })], onT: '3 straight runs of 4+', offT: '2 straight runs of 2 yd or less' }),
  screenDoor: ab('X', 'RB', 'Screen Door', 'Screen blockers get out fast and land.', { attr: 'bal', on: [ON('catch1st', 2)], off: [ON('drop', 1), ON('catchStuff', 1)], onT: '2 catches for first downs', offT: 'a drop or no gain after a catch' }),
  lateBell: ab('X', 'RB', 'Late Bell', 'Tacklers miss him more late in games.', { attr: 'bal', on: [ON('run', 15, { v: -99 })], off: [ON('fumT', 1)], onT: '15 carries', offT: 'a fumble' }),
  lunchMoney: ab('X', 'RB', 'Lunch Money', 'Defensive backs only get arm tackles on him.', { attr: 'str', on: [ON('brk', 2)], off: [ON('runShort', 2, { c: true, r: ['runOk'] })], onT: '2 broken tackles', offT: '2 straight runs of 2 yd or less' }),
  // WR
  lineLeader: ab('F', 'WR', 'Line Leader', 'Quicker start against off coverage.', { up: 'teachersPet' }),
  sharpCorners: ab('F', 'WR', 'Sharp Corners', 'Square cuts take one step less.', { up: 'sitDownArtist' }),
  teachersPet: ab('S', 'WR', "Teacher's Pet", 'Reads your aim a beat early.', { up: 'thirdAndClass' }),
  tattletale: ab('S', 'WR', 'Tattletale', 'Bluffs never fool his blitz points.', { up: 'showAndTell' }),
  sitDownArtist: ab('S', 'WR', 'Sit-Down Artist', 'Always finds the hole on curls and sits.', { up: 'origami' }),
  backShoulder: ab('S', 'WR', 'Back Shoulder', 'Wins the back shoulder throw.', { up: 'doubleDutch' }),
  doubleDutch: ab('X', 'WR', 'Double Dutch', 'Every DB bites on his first move.', { attr: 'agi', on: [ON('dblCatch', 1), ON('catch', 2, { v: 3 })], off: [ON('tgtInc', 2, { c: true, r: ['catch'] })], onT: 'a double move catch or 2 catches of 3+ yd', offT: '2 straight misses his way' }),
  origami: ab('X', 'WR', 'Origami', 'His cuts lose no speed at all.', { attr: 'agi', on: [ON('catch', 2)], off: [ON('drop', 1)], onT: '2 catches', offT: 'a drop' }),
  showAndTell: ab('X', 'WR', 'Show and Tell', 'Surer hands and a louder crowd.', { attr: 'ctc', on: [ON('celebChosen', 1)], off: [ON('tgtInc', 2, { c: true, r: ['catch'] })], onT: 'you celebrate his 20+ catch', offT: '2 straight misses his way' }),
  paperCut: ab('X', 'WR', 'Paper Cut', 'First tackler takes a bad angle on slants.', { attr: 'spd', on: [ON('yac', 2, { v: 15 })], off: [ON('catchStuff', 2, { c: true, r: ['catch'] })], onT: '2 catches with 15+ after the catch', offT: '2 catches in a row with no gain after' }),
  thirdAndClass: ab('X', 'WR', 'Third and Class', 'Wide open at the sticks.', { attr: 'awr', on: [ON('conv3c', 2)], off: [ON('fail3', 1)], onT: '2 third down conversions', offT: 'a failed third down target' }),
  // TE
  deskMate: ab('F', 'TE', 'Desk Mate', 'Better double teams beside the tackle.', { up: 'hotRead' }),
  lateSlip: ab('F', 'TE', 'Late Slip', 'His delayed routes fool linebackers.', { up: 'screenLead' }),
  hotRead: ab('S', 'TE', 'Hot Read', 'Always spots the blitz off his side.', { up: 'studyHall' }),
  screenLead: ab('S', 'TE', 'Screen Lead', 'His first screen block always lands.', { up: 'bigKid' }),
  studyHall: ab('X', 'TE', 'Study Hall', 'Zone backers react late to him.', { attr: 'awr', on: [ON('catchShort', 3)], off: [ON('drop', 1)], onT: '3 catches under 10 yards', offT: 'a drop' }),
  bigKid: ab('X', 'TE', 'Big Kid', 'DBs bounce off his first hit.', { attr: 'str', on: [ON('brk', 2), ON('contWin', 2)], off: [ON('catchStuff', 2, { c: true, r: ['catch'] })], onT: '2 broken tackles or contested wins', offT: '2 catches in a row with no gain after' }),
  threeHolePunch: ab('X', 'TE', 'Three-Hole Punch', 'His blocks open a wider lane.', { attr: 'str', on: [ON('cleanBlock', 3)], off: [ON('tflA', 1), ON('sackA', 1)], onT: '3 clean blocks', offT: 'his man makes a TFL or sack' }),
  seamRipper: ab('X', 'TE', 'Seam Ripper', 'Safeties close late on his seam.', { attr: 'spd', on: [ON('catch', 1, { v: 20 })], off: [ON('tgtInc', 2, { c: true, r: ['catch'] })], onT: 'a 20+ yd catch', offT: '2 straight misses his way' }),
  fieldDay: ab('X', 'TE', 'Field Day', 'Wins every box-out inside the 20.', { attr: 'ctc', on: [ON('rzTd', 1)], off: [ON('rzFail', 2)], onT: 'a red zone touchdown', offT: '2 red zone turnovers' }),
  // OL
  stapler: ab('F', 'OL', 'Stapler', 'Harder to shed in the first second.', { up: 'secondLevel' }),
  slipOut: ab('F', 'OL', 'Slip Out', 'Quicker release on screens.', { up: 'lateHands' }),
  secondLevel: ab('S', 'OL', 'Second Level', 'Climbs to backers faster off a combo.', { up: 'convoy' }),
  lateHands: ab('S', 'OL', 'Late Hands', 'Counter moves fail against him.', { up: 'threeRingBinder' }),
  threeRingBinder: ab('X', 'OL', 'Three-Ring Binder', 'The linemen beside him hold longer too.', { attr: 'blk', on: [ON('cleanSet', 10, { c: true, r: ['pressA', 'sackA'] })], off: [ON('pressA', 1)], onT: '10 clean pass sets in a row', offT: 'gives up a pressure' }),
  detention: ab('X', 'OL', 'Detention', 'A man he flattens stays down longer.', { attr: 'str', on: [ON('pancake', 2)], off: [ON('tflA', 1)], onT: '2 pancakes', offT: 'beaten for a TFL' }),
  convoy: ab('X', 'OL', 'Convoy', 'His blocks in space always land.', { attr: 'spd', on: [ON('spaceBlock', 2)], off: [ON('blockFail', 1)], onT: '2 blocks in space', offT: 'allows a sack or a tackle for loss' }),
  teachersNotLooking: ab('X', 'OL', "Teacher's Not Looking", 'Beaten, he rides the rusher with no flag.', { attr: 'blk', on: [ON('cleanSet', 12, { c: true, r: ['pressA', 'sackA'] })], off: [ON('sackA', 1)], onT: '12 clean sets in a row', offT: 'gives up a sack' }),
  // DL
  heavyHands: ab('F', 'DL', 'Heavy Hands', 'His first punch staggers the blocker.', { up: 'noFreeLunch' }),
  noFreeLunch: ab('S', 'DL', 'No Free Lunch', 'Let go too easily, he smells the screen.', { up: 'pencilSharpener' }),
  containRules: ab('S', 'DL', 'Contain Rules', 'The QB never escapes his side.', { up: 'bellRinger' }),
  stuntDouble: ab('S', 'DL', 'Stunt Double', 'His twists win faster.', { up: 'fireDrill' }),
  pencilSharpener: ab('X', 'DL', 'Pencil Sharpener', 'His counter moves chain at once.', { attr: 'prs', on: [ON('hurry', 2)], off: [ON('pancakeT', 1), ON('rushNone', 8, { c: true, r: ['press'] })], onT: '2 hurries', offT: 'pancaked or 8 rushes in a row with no pressure' }),
  bellRinger: ab('X', 'DL', 'Bell Ringer', 'His hurries spray throws wide.', { attr: 'str', on: [ON('sack', 1)], off: [ON('compOver', 3, { c: true, r: ['sack', 'press'] })], onT: 'a sack', offT: '3 straight completions' }),
  recessBully: ab('X', 'DL', 'Recess Bully', 'Plays two gaps at once.', { attr: 'str', on: [ON('runStuff', 2)], off: [ON('runAt10', 1)], onT: '2 run stuffs', offT: 'a 10+ run through his gap' }),
  paperShredder: ab('X', 'DL', 'Paper Shredder', 'Double teams on him break in a second.', { attr: 'prs', on: [ON('bat', 1), ON('forcedFum', 1)], off: [ON('rushNone', 10, { c: true, r: ['press'] })], onT: 'a batted ball or a strip', offT: '10 rushes in a row with no pressure' }),
  fireDrill: ab('X', 'DL', 'Fire Drill', 'Instant get-off on third and long.', { attr: 'prs', on: [ON('hurry3', 1)], off: [ON('conv3A', 1)], onT: 'a third down pressure', offT: 'a third and 5+ converted' }),
  // LB
  screenEyes: ab('F', 'LB', 'Screen Eyes', 'Reads screens sooner.', { up: 'hallMonitor' }),
  hallMonitor: ab('S', 'LB', 'Hall Monitor', 'Bumps every crosser through his zone.', { up: 'answerKey' }),
  mugShot: ab('S', 'LB', 'Mug Shot', 'His gap bluff always draws a false point.', { up: 'snowDay' }),
  spyGlass: ab('S', 'LB', 'Spy Glass', 'As a spy, the QB never gets far.', { up: 'lineCutter' }),
  answerKey: ab('X', 'LB', 'Answer Key', 'Knows run or pass and the gap at the snap.', { attr: 'cov', on: [ON('stop2', 2)], off: [ON('runAt10', 1), ON('missTk', 1)], onT: '2 run stops for 2 or less', offT: 'a 10+ run or a missed tackle' }),
  substituteTeacher: ab('X', 'LB', 'Substitute Teacher', 'Covers backs and tight ends like a DB.', { attr: 'cov', on: [ON('pbu', 1), ON('int', 1)], off: [ON('covCatch', 2, { c: true, r: ['covInc'] })], onT: 'a breakup or a pick', offT: '2 straight catches on him' }),
  snowDay: ab('X', 'LB', 'Snow Day', 'His blitz is never arrowed or pointed out.', { attr: 'spd', on: [ON('sack', 1), ON('blitzHit', 2)], off: [ON('rushNone', 4, { c: true, r: ['press'] })], onT: 'a sack or 2 pressures blitzing', offT: '4 rushes in a row with no pressure' }),
  dodgeball: ab('X', 'LB', 'Dodgeball', 'Big hits stun and tackles stick.', { attr: 'str', on: [ON('bigHit', 1), ON('forcedFum', 1)], off: [ON('missTk', 1)], onT: 'a hit stick or a forced fumble', offT: 'a missed tackle' }),
  lineCutter: ab('X', 'LB', 'Line Cutter', 'Slips the first blocker on his fit.', { attr: 'spd', on: [ON('tfl', 1)], off: [ON('runAt10', 1)], onT: 'a tackle for loss', offT: 'a run of 10+' }),
  // CB
  stickyNote: ab('F', 'CB', 'Sticky Note', 'Stays on the hip out of breaks.', { up: 'copycat' }),
  filmStudy: ab('F', 'CB', 'Film Study', 'Bites less on double moves.', { up: 'trapDoor' }),
  copycat: ab('S', 'CB', 'Copycat', 'Release fakes never beat him clean.', { up: 'island' }),
  trapDoor: ab('S', 'CB', 'Trap Door', 'Jumps hitches and flats from a squat.', { up: 'pickPocket' }),
  permanentRecord: ab('X', 'CB', 'Permanent Record', 'Jumps any route that man already ran.', { attr: 'cov', on: [ON('pbu', 2)], off: [ON('covCatch', 1, { v: 15 })], onT: '2 breakups', offT: 'a 15+ catch on him' }),
  pickPocket: ab('X', 'CB', 'Pick Pocket', 'Breakups from behind become strips.', { attr: 'cov', on: [ON('covInc', 3)], off: [ON('tdA', 1)], onT: '3 targets defended', offT: 'a touchdown on him' }),
  island: ab('X', 'CB', 'Island', 'His safety help shades the other way.', { attr: 'cov', on: [ON('covInc', 3, { c: true, r: ['covCatch'] })], off: [ON('covCatch', 1, { v: 10 })], onT: 'no catches on 3 targets', offT: 'a 10+ catch' }),
  wanderingEyes: ab('X', 'CB', 'Wandering Eyes', 'Reads your aim exactly while he looks.', { attr: 'cov', on: [ON('pbu', 1)], off: [ON('lookedOff', 1), ON('covCatch', 1, { v: 20 })], onT: 'a breakup', offT: 'beaten by a look-off or a 20+ catch' }),
  // S
  pokerFace: ab('F', 'S', 'Poker Face', 'His pre-snap fakes fool more points.', { up: 'eyesOwnPaper' }),
  eyesOwnPaper: ab('S', 'S', 'Eyes on Your Own Paper', 'Can never be looked off.', { up: 'splitDifference' }),
  lostAndFound: ab('S', 'S', 'Lost and Found', 'Every tipped ball near him is a pick try.', { up: 'lastLine' }),
  lateRotation: ab('S', 'S', 'Late Rotation', 'Rotates at the snap with no tell.', { up: 'fireAlarm' }),
  finalExam: ab('X', 'S', 'Final Exam', 'More range and a faster break.', { attr: 'cov', on: [ON('stopLate', 1)], off: [ON('tdA', 1)], onT: 'a fourth quarter stop in a one score game', offT: 'a touchdown allowed' }),
  crossingGuard: ab('X', 'S', 'Crossing Guard', 'Walls every crosser in his zone.', { attr: 'str', on: [ON('crosserHit', 2)], off: [ON('covCatch', 1, { v: 15 })], onT: '2 tackles on crossers', offT: 'a 15+ catch on him' }),
  lastLine: ab('X', 'S', 'Last Line', 'Never misses as the last man.', { attr: 'str', on: [ON('tklLast', 1)], off: [ON('missTk', 1)], onT: 'a touchdown saving tackle', offT: 'a missed tackle' }),
  splitDifference: ab('X', 'S', 'Split the Difference', 'Covers two deep threats at once.', { attr: 'cov', on: [ON('deepDef', 1)], off: [ON('allowed', 1, { v: 25 })], onT: 'a deep ball defended', offT: 'beaten for 25+' }),
  fireAlarm: ab('X', 'S', 'Fire Alarm', 'His blitz stays hidden until the snap.', { attr: 'spd', on: [ON('blitzHit', 1)], off: [ON('rushNone', 2, { c: true, r: ['press'] })], onT: 'a pressure on a safety blitz', offT: '2 rushes in a row with no pressure' }),
  // K
  cleanPlant: ab('F', 'K', 'Clean Plant', 'Mud and puddles never bother him.', { up: 'doinkLuck' }),
  doinkLuck: ab('S', 'K', 'Doink Luck', 'Doinks bounce in most of the time.', { up: 'goldStar' }),
  onsideArtist: ab('S', 'K', 'Onside Artist', 'Better onside kicks.', { up: 'skyWriter' }),
  goldStar: ab('X', 'K', 'Gold Star', 'A wider green on the meter.', { attr: 'kac', on: [ON('fgMade', 3, { c: true, r: ['fgMiss'] })], off: [ON('fgMiss', 1)], onT: '3 makes in a row', offT: 'a miss' }),
  longDivision: ab('X', 'K', 'Long Division', 'More range, no fade.', { attr: 'kpw', on: [ON('fgMade', 1, { v: 45 })], off: [ON('fgMiss45', 1)], onT: 'a make from 45+', offT: 'a miss from 45+' }),
  buzzerBeater: ab('X', 'K', 'Buzzer Beater', 'Icing only fires him up.', { attr: 'poi', on: [ON('fgLate', 1)], off: [ON('fgMiss', 1)], onT: 'a make in the last 2 minutes of a half', offT: 'a miss' }),
  skyWriter: ab('X', 'K', 'Sky Writer', 'More hang time, more muffs.', { attr: 'kpw', on: [ON('puntIn10', 1)], off: [ON('puntTB', 1), ON('puntRet', 1, { v: 15 })], onT: 'a punt downed inside the 10', offT: 'a touchback or a 15+ return' }),
  // any position
  firstDay: ab('S', '*', 'First Day of School', 'Plays better in week 1.', { gate: 'week1', any: true }),
  seniorYear: ab('S', '*', 'Senior Year', 'Plays better in his contract year.', { gate: 'senior', any: true }),
  groupProject: ab('S', '*', 'Group Project', 'Bonus when 3+ teammates on the field have it.', { gate: 'group', any: true }),
  roadTrip: ab('S', '*', 'Road Trip', 'Plays better the louder the road crowd.', { gate: 'road', any: true }),
  summerSchool: ab('S', '*', 'Summer School', 'More XP from practice.', { any: true }),
});
const ABIL_ATTR_NAME = { acc: 'ACCURACY', awr: 'AWARENESS', pow: 'THROW POWER', ctc: 'CATCHING', agi: 'ROUTE RUNNING', spd: 'SPEED', str: 'STRENGTH', bal: 'BALANCE',
                         blk: 'PASS BLOCK', rbk: 'RUN BLOCK', prs: 'PASS RUSH', tck: 'TACKLING', cov: 'COVERAGE', kac: 'ACCURACY', kpw: 'KICK POWER', poi: 'POISE' };
// how an old (Madden-named) ability turns into the new one: group -> old id -> [F, S, X] (a group's '*' row = anything not listed)
const ABIL_MIGRATE = {
  QB: { '*': ['quickRelease', 'clutchGene', 'laserMode'], 'Sideline Deadeye': ['tightSpiral', 'offPlatform', 'laserMode'], 'Pocket Deadeye': ['pocketFeel', 'iceVeins', 'laserMode'],
        'Dots': ['tightSpiral', 'moonball', 'laserMode'], 'Gift-Wrapped': ['tightSpiral', 'moonball', 'laserMode'], 'Run & Gun': ['quickRelease', 'offPlatform', 'untouchable'],
        'Fearless': ['pocketFeel', 'iceVeins', 'untouchable'], 'Brick Wall': ['pocketFeel', 'iceVeins', 'untouchable'], 'Truzz': ['pocketFeel', 'iceVeins', 'untouchable'],
        'Pro Reads': ['quickRelease', 'audibleWizard', 'tunnelVision'], 'Bazooka': ['tightSpiral', 'moonball', 'armCannon'] },
  RB: { '*': ['ballSecurity', 'goalLineBack', 'freightTrain'], 'Freight Train': ['ballSecurity', 'bellCow', 'freightTrain'], 'Bruiser': ['ballSecurity', 'bellCow', 'freightTrain'],
        'Arm Bar': ['ballSecurity', 'bellCow', 'freightTrain'], 'First One Free': ['burst', 'jukeBox', 'unstoppable'], 'Juke Box': ['burst', 'jukeBox', 'jukeMachine'],
        'Ankle Breaker': ['vision', 'hurdler', 'jukeMachine'], 'Phenom': ['vision', 'patientEyes', 'secondWind'], 'Backfield Mismatch': ['vision', 'screenSpecialist', 'secondWind'] },
  WR: { '*': ['softHands', 'mosser', 'mossMode'], 'Short In Elite': ['cleanBreaks', 'yacMonster', 'stepAhead'], 'Slot-O-Matic': ['cleanBreaks', 'yacMonster', 'stepAhead'],
        'Ankle Breaker': ['cleanBreaks', 'yacMonster', 'stepAhead'], 'Mid In Elite': ['cleanBreaks', 'redZoneThreat', 'viseGrip'], 'Short Out Elite': ['sidelineSense', 'toeTapper', 'stepAhead'],
        'Mid Out Elite': ['sidelineSense', 'toeTapper', 'viseGrip'], 'Deep Out Elite': ['sidelineSense', 'deepThreat', 'afterburner'], 'Route Technician': ['cleanBreaks', 'deepThreat', 'stepAhead'],
        'Runoff Elite': ['cleanBreaks', 'deepThreat', 'afterburner'], 'Quick Jump': ['cleanBreaks', 'deepThreat', 'afterburner'], "YAC 'Em Up": ['softHands', 'yacMonster', 'afterburner'],
        'Out My Way': ['softHands', 'yacMonster', 'viseGrip'] },
  TE: { '*': ['bigTarget', 'seamBuster', 'matchupNightmare'], 'Out My Way': ['sealBlock', 'kickWall', 'humanWall'], "YAC 'Em Up": ['bigTarget', 'rumbler', 'goalLineMagnet'],
        'Arm Bar': ['bigTarget', 'rumbler', 'goalLineMagnet'], 'Short In Elite': ['chipAndGo', 'securityBlanket', 'goalLineMagnet'], 'Short Out Elite': ['chipAndGo', 'securityBlanket', 'goalLineMagnet'],
        'Slot-O-Matic': ['chipAndGo', 'securityBlanket', 'goalLineMagnet'] },
  OL: { '*': ['strongBase', 'brickWall', 'fortress'], 'Edge Protector': ['quickFeet', 'brickWall', 'fortress'], 'Secure Protector': ['strongBase', 'anchor', 'fortress'],
        'Tough Nut': ['strongBase', 'anchor', 'fortress'], 'Post Up': ['strongBase', 'anchor', 'bulldozer'], 'Run Protector': ['roadGrader', 'pancakeMachine', 'bulldozer'],
        'Puller Elite': ['roadGrader', 'puller', 'leadWall'], 'Screen Protector': ['quickFeet', 'puller', 'leadWall'], 'Linchpin': ['quickFeet', 'captain', 'fortress'],
        'All Day': ['quickFeet', 'captain', 'fortress'] },
  DL: { '*': ['getOff', 'speedRusher', 'unblockable'], 'El Toro': ['longArms', 'finisher', 'doubleTeamMagnet'], 'Relentless': ['longArms', 'finisher', 'doubleTeamMagnet'],
        'Inside Stuff': ['longArms', 'runStuffer', 'doubleTeamMagnet'], 'Run Stopper': ['longArms', 'runStuffer', 'doubleTeamMagnet'], 'No Outsiders': ['longArms', 'runStuffer', 'doubleTeamMagnet'],
        'Secure Tackler': ['longArms', 'runStuffer', 'doubleTeamMagnet'], 'Max Effort': ['motor', 'finisher', 'unblockable'], 'B.O.G.O.': ['longArms', 'stripSack', 'ballPunch'],
        'Fearmonger': ['longArms', 'stripSack', 'ballPunch'], 'Dual Threat': ['longArms', 'stripSack', 'ballPunch'], 'Under Pressure': ['getOff', 'battedBall', 'wallSwatter'],
        'Momentum Shift': ['motor', 'kickSwatter', 'doubleTeamMagnet'] },
  LB: { '*': ['zoneEyes', 'greenDot', 'heatSeeker'], 'Enforcer': ['sureTackler', 'thumper', 'boneCrusher'], 'Reinforcement': ['sureTackler', 'thumper', 'boneCrusher'],
        'Secure Tackler': ['sureTackler', 'thumper', 'boneCrusher'], 'Out My Way': ['sureTackler', 'thumper', 'boneCrusher'], 'Bottleneck': ['downhill', 'goalLineStand', 'boneCrusher'],
        'Demoralizer': ['downhill', 'blitzGhost', 'freeBlitz'], 'Short Route KO': ['zoneEyes', 'sidelineToSideline', 'heatSeeker'], 'Medium Route KO': ['zoneEyes', 'sidelineToSideline', 'heatSeeker'],
        'Deep Route KO': ['zoneEyes', 'sidelineToSideline', 'heatSeeker'], 'Ironman': ['zoneEyes', 'sidelineToSideline', 'heatSeeker'] },
  CB: { '*': ['strongJam', 'antiMoss', 'houseCall'], 'Shutdown': ['mirror', 'shutdown', 'lockdown'], 'Universal Coverage': ['mirror', 'shutdown', 'lockdown'],
        'Short Route KO': ['mirror', 'shutdown', 'lockdown'], 'Medium Route KO': ['mirror', 'shutdown', 'lockdown'], 'Deep Route KO': ['mirror', 'shutdown', 'lockdown'],
        'Bottleneck': ['strongJam', 'jammer', 'lockdown'], 'Lurker': ['clickAndClose', 'ballhawk', 'magnetHands'], 'On The Ball': ['clickAndClose', 'ballhawk', 'magnetHands'],
        'Mid Zone KO': ['clickAndClose', 'ballhawk', 'magnetHands'], 'Deep Out Zone KO': ['clickAndClose', 'ballhawk', 'magnetHands'], 'Inside Shade': ['clickAndClose', 'ballhawk', 'magnetHands'],
        'Ironman': ['clickAndClose', 'pickSix', 'houseCall'] },
  S: { '*': ['alleyFill', 'enforcer', 'bigHitter'], 'Deep Route KO': ['range', 'centerFielder', 'eraser'], 'Deep Out Zone KO': ['range', 'centerFielder', 'eraser'],
       'Universal Coverage': ['range', 'centerFielder', 'eraser'], 'Shutdown': ['range', 'centerFielder', 'eraser'], 'Lurker': ['ballEyes', 'robber', 'jumpTheRoute'],
       'Mid Zone KO': ['ballEyes', 'robber', 'jumpTheRoute'], 'Short Route KO': ['ballEyes', 'robber', 'jumpTheRoute'], 'Medium Route KO': ['ballEyes', 'robber', 'jumpTheRoute'],
       'On The Ball': ['ballEyes', 'robber', 'jumpTheRoute'], 'Inside Shade': ['ballEyes', 'robber', 'jumpTheRoute'] },
  K: { '*': ['smoothSwing', 'bigLeg', 'automatic'] },
};
const ABIL_ROLL = { any: 0.15, k: { S: 0.2 } };   // new players: chance an Ability roll is an any-position one; kickers' Ability odds (by name hash: stock kickers get a stable one)
const TIER_IX = { F: 0, S: 1, X: 2 };
const abilHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const abilName = id => (ABIL_DEFS[id] || {}).name || id;
function abilPool(group, tier, any) {   // every id of this tier a man of this group can roll (any = the any-position ones only / none)
  return Object.keys(ABIL_DEFS).filter(k => { const d = ABIL_DEFS[k]; return d.tier === tier && d.pos.includes(group) && (any == null || !!d.any === any); });
}
function abilUp(id, group, p) {   // the id one tier up (the same line), or the group's first star factor
  const d = ABIL_DEFS[id], u = d && d.up;
  const to = typeof u === 'string' ? u : u && u[group];
  if (p && p.name && d && d.tier === 'S' && !ABIL_PRE82.has(id)) {   // (a new ability's man can reach any of his group's star factors no row points to: his own row's up or one of those, by his name)
    const pool = abilOrphans(group), all = to && ABIL_DEFS[to] ? [to, ...pool] : pool;
    if (all.length) return all[Math.floor(abilHash(p.name + ':xf') * all.length)];
  }
  return to && ABIL_DEFS[to] ? to : (ABIL_MIGRATE[group] || {})['*'] ? ABIL_MIGRATE[group]['*'][TIER_IX[d ? d.tier : 'F'] + 1] || null : null;
}
// an old save's / the stock data's Madden-named ability -> the new id of the same tier (players keep their tier); kickers without one get a stable roll
function abilMigrate(p) {
  if (!p || !p.group) return;
  if (p.group === 'K' && !p.ability) { const r = abilHash(p.name || 'K'), t = r < ABIL_ROLL.k.S && (p.stars || 0) >= 3.5 ? 'S' : 'F', pool = abilPool('K', t, false); Object.assign(p, { ability: pool[Math.floor(abilHash((p.name || '') + 'k') * pool.length)], tier: t }); return; }
  if (!p.ability || ABIL_DEFS[p.ability]) { if (p.ability && ABIL_DEFS[p.ability].tier !== p.tier) p.tier = ABIL_DEFS[p.ability].tier; return; }
  const M = ABIL_MIGRATE[p.group]; if (!M) { delete p.ability; delete p.tier; return; }
  const row = M[p.ability] || M['*'], t = TIER_IX[p.tier] != null ? p.tier : 'F';
  p.ability = row[TIER_IX[t]]; p.tier = t;
}
for (const ps of Object.values(ROSTER)) for (const p of ps) abilMigrate(p);
// a new player's ability (rookie / made-up free agent): fitOnly = rookies only ever get a Fit. No rating points (the ability's effect is the edge).
const ABILITY_TIER_ODDS = { star: { X: 0.12, S: 0.33 }, good: { S: 0.12 } };   // 4+ stars / 3+ stars: chance of a star factor / ability (everyone else gets a fit)
function giveAbility(p, fitOnly) {
  if (!ABIL_ANY.includes(p.group)) return;
  const o = fitOnly ? {} : p.stars >= 4 ? ABILITY_TIER_ODDS.star : p.stars >= 3 ? ABILITY_TIER_ODDS.good : {}, r = Math.random();
  const tier = r < (o.X || 0) ? 'X' : r < (o.X || 0) + (o.S || 0) ? 'S' : 'F';
  const anyP = tier === 'S' ? abilPool(p.group, 'S', true) : [], own = abilPool(p.group, tier, false);
  const ability = anyP.length && (Math.random() < ABIL_ROLL.any || !own.length) ? pick(anyP) : pick(own);
  Object.assign(p, { ability, tier });
}
// what an ability says on screen (player card ?, tips page, shop, red star): Fit / Ability = its effect + when; Star Factor = effect, ON, OFF, the boost
const TIER_NAME = { F: 'FIT', S: 'ABILITY', X: 'STAR FACTOR' };
const TIER_SAYS = { F: 'A small boost, always on.', S: 'A bigger boost, always on (some only in their situation).', X: 'Turns on in games when he gets hot, turns off when he cools; a big effect plus a rating boost while it is on.' };
function abilTip(id) {
  const d = ABIL_DEFS[id]; if (!d) return '';
  if (d.tier !== 'X') return `${d.name}: ${d.tip}`;
  return `${d.name}: ${d.tip} ON: ${d.onT}. OFF: ${d.offT}. +${XF_BOOST.amt} ${ABIL_ATTR_NAME[d.attr] || d.attr} while active.`;
}
const ABIL_ORPHAN_X = {};   // group -> star factors that no ability's `up` leads to (built once)
function abilOrphans(group) {
  if (ABIL_ORPHAN_X[group]) return ABIL_ORPHAN_X[group];
  const hit = new Set();
  for (const k in ABIL_DEFS) { const u = ABIL_DEFS[k].up; if (typeof u === 'string') hit.add(u); else if (u) for (const g in u) hit.add(u[g]); }
  return (ABIL_ORPHAN_X[group] = Object.keys(ABIL_DEFS).filter(k => ABIL_DEFS[k].tier === 'X' && !hit.has(k) && !ABIL_DEFS[k].any && ABIL_DEFS[k].pos.includes(group)));
}
function abilAfter(p, to) {   // the id he would have after moving up to tier `to` (shop / red star previews)
  let id = p.ability, g = 3;
  while (id && ABIL_DEFS[id] && TIER_IX[ABIL_DEFS[id].tier] < TIER_IX[to] && g--) id = abilUp(id, p.group, p);
  return id;
}
// effect sizes (x = multiplier, + = added). Fits are small, Abilities bigger; Star Factor effects are under xf*.
const ABIL_FX = {
  quickRelease: 0.9, tightSpiral: 1.05, pocketFeel: 0.9, offPlatform: 0, moonball: { yd: 40, r: 1.25 }, audibleWizard: { aud: 2, hot: 1 },
  clutchGene: { add: 0.1, pbu: 0.9 }, chemistry: 0.05,
  cleanBreaks: 0.9, softHands: 0.03, sidelineSense: 0.1, mosser: 0.15, redZone: 0.15, deepThreat: { yd: 20, spd: 1.05 }, yacMonster: 0.2,
  sealBlock: 1.05, leadWall: 1.6, dtm: { self: 1.5, free: 0.7 }, bigTarget: 1.05, seamBuster: { k: 0.1, w: 7 }, blanket: { yd: 8 }, kickWall: { pro: 1.15, kpro: 0.8 }, rumbler: 1.2,
  ballSecurity: 0.9, burst: 1.05, bellCow: { per: 0.03, max: 0.18 }, jukeBox: 0.5, closer: 0.5, patientEyes: 1.35, screen: 1.35, vision: 1.4,
  strongBase: 0.9, quickFeet: 0.9, roadGrader: 1.05, pancakeMachine: 2, puller: 1.1,
  speedRush: 0.9, getOff: { t: 0.6, spd: 1.2 }, longArms: 0.95, runStuffer: 0.75, stripSack: 3, battedBall: { k: 1.6, short: 1.5 }, finisher: 0.8, kickSwatter: 1.8,
  ghost: 0.12, downhill: 1.08, sureTackler: 0.9, zoneEyes: 0.8, thumper: { fum: 2.5, stun: 0.6 }, greenDot: 0.6, glStand: 0.97, sideline: 0.6,
  mirror: 1.05, clickClose: 0.8, strongJam: 1.1, strongJamRel: 0.35, shutdown: 0.1, ballhawk: 1.6, ballhawkConv: 0.2, pickSix: 1.1,
  range: 1.08, alleyFill: 1.05, ballEyes: 0.85, robber: 1.3, centerFielder: 1.25, enforcer: 1.2,
  smoothSwing: 0.95, hangTime: 1.12, windRead: 0.9, bigLeg: 8, weatherman: 0.5, coffin: 0.6, returnMan: true,
  home: 0.5, revenge: 0.4, prime: 0.7, rain: 0.5,   // rating steps (rz) for the any-position Abilities (home x the crowd's pulse)
};
const ABIL_GATE_WET = 0.2;   // Rain Man: weather intensity (wxP) that counts as wet
const ABIL_ST = { drive: 0 };   // per-game ability state that isn't on a player: drive = possession count (wearRest)
// Ability situations (gate): p = the live player
const abLead = p => (p && p.team === 'def' ? -1 : 1) * ((game.blue || 0) - (game.red || 0));   // (the offense on the field is BLUE)
const ABIL_GATE = {
  late2: () => (game.quarter === 2 || game.quarter >= 4) && game.secs <= lateS(120),
  fourth: () => down === 4, third: () => down === 3,
  rz20: () => FIELD - los <= 20 * YL, in3: () => FIELD - los <= 3 * YL, in5: () => FIELD - los <= 5 * YL, in10: () => FIELD - los <= 10 * YL,
  q4lead: p => game.quarter >= 4 && abLead(p) > 0,
  finish: () => (down === 3 && lineToGain - los >= 7 * YL) || ABIL_GATE.late2(),
  home: p => !!MATCH.home && (p.team === 'off') === (homeOff()),
  road: p => !!MATCH.home && (p.team === 'off') !== (homeOff()),   // (Road Trip)
  week1: () => typeof season !== 'undefined' && !!season && !GAMEMODE.side && (season.week | 0) <= 1,   // (First Day of School)
  senior: p => !!(p.src && (p.src.years ?? p.src.yrs ?? p.src.contract) === 1),   // (Senior Year: his deal's last year)
  group: p => { let n = 0; const L = allPlayers(), id = p.src && p.src.ability; for (let i = 0; i < L.length; i++) if (L[i] !== p && L[i].team === p.team && L[i].src && L[i].src.ability === id) n++; return n >= 3; },   // (Group Project)
  revenge: p => { const s = p.src, opp = p.team === 'off' ? defTeam() : offTeam(); return !!(s && s.exTeams && s.exTeams.includes(opp)); },
  playoff: () => !!MATCH.playoff, wet: () => wxP() > ABIL_GATE_WET,
};
// does live player p have ability `id` working right now? (Fit / Ability: always, inside its gate; Star Factor: only while lit)
function abilOn(p, id) {
  const s = p && p.src;
  if (!s || s.ability !== id || tut || xf1v1()) return false;
  const d = ABIL_DEFS[id];
  if (!d) return false;
  if (d.tier === 'X') return !!(s.xf && s.xf.on && !s.xf.hidden);
  return !d.gate || ABIL_GATE[d.gate](p);
}
const ABIL_EX_MAX = 6;   // teams a player remembers having left (Revenge Game)
function abilMoved(p, team) { if (!p || !team) return; const e = p.exTeams || (p.exTeams = []); if (!e.includes(team)) e.push(team); if (e.length > ABIL_EX_MAX) e.shift(); }   // (saved on the roster entry: on)
const abHt = p => (p && (p.ht || (p.src && p.src.ht))) || 0;
// the any-position Abilities: rating steps added to everything (inside rz)
function abilRz(p) {
  const s = p && p.src, d = s && ABIL_DEFS[s.ability];
  if (!d || !d.any || tut) return 0;
  const id = s.ability, F = ABIL_FX;
  if (id === 'homeCooking') return abilOn(p, id) ? F.home * pulseLvl() : 0;
  if (id === 'roadTrip') return abilOn(p, id) ? F.roadTrip * pulseLvl() : 0;
  return abilOn(p, id) ? (id === 'revengeGame' ? F.revenge : id === 'primeTime' ? F.prime : id === 'rainMan' ? F.rain : id === 'firstDay' ? F.firstDay : id === 'seniorYear' ? F.seniorYear : id === 'groupProject' ? F.groupProject : 0) : 0;
}
// catch modifiers for receiver r with defender `cover` (null = open) at the catch: pbu = x breakup odds, cont = x contested catch odds,
// add = + catch odds, sure = catch floor, noPbu = no breakup roll, lock = the cover man's Lockdown (breakup / pick roll instead)
function abilCatchFx(r, cover, onHim, kind) {
  const F = ABIL_FX, o = { pbu: 1, cont: 1, add: 0, sure: 0, noPbu: false, lock: false }, q = thrower();
  const jump = kind === 'jump' || kind === 'jumpOne';
  if (abilOn(r, 'softHands')) o.add += F.softHands;
  if (abilOn(q, 'clutchGene')) { o.add += F.clutchGene.add; o.pbu *= F.clutchGene.pbu; }
  if (abilOn(q, 'chemistry') && abilOn(r, 'chemistry')) o.add += F.chemistry;
  if (abilOn(r, 'securityBlanket') && cover && !cover.man && (r.x - los) / YL < F.blanket.yd) o.noPbu = true;
  if (abilOn(r, 'viseGrip')) o.sure = 0.995;
  if (abilOn(r, 'goalLineMagnet') && ABIL_GATE.in10()) o.noPbu = true;   // (Goal Line Magnet: open every play inside the 10)
  // (Soft Mitts, Extra Credit, Show and Tell, Third and Class)
  if (abilOn(r, 'softMitts') && r === rb && r.route && (r.route.screen || r.route.name === 'Swing')) o.sure = Math.max(o.sure, 0.995);
  if (down === 3 && xfOn(q, 'extraCredit')) o.add += F.extraCredit.add;
  if (xfOn(r, 'showAndTell')) o.add += F.showAndTell.add;
  if (down === 3 && xfOn(r, 'thirdAndClass') && Math.abs(r.x - lineToGain) < F.thirdAndClass.yd * YL) { o.add += F.thirdAndClass.add; o.pbu *= F.thirdAndClass.pbu; }
  const rk = r.route && typeof routeKind === 'function' ? (r.num | 0) + ':' + routeKind(r.route) : null, seen = !!(rk && game.prSeen && game.prSeen[rk]);   // (Permanent Record: routes each man has run at a defender this game)
  if (rk) (game.prSeen || (game.prSeen = {}))[rk] = 1;
  if (!cover) return o;
  if (onHim && xfOn(r, 'fieldDay') && FIELD - los < 20 * YL) o.cont *= 1 + F.fieldDay;
  if (xfOn(cover, 'substituteTeacher') && (r === rb || r.isTE)) o.add -= F.substituteTeacher;
  if (xfOn(cover, 'pickPocket') && cover.x < r.x) o.pbu *= F.pickPocket;   // (from behind)
  if (xfOn(cover, 'island') && cover.man === r) o.add -= F.island;
  if (xfOn(cover, 'crossingGuard') && abCrosser(r)) o.pbu *= F.crossingGuard;
  if (abilOn(cover, 'hallMonitor') && !cover.man && abCrosser(r)) o.pbu *= F.hallMonitor;
  if (seen && xfOn(cover, 'permanentRecord')) { o.pbu *= F.permanentRecord.pbu; o.add -= F.permanentRecord.add; }
  const taller = abHt(r) > abHt(cover), anti = abilOn(cover, 'antiMoss');
  if (onHim) {
    if (abilOn(r, 'mosser') && (taller || jump) && !anti) o.cont *= 1 + F.mosser;
    if (abilOn(r, 'redZoneThreat')) o.cont *= 1 + F.redZone;
    if (abilOn(r, 'seamBuster') && Math.abs(r.y - MID) < F.seamBuster.w * YD) o.cont *= 1 + F.seamBuster.k;
  }
  if (abilOn(cover, 'shutdown') && cover.man === r) o.add -= F.shutdown;
  if (abilOn(r, 'mossMode') && jump && taller && !anti) { o.noPbu = true; o.sure = Math.max(o.sure, 0.99); }
  if (abilOn(r, 'matchupNightmare') && (cover.role === 'LB' || cover.role === 'S')) { o.noPbu = true; o.sure = Math.max(o.sure, 0.97); }
  if (abilOn(cover, 'lockdown') && (cover.man === r || onHim) && !o.noPbu) o.lock = true;
  return o;
}
const moveCoolK = p => xfOn(p, 'jukeMachine') ? 0 : abilOn(p, 'jukeBox') ? ABIL_FX.jukeBox : 1;   // juke / spin cooldowns
const abReturning = c => !!(kickoffPlay || (typeof puntRet !== 'undefined' && puntRet) || state === 'picked');
// a tackle attempt's break odds after abilities (c = carrier, d = tackler, o = { juked, spun, hit, first }); 1 = sure miss, 0 = sure tackle
function abilMiss(c, d, miss, o) {
  const F = ABIL_FX, move = o.juked || o.spun, s = c.src;
  if (abilOn(d, 'sureTackler') && !o.hit) miss *= F.sureTackler;
  if (move && xfOn(c, 'jukeMachine')) miss = Math.min(0.95, miss * XFX.jukeMachine);
  if (o.first && c === playCatcher && abilOn(c, 'yacMonster')) miss += F.yacMonster;
  if (abilOn(c, 'bellCow') && s && s.bcD === ABIL_ST.drive) miss += Math.min(F.bellCow.max, F.bellCow.per * Math.max(0, (s.bcN || 0) - 1));
  if (xfOn(c, 'lateBell') && game.quarter >= 4) miss += F.lateBell;   // (Late Bell = fourth quarter / OT only)
  if (xfOn(c, 'lunchMoney') && (d.role === 'CB' || d.role === 'S')) miss += F.lunchMoney;
  if (o.first && xfOn(c, 'bigKid') && (d.role === 'CB' || d.role === 'S')) miss += F.bigKid;
  if (o.first && c === playCatcher && xfOn(c, 'paperCut') && c.route && /slant|drag|shallow/i.test(c.route.name || '')) miss += F.paperCut;
  miss = Math.min(0.95, miss);
  if (xfOn(d, 'dodgeball')) miss *= F.dodgeball;
  if (abilOn(d, 'goalLineStand') && isRunPlay && !abReturning(c)) miss = Math.min(miss, 1 - F.glStand);
  if (o.first && abReturning(c) && (abilOn(c, 'returnMan') || xfOn(c, 'houseCall'))) miss = 1;
  if (o.first && c.truck && abilOn(c, 'goalLineBack')) miss = 1;
  if (c.truck && xfOn(c, 'freightTrain') && (d.role === 'CB' || d.role === 'S')) miss = 1;
  if (o.first && xfOn(c, 'unstoppable') && !abReturning(c)) miss = 1;
  return miss;
}
// top speed x from abilities (inside effTop)
function abilSpdK(p) {
  if (!p || !p.src || tut) return 1;
  const F = ABIL_FX; let k = 1;
  if (p.team === 'off' && !p.hasBall && abilOn(p, 'deepThreat') && p.x - los >= F.deepThreat.yd * YL) k *= F.deepThreat.spd;
  if (p.hasBall && xfOn(p, 'afterburner') && clock - (p.catchAt ?? -9) < XFX.afterburner.t) k *= XFX.afterburner.spd;
  if (p.hasBall && abReturning(p)) { if (xfOn(p, 'houseCall')) k *= XFX.houseCall.spd; if (state === 'picked' && abilOn(p, 'pickSix')) k *= F.pickSix; }
  if (p.team === 'def' && state === 'run' && isRunPlay) { if (abilOn(p, 'alleyFill')) k *= F.alleyFill; if (abilOn(p, 'downhill')) k *= F.downhill; }
  if (p.pulling && abilOn(p, 'puller')) k *= F.puller;
  if (p.team === 'def' && clock < F.getOff.t && abilOn(p, 'getOff')) k *= F.getOff.spd;
  if (p.team === 'def' && state === 'flight' && abilOn(p, 'range') && (ball.tx || 0) - los >= F.deepThreat.yd * YL) k *= F.range;
  // Recess, Line Leader, Final Exam, Fire Drill, Second Level, Spy Glass (on the QB he spies)
  if (p.hasBall && abilOn(p, 'recess') && abAlone(p, F.recess.yd)) k *= F.recess.spd;
  if (p.team === 'off' && !p.hasBall && clock < F.lineLeader.t && abilOn(p, 'lineLeader') && p.route && abOffCov(p)) k *= F.lineLeader.spd;
  if (p.team === 'def' && xfOn(p, 'finalExam') && game.quarter >= 4) k *= F.finalExam.spd;
  if (p.team === 'def' && clock < F.getOff.t && xfOn(p, 'fireDrill') && down === 3 && lineToGain - los >= F.fireDrill.ltg * YL) k *= F.fireDrill.spd;
  if (p.team === 'off' && abilOn(p, 'secondLevel') && isRunPlay && state === 'run' && p.assign && !dl.includes(p.assign)) k *= F.secondLevel;
  if (p === qb && p.hasBall && state !== 'pre') for (const d of back7) if (d.spy && abilOn(d, 'spyGlass') && dist(d, p) < F.spyGlass.yd * YD) { k *= F.spyGlass.spd; break; }
  return k;
}
const abAlone = (p, yd) => { for (const d of dl) if (dist(d, p) < yd * YD) return false; for (const d of back7) if (dist(d, p) < yd * YD) return false; return true; };
const abOffCov = p => { for (const d of back7) if (d.man === p) return d.x - p.x > ABIL_FX.lineLeader.yd * YL; return true; };   // (off coverage: his man gives him a cushion, or zone)
const abCrosser = r => !!r.route && /drag|shallow|cross|mesh|dig|over/i.test(r.route.name || '');
// x throw error (throwBall): Sharpened Pencil = the first throw of each drive, Extra Credit = third down, Bell Ringer = a throw under his pressure sprays
function abilThrowK(P) {
  const F = ABIL_FX, s = P && P.src; let k = 1;
  if (!s || tut) return 1;
  if (s.ability === 'sharpPencil' && s.spD !== ABIL_ST.drive) { s.spD = ABIL_ST.drive; if (abilOn(P, 'sharpPencil')) k *= F.sharpPencil; }
  if (down === 3 && xfOn(P, 'extraCredit')) k *= F.extraCredit.acc;
  for (const r of dl) if (xfOn(r, 'bellRinger') && dist(r, P) < F.bellRinger.yd * YD) { k *= F.bellRinger.err; break; }
  return k;
}
// carrier change of direction x (steer's accel): Cutback Kid = cutting back against the flow, Field Trip = his first cut of a run
function abilCutK(p) {
  const s = p.src; if (!s || (s.ability !== 'cutbackKid' && s.ability !== 'fieldTrip') || tut) return 1;
  if (s.ability === 'fieldTrip') return xfOn(p, 'fieldTrip') && clock - runStart < ABIL_FX.fieldTrip.t ? ABIL_FX.fieldTrip.k : 1;
  return isRunPlay && rb.runSide && (p.vy || 0) * rb.runSide < 0 && abilOn(p, 'cutbackKid') ? ABIL_FX.cutbackKid : 1;
}
// x a defender's reaction time to a throw (defendBall)
function abilReactK(d) {
  const F = ABIL_FX, air = ((ball.tx || 0) - los) / YL; let k = 1;
  if (abilOn(d, 'clickAndClose')) k *= F.clickClose;
  if (abilOn(d, 'zoneEyes') && !d.man) k *= F.zoneEyes;
  if (abilOn(d, 'ballEyes')) k *= F.ballEyes;
  if (abilOn(d, 'robber') && !d.man && air < XFX.jumpRoute.yd && Math.abs((ball.ty || MID) - MID) < F.seamBuster.w * YD) k /= F.robber;
  if (xfOn(d, 'jumpTheRoute') && air < XFX.jumpRoute.yd) k *= XFX.jumpRoute.react;
  if (xfOn(thrower(), 'tunnelVision')) k *= XFX.tunnel.react;
  const t = tgt;
  if (t && d.role === 'LB' && !d.man && xfOn(t, 'studyHall')) k *= F.studyHall;
  if (t && d.role === 'LB' && t.isTE && abilOn(t, 'lateSlip')) k *= F.lateSlip;
  if (t && d.role === 'S' && xfOn(t, 'seamRipper') && Math.abs(t.y - MID) < F.seamBuster.w * YD) k *= F.seamRipper;
  if (abilOn(d, 'trapDoor') && air < F.trapDoor.yd) k /= F.trapDoor.k;
  if (abilOn(d, 'stickyNote') && d.man) k *= F.stickyNote;
  if (xfOn(d, 'finalExam') && game.quarter >= 4) k *= F.finalExam.react;
  if (xfOn(d, 'splitDifference') && air >= F.splitDifference.yd) k *= F.splitDifference.react;
  if (abilOn(d, 'noFreeLunch') && typeof SC2 !== 'undefined' && SC2 && SC2.go) k *= F.noFreeLunch;   // (No Free Lunch: let go easily = he smells the screen; reads SCREEN2's release)
  return k;
}
const abilPanK = b => (abilOn(b, 'roadGrader') ? ABIL_FX.roadGrader : 1) * (isRunPlay && abilOn(b, 'pancakeMachine') ? ABIL_FX.pancakeMachine : 1);   // pancake odds x
const abilBatK = d => ball.bullet && xfOn(thrower(), 'armCannon') ? 0 : xfOn(d, 'wallSwatter') ? 99 : abilOn(d, 'battedBall') ? ABIL_FX.battedBall.k * (abHt(qb) < abHt(d) ? ABIL_FX.battedBall.short : 1) : 1;   // tip odds x
// pass pro extras, once the line knows its men (end of rateTrenches)
function abilProt() {
  const F = ABIL_FX, tes = recs.filter(r => r.teBlock || r.pos === 'TE');
  for (const o of ols) { const d = o.assign; if (d && dl.includes(d) && abilOn(o, 'anchor')) d.push = 0; }
  for (const t of tes) { const d = t.assign; if (!d || d.shedAt >= 50) continue; if (xfOn(t, 'humanWall')) d.shedAt = 99; else if (abilOn(t, 'kickWall')) d.shedAt *= F.kickWall.pro; }
  const dtm = dl.find(d => xfOn(d, 'doubleTeamMagnet'));
  if (dtm) { if (dtm.shedAt < 50) dtm.shedAt *= F.dtm.self; const o = dl.filter(d => d !== dtm && d.shedAt < 50).sort((a, b) => a.shedAt - b.shedAt)[0]; if (o) o.shedAt *= F.dtm.free; }
  if (rb && rb.route && abilOn(rb, 'screenSpecialist')) for (const d of dl) if (d.shedAt < 50) d.shedAt *= F.screen;
  // Stapler, Three-Ring Binder (the men beside him), Desk Mate (the tackle beside him), Heavy Hands, Stunt Double, Fire Drill, Paper Shredder
  for (let i = 0; i < ols.length; i++) {
    const o = ols[i], d = o.assign; if (!d || d.shedAt == null || d.shedAt >= 50) continue;
    if (abilOn(o, 'stapler')) d.shedAt *= F.stapler;
    if ((i > 0 && xfOn(ols[i - 1], 'threeRingBinder')) || (i < ols.length - 1 && xfOn(ols[i + 1], 'threeRingBinder'))) d.shedAt *= F.threeRingBinder;
  }
  for (const t of tes) if (abilOn(t, 'deskMate')) { const tk = Math.abs(ols[0].y - t.y) < Math.abs(ols[ols.length - 1].y - t.y) ? ols[0] : ols[ols.length - 1], d = tk.assign; if (d && d.shedAt != null && d.shedAt < 50) d.shedAt *= F.deskMate; }
  for (const d of dl) {
    if (d.shedAt == null || d.shedAt >= 50) continue;
    if (abilOn(d, 'heavyHands')) d.shedAt = Math.max(0.2, d.shedAt - F.heavyHands);
    if (abilOn(d, 'stuntDouble') && (d.stLoop || d.stCrash)) d.shedAt *= F.stuntDouble;
    if (xfOn(d, 'fireDrill') && down === 3 && lineToGain - los >= F.fireDrill.ltg * YL) d.shedAt *= F.fireDrill.shed;
    if (xfOn(d, 'paperShredder')) { let n = 0; for (const o of ols) if (o.assign === d) n++; if (n >= 2) d.shedAt = Math.min(d.shedAt, clock + F.paperShredder.pro); }
  }
}
// run blocks: one pass at the handoff (shed times are absolute play-clock seconds)
function abilRunBlocks() {
  const F = ABIL_FX, blk = [...ols, ...recs];
  const held = (d, k) => { if (d.shedAt != null && d.shedAt < 50) d.shedAt = clock + Math.max(0, d.shedAt - clock) * k; };
  for (const d of dl) {
    const on = blk.filter(b => b.assign === d);
    let k = abilOn(d, 'runStuffer') ? F.runStuffer : 1;
    if (on.some(b => abilOn(b, 'sealBlock'))) k *= F.sealBlock;
    if (on.some(b => xfOn(b, 'threeHolePunch'))) k *= F.threeHolePunch;   // (Three-Hole Punch, Stapler, Desk Mate doubles, Recess Bully, Paper Shredder)
    if (on.some(b => abilOn(b, 'stapler'))) k *= F.stapler;
    if (on.length >= 2 && on.some(b => abilOn(b, 'deskMate'))) k *= F.deskMate;
    if (xfOn(d, 'recessBully')) k *= F.recessBully;
    if (on.length >= 2 && xfOn(d, 'paperShredder')) k *= F.paperShredder.run;
    if (on.some(b => xfOn(b, 'humanWall'))) { d.shedAt = 99; continue; }
    held(d, k);
  }
  for (const o of ols.filter(o => xfOn(o, 'leadWall'))) [...dl, ...back7].filter(d => d.shedAt != null).sort((a, b) => dist(a, o) - dist(b, o)).slice(0, 2).forEach(d => held(d, F.leadWall));
  for (const d of back7) if (xfOn(d, 'lineCutter')) held(d, F.lineCutter);   // (Line Cutter: slips the first blocker on his fit)
}
// kicker abilities: K = a roster entry, a live player (src) or kickP's wrapper
function kAb(K, id) {
  const s = K && (K.src || K);
  if (!s || s.ability !== id || tut || xf1v1()) return false;
  const d = ABIL_DEFS[id];
  return !!d && (d.tier !== 'X' || !!(s.xf && s.xf.on && !s.xf.hidden));
}
const kRangeYd = K => (kAb(K, 'bigLeg') ? ABIL_FX.bigLeg : 0) + (kAb(K, 'moonShot') ? XFX.moonShot : 0) + (kAb(K, 'longDivision') ? ABIL_FX.longDivision : 0);
function kickWxLoss(K) {   // odds lost to the weather on a kick
  if (typeof wxLive !== 'function' || !wxLive() || kAb(K, 'automatic')) return 0;
  const wk = kAb(K, 'weatherman') ? ABIL_FX.weatherman : kAb(K, 'windRead') ? ABIL_FX.windRead : 1, rk = kAb(K, 'cleanPlant') ? ABIL_FX.cleanPlant : kAb(K, 'weatherman') ? ABIL_FX.weatherman : 1;   // (Clean Plant: mud and puddles cost him nothing)
  return KICK_WX.wind * Math.min(1, (WXI.mph || 0) / 30) * wk + (KICK_WX.wet * wxP() + (wxExt() === 'storm' ? WX_X.storm.kickLoss : 0)) * rk;   // (thunderstorm: more lost)
}
function kPuntSpot(k, lx) {   // the punt's landing spot (world x; the ball goes toward 0): Pin Point = right on his aim, Coffin Corner = pulled toward the goal line
  if (xfOn(k.kicker, 'pinPoint') && k.aimX != null) return k.aimX;
  if (abilOn(k.kicker, 'coffinCorner') && lx > 0 && lx < 20 * YL) return Math.max(2 * YL, lx * ABIL_FX.coffin);
  return lx;
}
// fumbles: carrier abilities x tackler abilities (abilFumBase: Ball Punch / Bone Crusher make every tackle a fumble chance)
const abilFumBase = (d, base) => d && (xfOn(d, 'ballPunch') || xfOn(d, 'boneCrusher')) ? Math.max(base, FUMBLE_HIT) : base;
function abilFumK(c, d, big) {
  if (xfOn(c, 'secondWind')) return 0;
  let k = (abilOn(c, 'ballSecurity') ? ABIL_FX.ballSecurity : 1) * (abilOn(c, 'closer') ? ABIL_FX.closer : 1);
  if (d) k *= (big && abilOn(d, 'thumper') ? ABIL_FX.thumper.fum : 1) * (xfOn(d, 'ballPunch') ? XFX.ballPunch : 1) * (xfOn(d, 'boneCrusher') ? XFX.boneCrusher : 1);
  return k;
}
// a tackle was just broken (star factor counts)
function abilBroke(c, d, move) {
  if (c.team === 'off' || abReturning(c)) { xfEvent(c.src, 'brk'); if (move) xfEvent(c.src, 'moveMiss'); }
  xfEvent(d.src, 'missTk');
}
// --- stamina (hidden) and X-Factors -------------------------------------------
// Wear lives per player for the whole game: on the star's ROSTER entry, or per slot for a bench player.
const WEAR_MAP = new Map();
const bodyWear = p => ((p.wt || WEAR.grpWt[p.grp] || WEAR.refWt) / WEAR.refWt) ** WEAR.wtPow;   // heavier = tires faster
// BLOWOUT: in the q-th quarter the team up by lead+ (leadLate+ inside the last lateSecs NFL seconds, scaled by lateS; playoffLead in the playoffs) rests
// its starters in `groups` who have a healthy named backup (s.restGame, checked between plays / sim drives); back in when the lead is back or less.
// simShare = share of a league blowout winner's stat volume that goes to its named backups; simInj = x that team's weekly injury roll (leagueInjuries)
const BLOWOUT = { q: 4, lead: 21, leadLate: 17, lateSecs: 300, back: 14, playoffLead: 28, groups: ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'], simShare: 0.12, simInj: 0.75 };
const LEGS_PIP = { r: 8.5, dx: 0.8, dy: 2, grow: 0.55, flash: 1.6, col: ['#3fbf4f', '#f2c230', '#e5392c'], ink: '#1d1d1d' };   // pre-snap legs dot beside your skill players' feet: radius / yd to his screen right (clear of the name tag) / px below the feet / pulse size and s after a timeout / zone colours
const SMART = { awayHeat: 0.5, awayClear: 5 };   // smart-play callouts: a throwaway = your pass out of bounds thrown under pressure() >= awayHeat with no receiver within awayClear yd of where it lands
const WEAR_PEAK = new Map(), WEAR_FRESH = new Map();   // per WEAR_MAP key: highest legs zone since he last came back to green / fresh-legs snaps left
let wearFreshArm = false, pipFlash = 0, throwHeat = 0;   // (the next snap may hand out fresh legs / when a timeout flashed the pips / pressure when the last pass left)
const wearZone = p => { const w = (p && p.wear) || 0; return w >= WEAR.zone.red ? 2 : w >= WEAR.zone.yellow ? 1 : 0; };   // legs zone: 0 green / 1 yellow / 2 red
function loadWear() {   // each snap: read everyone's wear onto the player (p.wear 0..1)
  const slots = [[qb, 'qb'], [rb, 'rb'], ...ols.map((o, i) => [o, 'ol' + i]), ...recs.map((r, i) => [r, 'wr' + i]),
                 ...dl.map((d, i) => [d, 'dl' + i]), ...back7.map((d, i) => [d, 'db' + i])];
  for (const [p, n] of slots) {
    p.wk = p.src || `${p.team}:${n}`; p.wear = WEAR_MAP.get(p.wk) || 0;
    if (wearFreshArm && (WEAR_PEAK.get(p.wk) || 0) >= 1 && wearZone(p) === 0) { WEAR_FRESH.set(p.wk, WEAR.fresh.touches); WEAR_PEAK.set(p.wk, 0); freshNote(p); }   // (rested back to green: fresh legs)
    p.fresh = WEAR_FRESH.get(p.wk) || 0;
  }
  wearFreshArm = false;
  // (no red-legs callout: stamina is never announced; game.redSeen still feeds the iron man goal)
}
function freshNote(p) {   // the first time fresh legs fire for a man this game: one green doodle
  const g = game.freshSeen || (game.freshSeen = {}), k = p.src ? p.src.name : p.wk;
  if (g[k] || tut || coldHud()) return;
  g[k] = 1;   // (no FRESH LEGS popup: the boost stays, the announcement is gone)
}
function wearAfter(p, w) {   // after a play's wear: highest zone, fresh legs used up, your men going red (warning + iron man)
  const z = wearZone({ wear: w });
  if (z > (WEAR_PEAK.get(p.wk) || 0)) WEAR_PEAK.set(p.wk, z);
  if (WEAR_FRESH.get(p.wk) > 0) WEAR_FRESH.set(p.wk, WEAR_FRESH.get(p.wk) - 1);
  if (z < 2 || !p.src || !(ROSTER[MATCH.you] || []).includes(p.src)) return;
  (game.redSeen || (game.redSeen = {}))[p.src.name] = 1;
}
function wearPlay() {   // a scrimmage play just ended: everyone on the field tires (the defense too)
  if (tut) return;   // (the tutorial never wears anyone down)
  const run = isRunPlay;
  for (const p of allPlayers()) {
    if (p.wk == null) continue;
    let k = WEAR.play * bodyWear(p) * limitedWearP(p) * styleX('wear');   // (a LIMITED player tires faster)
    if (run && p === rb) k *= WEAR.run.rb * (1 + runHeat() * RUN_STREAK.wear);   // (run after run wears the back and the line down faster)
    else if (run && ols.includes(p)) k *= WEAR.run.ol * (1 + runHeat() * RUN_STREAK.wear);
    else if (!run && dl.includes(p)) k *= WEAR.rush;
    if (p === qb) k *= Math.max(WEAR.qbMin, WEAR.qb - WEAR.qbSpd * rz(p, 'spd'));
    if (diffMineP(p)) k *= diffX('stam');   // (STAMINA DRAIN: the PLAYER's men)
    if ((!run && abilOn(p, 'motor')) || xfOn(p, 'secondWind')) k = 0;   // (Motor: rushing never wears him down; Second Wind: no stamina drain)
    const nw = Math.min(1, (WEAR_MAP.get(p.wk) || 0) + k); WEAR_MAP.set(p.wk, nw); wearAfter(p, nw);
  }
  // a player who sat this play (subbed out) catches his breath
  const on = new Set(allPlayers().map(p => p.wk));
  for (const team of [offTeam(), defTeam()]) for (const s of ROSTER[team] || []) if (!on.has(s) && WEAR_MAP.has(s)) WEAR_MAP.set(s, Math.max(0, WEAR_MAP.get(s) - WEAR.sub));
  // snap counts for the week's condition (injuriesAfterGame): each of your men on the field, and how many plays each of your units was out there
  const mine = new Set(ROSTER[MATCH.you] || []), sn = game.snaps || (game.snaps = { off: 0, def: 0, by: {} });
  const here = allPlayers().map(p => p.src).filter(s => s && mine.has(s));
  for (const side of ['off', 'def']) if (here.some(s => OFF_GROUPS.includes(s.group) === (side === 'off'))) sn[side]++;
  for (const s of here) sn.by[s.name] = (sn.by[s.name] || 0) + 1;
}
function wearRest() { ABIL_ST.drive++; wearFreshArm = true; for (const [k, v] of WEAR_MAP) WEAR_MAP.set(k, v * (1 - Math.min(RECOVERY.restMax, WEAR.rest * recoveryK(k)))); }   // possession changes: a breather (the trainer and morale speed it up)

// Star Factors (code name X-Factors; tier 'X'): off at the start of a game; TURN ON when any `on` condition of the player's
// ABIL_DEFS entry is met, TURN OFF (knockout) when any `off` condition is. Fits / Abilities are always on (abilOn).
// State on the star's roster entry: star.xf = { on, c (on counters), o (off counters), ko (knockouts this game), dr (drive), cl (clutch used) }.
// effect sizes of rows (fits ~5-10%, abilities ~10-20% or a rule in their situation, star factors big)
Object.assign(ABIL_FX, { sharpPencil: 0.85, cheatSheet: 1, lookOff: 0.3, twoMinute: 1, softMitts: 1, blitzPupil: 1.1, recess: { yd: 5, spd: 1.04 }, cutbackKid: 1.3,
  sharpCorners: 0.8, teachersPet: { cone: 1.3, look: 0.5 }, sitDownArtist: 1, backShoulder: 1.5, lineLeader: { spd: 1.08, t: 1, yd: 5 }, deskMate: 1.1, lateSlip: 1.1, hotRead: 1,
  stapler: 1.1, slipOut: 1.25, secondLevel: 1.15, lateHands: 0.85, heavyHands: 0.3, noFreeLunch: 0.6, containRules: 1, stuntDouble: 0.85, screenEyes: 0.8,
  hallMonitor: 1.25, mugShot: 1, spyGlass: { yd: 8, spd: 0.9 }, stickyNote: 0.92, filmStudy: 0.85, copycat: 0.5, trapDoor: { yd: 6, k: 1.15 }, pokerFace: 1.5, eyesOwnPaper: 1, lostAndFound: { yd: 3 },
  lateRotation: 1, cleanPlant: 0, doinkLuck: 0.65, onsideArtist: 1.15, firstDay: 0.5, seniorYear: 0.5, groupProject: 0.5, roadTrip: 0.5, summerSchool: 1.2,
  texasTwoStep: 0.25, tattletale: 1, screenLead: 1, xfScreenDoor: 1.35, xfOrigami: 0, xfHonorRoll: 0,
  // (the star factors' sizes; pbu > 1 = more breakups, react < 1 = quicker, miss = + tackle miss odds)
  paperAirplane: 1.3, extraCredit: { acc: 0.75, add: 0.05 }, fieldTrip: { t: 1.2, k: 1.6 }, pencilPusher: 2, lateBell: 0.1, lunchMoney: 0.15, doubleDutch: 1.6, showAndTell: { add: 0.05, crowd: 0.8 },
  paperCut: 0.2, thirdAndClass: { yd: 3, add: 0.05, pbu: 0.6 }, studyHall: 1.25, bigKid: 0.3, threeHolePunch: 1.3, seamRipper: 1.25, fieldDay: 0.5, threeRingBinder: 1.12, detention: 1.6,
  pencilSharpener: 0.4, bellRinger: { yd: 3, err: 1.5 }, recessBully: 0.75, paperShredder: { pro: 1, run: 0.6 }, fireDrill: { spd: 1.12, shed: 0.8, ltg: 5 }, substituteTeacher: 0.08, dodgeball: 0.7,
  lineCutter: 0.5, permanentRecord: { pbu: 1.6, add: 0.06 }, pickPocket: 1.5, island: 0.06, finalExam: { spd: 1.04, react: 0.85 }, crossingGuard: 1.4, splitDifference: { yd: 15, react: 0.85 },
  goldStar: 1.3, longDivision: 6, skyWriter: { hang: 1.15, muff: 1.6 } });
const XF_RULES = Object.fromEntries(Object.entries(ABIL_DEFS).filter(([, d]) => d.tier === 'X').map(([k, d]) => [k, { on: d.on || [], off: d.off || [], clutch: !!d.clutch }]));
const XF_FLOW = {
  clutchS: 120, clutchPts: 8,  // clutch stars (def `clutch`) turn on by themselves in the last clutchS NFL seconds of Q4 (or OT) within clutchPts
  prime: 0.5,                  // playoffs / Paper Bowl: every star starts the game with this share of his trigger (Prime Time holders get their Ability)
  simCont: 0.3, simBrk: 0.5, simPress: 0.2, simPbu: 0.5, simEsc: 0.05, simHit: 0.08, simBat: 0.06, simQbHit: 0.3, simTeLose: 0.12,   // simulated plays: chance a catch / incompletion was contested, a run of 8+ broke a tackle, a pass rush got pressure, an incompletion was a breakup, a dropback had an escaped sack, a catch took a big hit, a passed ball was batted, a pressure hit the QB, a tight end lost his block
};
const XF_TEAM = new Map();
for (const [t, ps] of Object.entries(ROSTER)) for (const s of ps) XF_TEAM.set(s, t);
// (whose star this is now: the live rosters first, since players move by trade, free agency and the draft after the map was built)
const xfTeam = s => [offTeam(), defTeam()].find(t => (ROSTER[t] || []).includes(s)) || XF_TEAM.get(s);
let XF_NOTES = [];
const xfFresh = () => ({ on: false, c: [], o: [], ko: 0, dr: -1, cl: false });
const xfs = s => { if (!s.xf || !Array.isArray(s.xf.o)) s.xf = xfFresh(); return s.xf; };
const xfMine = s => xfTeam(s) === MATCH.you;
const xfNeedK = s => 1 / diffX(xfMine(s) ? 'xfEaseY' : 'xfEaseC');   // (PLAYER / CPU STAR FACTOR ACTIVATION: x the feats a star needs to turn on, by his team)
const xfOffK = s => diffX(xfMine(s) ? 'xfDurY' : 'xfDurC');           // (PLAYER / CPU STAR FACTOR DURATION: x what knocks him out)
const xfNeed = (c, k) => Math.max(1, Math.round(c.n * k));
const XF_TIP_C = new Map(), xfDig = ch => ch >= '0' && ch <= '9';
function xfTipT(text, conds, k) {   // a STAR FACTOR tip with the live counts: each condition's count written in the text (in order) becomes xfNeed at this slider
  const key = text + '|' + k; let t = XF_TIP_C.get(key); if (t != null) return t;
  t = text; let at = 0;
  for (const c of conds) {
    const d = String(c.n); let m = t.indexOf(d, at);
    while (m >= 0 && (xfDig(t[m - 1]) || xfDig(t[m + d.length]) || t[m + d.length] === '+' || t.startsWith(' yd', m + d.length))) m = t.indexOf(d, m + 1);   // (a whole count, never a yardage like 15+ / 20 yd)
    if (m < 0) continue; const n = String(xfNeed(c, k)); t = t.slice(0, m) + n + t.slice(m + d.length); at = m + n.length;
  }
  XF_TIP_C.set(key, t); return t;
}
function xfCharge(s, share) {   // set a star's on counters to `share` of what each needs (halftime, playoffs)
  const R = XF_RULES[s.ability], x = xfs(s); if (!R) return;
  R.on.forEach((c, i) => { x.c[i] = c.all ? Object.fromEntries(c.e.map(e => [e, xfNeed(c, xfNeedK(s)) * share])) : xfNeed(c, xfNeedK(s)) * share; });
}
function xfNewGame() {
  for (const ps of Object.values(ROSTER)) for (const s of ps) { s.xf = xfFresh(); if (MATCH.playoff && s.tier === 'X') xfCharge(s, XF_FLOW.prime); }
  XF_NOTES = []; XF_SHOW = []; WEAR_MAP.clear(); WEAR_PEAK.clear(); WEAR_FRESH.clear(); ABIL_ST.half = false;
}
function xfOff(s, ko) { const x = xfs(s); if (!x.on) return; x.on = false; x.c = []; x.o = []; XF_NOTES.push({ s, on: false }); }
const xf1v1 = () => !!(oo && oo.cfg);   // 1v1 practice: no star factors
// count event e (value v) into conditions `conds` with counters `ctr`; true when one is met (k = x every count needed)
function xfCount(conds, ctr, e, v, k) {
  let met = false;
  conds.forEach((c, i) => {
    if (c.r && c.r.includes(e)) ctr[i] = 0;
    if (c.all) {
      if (!c.e.includes(e)) return;
      const o = ctr[i] && typeof ctr[i] === 'object' ? ctr[i] : (ctr[i] = {});
      o[e] = (o[e] || 0) + 1;
      if (c.e.every(q => (o[q] || 0) >= xfNeed(c, k))) met = true;
      return;
    }
    if (e !== c.e) return;
    if (v >= (c.v || 0)) ctr[i] = (ctr[i] || 0) + (c.sum ? v : 1); else if (c.c) ctr[i] = 0;
    if ((ctr[i] || 0) >= xfNeed(c, k)) met = true;
  });
  return met;
}
function xfTurnOn(s, x) {
  x.on = true; x.c = []; x.o = [];
  if (state !== 'sim' && ols && ols.length) { celebNote('xf', allPlayers().find(p => p.src === s)); annSay('xf', { pri: 5 }); }   // (he celebrates it at the next whistle: see celebrations)
  XF_NOTES.push({ s, on: true }); if (!xfSimming) pcrXfLit(s);
  if (xfTeam(s) === MATCH.you && !xfSimming) goalEvent('xf');   // (lit in a simulated drive: no goal credit)
}
// something happened to star `s` (see the event names in ABIL_DEFS' on / off conditions)
function xfEvent(s, e, v = 0) {
  if (!s || s.tier !== 'X' || xf1v1() || tut || LG_SAND || pracLive()) return;
  const R = XF_RULES[s.ability]; if (!R) return;
  const x = xfs(s);
  if (x.dr !== ABIL_ST.drive) { x.dr = ABIL_ST.drive; R.on.forEach((c, i) => { if (c.drive) x.c[i] = 0; }); R.off.forEach((c, i) => { if (c.drive) x.o[i] = 0; }); }
  if (!x.on) { if (xfCount(R.on, x.c, e, v, xfNeedK(s))) xfTurnOn(s, x); return; }
  if (xfCount(R.off, x.o, e, v, xfOffK(s))) xfOff(s);
}
// 0..1: how close an unlit star is to turning on (the meter); 1 = lit
function xfProg(s) {
  const R = s && s.tier === 'X' && XF_RULES[s.ability]; if (!R) return 0;
  const x = xfs(s); if (x.on) return 1;
  const k = xfNeedK(s);
  return Math.min(1, Math.max(0, ...R.on.map((c, i) => { const n = xfNeed(c, k), v = x.c[i]; return c.all ? (v ? c.e.reduce((t, e) => t + Math.min(1, (v[e] || 0) / n), 0) / c.e.length : 0) : (v || 0) / n; })));
}
// halftime: nothing happens to a star factor any more (a lit star stays on: he only goes off for his own reason, XF_RULES' off conditions)
function xfHalftime() { if (ABIL_ST.half) return; ABIL_ST.half = true; }
// before each snap: clutch stars light themselves late in a close game, only on the unit about to take the field (oKey = the team with the ball: live it is always MATCH.you, BLUE)
function xfClutch(oKey = offTeam()) {
  if (tut || xf1v1() || !game || game.over || game.quarter < 4 || game.secs > lateS(XF_FLOW.clutchS) || Math.abs((game.blue || 0) - (game.red || 0)) > XF_FLOW.clutchPts) return;
  for (const t of [offTeam(), defTeam()]) for (const s of ROSTER[t] || []) {
    const R = s.tier === 'X' && XF_RULES[s.ability], x = R && xfs(s);
    if (!R || !R.clutch || x.on || x.cl || isOut(s) || OFF_GROUPS.includes(s.group) !== (t === oKey)) continue;
    x.cl = true; xfTurnOn(s, x);
  }
}
// working right now (not the play it was earned)
const xfLit = p => { const s = p && p.src; return !tut && !xf1v1() && !!s && s.tier === 'X' && !!(s.xf && s.xf.on && !s.xf.hidden); };
const xfAttrK = (p, a) => xfLit(p) && (ABIL_DEFS[p.src.ability] || {}).attr === a ? XF_BOOST.amt / RATING.spread : 0;   // (rating steps the lit Star Factor adds to attribute a)
const xfGlowLive = p => xfLit(p);
const xfOn = (p, id) => abilOn(p, id);   // (kept name: a Star Factor earned this play only starts working next play: hidden until the snap)
const xfGlow = p => rec && rec.replaying && p && p.xfg != null ? p.xfg : xfGlowLive(p);   // (a replay shows the glow he had on that play, recorded per frame)
const xfLitCount = (key, off) => (ROSTER[key] || []).filter(s => s.tier === 'X' && s.xf && s.xf.on && OFF_GROUPS.includes(s.group) === off && !isOut(s)).length;
const xfName = s => s.short || s.name || ('#' + s.num);
// hand out the on / off notices: popups over whoever is on the field (live), or text for the sim's play-by-play
function xfFlush(text) {
  const notes = XF_NOTES; XF_NOTES = [];
  if (text) return notes.map(n => ` STAR FACTOR: ${xfName(n.s)} ${n.on ? `is in the zone (${abilName(n.s.ability)})!` : `loses the zone (${abilName(n.s.ability)}).`}`).join('');
  // live: nothing is announced (or glows) until the next snap (xfAnnounce)
  for (const n of notes) { if (n.on) xfs(n.s).hidden = true; XF_SHOW.push(n); }
  return '';
}
let XF_SHOW = [];
function xfAnnounce() {
  xfClutch(); xfFlush();
  const notes = XF_SHOW; XF_SHOW = [];
  for (const n of notes) {
    xfs(n.s).hidden = false;
    const p = allPlayers().find(q => q.src === n.s);
    if (n.on) xfShowOn(n.s, p); else if (p) popup(p, 'STAR LOST', '#ff6b6b');
  }
}
// activation feedback: a STAR FACTOR banner, a crowd pop and the star's own doodle over him (the glow is xfGlow)
const XF_ICON = { laserMode: 'lock', untouchable: 'butter', tunnelVision: 'hands', armCannon: 'impact', mossMode: 'glove', viseGrip: 'glove', stepAhead: 'ankle', firstStep: 'ankle',
  afterburner: 'steam', matchupNightmare: 'glove', goalLineMagnet: 'hands', humanWall: 'shield', unstoppable: 'bull', jukeMachine: 'tornado', freightTrain: 'bull',
  secondWind: 'wings', fortress: 'shield', bulldozer: 'pancake', leadWall: 'shield', unblockable: 'chain', ballPunch: 'punch', wallSwatter: 'finger',
  doubleTeamMagnet: 'chain', heatSeeker: 'steam', boneCrusher: 'bone', freeBlitz: 'wings', lockdown: 'lock', magnetHands: 'hands', houseCall: 'wings',
  eraser: 'finger', bigHitter: 'impact', jumpTheRoute: 'hands', automatic: 'lock', moonShot: 'impact', pinPoint: 'lock' };
const XF_SHOW_FX = { col: '#ffd23f', edge: '#8a5a00', crowd: 0.55 };   // banner colors (the gold star) and the crowd pop
function xfShowOn(s, p) {
  const mine = xfTeam(s) === MATCH.you;
  showBanner('STAR FACTOR', XF_SHOW_FX.col, XF_SHOW_FX.edge, `${xfName(s)}  -  ${abilName(s.ability)}`);
  crowdCheer(XF_SHOW_FX.crowd, mine ? 'you' : 'opp', false, true);
  try { crowdOvation(mine ? 'you' : 'opp'); } catch (e) {}   // (the long ovation, a visitor's short)
  if (p) popup(p, 'STAR FACTOR!', XF_SHOW_FX.col, mine ? 'you' : 'opp', true, true, { k: XF_ICON[s.ability] || 'wings', c: XF_SHOW_FX.col });
}
let pickThrown = false;   // this play's pass was intercepted
let xfHit = null, xfAir = 0, xfDrop = false, xfCont = 0, xfPicker = null;   // this play: the sacker / tackler, air yards of the catch, a drop, defenders on the catch, the interceptor
const xfS = p => p && p.src;
// a live scrimmage play just ended
let xfC20 = null;
function xfLive82(E, yds, next) {   // a completion: the events (blitz beaten, first down catch, double move, short / YAC, screen and space blocks, crossers)
  const c = playCatcher, rt = c && c.route, k = rt ? routeKind(rt) : '';
  if (back7.some(d => d.blitz)) E(qb, 'blitzBeat');
  if (next >= lineToGain) E(c, 'catch1st');
  if (rt && rt.double) E(c, 'dblCatch');
  if (yds < 10) E(c, 'catchShort');
  xfC20 = yds >= 20 ? c : null;   // (Show and Tell: a celebration you choose next)
  E(c, 'yac', yds - xfAir);
  if (yds >= 5) for (const b of [...ols, ...recs]) if (b !== c && b.assign && state === 'done') E(b, typeof SC2 !== 'undefined' && SC2 && SC2.jobs && SC2.men.includes(b) ? 'screenBlock' : 'spaceBlock');
  if ((k === 'drag' || k === 'shallow' || k === 'shallowhi' || k === 'deepcross' || k === 'overdeep' || k.startsWith('mesh')) && xfHit) E(xfHit, 'crosserHit');
  if (SIDE.ctl.off === 'cpu' && ai && ai.c2 && ai.c2.look) E(qb, 'lookOff');
}
const xfLate = () => !!game && game.quarter >= 4 && Math.abs((game.blue || 0) - (game.red || 0)) <= XF_FLOW.clutchPts;   // (Final Exam's stop: the fourth quarter or OT, a one score game)
function xfLive(text, next, kind) {
  const E = (p, e, v) => xfEvent(xfS(p), e, v), yds = Math.round(((kind === 'td' ? FIELD : next) - los) / YL);
  const near = p => p ? [...back7, ...dl].filter(d => dist(d, p) <= 6 * YD).sort((a, b) => dist(a, p) - dist(b, p))[0] : null;
  const sacked = /SACKED/.test(text), inc = !sacked && /incomplete/i.test(text);
  const pass = !isRunPlay && runner !== qb, rz = FIELD - los <= 20 * YL, depth = thrownPlay ? thrownPlay.depth || 0 : 0;
  const caught = pass && playCatcher && kind !== 'turnover' && !inc;
  const cov = tgt ? back7.find(d => d.man === tgt) || near(tgt) : null;
  const offKey = xfTeam(xfS(qb)) || offTeam();
  // the pass rush and protection
  if (pass || sacked) {
    const rushers = [...dl, ...back7.filter(d => d.blitz)];
    for (const r of rushers) {
      const got = r === xfHit && sacked, pr = got || (r.shed && dist(r, qb) < 4 * YD) || (playPass && playPass.hit === r);
      if (got) E(r, 'sack'); else if (pr) E(r, 'press'); else E(r, 'rushNone');
      if (got || (playPass && playPass.hit === r)) E(r, 'qbHit');
      if (pr && !got) { E(r, 'hurry'); if (down === 3) E(r, 'hurry3'); }
      if (r.blitz && playPass && playPass.hit === r) E(r, 'blitzHit');
      if (r.blitz && caught) E(r, 'blitzComp');
      for (const b of [...ols, ...recs].filter(b => b.assign === r)) { if (got) { E(b, 'sackA'); E(b, 'blockFail'); } if (pr) E(b, 'pressA'); else { E(b, 'noPress'); E(b, 'cleanBlock'); E(b, 'cleanSet'); } }
    }
  }
  if (sacked) { E(qb, 'sackT'); E(qb, 'tflT'); }
  else if (pass && tgt && (inc || pickThrown || (kind === 'turnover' && !playCatcher))) {
    E(qb, pickThrown ? 'int' : 'inc'); if (depth >= XFX.eraser.yd) E(qb, 'deepInc');
    if (down === 3) { E(qb, 'fail3'); E(tgt, 'fail3'); }
    if (pickThrown && xfPicker) E(xfPicker, 'int');
    if (xfDrop) E(tgt, 'drop'); else E(tgt, 'tgtInc');
    if (xfCont) E(tgt, 'contLoss');
    if (cov) { E(cov, 'covInc'); if (cov.role === 'LB' || cov.role === 'S') E(tgt, 'incVsLbS'); }
    if (depth >= XFX.eraser.yd) for (const s of back7.filter(d => d.role === 'S' && Math.sign(d.y - MID || 1) === Math.sign(ball.ty - MID || 1))) E(s, 'deepDef');
  } else if (caught) {
    E(qb, 'comp', xfAir);
    E(playCatcher, 'catch', yds); E(playCatcher, 'recYds', yds);
    if (yds - xfAir <= 0) E(playCatcher, 'catchStuff');
    if (xfCont) E(playCatcher, 'contWin');
    if (rz) { E(playCatcher, 'rzCatch'); if (kind === 'td') E(playCatcher, 'rzTd'); }
    if (cov) {
      E(cov, 'covCatch', yds); E(cov, 'allowed', Math.max(0, yds)); if (kind === 'td') E(cov, 'tdA');
      if (cov.role === 'LB' || cov.role === 'S') E(playCatcher, 'catchVsLbS');
      if (cov.role === 'S' && yds >= 20 && /and|stutter|sluggo|double|-up/i.test(String(playCatcher.routeName || playCatcher.route || ''))) E(cov, 'dblMove');
    }
    if (down === 3 && next >= lineToGain) { E(qb, 'conv3'); E(playCatcher, 'conv3c'); if ((lineToGain - los) / YL >= 5) for (const d of dl) E(d, 'conv3A'); }
    for (const d of dl) E(d, 'compOver');
    xfLive82(E, yds, next);   // (events)
  } else if (runner && kind !== 'turnover') {
    if (runner === qb && !isRunPlay) E(qb, 'scramble', yds);
    else {
      E(runner, 'run', yds); E(runner, 'rushYds', Math.max(0, yds)); E(runner, yds <= 2 ? 'runShort' : 'runOk');
      for (const o of ols) E(o, 'teamRush', Math.max(0, yds));
      for (const d of dl) E(d, 'rushAllowed', Math.max(0, yds));
      if (yds >= 10) for (const d of [xfHit, ...[...dl, ...back7].filter(d => d !== xfHit && dist(d, runner) <= 8 * YD).slice(0, 2)]) E(d, 'runAt10');
    }
    if (yds < 0) { E(runner, 'tflT'); E(xfHit, 'tfl'); }
    if (xfHit && xfHit.team === 'def') {
      if (yds <= 2) { E(xfHit, 'stop2'); E(xfHit, 'runStuff'); if (xfLate()) E(xfHit, 'stopLate'); }
      for (const b of [...ols, ...recs].filter(b => b.assign === xfHit)) { if (yds <= 2) E(b, 'manStop'); if (yds < 0) { E(b, 'tflA'); E(b, 'blockFail'); } else E(b, 'cleanBlock'); }
    }
  }
  if (xfHit && xfHit.team === 'def' && !sacked) { E(xfHit, 'tkl'); if (yds >= 10 && kind !== 'td' && !back7.some(d => d !== xfHit && d.x > xfHit.x)) E(xfHit, 'tklLast'); }   // (Last Line: the deepest man made it)
  if (pass || sacked) for (const r of recs) if (r.bpI >= 0) E(r, r.bpOk ? 'pointRight' : 'pointWrong');
  if (kind === 'turnover') { if (rz) for (const r of recs) E(r, 'rzFail'); }
  if (pass) for (const r of [...recs, ...(rb.route ? [rb] : [])]) if (r !== tgt && r !== playCatcher) E(r, 'idle');
  // Bell Cow: carries this drive
  if (runner === rb && isRunPlay && rb.src && !noCount()) { const s = rb.src; if (s.bcD !== ABIL_ST.drive) { s.bcD = ABIL_ST.drive; s.bcN = 0; } s.bcN++; }
  if (SIDE.ctl.off !== 'cpu' && !sacked) {   // weekly goals (coaching goals block)
    // (a Career counts only his own stat line: his completions as the QB, his catches, his carries; never the team's or another player's)
    const own = p => !pcrOn() || pcrMineP(p), thrower = pcrOn() && pcr.pos === 'QB', who = caught ? (thrower ? qb : playCatcher) : runner;
    if (kind === 'td' && own(who)) goalEvent('td');
    if (caught) { if (own(who)) { goalEvent('catch', yds); goalEvent('air', xfAir); } }
    else if (!pass && runner && kind !== 'turnover' && own(runner)) goalEvent('rush', yds);
  }
  xfFlush();
}
// kicks and punts (endPlay): kicker / punter / returner counts
function xfKickEnd(text, kind) {
  if (tut) return;
  if (kind === 'fg' && patMode === null) { xfEvent(xfS(rb), 'fgMade', Math.round(kickDistance())); if ((game.quarter === 2 || game.quarter >= 4) && game.secs <= lateS(120)) xfEvent(xfS(rb), 'fgLate'); }
  else if (kind === 'fgmiss') { xfEvent(xfS(rb), /block/i.test(text) ? 'kickBlocked' : 'fgMiss'); if (kickDistance() >= 45) xfEvent(xfS(rb), 'fgMiss45'); }
  const K = kickoff && kickoff.kicker;
  if (/^Punt/i.test(text) && K) {
    if (/TOUCHBACK/i.test(text)) xfEvent(xfS(K), 'puntTB');
    const m = text.match(/returned (\d+) yards/i); if (m) xfEvent(xfS(K), 'puntRet', +m[1]);
  }
  if (/returned for no gain/i.test(text)) { const r = allPlayers().find(p => p.hasBall); if (r) xfEvent(xfS(r), 'retStuff'); }
  xfFlush();
}
// a play in the other team's simulated drive
let xfSimming = false;   // (true inside xfSim: a simulated play)
function xfSim(oKey, dKey, a) { xfSimming = true; try { return xfSimRun(oKey, dKey, a); } finally { xfSimming = false; } }
function xfSimRun(oKey, dKey, a) {
  if (game.quarter >= 3) xfHalftime();   // (simmed drives never pass through nextPeriod)
  xfClutch(oKey);
  const live = k => (ROSTER[k] || []).filter(s => !isOut(s));
  const O = live(oKey), D = live(dKey), G = (L, ...g) => L.filter(s => g.includes(s.group));
  const rp = L => L.length ? pick(L) : null, E = (s, e, v) => xfEvent(s, e, v), F = XF_FLOW, g = a.gain;
  const rec = G(O, 'WR', 'TE'), dbs = G(D, 'CB', 'S', 'LB'), front = G(D, 'DL', 'LB'), q = G(O, 'QB')[0], OL = G(O, 'OL'), DL = G(D, 'DL');
  const tg = rp(rec), cov = rp(dbs), rzP = (a.pos || 0) >= 80;
  if (a.pass && !a.sacked && Math.random() < F.simEsc) E(q, 'escape');
  if ((a.int || a.lost) && rzP) for (const r of rec) E(r, 'rzFail');
  if (a.sacked) { E(q, 'sackT'); E(q, 'tflT'); { const sk = rp(front); E(sk, 'sack'); E(sk, 'qbHit'); } const o = rp(OL); E(o, 'sackA'); E(o, 'pressA'); }
  else if (a.pass) {
    const beat = new Set();   // (a pressure is charged to a random blocker: his lineman, or the tight end)
    for (const d of DL) { const pr = Math.random() < F.simPress; E(d, pr ? 'press' : 'rushNone'); if (pr) { beat.add(rp([...OL, ...G(O, 'TE')])); if (Math.random() < F.simQbHit) E(d, 'qbHit'); } }
    for (const o of [...OL, ...G(O, 'TE')]) E(o, beat.has(o) ? 'pressA' : 'noPress');
    for (const t of G(O, 'TE')) if (beat.has(t)) E(t, 'blockFail');
    if (a.incompl || a.int) {
      E(q, a.int ? 'int' : 'inc'); if (a.shot) E(q, 'deepInc');
      E(tg, 'tgtInc'); if (Math.random() < F.simCont) E(tg, 'contLoss');
      E(cov, 'covInc'); if (a.int) E(cov, 'int'); else if (Math.random() < F.simPbu) E(cov, 'pbu');
      if (tg && tg.group === 'TE' && cov && (cov.group === 'LB' || cov.group === 'S')) E(tg, 'incVsLbS');
      if (a.shot) for (const s of G(D, 'S')) E(s, 'deepDef');
      if (!a.int && Math.random() < F.simBat) E(rp(DL), 'bat');
    } else {
      const air = a.shot ? g * 0.8 : Math.max(1, g * 0.55 + 2);
      E(q, 'comp', air); E(tg, 'catch', g); E(tg, 'recYds', g); if (Math.random() < F.simCont) E(tg, 'contWin');
      if (rzP) { E(tg, 'rzCatch'); if ((a.pos || 0) + g >= 100) E(tg, 'rzTd'); } if (a.down === 3 && g >= (a.togo || 99)) E(q, 'conv3'); if (Math.random() < F.simHit) E(cov, 'bigHit');
      if (tg && tg.group === 'TE' && cov && (cov.group === 'LB' || cov.group === 'S')) E(tg, 'catchVsLbS');
      E(cov, 'covCatch', g); E(cov, 'allowed', Math.max(0, g)); E(cov, 'tkl');
      for (const d of DL) E(d, 'compOver');
    }
  } else if (a.qbRun) E(q, 'scramble', g);
  else {
    const b = G(O, 'RB')[0];
    E(b, 'run', g); E(b, 'rushYds', Math.max(0, g)); E(b, g <= 2 ? 'runShort' : 'runOk');
    if (g >= 8 && Math.random() < F.simBrk) { E(b, 'brk'); if (Math.random() < 0.5) E(b, 'moveMiss'); }
    for (const o of OL) E(o, 'teamRush', Math.max(0, g));
    for (const d of DL) E(d, 'rushAllowed', Math.max(0, g));
    const t = rp(front); E(t, 'tkl'); if (g <= 2) { E(t, 'stop2'); if (xfLate()) E(t, 'stopLate'); }
    if (g < 0) { E(b, 'tflT'); E(t, 'tfl'); E(rp(OL), 'tflA'); }
    if (g >= 10) for (const d of front) E(d, 'runAt10');
    if (g >= 6) E(rp(OL), 'pancake');
  }
  for (const t of G(O, 'TE')) E(t, a.sacked || g < 0 || Math.random() < F.simTeLose ? 'blockFail' : 'cleanBlock');   // (a tight end's block: clean unless it went backward or he lost it)
  if (a.fum) { E(rp(a.pass ? dbs : front), 'forcedFum'); E(a.pass ? tg : a.qbRun ? q : G(O, 'RB')[0], 'fumT'); }
  for (const r of rec) if (r !== tg) E(r, 'idle');
  return xfFlush(true);
}
// team star ratings (1-5) for offense and defense: each side's stars' average attribute edge over the
// league, ranked across the league (the top fifth get 5 stars)
const OFF_GROUPS = ['QB', 'RB', 'WR', 'TE', 'OL', 'K'];   // (the kicker is on the offensive side of the roster, but never counts toward its star rating: see RATED_GROUPS)
const RATED_GROUPS = g => g !== 'K';
// less parity: each side's average edge over the league is added again PARITY x to every player on that side,
// so good teams play clearly better and bad teams clearly worse
const PARITY = 1.2;   // (baked into the starting league too: run tools/league/restar.js after a change)
{
  const edges = [];
  for (const team of Object.keys(ROSTER)) for (const off of [true, false]) {
    const ps = ROSTER[team].filter(p => OFF_GROUPS.includes(p.group) === off);
    const zs = ps.flatMap(p => ATTRS[p.group].map(a => p.at[a] - RATING_AVG[p.group][a]));
    edges.push([ps, zs.length ? zs.reduce((t, z) => t + z, 0) / zs.length : 0]);
  }
  const mean = edges.reduce((t, e) => t + e[1], 0) / edges.length;
  for (const [ps, e] of edges) for (const p of ps) for (const a of ATTRS[p.group]) p.at[a] += PARITY * (e - mean);
}
const TEAM_STARS = {}, TEAM_EDGE = {};   // TEAM_EDGE['KCoff'] = that side's stars' average edge over the league
// a side's rating from its rank (0 = worst of n): stricter than even quintiles - fewer teams reach 4 and 5 stars, so the league's ratings look a little worse
const RANK_STRICT = 1.6;
const STOCK_STARS = { MIN: { def: 4.5 }, SEA: { def: 4 } };   // default (stock) star overrides by team and side, instead of the rank-based ones
const rankStars = (i, n) => 1 + Math.floor(5 * Math.pow(i / n, RANK_STRICT));
{
  const edge = (team, off) => {
    const ps = ROSTER[team].filter(p => OFF_GROUPS.includes(p.group) === off);
    const zs = ps.flatMap(p => ATTRS[p.group].map(a => p.at[a] - RATING_AVG[p.group][a]));
    return zs.length ? zs.reduce((t, z) => t + z, 0) / zs.length : 0;
  };
  const teams = Object.keys(ROSTER);
  for (const t of teams) TEAM_STARS[t] = { off: 1, def: 1 };
  for (const [side, off] of [['off', true], ['def', false]]) {
    const ranked = teams.map(t => [t, edge(t, off)]).sort((a, b) => a[1] - b[1]);
    ranked.forEach(([t, e]) => TEAM_EDGE[t + side] = e);
    ranked.forEach(([t], i) => TEAM_STARS[t][side] = rankStars(i, ranked.length));
  }
  for (const [t, s] of Object.entries(STOCK_STARS)) if (TEAM_STARS[t]) Object.assign(TEAM_STARS[t], s);   // (shown stock ratings only; attributes untouched)
}
const STAR_AVG = 3;   // what the league's average side rates (sideStars, 09: stars are read against the league as it is now)
const STAR_GAP = 0.67;   // how much of a gap in team stars reaches a drive (simulateDrive, cpuEdge, defTry) and what adaptive difficulty expects of you: the players' own ratings do the rest
// league parity eras (LEAGUE.era = { k, left }): how far apart the front offices are (x their spread, the free agents bad ones pass on and their draft misreads). One lasts yrs years, never the same twice running
const ERA = { yrs: [3, 6], kinds: {
  PARITY: { k: 0.6, name: 'an Age of Parity', line: 'Front offices are closer than ever, and any team can turn it around' },
  NORMAL: { k: 1, name: 'Business as Usual', line: 'Some teams are run well, some are not, and it shows' },
  'TOP HEAVY': { k: 1.5, name: 'a Top Heavy Era', line: 'The smart front offices are pulling away and the rest are falling behind' } } };
const eraK = () => (ERA.kinds[LEAGUE.era && LEAGUE.era.k] || ERA.kinds.NORMAL).k;
const teamStars = key => TEAM_STARS[key] || { off: 3, def: 3 };
// kick returner: tagged on the roster (saved per team), else the fastest RB / WR / CB / S
const KR_KEY = 'pocketPasser.kr', KR_GROUPS = ['RB', 'WR', 'CB', 'S'];
let krTags = {};
try { krTags = JSON.parse(localStorage.getItem(KR_KEY)) || {}; } catch (e) {}
function kickReturner(team) {
  const R = ROSTER[team] || [];
  const ok = p => !isOut(p);   // (a hurt / benched returner is skipped: the next best one returns, even when the tagged man is out)
  const pool = R.filter(p => KR_GROUPS.includes(p.group));
  return R.find(p => p.name === krTags[team] && ok(p)) || pool.filter(ok).sort((a, b) => b.at.spd - a.at.spd)[0] || pool.sort((a, b) => b.at.spd - a.at.spd)[0];
}
// the second kick returner (two deep on a kickoff): the next best by the same ranking, never the first
function kickReturner2(team, first) {
  const pool = (ROSTER[team] || []).filter(p => KR_GROUPS.includes(p.group) && p !== first && !isOut(p));
  return pool.sort((a, b) => b.at.spd - a.at.spd)[0] || null;
}
// tagging the man already tagged takes it off: the team's default returner (its fastest DB / WR / RB) is back
function tagReturner(team, p) {
  autosaveSoon();
  if (krTags[team] === p.name) delete krTags[team];
  else krTags[team] = p.name;
  try { localStorage.setItem(KR_KEY, JSON.stringify(krTags)); } catch (e) {}
}
// a bench player of a group: RATING.bench under the star average in everything, lifted (or sunk) by his side's
// star rating (BENCH.perStar points per star from 3) and by how good that side's stars are (BENCH.pull x their edge)
// (negative: better teams' bench players are a bit worse, worse teams' a bit better; still under the stars either way)
// coaching lifts them more: perCoach points per coordinator star from 3 (OC for offense, DC for defense), perHC per head coach star from 3
const BENCH = { perStar: -0.03, pull: -0.02, perCoach: 0.55, perHC: 0.35, wrExtra: 1.6 };   // (wrExtra: non-star receivers are this many more points under the star average)
const benchAt = (g, team) => {
  const side = OFF_GROUPS.includes(g) ? 'off' : 'def', st = team && typeof STAFF !== 'undefined' && STAFF[team], co = st ? (side === 'off' ? st.oc : st.dc).stars : 3;
  const lift = team && TEAM_STARS[team]
    ? BENCH.perStar * (TEAM_STARS[team][side] - STAR_AVG) + BENCH.pull * (TEAM_EDGE[team + side] || 0) + BENCH.perCoach * (co - 3) + BENCH.perHC * (hcStars(team) - 3) : 0;
  return Object.fromEntries(ATTRS[g].map(a => [a, RATING_AVG[g][a] - RATING.bench - (g === 'WR' ? BENCH.wrExtra : 0) + lift]));
};
// The kicker who takes a team's kicks: its rostered K (unless he's out), else a non-star walk-on. His rating comes from the team's offense
// (its stars) and its coordinator (OC stars), and can never be better than a 2-star kicker (WALKON.max points of the 60).
const WALKON = { base: 20, perStar: 2, perCoach: 1.5, max: 31, share: { spd: 0.17, awr: 0.14, kpw: 0.27, kac: 0.24, poi: 0.18 } };
const walkOns = {};
function kickerFor(team, role = 'fg') {   // role 'ko' / 'punt' / 'fg' (default: sims, stats): your depth chart's locked kicker for that unit goes first (stKicker)
  const lk = role ? stKicker(team, role) : null; if (lk) return lk;
  const s = (ROSTER[team] || []).find(p => p.group === 'K' && !isOut(p));
  if (s) return s;
  const off = (TEAM_STARS[team] || {}).off || 3, oc = ((typeof STAFF !== 'undefined' && STAFF[team]) || {}).oc, key = `${team}:${off}:${oc ? oc.stars : 3}`;
  if (!walkOns[key]) {
    const score = Math.min(WALKON.max, WALKON.base + WALKON.perStar * (off - 1) + WALKON.perCoach * ((oc ? oc.stars : 3) - 3));
    const at = Object.fromEntries(Object.entries(WALKON.share).map(([a, f]) => [a, Math.max(1, Math.min(15, Math.round(score / SCORE_K * f * 10) / 10))]));
    walkOns[key] = { tag: 'K', group: 'K', num: null, name: null, short: null, at, raw: { ...at }, stars: starsOfScore(score), walkOn: true };
  }
  return walkOns[key];
}
// how far above (+) or below (-) average a player is in one attribute, in spread steps (0 for anyone unrated)
// (in the tutorial the practice-squad defense is TUT_DEF steps worse at everything)
const rz = (p, a) => (p && p.at && p.at[a] != null && p.grp ? ((a === 'spd' && p.spd0At === p.at ? p.spd0 : p.at[a]) - RATING_AVG[p.grp][a]) / RATING.spread : 0) - (tut && p && p.team === 'def' ? TUT_DEF : 0) - (tut && SIDE.off === 'opp' && p && p.team === 'off' ? TUT_BAD_OFF : 0)
  + (p && p.src ? abilRz(p) + xfAttrK(p, a) : 0);   // (any-position Abilities; a lit Star Factor's attribute boost)
const TUT_DEF = 3;
const TUT_PICK = { reach: 1.5, high: 30 * S };   // tutorial defense: your jump's roll window x reach, + extra height the roll still allows (a ball his leap really reaches = a pick; never a longer flight: DEF.pick.carry)
const TUT_BAD_OFF = 6, TUT_BAD_AIM = 3, TUT_PROTECT = 1.4;   // (TUT_PROTECT: seconds a block's hold runs down per second in the defense lessons: the pass protection is awful)
// (and see the defense lessons' offense: terrible ratings)   // the defense lessons' offense: terrible ratings, and (unless the step wants the throw) a very wild arm
// absolute top speed from the SPEED rating (SPEED_ABS), or null for positions not on that scale / unrated players
// (rating points include the tutorial shift that rz carries)
const absTop = p => {
  if (!p || !p.grp || !SPEED_ABS.groups.includes(p.grp) || !p.at || p.at.spd == null) return null;
  const pts = RATING_AVG[p.grp].spd + rz(p, 'spd') * RATING.spread;
  return SPEED_ABS.at15 * Math.max(0.5, 1 - SPEED_ABS.perPt * (15 - pts)) * (p.grp === 'RB' ? SPEED_ABS.rbBoost : 1);
};
// what base speed his spdMult is measured against right now: the QB / the back off their run speeds, everyone else off his spot's topBase
// (effTop(p, speedRef(p)) = his real top speed). setAbsSpeed re-reads it: call it again whenever a man changes spots (fbCarry)
const speedRef = p => p === qb ? QB_RUN : p === rb ? RB_RUN : p.topBase;
const spdCapTop = p => p && SPEED_ABS.groups.includes(p.grp) ? SPEED_ABS.at15 * (1 + SPEED_ABS.perPt * (SPEED_ABS.cap - 15)) * (p.grp === 'RB' ? SPEED_ABS.rbBoost : 1) * speedSetK(p) : Infinity;   // (the fastest a man on the shared scale may run, boosts and Star Factors included; the PLAYER / CPU SPEED slider scales the cap too)
const spdCapped = (p, a) => a === 'spd' && p && SPEED_ABS.groups.includes(p.group) && p.at && p.at.spd + 1 > SPEED_ABS.cap + 1e-9;   // (no speed upgrade past the cap; a man already above keeps his number but runs at the cap)
function setAbsSpeed(p) { const abs = absTop(p), ref = speedRef(p); if (abs && ref) p.spdMult = abs / ref; return abs; }
const ownTop = p => { const ref = speedRef(p); return ref && absTop(p) ? effTop(p, ref) : Infinity; };   // (Infinity: not on the shared scale)
// a SPEED rating step's multiplier (difficulty never moves ratings, so how fast a man runs or gets going is the same on every level)
const rmSpd = (p, k) => Math.max(0.2, rm(p, 'spd', k));
// the rate multiplier from that: 1 + k * steps (k from RATE_K by name, or a number); never below 0.2
// (named rates also get the body-weight nudge from BODY.weightK: heavier = stronger, lighter = quicker)
const rm = (p, a, k) => Math.max(0.2, 1 + (typeof k === 'number' ? k : RATE_K[k]) * (A5_DIFF.attrs[a] ? diffAwrZ(p, rz(p, a)) : rz(p, a)) + (BODY.weightK[k] || 0) * wz(p));
// body weight / height over his group's star average, in BODY steps (0 for bench players)
const wz = p => p && p.wt && p.grp && BODY_AVG[p.grp] ? (p.wt - BODY_AVG[p.grp].wt) / BODY.wtStep : 0;
const hz = p => p && p.ht && p.grp && BODY_AVG[p.grp] ? (p.ht - BODY_AVG[p.grp].ht) / BODY.htStep : 0;
// a contest between two players: the attacker's multiplier over the defender's
const rv = (p, a, q, b, k) => rm(p, a, k) / rm(q, b, k);
// offensive linemen: a star lineman moves the needle less over a bench lineman than other positions' stars do
// (his rate multiplier's distance from 1 is scaled by OL_DAMP)
const OL_DAMP = 0.3;
// a backup QB (filling in for an injured star) is this many points under the worst star QB on any roster, in every rating
const QB_BACKUP_BELOW = 1.5;
let qbFloor = null;
const backupQbAt = at => {
  if (!qbFloor) {
    qbFloor = {};
    for (const a of ATTRS.QB) qbFloor[a] = Math.min(...Object.values(ROSTER).flat().filter(s => s.group === 'QB' && s.at && s.at[a] != null).map(s => s.at[a]));
  }
  return Object.fromEntries(Object.entries(at).map(([k, v]) => [k, qbFloor[k] != null && typeof v === 'number' ? Math.min(v, qbFloor[k] - QB_BACKUP_BELOW) : v]));
};
// pancake momentum: odds x (1 + k x min(cap, his speed / OL_RUN) x his speed multiplier)
const PANCAKE_SCALE = 0.85;   // pancakes a little rarer now that cut blocks exist
const PANCAKE_MOM ={ k: 0.35, cap: 1.8 };
const rmo = (p, a, k) => 1 + OL_DAMP * (rm(p, a, k) - 1);
// change of direction: agility for receivers, speed for backs and QBs
const agil = p => p && (p.grp === 'RB' || p.grp === 'QB') ? 'spd' : 'agi';
// a player in play messages: "#14 A.St. Brown" for a star, "#81" for anyone else
const who = p => `#${p.num}${p.name ? ' ' + p.name : ''}`;

// The 32 NFL teams (2026 uniforms). Each kit is [main, secondary]: main = jersey (and socks), secondary =
// numbers, trim, helmet stripe, gloves and shoes; pants are white. helmet = the shell colour for every kit.
// alt = [name, main, secondary]. Swatches are approximate.
const W_ = '#ffffff';
const NFL = {
  BUF: { city: 'BUFFALO', nick: 'BILLS', conf: 'AFC EAST', helmet: '#00338d', home: ['#00338d', '#c60c30'], away: [W_, '#00338d'], alt: ['NICKEL CITY', '#8a8d8f', '#00338d'] },
  MIA: { city: 'MIAMI', nick: 'DOLPHINS', conf: 'AFC EAST', helmet: '#f4f4f4', home: ['#008e97', '#fc4c02'], away: [W_, '#008e97'], alt: ['1970s THROWBACK', '#008e97', '#fc4c02'] },
  NE:  { city: 'NEW ENGLAND', nick: 'PATRIOTS', conf: 'AFC EAST', helmet: '#b0b7bc', home: ['#002244', '#c60c30'], away: [W_, '#002244'], alt: ['PAT PATRIOT', '#c60c30', W_] },
  NYJ: { city: 'NEW YORK', nick: 'JETS', conf: 'AFC EAST', helmet: '#125740', home: ['#125740', W_], away: [W_, '#125740'], alt: ['LEGACY', '#0c7a3e', W_] },
  BAL: { city: 'BALTIMORE', nick: 'RAVENS', conf: 'AFC NORTH', helmet: '#241773', home: ['#241773', '#000000'], away: [W_, '#241773'], alt: ['BLACK', '#000000', '#241773'] },
  CIN: { city: 'CINCINNATI', nick: 'BENGALS', conf: 'AFC NORTH', helmet: '#fb4f14', home: ['#000000', '#fb4f14'], away: [W_, '#fb4f14'], alt: ['ORANGE', '#fb4f14', '#000000'] },
  CLE: { city: 'CLEVELAND', nick: 'BROWNS', conf: 'AFC NORTH', helmet: '#ff3c00', home: ['#311d00', '#ff3c00'], away: [W_, '#311d00'], alt: ['WHITE HELMET', '#311d00', W_] },
  PIT: { city: 'PITTSBURGH', nick: 'STEELERS', conf: 'AFC NORTH', helmet: '#101820', home: ['#101820', '#ffb612'], away: [W_, '#101820'], alt: ['THROWBACK', '#ffb612', '#101820'] },
  HOU: { city: 'HOUSTON', nick: 'TEXANS', conf: 'AFC SOUTH', helmet: '#03202f', home: ['#03202f', '#a71930'], away: [W_, '#03202f'], alt: ['H-TOWN', '#a71930', '#03202f'] },
  IND: { city: 'INDIANAPOLIS', nick: 'COLTS', conf: 'AFC SOUTH', helmet: '#f4f4f4', home: ['#002c5f', W_], away: [W_, '#002c5f'], alt: ['INDIANA NIGHTS', '#000000', '#002c5f'] },
  JAX: { city: 'JACKSONVILLE', nick: 'JAGUARS', conf: 'AFC SOUTH', helmet: '#101820', home: ['#006778', '#d7a22a'], away: [W_, '#006778'], alt: ['PROWLER', '#006778', '#000000'] },
  TEN: { city: 'TENNESSEE', nick: 'TITANS', conf: 'AFC SOUTH', helmet: '#0c2340', home: ['#0c2340', '#4b92db'], away: [W_, '#0c2340'], alt: ['OILERS', '#4b92db', '#c8102e'] },
  DEN: { city: 'DENVER', nick: 'BRONCOS', conf: 'AFC WEST', helmet: '#002244', home: ['#fb4f14', '#002244'], away: [W_, '#002244'], alt: ['1977 THROWBACK', '#fb4f14', '#1f4fb4'] },
  KC:  { city: 'KANSAS CITY', nick: 'CHIEFS', conf: 'AFC WEST', helmet: '#e31837', home: ['#e31837', '#ffb81c'], away: [W_, '#e31837'], alt: ['COLOR RUSH', '#e31837', W_] },
  LV:  { city: 'LAS VEGAS', nick: 'RAIDERS', conf: 'AFC WEST', helmet: '#a5acaf', home: ['#000000', '#a5acaf'], away: [W_, '#000000'], alt: ['COLOR RUSH', W_, '#a5acaf'] },
  LAC: { city: 'LOS ANGELES', nick: 'CHARGERS', conf: 'AFC WEST', helmet: '#0080c6', home: ['#0080c6', '#ffc20e'], away: [W_, '#0c2340'], alt: ['NAVY', '#0c2340', '#0080c6'] },
  DAL: { city: 'DALLAS', nick: 'COWBOYS', conf: 'NFC EAST', helmet: '#869397', home: [W_, '#041e42'], away: ['#041e42', '#869397'], alt: ['THANKSGIVING', W_, '#1f4fb4'] },
  NYG: { city: 'NEW YORK', nick: 'GIANTS', conf: 'NFC EAST', helmet: '#0b2265', home: ['#0b2265', '#a71930'], away: [W_, '#0b2265'], alt: ['CENTURY RED', '#a71930', W_] },
  PHI: { city: 'PHILADELPHIA', nick: 'EAGLES', conf: 'NFC EAST', helmet: '#004c54', home: ['#004c54', '#a5acaf'], away: [W_, '#004c54'], alt: ['KELLY GREEN', '#4cbb17', W_] },
  WAS: { city: 'WASHINGTON', nick: 'COMMANDERS', conf: 'NFC EAST', helmet: '#5a1414', home: ['#5a1414', '#ffb612'], away: [W_, '#5a1414'], alt: ['HAIL RAISER', '#000000', '#ffb612'] },
  CHI: { city: 'CHICAGO', nick: 'BEARS', conf: 'NFC NORTH', helmet: '#0b162a', home: ['#0b162a', '#c83803'], away: [W_, '#0b162a'], alt: ['ORANGE', '#c83803', '#0b162a'] },
  DET: { city: 'DETROIT', nick: 'LIONS', conf: 'NFC NORTH', helmet: '#b0b7bc', home: ['#0076b6', '#b0b7bc'], away: [W_, '#0076b6'], alt: ['BLACK', '#000000', '#0076b6'] },
  GB:  { city: 'GREEN BAY', nick: 'PACKERS', conf: 'NFC NORTH', helmet: '#ffb612', home: ['#203731', '#ffb612'], away: [W_, '#203731'], alt: ['1950s THROWBACK', '#203731', W_] },
  MIN: { city: 'MINNESOTA', nick: 'VIKINGS', conf: 'NFC NORTH', helmet: '#4f2683', home: ['#4f2683', '#ffc62f'], away: [W_, '#4f2683'], alt: ['WINTER WARRIOR', W_, '#a5acaf'] },
  ATL: { city: 'ATLANTA', nick: 'FALCONS', conf: 'NFC SOUTH', helmet: '#101820', home: ['#000000', '#a71930'], away: [W_, '#a71930'], alt: ['RED THROWBACK', '#a71930', '#000000'] },
  CAR: { city: 'CAROLINA', nick: 'PANTHERS', conf: 'NFC SOUTH', helmet: '#a5acaf', home: ['#101820', '#0085ca'], away: [W_, '#0085ca'], alt: ['BLUE', '#0085ca', '#101820'] },
  NO:  { city: 'NEW ORLEANS', nick: 'SAINTS', conf: 'NFC SOUTH', helmet: '#d3bc8d', home: ['#101820', '#d3bc8d'], away: [W_, '#d3bc8d'], alt: ['COLOR RUSH', W_, '#d3bc8d'] },
  TB:  { city: 'TAMPA BAY', nick: 'BUCCANEERS', conf: 'NFC SOUTH', helmet: '#34302b', home: ['#d50a0a', '#34302b'], away: [W_, '#d50a0a'], alt: ['CREAMSICLE', '#f58220', '#d50a0a'] },
  ARI: { city: 'ARIZONA', nick: 'CARDINALS', conf: 'NFC WEST', helmet: '#f4f4f4', home: ['#97233f', W_], away: [W_, '#97233f'], alt: ['BLACK', '#000000', '#97233f'] },
  LAR: { city: 'LOS ANGELES', nick: 'RAMS', conf: 'NFC WEST', helmet: '#003594', home: ['#003594', '#ffd100'], away: [W_, '#003594'], alt: ['SOL', '#ffd100', '#003594'] },
  SF:  { city: 'SAN FRANCISCO', nick: '49ERS', conf: 'NFC WEST', helmet: '#b3995d', home: ['#aa0000', '#b3995d'], away: [W_, '#aa0000'], alt: ['1994 THROWBACK', '#aa0000', W_] },
  SEA: { city: 'SEATTLE', nick: 'SEAHAWKS', conf: 'NFC WEST', helmet: '#002244', home: ['#002244', '#69be28'], away: [W_, '#002244'], alt: ['ACTION GREEN', '#69be28', '#002244'] },
};
// This game: your team (in-game 'blue' / 'off') against the opponent ('red' / 'def'), what each wears, and the ball.
const KITS = ['away', 'home', 'alt'];
// SCRIMMAGE ALL-STARS (wsAllStar, 14): a conference's best on one roster: the workshop's sleeves + K first, then the next of each `bench` group in turn until each side holds SPOT.max (nick = the end zone word)
const ALLSTAR = { stars: 5, bench: ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'], nick: 'ALL-STARS', climate: 'BUF',
  AFC: { helmet: '#c0392b', home: ['#c0392b', '#ffffff'], away: ['#ffffff', '#c0392b'], alt: ['ALT', '#7b1d14', '#ffffff'], logo: { shape: 'star', text: 'AFC', c1: '#c0392b', c2: '#ffffff' } },
  NFC: { helmet: '#1f4e9c', home: ['#1f4e9c', '#ffffff'], away: ['#ffffff', '#1f4e9c'], alt: ['ALT', '#0f2a5a', '#ffffff'], logo: { shape: 'star', text: 'NFC', c1: '#1f4e9c', c2: '#ffffff' } } };
// SIDE: whose ball it is and who runs each unit. The ONE record every "whose ball" / "am I on defense" question reads. Only sideSet() (03) sets it: at every reset
// (the snap's set-up) and when the ball changes hands (matchPut borrows off / def for a tape). off / def = 'you' | 'opp', the MATCH slots, which never swap: the team id of everything kept
// by team (game.pts / tos / qs / log / ot; slots and not club names: practice plays a club against itself). user = the side this device plays (null = two players on one screen);
// userUnit = the unit he runs ('off' | 'def' | 'both'); ctl = the side whose player runs each unit, or 'cpu'
const SIDE = { off: 'you', def: 'opp', user: 'you', userUnit: 'off', ctl: { off: 'you', def: 'cpu' } };
const offTeam = () => MATCH[SIDE.off], defTeam = () => MATCH[SIDE.def], homeOff = () => MATCH.home === SIDE.off;
const sideOf = k => k === 'BLUE' ? SIDE.off : k === 'RED' ? SIDE.def : k;   // ('BLUE' / 'RED' = the offense / the defense on the field now, the kick and sim write-ups' terms; a side passes through)
const ballKey = s => s === SIDE.off ? 'BLUE' : 'RED';
// a play's teams, kept with its tape: MATCH's teams, kits and stadium and who had the ball (a tape without `off` had the offense in `you`). The user and ctl stay the live ones
const matchNow = () => ({ you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home, off: SIDE.off });
function matchPut(m) { MATCH.you = m.you; MATCH.opp = m.opp; MATCH.youKit = m.youKit; MATCH.oppKit = m.oppKit; MATCH.home = m.home; SIDE.off = m.off || 'you'; SIDE.def = SIDE.off === 'you' ? 'opp' : 'you'; }
const MATCH = { you: 'CHI', opp: 'DET', youKit: 'away', oppKit: 'home', ball: 0, home: 'opp' };   // home = whose stadium
const homeKey = () => MATCH.home === 'you' ? MATCH.you : MATCH.opp;
// the home team's main colour (a white one gives way to the secondary: end zones, the midfield logo)
const homeColor = () => { const [m, s] = NFL[homeKey()].home; return m === W_ ? s : m; };
const kitColors = (team, kit) => kit === 'alt' ? NFL[team].alt.slice(1) : NFL[team][kit];
const makeKit = (team, kit) => {
  const [main, sec] = kitColors(team, kit), helmet = NFL[team].helmet;
  // (the helmet stripe has to show on the shell: the other kit colour, or white, when the secondary matches it)
  const stripe = sec !== helmet ? sec : main !== helmet ? main : W_;
  return { shell: helmet, stripe, jersey: main, trim: sec, num: sec, pants: '#f2f2f2', sock: main, glove: sec, shoe: sec };
};
const TEAMS = { off: {}, def: {} };
function applyKits() {
  Object.assign(TEAMS.off, makeKit(offTeam(), MATCH[SIDE.off + 'Kit']));
  Object.assign(TEAMS.def, makeKit(defTeam(), MATCH[SIDE.def + 'Kit']));
}
// the road team wears white unless the home team already does
function defaultKits() {
  const home = MATCH.home === 'you' ? 'you' : 'opp', road = home === 'you' ? 'opp' : 'you';
  MATCH[home + 'Kit'] = 'home';
  MATCH[road + 'Kit'] = NFL[MATCH[home]].home[0] === W_ ? 'home' : 'away';
  applyKits();
}
// each team's sideline mascot head, built from the parts kit (mascDraw in 07; original designs: animals, and school supplies for teams with none).
// sh = head shape (round oval tall box semi star bag plane pack drop), c / c2 = main / second colour ('M' = the kit's mascot colour, 'J' jersey, 'T' trim, or a hex),
// p = parts drawn over it in order, idle = his personality on the sideline (strut / flap / bounce / dance), n = the library's name
const MASCOTS = {
  BUF: { n: 'BISON', sh: 'round', c: '#6b4a2e', c2: 'M', p: ['shag', 'bull', 'bear'], idle: 'strut' },
  MIA: { n: 'DOLPHIN', sh: 'drop', c: 'M', c2: '#f4f4f0', p: ['fin', 'nose'], idle: 'bounce' },
  NYJ: { n: 'PAPER PLANE', sh: 'plane', c: '#f4f4f0', c2: 'M', p: ['fold', 'smile'], idle: 'flap' },
  BAL: { n: 'RAVEN', sh: 'round', c: '#2a2236', c2: 'M', p: ['crest', 'hook'], idle: 'flap' },
  CIN: { n: 'TIGER', sh: 'round', c: 'M', c2: '#1d1d1d', p: ['point', 'stripes', 'cat'], idle: 'strut' },
  CLE: { n: 'LUNCH BAG', sh: 'bag', c: '#b98a55', c2: 'M', p: ['bagtop', 'smile'], idle: 'bounce' },
  PIT: { n: 'SHARPENER', sh: 'box', c: '#a8adb5', c2: 'M', p: ['hole', 'smile'], idle: 'dance' },
  HOU: { n: 'TAPE ROLL', sh: 'round', c: 'M', c2: '#d6e8f0', p: ['roll', 'smile'], idle: 'bounce' },
  IND: { n: 'COLT', sh: 'oval', c: 'M', c2: '#f4f4f0', p: ['horse', 'forelock', 'blaze', 'snoutH'], idle: 'strut' },
  JAX: { n: 'JAGUAR', sh: 'round', c: '#d9a441', c2: '#1d1d1d', p: ['point', 'spots', 'cat'], idle: 'strut' },
  TEN: { n: 'RULER', sh: 'tall', c: '#e8c95a', c2: 'M', p: ['ticks', 'smile'], idle: 'dance' },
  DEN: { n: 'BRONCO', sh: 'oval', c: 'M', c2: 'J', p: ['horse', 'spike', 'snoutH'], idle: 'strut' },
  KC: { n: 'PROTRACTOR', sh: 'semi', c: 'M', c2: '#f4f4f0', p: ['arc', 'smile'], idle: 'bounce' },
  LV: { n: 'MARKER', sh: 'tall', c: '#2b2b2b', c2: 'T', p: ['cap', 'bandana', 'smile'], idle: 'dance' },
  LAC: { n: 'HIGHLIGHTER', sh: 'tall', c: '#f2e94a', c2: 'M', p: ['cap', 'bolt', 'smile'], idle: 'bounce' },
  NE: { n: 'CRAYON', sh: 'tall', c: 'M', c2: '#1d1d1d', p: ['crayonTip', 'wrap', 'tricorn', 'smile'], idle: 'dance' },
  DAL: { n: 'GLUE BOTTLE', sh: 'tall', c: '#f4f4f0', c2: 'M', p: ['nozzle', 'starLabel', 'smile'], idle: 'bounce' },
  NYG: { n: 'PENCIL', sh: 'tall', c: '#f2c230', c2: 'M', p: ['pencilTip', 'eraserBand', 'smile'], idle: 'dance' },
  PHI: { n: 'EAGLE', sh: 'round', c: 'M', c2: '#f4f4f0', p: ['crest', 'whiteTop', 'hook'], idle: 'flap' },
  WAS: { n: 'NOTEBOOK', sh: 'box', c: '#f4f4f0', c2: 'M', p: ['lines', 'spiral', 'smile'], idle: 'dance' },
  CHI: { n: 'BEAR', sh: 'round', c: '#5a3b24', c2: 'M', p: ['round', 'bear'], idle: 'strut' },
  DET: { n: 'LION', sh: 'round', c: '#d9a441', c2: 'M', p: ['mane', 'round', 'cat'], idle: 'strut' },
  GB: { n: 'BACKPACK', sh: 'pack', c: 'M', c2: 'T', p: ['flap', 'smile'], idle: 'bounce' },
  MIN: { n: 'SCISSORS', sh: 'round', c: '#c9ced6', c2: 'M', p: ['blades', 'smile'], idle: 'dance' },
  ATL: { n: 'FALCON', sh: 'round', c: '#3a3a3a', c2: 'M', p: ['crest', 'mask', 'beak'], idle: 'flap' },
  CAR: { n: 'PANTHER', sh: 'round', c: '#1f1f24', c2: 'M', p: ['point', 'cat'], idle: 'strut' },
  NO: { n: 'CHALK', sh: 'tall', c: '#f4f4f0', c2: '#e9c24a', p: ['dust', 'halo', 'smile'], idle: 'bounce' },
  TB: { n: 'ERASER', sh: 'box', c: '#f09aa8', c2: 'M', p: ['patch', 'smile'], idle: 'dance' },
  ARI: { n: 'CARDINAL', sh: 'round', c: '#c8102e', c2: '#1d1d1d', p: ['tallCrest', 'mask', 'beak'], idle: 'flap' },
  LAR: { n: 'RAM', sh: 'oval', c: '#e8dfcc', c2: 'M', p: ['curl', 'snoutH'], idle: 'strut' },
  SF: { n: 'GOLD STAR', sh: 'star', c: '#f2c230', c2: 'M', p: ['shine', 'smile'], idle: 'bounce' },
  SEA: { n: 'HAWK', sh: 'round', c: 'M', c2: '#f4f4f0', p: ['crest', 'mask', 'hook'], idle: 'flap' },
};
// the matchup screens: the home team on the left, the road team on the right ('you' / 'opp' for each side)
const sideRoles = () => MATCH.home === 'you' ? ['you', 'opp'] : ['opp', 'you'];
defaultKits();
// a team as the lines and boards name it: 'you' / 'opp', or 'BLUE' / 'RED' = the offense / the defense on the field now -> the name shown, and a dark colour for boxes and the scoreboard
const teamOf = k => MATCH[sideOf(k)];
// (the city, so the play-by-play reads "DETROIT punts"; the nickname when both teams share a city)
const tutFr = () => !!(tut && tut.saved && tut.saved.screen !== 'start' && typeof MATCH !== 'undefined' && MATCH.you && NFL[MATCH.you]);   // (the tutorial from a franchise: your team vs TUTORIAL)
const teamName = k => typeof tut !== 'undefined' && tut ? (tutFr() && teamOf(k) === MATCH.you ? NFL[MATCH.you].city : 'TUTORIAL') : NFL[MATCH.you].city === NFL[MATCH.opp].city ? NFL[teamOf(k)].nick : NFL[teamOf(k)].city;
const scoreLine = () => `${teamName('you')} ${game.pts.you}, ${teamName('opp')} ${game.pts.opp}`;
// (the home main colour; a near-black or white one gives way to the secondary, so boxes stand out on the dark UI)
const lum = c => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const teamColor = k => { const [m, s] = NFL[NFL[k] ? k : teamOf(k)].home; return m === W_ || (lum(m) < 0.12 && s !== W_) ? s : m; };

// states: pre -> drop -> pocket -> flight | run -> run | picked | loose | fumble -> done
let state, clock, msg, aim, ball, pickTimer, fumbleT;
let qb, rb, ols, recs, dl, back7, cbT, cbB, sT, sB, lbW, lbM, lbS;
let defAudLeft = 2;   // the defense's own audibles (separate from the offense's audiblesLeft)
let sides, formation, coverage, audiblesLeft, tgt, runner, snaps, runStart, bulletMode = false;
let runBlock = 'normal', runPatience = 0;   // this play's inside-run blocking roll, seconds the back stayed patient
const SHAKE_RANGE = 5.5;   // yards from the QB at which a free rusher starts shaking the screen
let isRunPlay = false, impatient = false, popups = [], shake = 0, shakeKick = 0, impacts = [];
// the visual clock (ms): stops while the game is paused (pause menu, keybinds page, settings) so banners, glows, crowd and
// turning animations freeze with it; frame() feeds it
var animFrozenAt = null, animShift = 0;
function animNow() { return (animFrozenAt ?? performance.now()) - animShift; }
let rec = null, userZoom = 1, pressAt = 0;   // replay recording, scroll-wheel zoom (pre-snap only), held-click timer
let replayUserZoom = 1;                     // scroll-wheel zoom in a replay
// the wheel sets a target (userZoomT / replayZoomT) and the zoom eases to it at ZOOM_EASE per second: no jumps
let userZoomT = 1, replayZoomT = 1;
const ZOOM_EASE = 8;

// field tutorial (14-career-input.js, `// --- field tutorial`): slowK = step speed at the bottom of a live prompt's slow motion, slowS = its length (s, eased in and out);
// tries = extra showings of a missed live prompt before it counts as done; accK = x the QB's throw error on drive 1 of the first game (never shown);
// closeYd = a tackler this close (yd) brings up the forced run's move; tackleYd = the DIVE prompt's range; runHold = s of steering that finishes RUN;
// deepX = the deep kickoff lands this share of the end zone deep (the KNEEL lesson); shortYd = until RUN is done, your returns land at least this far out (yd); debug = log every beat in the console
// camps (progression part 2, `// --- camps` in 14): r3Wait = s the third try waits before the camp does it for him; waitP = share of the pass's flight where a catch rep stops;
// pocketT / autoThrowT = s after the snap a throw rep stops / the camp's QB lets it go; closeYd / hurdleYd = how near the tackler is when a run rep stops; hurdleLunge = yd from which he dives in the hurdle rep; skipMs = hold to skip;
// b3Week = season 2's week the catch camp opens; b3Max = its in-game prompts a game; oneReach = yd past him a missed ball lands for the one-hander prompt; openYd = wide open
const CAMP = { accK: 0.45, rangeK: 1.2,   // A4: camp pass / catch reps only: throw error x accK, max range x rangeK (ftCampPass)
  r3Wait: 1.4, waitP: 0.55, pocketT: 0.7, autoThrowT: 0.8, catchThrowMax: 3.2,   // (catchThrowMax = s after the snap a catch rep throws for him if he never lets go)
  closeYd: 3.2, hurdleYd: [2.0, 5.5], hurdleLunge: 2.4, snapS: 0.6, goMax: 4.5, skipMs: 1000, b3Week: 6, b3Max: 2, oneReach: [1.1, 2.6], openYd: 6,
  pocket: { at: 0.45, yd: 2.5, max: 5 },   // camp 1 pocket rep: s in the pocket before the stop, yd he must slide, s he has to slide and throw
  slowK: 0.25, restS: 2.4, r3Live: 0.9, catchP: 0.12,   // slowK = game speed at a rep's moment (eased in over FIELD_TUT.slowS: slow motion, never a freeze); restS = game s between reps (the check held, men jog back); r3Live = real s the third try waits at a live moment before the camp does it; catchP = share of a catch rep's flight where its board + slow motion start
  reps: { 1: ['throw', 'bullet', 'pocket', 'jump', 'low'], 2: ['run', 'truck', 'stiff'], 3: ['hurdle', 'dive'], 4: ['one', 'yac'] }, skip: { w: 230, h: 40 } };
const GHOST = { loopS: 1.8, loops: 2, alpha: 0.7, replayOnMiss: true, arcK: 0.35, arcMax: 120, dragPx: 80, writeS: 0.3, foldS: 0.25, flyS: 0.45, pipGap: 18 };   // the ghost demo (14 `// --- ghost demo`): one loop's seconds, loops before it stops, pale pencil alpha, play again after a miss; the pass arc's height (share of its length, px cap) and drag length; the note write-in / fold-away and the flying check's seconds, the pip strip's spacing
const FIELD_TUT = { firstOpp: { def: 2.5, tot: 6 },   // A11: a ROOKIE's first opponent has at most def defense stars and off + def total, else a fitting week-17 team takes its place (ftFirstOpp)
  defGap: 3, snapWait: 7, readS: 2.5, defHelp: 0.35,   // A6: defGap = defensive plays with no lesson between two defense lessons / man-zone notes; snapWait = s the CPU waits on a pre-snap defense note at most; readS = s a note-only one holds the snap; defHelp = lean of your steered man toward his man (game 1, first defensive drive)
  minShow: 1.4,   // minShow = s a coach's note stays up even if its lesson closes at once (no 0.1 s flashes)
  rushK: [1.7, 1.45, 1.2], margin: { step: 0.06, max: 0.3, big: 6, stall: 0.5, lead: 10, simK: 2 },   // A10 margin: game 1 judged after every drive: his drive with big+ pts = CPU defense masters (pp / pr) + step, none = - step x stall; their drive held to 0 = CPU offense masters (cp / cr) + step, big+ pts = - step; a lead over `lead` adds a step to both, trailing takes one off; each capped at +-max; simK = stars of sim edge per D of the CPU offense nudge (their simmed drives; SIM_FAIR.cap = 1.2)   // rushK = x the rushers' time to beat your line in tutorial games 1-3 (instant wins / rushK^2); margin = game 1 adapts each quarter: per pts of lead = one step (x step on the CPU's play), capped at max
  slowK: 0.8, slowS: 0.35, tries: 2, accK: 0.6, closeYd: 4, threatYd: 3, tackleYd: 3.5, runHold: 0.3, deepX: 0.6, shortYd: 4, toastS: 4, fairYd: 8, diveYL: 2.5, tiredPlays: 7, toGap: 4, tapMeetS: 3, swYd: 4, debug: false,
  ease: { ids: ['cp'], d: 0.3, games: 3, back: 2 },   // year 2: the CPU passing master (coverage + pass rush vs their throws) capped at D d for his first `games` defense games of year 2 (adaptive only: dynMD), back to the judged value over `back` more
  latch: true, toastMax: 30,   // latch = an open note stays to the whistle (false = closes the moment its trigger ends); toasts stay until the next snap, at least toastS s, never past toastMax s
  runAsk: 2,   // (phase C) plays the "try a run" note shows before the snap while he keeps passing; then it waits in the reminder pool
  remind: { bullet: 6, jump: 6, low: 6, spin: 5, juke: 5, truck: 5, stiff: 5, hurdle: 4, dive: 4, aud: 20, hot: 20, to: 6, out: 12, pocket: 6, pick: 6 }, pickYd: 6,   // (pick = defensive flights near his man without R before its reminder, pickYd = how near)
    // (phase D) chances unused before its one reminder (out = plays after a timed-out lesson / the run note)
  remGap: 3, throwPlays: 8, throwStuckS: 4,   // remGap = plays between two reminders; the throw reminder only in his first throwPlays plays, after a sack with no throw or throwStuckS s in the pocket with no drag
  board: { noteK: 1.3, noteKT: 1.35, ctlUp: { press: 40, drag: 54, key1: 36, circle: 52, swipe: 66, keys: 60, bullet: 40, joystick: 90, dtap: 44, hold: 42 }, ctlH: { press: 134, drag: 150, circle: 210, swipe: 220, dtap: 150, hold: 150 }, keysH: 84, cap: 46, gap: 10, behindYL: 11, losGap: 2, stillSteps: 8, gridX: 40, gridY: 30, topBand: 128, botBand: 70, touchCorner: 330, chkSteps: 54, pulse: 7, ringYd: 0.9, labUp: 34 } };   // (phase B: the coach's board, one home screen spot a play; behindYL = first choice that far behind the QB; losGap = yd (of field) it keeps behind the line; camMove (yd) / camZoom (share) = how far the pre-snap camera may drift before it is placed again, once at rest stillSteps steps; chkSteps = steps the green check stays; noteK / noteKT = the field note's size on a laptop / a phone, on popTipNote's own popK; got = the GOT IT tab's w, h, font, on = px it laps onto the note; ctlUp = px each control reaches above its point, ctlH = the room a finger gesture needs under the note)   // toastS = s the note after a NO on the defense card stays up

// --- unlocks (v0.77 progression part 3: one table decides WHEN each off-field screen / button appears in a ROOKIE franchise)
// id -> { y (franchise year, 1 = the first season), g (year-1 games played) | w (season week) | off (that year's offseason), ev (an event that pulls it forward:
// unlEv(name) sets LEAGUE.unl.ev; no y = the event alone), opt (not needed for 'everything open'; an id = it opens silently once that one is open), card: [title, ONE line, demo k (POP_SCENE), more, coach tip, tip icon] or null (opens silently: it has its own tip / tour) }.
// Order = the order cards show. State per franchise: LEAGUE.unl = { on: {id: 1}, ev: {}, y0 } (made by ftCareer for ROOKIE; none = everything open).
// unlOn(id) = the ONE reader, used at every display site AND its click site. ONE card a home visit (unlWatch, from tourWatch); due ones queue for later visits.
const UNLOCKS = {
  sched:  { y: 1, g: 2, card: null },   // SCHEDULE, standings, weekly awards, credits box, the Post (A13: after game 2, with their own home steps TOUR_STEPS.homeSched; after game 1 the home screen is NEXT GAME + TEAM)
  roster: { y: 1, g: 1, card: ['NEW: ROSTER', 'Meet your players: stars and five skills.', 'uRoster', 'Open ROSTER on the home screen. Each card shows his stars and a five-point shape: one point per skill. A bigger shape is a better player. Moving players around opens up later in your career.', 'Stars sell tickets. Shapes win games.', 'pdHelmets'] },
  upg:    { y: 2, w: 1, ev: 'upg', card: ['NEW: UPGRADES', 'Earned XP grows a player. Spend it here.', 'uUpg', 'Players earn XP in games. When the green arrow shows on ROSTER, open his card and pick a skill to raise. UPGRADE ALL spends every waiting upgrade at once. The gold stars show how high he can grow.', 'Grow the young ones first.', 'pdArrowUp'] },
  goalsW: { y: 1, g: 2, card: ['NEW: WEEKLY GOALS', 'Hit goals each game for bonus credits.', 'uGoals', 'Before kickoff the matchup screen has a GOALS button: goals for this game. Each one you hit pays credits. They are in the pause menu too.', 'Credits buy everything. Chase them.', 'pdClip'] },
  cond:   { y: 1, g: 2, card: ['NEW: CONDITION', 'Tired players play worse. Keep them fresh.', 'cond1', 'The TEAM panel now shows CONDITION. Every game wears your players down. Low condition shrinks ratings and brings injuries. Rest and light practice bring it back.', 'Fresh legs beat big names.', 'pdHourglass'] },
  inj:    { ev: 'inj', opt: 'bench', card: ['NEW: INJURIES', 'Someone got hurt. Start his backup.', 'uInj', "Hurt players sit out for a few weeks. Open his backup's card on ROSTER and press PROMOTE to start him. The injury report after each game lists who is out.", 'Next man up. Always.', 'pdWhistle'] },
  xp:     { y: 2, w: 1, card: null },
  card:   { y: 1, g: 2, card: null },   // A15: the player card's bio, status, KR / HOF ribbons and HIT   // A14: the XP bank shows from the second season (box flip, flights, spending, its tour); XP keeps banking quietly before
  abil:   { y: 1, g: 3, card: null },   // abilities + STAR FACTORS on the card (its "?" popup explains them)
  hc:     { y: 1, off: true, card: ['HEAD COACH!', 'The owner made it official. This team is yours.', 'uHc', 'No more interim tag. The owner liked your first season and hands you the team for good. This offseason is simple: keep or let go of expiring players, hire coordinators, then draft.', 'Build it your way now.', 'pdDoorSign'] },
  retire: { ev: 'retire', opt: true, card: ['RETIREMENTS', 'Old players hang it up. Plan ahead.', 'uRetire', 'Every player has a career pencil. Each year wears it down. When it is a stub, he retires. Draft young players before it happens.', 'Draft his replacement a year early.', 'pdEraser'] },
  trade:  { y: 2, w: 1, o1: true, card: ['NEW: FRONT OFFICE', 'Trades are open. Swap players with any team.', 'uTrade', 'The FRONT OFFICE button is on the home screen. Inside: TRADES with every team in the league, your staff and hiring. Trades shut at the deadline.', 'Sell high on old stars.', 'pdSwap'] },
  prac:   { y: 2, w: 2, card: ['NEW: PRACTICE', 'New on your home screen. Train smarter.', 'prac', 'Open PRACTICE on the home screen to run drills with a unit. Good drills grow players faster. Hard practice costs condition.', 'Practice smart, not long.', 'pdWhistle'] },
  goalsY: { y: 2, w: 3, card: ['NEW: YEARLY GOALS', 'Five big goals for the whole season.', 'uGoals', 'The FRONT OFFICE has a YEARLY GOALS button: five season goals. Hit them for big rewards.', 'The owner is watching.', 'pdTrophy'] },
  bench:  { y: 2, w: 4, card: ['NEW: DEPTH CHART', 'Choose who starts. Bench anyone.', 'uBench', "A player's card has BENCH and PROMOTE now. Bench a tired starter and the next man plays.", 'Rest a star before a big game.', 'pdMagnet'] },
  drop:   { y: 2, w: 5, o1: true, card: ['NEW: DROP', 'Cut a player to open a roster spot.', 'drop', "A player's card has DROP now. He goes to free agency and his pay leaves your cap. You need an open spot to sign someone.", 'Cut dead weight, not depth.', 'pdBin'] },
  fa:     { y: 2, w: 6, card: ['NEW: FREE AGENTS', 'Sign unsigned players any week of the season.', 'sign', 'The FRONT OFFICE has FREE AGENTS now. You need an open roster spot and cap room. Good players go fast.', 'Cheap vets fill holes fast.', 'pdPen'] },
  form:   { y: 2, w: 7, card: ['NEW: FORMATIONS', 'See your men lined up in every formation.', 'form', 'ROSTER can show FORMATION view: your players on the field in every set. Put a man on a spot, or press AUTO and the staff fills it.', 'Your best fit, not your best name.', 'pdBoard'] },
  morale: { y: 2, w: 8, ev: 'morale', card: ['NEW: MORALE', 'Happy players play better. Wins help most.', 'morUD', 'The TEAM panel now shows MORALE. Wins, touchdowns and big plays raise it. Losses and turnovers drop it. High morale lifts every rating a little.', 'Winning fixes everything.', 'pdFlame'] },
  fac:    { y: 2, w: 9, card: ['NEW: FACILITIES', 'New on your home screen. Build it up!', 'uRec', 'FACILITIES is on the home screen: six buildings to upgrade with credits. The Recovery Center gets players back faster, and you can hire trainers now.', 'Medical first. Always.', 'pdCrane'] },
  book:   { y: 2, w: 10, card: ['NEW: PLAYBOOKS', 'Circle plays and your coordinator calls them more.', 'uBook', 'Open a coordinator in the FRONT OFFICE: PLAYBOOK is his binder. Circle plays he should call more. Coordinators learn traits too.', 'Circle what works for you.', 'pdPen'] },
  scouts: { y: 2, w: 11, card: ['NEW: DRAFT BOARD', "Watch next year's rookies all season long.", 'scoutDraft', "The FRONT OFFICE has a DRAFT BOARD now: next year's class, ranked. Hire scouts and they report on the players you pick.", 'Scout the ones you love first.', 'pdBinoc'] },
  battles:{ y: 2, w: 12, card: ['NEW: POSITION BATTLES', 'Two players fight for one job in practice.', 'uBattle', "PRACTICE has more tabs now: BATTLES, the weekly REPORT and the COACHES' OFFICE. The winner of a battle grows.", 'Let the kids compete.', 'pdFist'] },
  deals:  { y: 2, w: 13, card: ['NEW: CONTRACTS', 'Negotiate deals with players and coaches.', 'contract', 'The FRONT OFFICE drawer has tabs now: STAFF, MY CONTRACT and PLAYER DEALS. NEGOTIATE extends a deal before it runs out.', 'Extend stars a year early.', 'pdEnvelope'] },
  shop:   { y: 2, w: 14, card: ['NEW: XP SHOP', 'Spend banked XP on potential and upgrades.', 'xpHalf', "Banked XP buys more potential, a quick upgrade or a better ability on a player's card. TEAM UPGRADES on ROSTER buys roster spots.", 'Potential lasts. Spend it there.', 'pdPiggy'] },
  league: { y: 2, w: 15, card: ['NEW: THE LEAGUE', "Look at any team's roster and coaching staff.", 'uRedact', "The ROSTER and FRONT OFFICE titles are menus now: pick any team. Scout another team's staff to see their secrets.", 'Know your rival.', 'pdBinoc'] },
  hof:    { y: 2, w: 16, card: ['NEW: HALL OF FAME', 'Records, legends and trophies, all in one place.', 'uHof', 'ROSTER has a HALL OF FAME button. Inside are the RECORDS book and your TROPHY ROOM.', 'Break a record. Get a ring.', 'pdTrophy'] },
  poach:  { y: 2, off: true, card: ['NEW: STAFF DEALS', 'Steal coaches. Keep yours from leaving.', 'uPoach', "Other teams can poach your coaches now, and you can poach theirs. Your staff's contracts run out too: extend the ones you want.", 'Pay the good ones early.', 'pdLetter'] },
  extend: { y: 2, off: true, card: ['NEW: LONGER CAREERS', 'Buy an old star one more season.', 'uRetire', "An aging star's card can buy more years on his career pencil. It is not cheap.", 'Only for the great ones.', 'pdClip'] },
};
const UNL_FX = { secs: 3.5, rate: 3 };   // the unlocked button's flash: secs long, rate pulses a second (uiNow + menuMoving only while it runs)
const UNL = { used: false, fx: null, fxT: 0 };   // runtime (never saved): used = this home visit already showed its card; fx = the id that flashes, fxT = when (uiNow)
// unlLive = this franchise is still opening things up; everything is open for VETERAN, COACH NOTES off, old saves (no LEAGUE.unl), scrimmage, online, the tutorial
function unlLive() { const U = LEAGUE && LEAGUE.unl; return !!(U && !U.all && season && !GAMEMODE.side && !tut && !(typeof ONL !== 'undefined' && ONL.on) && !career.unlockAll && SETTINGS.coachNotes !== false && !SETTINGS.notesOff); }
const unlOn = id => !unlLive() || !!LEAGUE.unl.on[id];
const unlFO = () => unlOn('trade') || (unlOn('hc') && !!season && !!season.offseason);   // (the FRONT OFFICE button: with TRADES, or in the first offseason for STAFF & HIRING alone)
const unlDrop = () => unlOn('drop') || !!(season && season.offseason);   // (DROP: always in the offseason, so a full roster never blocks a re-sign or the draft)
const unlPromo = () => unlOn('inj') || unlOn('bench');   // (PROMOTE = start his backup: with the first injury)
const unlYear = () => (LEAGUE.year || 1) - ((LEAGUE.unl && LEAGUE.unl.y0) || 1) + 1;   // (1 = the franchise's first season)
const unlFirstOff = () => unlLive() && unlYear() === 1 && !!season && !!season.offseason;   // (the first offseason: simple, no free agency step, no job offers)
const unlFresh = () => ({ on: {}, ev: {}, y0: LEAGUE.year || 1 });
function unlEv(name) { const U = LEAGUE && LEAGUE.unl; if (U && !U.ev[name]) U.ev[name] = 1; }   // (an event happened: the unlocks waiting on it are due)
function unlDue(id) {   // its time has come (or its event happened): shown at the next home visit with no card yet
  const U = LEAGUE.unl, e = UNLOCKS[id]; if (!e || U.on[id]) return false;
  if (e.ev && U.ev[e.ev]) return true;
  if (e.o1 && season && season.offseason) return true;   // (opens with the first offseason, whatever its week)
  if (e.y == null) return false;
  const yr = (LEAGUE.year || 1) - (U.y0 || 1) + 1;
  if (yr !== e.y) return yr > e.y;
  if (!season) return false;
  if (e.off) return !!season.offseason;
  if (season.offseason) return true;
  if (e.g != null) return unlGames() >= e.g;
  return season.week >= e.w;
}
function unlGames() { return (LEAGUE.unl && LEAGUE.unl.gp) || 0; }   // (your games in this franchise so far: a new franchise steps in at the last week, so year 1 is one game plus any playoffs)
function unlGameDone() { const U = LEAGUE && LEAGUE.unl; if (U && !GAMEMODE.side) U.gp = (U.gp || 0) + 1; }   // (from seasonGameDone / poGameDone: played or simmed)
function unlNext() { for (const id in UNLOCKS) if (unlDue(id)) return id; return null; }

// --- achievements (tunables; the engine, the list and the sticker page live in 11's // --- achievements)
const ACH_KEY = 'pocketPasser.achv';   // one list for the whole account: plain JSON, never in STORE_PACK, never touched by leagueReset / careerReset / slot loads
const ACH = {
  v: 1, toastMs: 3600, snd: 'bell', sndV: 0.6,   // (the unlock strip at the final whistle: how long one shows, its cue through sndRec)
  minThrows: 15, perfect: 158.3, qualPa: 250, kMin: 15,   // (a perfect / no-incompletion game needs this many throws; a no-pick season this many; a no-miss kicker this many tries)
  n: {   // thresholds: a list = bronze / silver / gold steps of ONE sticker (only the top step unlocks anything), a number = a single sticker
    passYd: [400, 450, 500], passTd: [5, 6, 7], dual: [300, 100], rushYd: [150, 175, 200], rushTd: [4, 5, 6], allP: [100, 100], longRun: [80, 90, 99],
    recYd: [150, 175, 200], catches: [10, 12, 15], recTd: [3, 4, 5], longTd: 99, sacks: [3, 4, 5], picks: [3, 4, 5], under: 100, fgLong: [50, 55, 60], fgs: [5, 6, 7],
    pts: [50, 60, 70], yds: [600, 700, 800], winBy: [40, 50, 60], comeback: [21, 24, 28],
    qbRush: [75, 100, 150], teYd: [100, 125, 150], rbRec: [75, 100, 125], tackles: [10, 13, 16], teamSacks: [5, 7, 9], takeaways: [3, 4, 5], recs100: [2, 3, 4], rec100: 100,
    sPassYd: [4000, 4500, 5000], sPassTd: [40, 45, 50], sRushYd: [1500, 1750, 2000], sRecYd: [1400, 1600, 1800], sCatch: [100, 115, 130], sSacks: [15, 17, 20], sWins: [10, 12, 13],
    sQbRush: [500, 750, 1000], sRushTd: [15, 18, 22], sRecTd: [12, 15, 18], sPicks: [6, 8, 10], sTackles: [100, 120, 140], sPts: [400, 475, 550],
    wins: [10, 50, 100], bowls: [1, 2, 3], careerPt: [300, 400, 500], careerCy: [10000, 13000, 16000], teams: 3,
    careerPy: [30000, 45000, 60000], careerRy: [8000, 11000, 14000], careerRec: [600, 800, 1000], careerSk: [75, 100, 150], careerRt: [60, 90, 120], careerKp: [800, 1100, 1400],
    benchWin: [1, 2, 3], benchBy: 14, benchQb: [250, 325, 400], benchRb: [100, 125, 150], benchYds: [350, 450, 550], benchRun: [3, 6, 10],   // (benchWin steps: a win / by benchBy / a playoff win)
    diff: [1, 2, 3],   // (a difficulty sticker's steps = achDiffStep: the middle preset / one above / the top)
    hc: [3, 4, 5], oc: [3, 4, 5], dc: [3, 4, 5], side: [3, 4, 5],
  },
  diffStep: { NORMAL: 1, HARD: 2, EXTREME: 2, UNFAIR: 3 },   // (presets that earn a difficulty step: below NORMAL, custom and adaptive earn none)
  pay: [0, 1, 2, 3], paySingle: 2, paySecret: 3,   // (credits a CAREER sticker pays the Career that earned it: a tier's step, a single, a secret; once per account per step: A.pay)
  // CAREER thresholds: a list = bronze / silver / gold, by position where the stat differs (pos -> list)
  car: {
    gmYd: { QB: [250, 350, 450], WR: [100, 150, 200], RB: [100, 150, 200] }, gmTd: { QB: [3, 4, 5], WR: [2, 3, 4], RB: [2, 3, 4] }, gmCatch: { QB: [20, 25, 30], WR: [6, 9, 12], RB: [6, 9, 12] },
    gmLegs: [40, 70, 100], gmLong: [50, 75, 90], gmBreak: [3, 5, 7], gmBlock: [1, 2, 3], gmThird: [3, 5, 7], gmGrade: [82, 87, 93], gmComeback: [14, 21, 28],
    cleanQb: 10, cleanWr: 6, five: 5,
    ssnYd: { QB: [3000, 4000, 5000], WR: [800, 1200, 1600], RB: [1000, 1400, 1800] }, ssnTd: { QB: [25, 35, 45], WR: [8, 12, 16], RB: [8, 12, 16] },
    ssnGpa: [77, 82, 87], ssnWeek: [1, 3, 6], ssnPlayoff: [1, 2, 3], ssnStreak: [4, 8, 12], ssnFull: 2,   // (ssnFull = games a full season may miss)
    carYd: { QB: [15000, 30000, 50000], WR: [4000, 8000, 12000], RB: [4000, 8000, 12000] }, carWins: [10, 50, 100], carYears: [3, 7, 12], carBowls: [1, 2, 3], carMvps: [1, 2, 3], carRec: [1, 2, 3],
    stRate: [3, 4, 5], stAttr: [1, 3, 5], stLit: [1, 10, 50], stPerk: [3, 6, 8], stXp: [900, 2300, 4300], stRook: 4, stAnim: [1, 3, 8], stCel: [5, 10, 16],
    plTrust: [1, 3], plBook: [1, 5, 20], plFree: [1, 5, 15], plHot: [1, 5, 15], plDrill: [5, 20, 50], plReps: [4, 10, 17], plCheer: [1, 10, 25], plKr: [75, 125, 175],
  },
  groups: ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'],   // (one 5-star starter sticker each + the collection)
  cats: { fr: 'FRANCHISE', car: 'CAREER' },   // (category -> binder tab: ONLINE / CAREER are later rows of ACH_DEFS with their own cat)
  tabs: { fr: ['GAME', 'SEASON', 'LEGACY', 'STARS', 'COACH', 'SECRET'], car: ['GAME', 'SEASON', 'LEGACY', 'STARS', 'PLAYER', 'SECRET'] },   // (each binder tab's own row of tabs)
};
// coach creator unlocks: [face field, value (an appended option; xt = its bit), achievement]: only the top step of a tiered sticker unlocks
const ACH_GEAR = [['hat', 7, 'bowls'], ['hat', 8, 'blizWin'], ['hat', 9, 'offStars'], ['hs', 3, 'wins'], ['fit', 7, 'stormWin'],
  ['xt', 16, 'hcStars'], ['xt', 32, 'bowls'], ['xt', 64, 'defStars'], ['xt', 128, 'teams3'], ['xt', 256, 'draft1'], ['xt', 512, 'trade1'],
  ['xt', 1024, 'benchWin'], ['xt', 2048, 'benchBowl']];
const ACH_XT_NAMES = { 16: 'GOLD WHISTLE', 32: 'CHAMPION RING', 64: 'TOWEL CLIPBOARD', 128: 'SUITCASE PIN', 256: 'RED PENCIL', 512: 'SHOULDER PHONE', 1024: 'CLIPBOARD OF BACKUPS', 2048: 'SUBSTITUTE LANYARD' };
const ACH_HAT_BASE = { 7: 2, 8: 5, 9: 3 }, ACH_HS_BASE = { 3: 1 }, ACH_FIT_BASE = { 7: 1 }, ACH_PONCHO = '#f2d43a';   // (the look each new option is drawn over)

// --- touch gestures
// The phone's moves as 14's swipe handlers read them: one table for every controls list, KEYS row, lesson note and hand demo (here, not beside SWIPE
// in 14: 08 and 12 build their lists at load). Ids are the lesson ids where a lesson exists. short = the label, how = the controls-list line,
// say = the coach's line, demo = coldPrompt's picture, dir = its stroke (fwd / back = toward / away from the end zone, at = toward the runner),
// codes = the keys the gesture sends where a rehearsal waits for other than the laptop's.
const TOUCH_GESTURES = {
  spin:      { short: 'Circle', how: 'Spin move', say: 'Circle to spin away', demo: 'circle' },
  juke:      { short: 'Swipe up/down', how: 'Juke that way', say: 'Swipe up or down to juke', demo: 'swipe', dir: 'up' },
  jab:       { short: 'Zig-zag', how: 'Jab juke: fake one way, cut the other' },
  truck:     { short: 'Hold still', how: 'Truck: run over tacklers (looser ball)', say: 'Hold a still finger to truck', demo: 'hold' },
  stiff:     { short: 'Swipe back', how: 'Stiff arm: keep your finger down to hold it', say: 'Swipe back to stiff arm', demo: 'swipe', dir: 'back' },
  hurdle:    { short: 'Double tap', how: 'Hurdle a diving tackler', say: 'Double tap to hurdle', demo: 'dtap' },
  dive:      { short: 'Swipe fwd', how: 'Dive forward (QB: slide)', say: 'Swipe forward to dive', demo: 'swipe', dir: 'fwd' },
  showboat:  { short: 'Triple tap', how: 'Showboat: keep tapping to keep it going. Slower, and the ball is much looser' },
  celebrate: { short: 'Double tap', how: 'After the whistle: your player celebrates, when he has one ready' },
  fair:      { short: 'Stick back', how: 'Kneel for a touchback or fair catch on a kick' },
  letGo:     { short: 'Swipe fwd', how: 'Punt in the air: let it go, the punt bounces where it will' },
  step:      { short: 'Swipe fwd', how: 'Step up in the pocket' },
  lob:       { short: 'Double tap', how: 'Lob or bullet' },
  jump:      { short: 'Swipe up', how: 'Jump / high-point it (near the sideline: a toe tap attempt)', say: 'High ball? Swipe up', demo: 'swipe', dir: 'up' },
  low:       { short: 'Swipe down', how: 'Dive catch: lay out for it, sure hands in traffic', say: 'Low ball? Swipe down', demo: 'swipe', dir: 'down' },
  yac:       { short: 'Swipe fwd', how: 'Catch and run at full speed (a little riskier when covered)', say: 'Wide open? Swipe forward', demo: 'swipe', dir: 'fwd' },
  one:       { short: 'Swipe back', how: 'One-handed catch (bigger radius, more drops)', say: 'Swipe back: one hand', demo: 'swipe', dir: 'back' },
  d1:        { short: 'Tap a man', how: 'Switch to him', say: 'Tap a defender to switch', demo: 'press' },
  d2:        { short: 'Swipe at him', how: 'Hit stick: big hit, can whiff', say: 'Swipe at the runner to hit', demo: 'swipe', dir: 'at' },
  d3:        { short: 'Swipe up', how: 'Jump for the ball: time it to arrive with it', say: 'Swipe up to intercept', demo: 'swipe', dir: 'up' },
  d4:        { short: 'Swipe down', how: 'Dive tackle from a few yards off', say: 'Swipe down to dive tackle', demo: 'swipe', dir: 'down' },
  rush:      { short: 'Swipe up/down', how: 'Lineman or blitzer: swim past your blocker (a circle spins off)', say: 'Swipe up or down to swim', demo: 'swipe', dir: 'up', codes: ['ArrowUp', 'ArrowDown', 'KeyR'] },
};
for (const id in TOUCH_GESTURES) { const G = TOUCH_GESTURES[id]; G.lab = G.short.toUpperCase(); G.try = 'TRY IT: ' + G.short; }
