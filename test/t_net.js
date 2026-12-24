// 📶 网络抖一下：按了的动作不会丢、不会做两次、不会卡死；真的断了就讲一次人话、画面退回去。线上旧版会丢 / 会卡 = FAIL
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 8000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(80); } return v; };
(async () => {
  await boot({ lat: 30 }); const h = await client('Jia'), code = (await h.st()).code, a = await client('小明', { room: code }), id = await a.ev(() => window.__party.me.id); await until(async () => (await h.st()).players.length === 2); await sleep(500);
  let mode = '', n = 0; const seen = [];
  await a.page.route('**/db', async r => { let q = {}; try { q = JSON.parse(r.request().postData()); } catch {} if (q.op !== 'update' || q.table !== 'ndg_rooms' || !mode) return r.fallback(); n++; seen.push(mode + n);
    if (mode === 'two') return n <= 2 ? r.abort() : r.fallback(); if (mode === 'lost') { if (n === 1) { await r.fetch(); return r.abort(); } return r.fallback(); } if (mode === 'hang') return n === 1 ? undefined : r.fallback(); if (mode === 'dead') return r.abort(); return r.fallback(); });
  await a.ev(() => { window.__t = []; const f = window.__party.fx, o = f.toast; f.toast = t => { window.__t.push(String(t)); return o(t); }; });
  const add = () => a.ev(i => { const t0 = performance.now(); return window.__party.save(st => { st.tst = (st.tst || 0) + 1; }).then(ok => ({ ok, ms: Math.round(performance.now() - t0) })); }, id), val = async () => (await h.st()).tst || 0, toasts = () => a.ev(() => window.__t.splice(0));
  mode = 'two'; n = 0; let r = await add(); mode = ''; await sleep(400); say('two failed tries in a row: the tap still lands', r.ok && (await val()) === 1, JSON.stringify([r, await val(), await toasts()]));
  const v0 = await val(); mode = 'lost'; n = 0; r = await add(); mode = ''; await sleep(400); say('saved but the answer got lost: counted once', r.ok && (await val()) === v0 + 1, JSON.stringify([r, v0, await val()])); await toasts();
  const v1 = await val(); mode = 'hang'; n = 0; r = await Promise.race([add(), sleep(12000).then(() => ({ ok: 'stuck' }))]); mode = ''; await sleep(400); say('one request never answers: goes on by itself', r.ok === true && (await val()) === v1 + 1, JSON.stringify(r));
  if (r.ok === 'stuck') { await a.page.reload(); await sleep(1500); await a.ev(() => { window.__t = []; const f = window.__party.fx, o = f.toast; f.toast = t => { window.__t.push(String(t)); return o(t); }; }); } await toasts();
  const v2 = await val(); mode = 'dead'; n = 0; r = await add(); const r2 = add(); const back = await a.ev(() => window.__party.state().tst || 0); await r2; const tt = await toasts(); mode = ''; await sleep(500);
  say('no network at all: told once, in plain words', r.ok === false && tt.length === 1 && !/fetch|Error|存不进去/.test(tt[0]), JSON.stringify(tt)); say('and nothing was half done', (await val()) === v2 && (await a.ev(() => window.__party.state().tst || 0)) === v2, back);
  // 刚好排在另一个存档后面也不可以被丢掉（以前会没声没息不见）
  a.ev(() => { window.__party.save(st => { st.tst2 = 1; }); }); r = await add(); await sleep(300); say('network back: works at once', r.ok && (await val()) === v2 + 1);
  // 按开始的那一秒，小明刚好闪断
  await h.ev(() => window.__party.lobby.pickGame('c4')); await sleep(300); const url = a.page.url(); await a.page.goto('about:blank'); await sleep(1200); await h.ev(() => window.__party.lobby.start()); await sleep(400); const s = await h.st();
  say('start while his phone blinks: he is still in the game', s.phase === 'play' && (s.g.p || s.g.ids || []).includes(id), JSON.stringify(s.g.p || s.g.ids)); await a.page.goto(url); say('and he comes back into it', await until(async () => a.has('.c4b')));
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e.filter(x => !/Failed to fetch|ERR_/.test(x))));
})().catch(e => { console.error(e); process.exit(1); });
