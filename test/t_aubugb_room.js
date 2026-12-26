// 🏠 房间名单和房主：大厅满了要讲清楚；抢房主的倒数不看别人手机的时间；刚请出去的人不可以被旧名单加回来；对决模式连按「下一场」不可以跳过一场
// 只跑一段：node test/t_aubugb_room.js hall（或 clock、kick、cup）
const { boot, client, sleep, done } = require('./lib'), ONLY = (process.argv[2] || 'hall+clock+kick+cup').split('+'); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : typeof x === 'string' ? x : JSON.stringify(x)); if (!ok) bad++; };
const until = async (f, ms = 12000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const id = c => c.ev(() => window.__party.me.id), txt = c => c.ev(() => document.body.innerText), close = async cs => { for (const c of cs) await c.page.context().close(); };
(async () => {
  const srv = await boot({ lat: 40 });
  if (ONLY.includes('hall')) {
    const a = await client('房主', { hall: 1 }), b = await client('小明', { hall: 1 }); await until(async () => (await a.st()).players.length === 2);
    await a.ev(() => window.__party.save(st => { for (let i = 0; i < 10; i++) st.players.push({ id: 'bot' + i, name: '电脑' + i, chips: 100, bot: true }); })); await until(async () => (await b.st()).players.length === 12);
    const c = await client('第十三', { hall: 1 }), ic = await id(c), told = await until(async () => /满/.test(await txt(c)), 16000);
    say('hall has 12: number 13 is told it is full', !!told, { t: (await txt(c)).slice(0, 160), inn: (await a.st()).players.some(p => p.id === ic) }); say('and is not left on the list', !srv.db.ndg_players.some(r => r.pid === ic));
    say('the 12 stay', (await a.st()).players.length === 12); await a.ev(() => window.__party.save(st => { st.players = st.players.filter(p => p.id !== 'bot9'); })); await c.click(await c.has('#join') ? '#join' : '#hall'); say('one place free: gets in', !!(await until(async () => (await a.st()).players.some(p => p.id === ic)))); await sleep(9000); say('and stays', (await a.st()).players.some(p => p.id === ic) && !!(await c.st()));
    // 房主也不在的时候不可以把人赶走（不然没有人进得来）
    await a.ev(() => window.__party.save(st => { st.players.push({ id: 'bot9', name: '电脑9', chips: 100, bot: true }); })); await sleep(600); await close([a]); const d = await client('第十四', { hall: 1 }); await sleep(3000); say('host just left: a new one is not thrown out', !!(await d.st())); await close([b, c, d]);
  }
  if (ONLY.includes('clock')) for (const [nm, off] of [['one minute fast', 60000], ['one minute slow', -60000]]) {
    const h = await client('Jia', { init: `{ const D = Date.now; Date.now = () => D() + ${off}; }` }), code = (await h.st()).code, b = await client('小红', { room: code }), c = await client('小明', { room: code }), ib = await id(b); await until(async () => (await h.st()).players.length === 3);
    const t0 = Date.now(); await b.ev(() => window.__party.lobby.requestHost()); say(`host phone ${nm}: still asked`, !!(await until(() => h.has('.hreq.host'), 3000))); const n = await h.ev(() => +(document.querySelector('.hrLeft') || {}).textContent); say(`host phone ${nm}: counts down from 10`, n >= 6 && n <= 10, n);
    if (off > 0) { await h.ev(() => window.__party.lobby.answerHost(false)); await sleep(12000); say('said no: stays host', (await c.st()).hostId !== ib); }
    else { say('no answer: the other one is host after 10 s', !!(await until(async () => (await c.st()).hostId === ib, 14000)) && Date.now() - t0 > 9000, Date.now() - t0); }
    await close([h, b, c]);
  }
  if (ONLY.includes('kick')) {
    const h = await client('Jia'), code = (await h.st()).code, b = await client('小红', { room: code }), c = await client('小明', { room: code }), ib = await id(b); await until(async () => (await h.st()).players.length === 3); await sleep(800);
    let arm = 1; await h.page.route('**/db', async r => { const q = r.request().postData() || ''; if (arm && /"op":"select"/.test(q) && /ndg_players/.test(q)) { arm = 0; const x = await r.fetch(); await sleep(2500); return r.fulfill({ response: x }); } return r.continue(); }); // 请人之前就问了名单，回得很慢
    await h.ev(() => { window.__party.x('refresh')(); }); await until(() => !arm, 4000); await sleep(150); await h.ev(i => window.__party.lobby.kick(i), ib); let back = false; for (const t0 = Date.now(); Date.now() - t0 < 6000; await sleep(100)) if (Date.now() - t0 > 700 && (await h.st()).players.some(p => p.id === ib)) back = true;
    say('kicked: an old list that arrives late does not bring him back', !arm && !back && !(await c.st()).players.some(p => p.id === ib)); say('he is told', !!(await until(async () => /请出房间/.test(await txt(b)), 9000)), (await txt(b)).slice(0, 120)); await sleep(1500); say('and it is still remembered that he was sent out', ((await h.st()).out || []).includes(ib));
    await b.click('#join').catch(() => {}); say('he can still come in again by himself', !!(await until(async () => (await h.st()).players.some(p => p.id === ib)))); await close([h, b, c]);
  }
  if (ONLY.includes('cup')) {
    const h = await client('Jia'), code = (await h.st()).code, b = await client('小红', { room: code }), c = await client('小明', { room: code }), ids = [await id(h), await id(b), await id(c)]; await until(async () => (await h.st()).players.length === 3);
    await h.ev(() => window.__party.save(st => { st.cup = { games: ['eye', 'fruit', 'tetris', 'eye'], i: 0, score: {}, done: false, fin: false, n0: Date.now() }; return window.__party.x('cupBegin')(st); })); await sleep(900); const win = (x, o) => x.ev(o => window.__party.save(st => { window.__party.x('award')(st, o); }), o);
    await win(h, ids); await until(() => h.has('.cup-over #cupNext')); await h.ev(() => { window.__party.save(st => { st.zz = 1; }); const b = document.querySelector('#cupNext'); b.click(); b.click(); }); await sleep(2500);
    say('"next game" pressed twice: goes to game 2, not 3', (await b.st()).cup.i === 1 && (await b.st()).game === 'fruit', (await b.st()).cup.i); await h.ev(() => window.__party.save(st => { st.cup.i = 1; st.game = 'fruit'; })); await sleep(400);
    // 两个人同分；一个人走了，分数不变；房主走了，换人按得到下一场
    await h.ev(([x, y]) => window.__party.save(st => { st.cup.fin = true; st.cup.last = {}; st.cup.score = { [x]: 5, [y]: 5 }; }), [ids[0], ids[1]]); await sleep(500); await h.page.context().close();
    say('host gone between two games: someone else gets the "next game" button', !!(await until(async () => (await b.has('#cupNext')) || (await c.has('#cupNext')), 30000))); const n = (await b.has('#cupNext')) ? b : c, o = n === b ? c : b; await n.click('#cupNext', 1500); say('and the third game starts for both', (await o.st()).phase === 'play' && (await o.st()).cup.i === 2, (await o.st()).cup);
    await win(n, [ids[1], ids[2]]); await sleep(600); await n.click('#cupNext', 1500); await win(n, [ids[2], ids[1]]); await sleep(600); await n.click('#cupNext', 1500); const s = await o.st(); say('after the last game: finished, back in the lobby with a champion', s.cup.done === true && s.phase === 'lobby' && /是今晚最厉害的/.test(await txt(o)), s.cup);
    await n.click('#cupClose', 900); say('close: the room is normal again', !(await o.st()).cup && (await o.has('.lobby'))); await close([b, c]);
  }
  const errs = (await done()).filter(x => !/Failed to fetch|ERR_INTERNET/.test(x)); say('no page errors', !errs.length, errs.slice(0, 4).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', String(e).slice(0, 300)); process.exit(1); });
