// 刚好打完的那一下网络断了：回来以后一定要结束，不可以全部人停在 0:00（t_shoot 的 end / fin 没有顾到的游戏）
//   node test/t_aubug_end.js [游戏+游戏]（不可以用逗号，run_all 会拆开）
const { boot, client, sleep, done } = require('./lib');
const only = (process.argv[2] || '').split('+').filter(Boolean); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const CASES = {
  hook: { sig: 'ph,round', setup: st => { st.g.ph = 'play'; }, all: () => { window.__party.x('GOU').R_TIME = 7; } },
  hookdie: { game: 'hook', sig: 'ph,round', setup: st => { st.g.ph = 'play'; }, guest: 1, hit: () => { window.__party.x('gou').me.hp = 0; } },
  shoot: { long: 1, sig: 'ph', setup: st => { st.g.dur = 5; } },
  snake: { long: 1, sig: 'ph', setup: st => { st.g.dur = 5; } },
  tug: { long: 1, sig: 'ph', setup: st => { st.g.dur = 8; } },
  draw: { long: 1, sig: 'ph', setup: st => { st.g.ph = 'draw'; st.g.word = '猫'; st.g.dur = 8; } },
  zap: { sig: 'ph', setup: st => { st.g = { mode: 'solo', ids: st.g.ids, seed: 5, ph: 'play', go: Date.now(), ps: {}, rank: [] }; }, all: () => { window.__party.x('ZP').PRACT = 5; } },
  taxi: { sig: 'ph', setup: st => { st.g.len = 8; st.g.lives = 99; } },
  boat: { sig: 'ph', setup: st => { st.g.tl = 9; st.g.lives = 99; } },
  tilt: { sig: 'ph', setup: st => { st.g.tl = 9; st.g.lives = 99; } },
  imp: { sig: 'ph', setup: st => { st.g.ph = 'meet'; st.g.meet = { by: st.g.ids[0], body: null, at: Date.now(), end: Date.now() + 8000 }; st.g.votes = {}; } },
  charades: { sig: 'ph', setup: st => { st.g.ph = 'go'; st.g.word = '猫'; st.g.end = Date.now() + 8000; } },
  chairs: { sig: 'ph,round', setup: st => { st.g.ph = 'grab'; st.g.seats = [st.g.alive[0]]; st.g.at = Date.now() + 2000; } },
  impout: { game: 'imp', sig: 'ph,round', setup: st => { st.g.ph = 'eject'; st.g.eject = { skip: true }; st.g.ejAt = Date.now() + 3000; } },
};
(async () => {
  const srv = await boot({ lat: 60 });
  for (const [k, C] of Object.entries(CASES)) {
    if (only.length && !only.includes(k)) continue;
    const h = await client('Jia'), code = (await h.st()).code, g = await client('小红', { room: code }); await until(async () => (await h.st()).players.length === 2, 8000);
    const all = [h, g], ids = []; for (const c of all) ids.push(await c.ev(() => window.__party.me.id));
    if (C.all) for (const c of all) await c.ev(C.all);
    await h.ev(([game, ids, f]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); st.game = game; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES')[game].start(st, ids) || st.g; eval('(' + f + ')')(st); }), [C.game || k, ids, C.setup.toString()]);
    await sleep(k === 'hookdie' ? 6000 : 4000);
    const who = C.guest ? g : h, real = () => srv.db.ndg_rooms.find(r => r.code === code).state; /* 看服务器那一份：手机自己会先画还没存到的 */ let block = true, hit = 0;
    for (const c of all) await c.page.route('**/db', q => { const d = q.request().postData() || ''; if (block && d.includes('"op":"update"') && d.includes('ndg_rooms')) { hit++; return q.abort(); } return q.continue(); }); // 假的数据库走 /db。大家同一个 Wi-Fi，断就一起断：只断房主的话，有些游戏别人会代交，看不出来
    const sig = s => C.sig.split(',').map(f => s.g[f]).join('/') + (C.hit ? '/' + Object.keys(s.g.dead || {}).length : ''), s0 = sig(real());
    if (C.hit) await who.ev(C.hit);
    await until(async () => hit > 0, 15000); await sleep(C.long ? 18000 : 9000); /* long：房主没交的话，别人 6 秒后会代交；断久一点，两个人都送不出去 */ const mid = sig(real()); block = false;
    say(k + ': setup, the save at the end really failed', hit > 0 && mid === s0, `${hit} blocked, ${s0} -> ${mid}`);
    const ok = await until(async () => { const s = sig(real()); return s !== mid && s; }, 15000); await sleep(1200); const see = []; for (const c of all) see.push(sig(await c.st()));
    say(k + ': the network is back, the game goes on for everyone', !!ok && see.every(s => s !== mid), `${mid} -> ${ok || sig(real())}, phones ${see}`);
    for (const c of all) await c.page.context().close();
  }
  const errs = await done(); say('no page errors', !errs.length, errs.slice(0, 5).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', String(e).slice(0, 200)); process.exit(1); });
