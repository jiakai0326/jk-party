// 🤫 秘密不会漏（纯 node，不开浏览器）：再来一局身份先盖着、重开网页和换房主之后只看得到自己的、身份和手牌还在。node test/t_gmb_secret.js [哪几段]
const T = require('./lib_gmb'); let bad = 0; const ok = (n, c, x) => { console.log((c ? '✅ ' : '❌ ') + n + (c || x === undefined ? '' : '　' + x)); if (!c) bad = 1; };
const only = process.argv.slice(2), want = k => !only.length || only.includes(k);
const again = async (W, L, k) => { const H = T.host(L); await H.save(st => { st.g.ph = 'over'; }); await W.run(300); const n = W.db().gid; H.lobby.start(); await W.until(() => W.db().gid !== n && W.db().phase === 'play', 5000); await W.run(1500); };
(async () => {
  // 一、看着身份的时候打完，再来一局：新的身份不可以一开就摊在画面上
  if (want('card')) for (const [k, n, id] of [['avalon', 5, 'roleCard'], ['wolf', 6, 'wwCard'], ['spy', 4, 'wordCard'], ['cham', 4, 'chamCard'], ['insider', 4, 'insCard'], ['spyf', 4, 'sfCard']]) {
    T.seed(2); const [W, ...L] = await T.room(n); await T.begin(W, L, k); await W.run(600); const p = L[1], c = () => T.live(p).find(e => e.id === id); if (!c() || !c().onclick) { ok(`${k}：找到身份卡`, 0, T.keys(p).map(T.name).join(' ')); continue; }
    if (!/show/.test(c().className)) { c().onclick({ preventDefault() {}, stopPropagation() {} }); await W.run(300); } const open = c() && /show/.test(c().className); await again(W, L, k); ok(`${k}：再来一局，身份卡先盖着`, open && c() && !/show/.test(c().className), `之前${open ? '开着' : '开不到'}，现在 ${c() && c().className}`);
  }
  // 二、重开网页、换了房主：看得到的跟之前一样，不会多看到别人的
  if (want('view')) for (const [k, n] of [['spy', 5], ['cham', 5], ['wolf', 6], ['avalon', 6], ['whoami', 4], ['insider', 4], ['spyf', 4], ['liar', 4], ['uno', 4], ['big2', 4], ['maid', 4], ['banluck', 4], ['ndg', 4], ['mind', 4], ['imp', 5], ['draw', 4], ['charades', 4], ['code', 4], ['cross', 4], ['dixit', 4], ['wave', 4], ['bomb', 4], ['numbomb', 4], ['memory', 4]]) {
    T.seed(5); const [W, ...L] = await T.room(n); await T.begin(W, L, k); await W.run(800); const see = p => p.x('JSON.stringify((({ g, ...o }) => g)(viewFor(me.id)))'), i = L.findIndex(p => p !== T.host(L)), a = see(L[i]), g0 = JSON.stringify(W.db().g); L[i] = await T.back(W, L[i].id); const mid = JSON.stringify(W.db().g) === g0, b = see(L[i]);
    ok(`${k}：重开网页之后看到的跟之前一样`, !mid || a === b); const H = T.host(L); W.cut(H.id, 1e9); await W.until(() => W.db().hostId !== H.id, 40000); await W.run(1500); const R = L.filter(p => p !== H), nh = R.find(p => p.id === W.db().hostId), v = JSON.parse(see(nh)), g = W.db().g, me = nh.id;
    const leak = []; for (const key of ['roles', 'hands', 'w', 'dice']) if (g[key] && typeof g[key] === 'object' && !Array.isArray(g[key]) && !['over', 'show', 'end', 'done'].includes(g.ph)) for (const [id, x] of Object.entries(g[key])) if (id !== me && v[key] && v[key][id] != null && JSON.stringify(v[key][id]) === JSON.stringify(x) && !(k === 'wolf' && g.roles[me] === 'w' && x === 'w') && !(Array.isArray(x) && !x.length) /* 牌出完了，空的不算 */ && !(k === 'banluck' && g.opened[id]) /* 一发就 21 点或一对：照规则马上开给大家看 */ && k !== 'whoami' && !(k === 'insider' && [g.master, g.ins].includes(me)) /* 主持人和内鬼本来就看得到词 */) leak.push(key + ':' + id); for (const key of ['boomAt', 'bomb']) if (g[key] != null && v[key] != null && g.ph !== 'over') leak.push(key); ok(`${k}：换了房主，新房主也看不到别人的`, nh && !leak.length, leak.join(' '));
  }
  console.log(bad ? '有红的' : '全部过'); process.exit(bad);
})().catch(e => { console.log('❌ 跑不完', e.stack); process.exit(1); });
