// Paper Passer service worker: network first, falls back to the cache, so a changed index.html is never stale while online. Installing downloads every file of
// the build into that build's own cache, all or nothing, so offline always has one whole game (make-site.ps1 fills BUILD and FILES in; in the project they are
// empty and only what was fetched is kept). Activate deletes only old 'paper-passer-' caches: Paper Passer College
// shares the github.io origin (and its Cache Storage) and keeps its own 'ppcollege-' caches.
const BUILD = '83d3cd260b01';
const FILES = ['audio/approve.mp3', 'audio/ballsnap.mp3', 'audio/bell.mp3', 'audio/boulder.mp3', 'audio/btn.mp3', 'audio/card.mp3', 'audio/catch_body1.mp3', 'audio/catch_body2.mp3', 'audio/clang.mp3', 'audio/classroom.mp3', 'audio/click.mp3', 'audio/clips.js', 'audio/coin.mp3', 'audio/crack.mp3', 'audio/crowd_applause.mp3', 'audio/crowd_bed.mp3', 'audio/crowd_boo_long.mp3', 'audio/crowd_boo1.mp3', 'audio/crowd_boo2.mp3', 'audio/crowd_chant.mp3', 'audio/crowd_chant_rise.mp3', 'audio/crowd_chant_surge.mp3', 'audio/crowd_chant2.mp3', 'audio/crowd_cheer1.mp3', 'audio/crowd_cheer2.mp3', 'audio/crowd_cheer3.mp3', 'audio/crowd_gasp1.mp3', 'audio/crowd_gasp2.mp3', 'audio/crowd_groan1.mp3', 'audio/crowd_groan2.mp3', 'audio/crowd_happy.mp3', 'audio/crowd_ohh.mp3', 'audio/crowd_pop.mp3', 'audio/crowd_restless.mp3', 'audio/crowd_restless2.mp3', 'audio/crowd_road.mp3', 'audio/crowd_stunned.mp3', 'audio/crowd_td.mp3', 'audio/crowd_tense.mp3', 'audio/crowd_thin.mp3', 'audio/crowd_thin2.mp3', 'audio/crowd_wall.mp3', 'audio/crumple.mp3', 'audio/dream.mp3', 'audio/endwhistle.mp3', 'audio/eraser.mp3', 'audio/fingersnap.mp3', 'audio/flip.mp3', 'audio/folder.mp3', 'audio/ground.mp3', 'audio/heartbeat.mp3', 'audio/highfive.mp3', 'audio/hit_block1.mp3', 'audio/hit_block2.mp3', 'audio/hit_block3.mp3', 'audio/hit_crack.mp3', 'audio/hit_cut1.mp3', 'audio/hit_cut2.mp3', 'audio/hit_dive.mp3', 'audio/hit_glance1.mp3', 'audio/hit_glance2.mp3', 'audio/hit_ko1.mp3', 'audio/hit_ko2.mp3', 'audio/hit_line1.mp3', 'audio/hit_line2.mp3', 'audio/hit_pancake_a.mp3', 'audio/hit_pancake_b.mp3', 'audio/hit_punch1.mp3', 'audio/hit_punch2.mp3', 'audio/hit_reg1.mp3', 'audio/hit_reg2.mp3', 'audio/hit_slide.mp3', 'audio/hit_stick1.mp3', 'audio/hit_stick2.mp3', 'audio/hit_stick3.mp3', 'audio/hit_stick4.mp3', 'audio/hit_stick5.mp3', 'audio/hit_stick6.mp3', 'audio/hit_stick7.mp3', 'audio/hit_stiff1.mp3', 'audio/hit_stiff2.mp3', 'audio/hit_truck1.mp3', 'audio/hit_truck2.mp3', 'audio/hitcrack.mp3', 'audio/laugh.mp3', 'audio/laugh2.mp3', 'audio/laugh3.mp3', 'audio/locked.mp3', 'audio/marker.mp3', 'audio/music_menu1.mp3', 'audio/notes.mp3', 'audio/pen.mp3', 'audio/pencil.mp3', 'audio/phone.mp3', 'audio/press.mp3', 'audio/rain.mp3', 'audio/register.mp3', 'audio/riser.mp3', 'audio/scratch.mp3', 'audio/shush.mp3', 'audio/shush2.mp3', 'audio/shutter.mp3', 'audio/smack.mp3', 'audio/splash.mp3', 'audio/stamp.mp3', 'audio/steps_grass.mp3', 'audio/steps_wet.mp3', 'audio/steps_wet2.mp3', 'audio/sticker.mp3', 'audio/swoosh.mp3', 'audio/tap.mp3', 'audio/tear.mp3', 'audio/thud.mp3', 'audio/thunder1.mp3', 'audio/thunder2.mp3', 'audio/thunder3.mp3', 'audio/tick.mp3', 'audio/uncrumple1.mp3', 'audio/uncrumple2.mp3', 'audio/upgrade.mp3', 'audio/whistle.mp3', 'audio/whoosh1.mp3', 'audio/whoosh2.mp3', 'audio/wind.mp3', 'audio/yell.mp3', 'fonts/OFL.txt', 'fonts/PatrickHand-Regular.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'images/league-wk13.js', 'images/logos.png', 'index.html', 'js/00-text.js', 'js/01-tuning.js', 'js/02-shows-sound.js', 'js/03a-records-data.js', 'js/03-setup-stats.js', 'js/04-passing.js', 'js/05b-tackle.js', 'js/05c-contact.js', 'js/05-offense-defense.js', 'js/06-flight-ai-loop.js', 'js/07-drawing.js', 'js/08-kicking.js', 'js/09-season.js', 'js/10-screens.js', 'js/11-cards-trades.js', 'js/12-modes-settings.js', 'js/13-post-online.js', 'js/14-career-input.js', 'js/15-coldopen.js', 'js/17-player-career.js', 'js/18-anim-data.js', 'js/19-workshop.js', 'lib/peerjs.min.js', 'manifest.json'];
const CACHE = 'paper-passer-' + BUILD;
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('paper-passer-')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.headers.has('range')) {   // (audio range requests: network, else sliced from the cache so offline audio never stalls)
    e.respondWith(fetch(r).then(res => { if (res.ok) { try { e.waitUntil(cacheWhole(r.url)); } catch (x) { cacheWhole(r.url); } } return res; }).catch(() => cachedRange(r)));
    return;
  }
  e.respondWith(fetch(r).then(res => {
    if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
const wholeBusy = new Set();
async function cacheWhole(url) {   // a ranged file (audio made with new Audio) is never cached by its 206 answers: fetch the whole file once so cachedRange has a copy offline
  if (wholeBusy.has(url)) return;
  wholeBusy.add(url);
  try {
    const c = await caches.open(CACHE);
    if (await c.match(url, { ignoreSearch: true })) return;
    const res = await fetch(url);
    if (res.ok && res.status === 200) await c.put(url, res);
  } catch (x) {} finally { wholeBusy.delete(url); }
}
async function cachedRange(r) {   // a 206 built from the cached whole file
  const m = await caches.match(r.url, { ignoreSearch: true });
  if (!m) return Response.error();
  const buf = await m.arrayBuffer(), mt = /bytes=(\d*)-(\d*)/.exec(r.headers.get('range') || '') || [];
  const a = mt[1] ? +mt[1] : 0, b = mt[2] ? Math.min(+mt[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': m.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${buf.byteLength}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
