// 🏠 大厅只剩断线的旧名字、没有房主：新来的人要进得去、当得了房主。翻牌记忆回大厅以后不可以还在翻。对决同分 = 一样的奖牌
// 只跑一段：node test/t_aubugc_room.js ghost（或 mem、cup）
const { boot, client, sleep, done } = require('./lib'), ONLY = (process.argv[2] || 'ghost+mem+cup').split('+'); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : typeof x === 'string' ? x : JSON.stringify(x)); if (!ok) bad++; };
const until = async (f, ms = 12000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; }, id = c => c.ev(() => window.__party.me.id);
(async () => {
  const srv = await boot({ lat: 30 });
  if (ONLY.includes('ghost')) for (const n of [3, 12]) {
    const a = await client('旧房主', { hall: 1 }), ia = await id(a); await a.ev(n => window.__party.save(st => { for (let i = 1; i < n; i++) st.players.push({ id: 'old' + i, name: '旧' + i, chips: 100 }); }), n); for (let i = 1; i < n; i++) srv.db.ndg_players.push({ code: 'HALL', pid: 'old' + i, name: '旧' + i }); await until(() => srv.db.ndg_rooms.some(r => r.code === 'HALL' && r.state.players.length === n)); await a.page.context().close(); await sleep(500);
    const b = await client('新来的', { hall: 1 }), ib = await id(b), t0 = Date.now(); say(`${n} old names, nobody online: the new one becomes host by himself`, !!(await until(async () => { const s = await b.st(); return s.hostId === ib && s.players.some(p => p.id === ib); }, 24000)), [Date.now() - t0, (await b.st()).players.length, (await b.st()).hostId === ia]);
    const c = await client('第二个', { hall: 1 }), ic = await id(c); say(`${n} old names: the next one gets in too`, !!(await until(async () => (await b.st()).players.some(p => p.id === ic), n < 12 ? 9000 : 80000))); say('one host, both agree', (await c.st()).hostId === ib && (await b.st()).players.length <= 12); await b.page.context().close(); await c.page.context().close(); srv.db.ndg_rooms.length = 0; srv.db.ndg_players.length = 0; await sleep(300);
  }
  if (ONLY.includes('ghost')) { // 两个新的一起进来：只有一个房主
    const a = await client('旧房主', { hall: 1 }); await a.ev(() => window.__party.save(st => { st.players.push({ id: 'old1', name: '旧1', chips: 100 }); })); await sleep(400); await a.page.context().close(); const [b, c] = await Promise.all([client('左', { hall: 1 }), client('右', { hall: 1 })]), ib = await id(b), ic = await id(c);
    say('two new ones at the same time: one host, both on the list', !!(await until(async () => { const x = await b.st(), y = await c.st(); return x.hostId === y.hostId && [ib, ic].includes(x.hostId) && [ib, ic].every(i => x.players.some(p => p.id === i) && y.players.some(p => p.id === i)); }, 30000))); await b.page.context().close(); await c.page.context().close();
  }
  if (ONLY.includes('mem')) {
    const h = await client('Jia'), er = []; h.page.on('pageerror', e => er.push(String(e))); await h.click('#bot', 300); await h.ev(() => window.__party.lobby.pickGame('memory')); await h.ev(() => window.__party.lobby.start()); await until(async () => (await h.st()).phase === 'play' && (await h.st()).g.cards);
    await h.ev(() => window.__party.save(st => { const g = st.g, a = 0, b = g.cards.findIndex((c, i) => i && c !== g.cards[0]); g.open = [a, b]; })); await sleep(300); await h.ev(() => window.__party.lobby.toLobby()); await sleep(2200); say('two cards open, back to the lobby: no hidden error', !er.length && (await h.st()).phase === 'lobby', er); await h.page.context().close();
  }
  if (ONLY.includes('cup')) {
    const h = await client('Jia'), code = (await h.st()).code, b = await client('小红', { room: code }), c = await client('小明', { room: code }), ids = [await id(h), await id(b), await id(c)]; await until(async () => (await h.st()).players.length === 3);
    await h.ev(ids => window.__party.save(st => { st.cup = { games: ['eye', 'fruit'], i: 1, score: { [ids[0]]: 5, [ids[1]]: 5, [ids[2]]: 3 }, done: true, fin: false, n0: Date.now() }; }), ids); await until(() => h.has('.cup-list .cup-r')); const m = await h.ev(() => [...document.querySelectorAll('.cup-list .cup-r')].map(e => e.querySelector('i').textContent + e.querySelector('b').textContent)); say('same score = same medal', m.join() === '🥇5,🥇5,🥉3', m);
  }
  const errs = (await done()).filter(x => !/Failed to fetch|ERR_INTERNET/.test(x)); say('no page errors', !errs.length, errs.slice(0, 4).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', String(e).slice(0, 300)); process.exit(1); });
