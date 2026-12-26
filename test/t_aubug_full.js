// 满人的房间：走掉的人不占位；两个人同一秒抢最后一个位，没抢到的那个要讲清楚
const { boot, client, sleep, done } = require('./lib'); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const at = c => c.ev(() => ({ code: (window.__party.state() || {}).code || null, inn: !!((window.__party.state() || {}).players || []).some(p => p.id === window.__party.me.id), tx: document.body.innerText.slice(0, 300) }));
(async () => {
  const srv = await boot({ lat: 60 });
  { // 12 个位：10 个是早就走掉的人（名字还在房间里，报名那一行没有了）
    const h = await client('Jia'), code = (await h.st()).code, b = await client('小红', { room: code }); await until(async () => (await h.st()).players.length === 2, 8000);
    await h.ev(() => window.__party.save(st => { for (let i = 0; i < 10; i++) st.players.push({ id: 'gone' + i, name: '走了' + i, chips: 100 }); }));
    const c = await client('小明', { room: code }).catch(e => ({ err: String(e).slice(0, 120) }));
    const ok = !c.err && (await until(async () => (await at(c)).inn, 12000));
    say('10 people left long ago: a new friend can still get in', !!ok, c.err || JSON.stringify(await at(c)));
    say('the two who are here stay', (await h.st()).players.filter(p => ['Jia', '小红'].includes(p.name)).length === 2, (await h.st()).players.map(p => p.name).join(','));
    for (const x of [h, b, c]) if (x.page) await x.page.context().close();
  }
  { // 只剩一个位，两个人同时按
    const h = await client('Jia'), code = (await h.st()).code; await h.ev(() => window.__party.save(st => { for (let i = 0; i < 10; i++) st.players.push({ id: 'bot' + i, name: '电脑' + i, chips: 100, bot: true }); }));
    const two = await Promise.all(['小红', '小明'].map(n => client(n, { room: code }).catch(e => ({ err: String(e).slice(0, 160) }))));
    await sleep(14000); const r = []; for (const c of two) r.push(c.err ? { err: c.err } : await at(c));
    const inn = r.filter(x => x.inn).length, told = r.filter(x => !x.inn && /满/.test(x.tx || x.err || '')).length;
    say('one gets the last place, the other is told the room is full', inn === 1 && told === 1, JSON.stringify(r)); say('nobody is over the limit', (await h.st()).players.length === 12, (await h.st()).players.length);
    for (const x of [h, ...two]) if (x.page) await x.page.context().close();
  }
  const errs = await done(); say('no page errors', !errs.length, errs.slice(0, 5).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', String(e).slice(0, 200)); process.exit(1); });
