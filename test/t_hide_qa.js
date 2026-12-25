// 🪑 躲猫猫：真的会发生的坏情况（2026-12-25 加）。每一项以前都真的会错。  node test/t_hide_qa.js [rules|net]
//   rules：隔墙戳、站在墙头 / 摊子顶上戳不到、分身把自己推过墙、接手的人自己走出去、很多张地图都躲得到 / 抓得到；net：房主重新整理、抓的人离开、少一个人
const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2], want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : typeof x === 'string' ? x : JSON.stringify(x)); if (!ok) bad++; };
const until = async (f, ms = 8000, step = 100) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(step); } return v; };
const init = () => { window.__hidNo3d = 1; }, X = (c, f, a) => c.ev(f, a), up = c => until(() => X(c, () => { const h = window.__party.x('hid'); return !!(h && h.M && h.pk); }), 15000);
const start = async (c, o) => { await X(c, () => window.__party.lobby.pickGame('hide')); await sleep(300); await X(c, o => { Object.assign(window.__party.GAMES.hide.defaults, o); window.__party.lobby.start(); }, o); return up(c); };
const calm = (c, on = 1) => X(c, on => { const h = window.__party.x('hid'); if (h) { h.botsOff = on; h.noForce = on; } }, on);
const toPhase = async (c, ph) => { await X(c, () => { window.__party.x('hid').fast = 12; }); const ok = await until(() => X(c, ph => window.__party.x('hid').pk.endsWith(ph), ph), 40000, 60); await X(c, () => { window.__party.x('hid').fast = 1; }); return ok; };
(async () => {
  await boot({ lat: 60 });
  if (want('rules')) {
    const s = await client('一个人', { init }); say('starts', await start(s, { map: 'house', n: 2, T: 150, fill: 6, diff: 1 })); await calm(s); say('seek', await toPhase(s, 'seek')); await calm(s);
    const w = await X(s, () => {
      const P = window.__party, x = n => P.x(n), h = x('hid'), G = x('hidG')(), HID = x('HID'), M0 = h.M, B0 = h.b, D0 = h.dec, r = { tries: 0, thru: [], same: 0, sameHit: 0, bot: 0, botThru: 0, botSame: 0, botSameHit: 0 }, sk = G.sk[0][0], vi = G.ids.find(i => i !== P.me.id && !G.sk[0].includes(i));
      const free = (x0, z0) => !x('hidNear')(h.M, x0, z0, 0.35).some(c => c.y0 < 1.4 && c.y1 > 0.3 && x('hidOut')(c, x0, z0, 0.3));
      for (const seed of [5, 77, 4242]) {
        h.M = x('hidMap')('house', seed); h.dec = []; const pi = h.M.props.find(p => p.k === 'stool').i;
        for (const wl of h.M.walls) if (wl.h > 2.2 && !wl.out) for (let u = 0.6; u < (wl.hz ? wl.w : wl.d) - 0.6; u += 0.35) {
          const cx = wl.hz ? wl.x - wl.w / 2 + u : wl.x, cz = wl.hz ? wl.z : wl.z - wl.d / 2 + u, a = wl.hz ? [cx, cz - 0.5] : [cx - 0.5, cz], b = wl.hz ? [cx, cz + 0.5] : [cx + 0.5, cz], c = wl.hz ? [cx + 0.9, cz - 0.5] : [cx - 0.5, cz + 0.9]; if (!free(...a) || !free(...b)) continue;
          const S = x('hidBody')(sk, ...a), V = x('hidBody')(vi, ...b); V.p = pi; h.b = { [sk]: S, [vi]: V }; const look = () => { const dx = V.x - S.x, dz = V.z - S.z, L = Math.hypot(dx, dz); S.a = Math.atan2(dx, dz); const t = x('hidLookAt')(S, HID.POKE, false, [S.x - dx / L * 2, 1.9, S.z - dz / L * 2, dx / L * 0.9, -0.4, dz / L * 0.9]); return !!t && t.id === vi; };
          r.tries++; if (look()) r.thru.push([seed, +a[0].toFixed(1), +a[1].toFixed(1)]);
          const bot = () => { S.ai = { tg: { id: vi }, sus: {} }; S.pcd = 0; S.fing = 3; S.act = ''; h.inv = {}; const u0 = h.hurt, g0 = h.got; h.hurt = {}; h.got = {}; const P0 = x('hidPoke'); let hit = 0; for (let i = 0; i < 6 && !hit; i++) { x('hidBotSeek')(G, S, 0.1); if (S.act === 'poke') hit = 1; } h.hurt = u0; h.got = g0; V.p = pi; V.act = ''; void P0; return hit; };
          if (r.bot < 12) { r.bot++; r.botThru += bot(); }
          if (free(...c)) { V.x = c[0]; V.z = c[1]; r.same++; r.sameHit += look(); if (r.botSame < 12) { r.botSame++; r.botSameHit += bot(); } }
        }
      }
      h.M = M0; h.b = B0; h.dec = D0; return r;
    });
    say('a seeker cannot poke somebody through a wall', w.tries > 60 && !w.thru.length, `${w.thru.length} of ${w.tries} ${JSON.stringify(w.thru.slice(0, 3))}`);
    say('…but still can in the same room', w.same > 30 && w.sameHit >= w.same * 0.8, `${w.sameHit} of ${w.same}`);
    say('computers do not poke through walls either', w.bot > 5 && !w.botThru, `${w.botThru} of ${w.bot}`); say('…and still poke in the same room', w.botSameHit === w.botSame && w.botSame > 5, `${w.botSameHit} of ${w.botSame}`);
    await s.page.close();
    const t = await client('二', { init }); await start(t, { map: 'house', n: 2, T: 150, fill: 4, diff: 1 }); await calm(t); await toPhase(t, 'seek'); await calm(t);
    const roof = await X(t, () => { // 真的跳上去：站在高的家具上往每个方向跳，落在 2.3 米以上的地方；地上的人要戳得到
      const P = window.__party, x = n => P.x(n), h = x('hid'), G = x('hidG')(), HID = x('HID'), M0 = h.M, B0 = h.b, vi = P.me.id, sk = G.sk[0][0], out = [];
      for (const kind of ['house', 'market', 'klcc']) { h.M = x('hidMap')(kind, 77); let up = 0, hit = 0, top = 0, ex = ''; for (const p of h.M.props) { const y = p.y + x('hidSize')(p.k)[1]; if (y < 0.4 || y > 2.4 || !p.c) continue; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, V = x('hidBody')(vi, p.x, p.z), S = x('hidBody')(sk, 0, 0); V.y = y; h.b = { [vi]: V, [sk]: S }; let j = 1; for (let i = 0; i < 40; i++) { x('hidMove')(G, V, { x: i < 14 ? Math.sin(a) : 0, z: i < 14 ? Math.cos(a) : 0, jump: j }, 0.034); j = 0; } if (V.y < 2.3 || !V.g) continue; top = Math.max(top, V.y); up++;
        let ok = 0; for (let q = 0; q < 24 && !ok; q++) { const A = q * Math.PI / 12, X0 = V.x + Math.cos(A) * 0.9, Z0 = V.z + Math.sin(A) * 0.9, n = x('hidCell')(h.M, X0, Z0), i = n % h.M.nav.nx, jj = (n - i) / h.M.nav.nx; S.x = h.M.x0 + (i + 0.5) * HID.CELL; S.z = h.M.z0 + (jj + 0.5) * HID.CELL; const dx = V.x - S.x, dz = V.z - S.z, L = Math.hypot(dx, dz) || 1; const t = x('hidLookAt')(S, HID.POKE, false, [S.x - dx / L * 2, 1.9, S.z - dz / L * 2, dx / L, 0, dz / L]); ok = t && t.id === vi; } hit += ok ? 1 : 0; if (!ok) ex = p.k + ' ' + [V.x, V.y, V.z].map(v => v.toFixed(1)); } } out.push({ kind, up, hit, top: +top.toFixed(2), ex }); }
      h.M = M0; h.b = B0; return out; });
    say('people can jump up there (so it is a real case)', roof.some(r => r.up > 0), roof); say('somebody on a wall or a roof can be poked from the ground', roof.every(r => r.hit === r.up), roof.map(r => `${r.kind} ${r.hit}/${r.up}`).join(' '));
    const tr = await X(t, () => { // 靠着墙变成大东西 → 分身：人要留在同一间房，不可以在墙里
      const P = window.__party, x = n => P.x(n), h = x('hid'), G = x('hidG')(), M0 = h.M, B0 = h.b, me = P.me.id, r = { n: 0, thru: 0, inw: 0, ex: '' };
      for (const seed of [5, 77]) { h.M = x('hidMap')('house', seed); for (const k of ['wardrobe', 'bookshelf', 'fridge', 'sofa']) { const pr = h.M.props.find(p => p.k === k), s = pr && x('hidSize')(k); if (!pr) continue;
        for (const wl of h.M.walls) if (wl.h > 2.2) for (let u = 0.7; u < (wl.hz ? wl.w : wl.d) - 0.7; u += 0.5) for (const sd of [-1, 1]) for (const e of [-0.004, 0.004]) {
          const g = sd * (0.12 + s[2] / 2 + 0.02), X0 = (wl.hz ? wl.x - wl.w / 2 + u : wl.x + g), Z0 = (wl.hz ? wl.z + g : wl.z - wl.d / 2 + u), A = wl.hz ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2); if (X0 < h.M.x0 || X0 > h.M.x1 || Z0 < h.M.z0 || Z0 > h.M.z1) continue;
          const V = x('hidBody')(me, X0, Z0); V.a = A; V.p = pr.i; h.b = { [me]: V }; h.dec = []; if (!x('hidFits')(V)) continue; V.x = +V.x.toFixed(2) + e; V.z = +V.z.toFixed(2) + e; V.pp = V.p; V.trcd = 0; if (!x('hidTrick')(G, V)) continue; for (let i = 0; i < 4; i++) x('hidMove')(G, V, { x: 0, z: 0 }, 0.034);
          r.n++; const now = wl.hz ? V.z - wl.z : V.x - wl.x, ov = x('hidNear')(h.M, V.x, V.z, 0.5).some(c => { if (!c.wall || c.y0 > 1) return false; const o = x('hidOut')(c, V.x, V.z, 0.3); return o && Math.hypot(...o) > 0.12; }); if (now * sd < 0) { r.thru++; r.ex = r.ex || k + ' ' + [seed, X0, Z0].map(v => +v.toFixed(2)); } if (ov) { r.inw++; r.ix = r.ix || k + ' ' + [seed, X0, Z0, V.x, V.z].map(v => +v.toFixed(2)); } } } }
      h.M = M0; h.b = B0; h.dec = []; return r; });
    say('💨 next to a wall: never pushed through the wall or into it', tr.n > 100 && !tr.thru && !tr.inw, tr);
    const walk = await X(t, () => { // 跑出分身以后，分身照样会挡路
      const P = window.__party, x = n => P.x(n), h = x('hid'), G = x('hidG')(), b = h.me, pr = h.M.props.find(p => p.k === 'fridge'), c = h.M.nav; let best = null; for (let i = 0; i < c.ok.length && !best; i++) { const u = i % c.nx, v = (i - u) / c.nx, px = h.M.x0 + (u + 0.5) * 0.4, pz = h.M.z0 + (v + 0.5) * 0.4; let all = 1; for (let a = -4; a <= 4; a++) for (let q = -2; q <= 2; q++) if (!c.ok[(v + q) * c.nx + u + a]) all = 0; if (all) best = [px, pz]; } if (!best) return null;
      Object.assign(b, { x: best[0], z: best[1], y: 0, g: 1, vx: 0, vz: 0, p: pr.i, a: 0, trcd: 0, stun: 0 }); h.dec = []; const B0 = h.b; h.b = { [b.id]: b }; /* 只有我：别人不会刚好站在旁边 */ x('hidTrick')(G, b); for (let i = 0; i < 12; i++) x('hidMove')(G, b, { x: 1, z: 0 }, 0.034); const far = b.x - best[0]; for (let i = 0; i < 40; i++) x('hidMove')(G, b, { x: -1, z: 0 }, 0.034); const back = b.x - best[0]; h.dec = []; h.b = B0; return { far: +far.toFixed(2), back: +back.toFixed(2) }; });
    say('…I walk out of my copy, and it blocks me when I come back', !!walk && walk.far > 0.75 && walk.back > 0.5, walk);
    const tk = await X(t, () => { // 躲好的人断线 / 锁屏：房主接手，不可以自己走出去
      const P = window.__party, x = n => P.x(n), h = x('hid'), G = x('hidG')(), r = []; const id = x('hidHiders')(G).find(i => i !== P.me.id), b = h.b[id], pr = h.M.props.find(p => p.k === 'chair'); for (let n = 0; n < 8; n++) { const T = x('hidSpot')(G, b, 0); if (!T) continue; Object.assign(b, { x: T.x, z: T.z, y: 0, a: T.a, p: T.src, vx: 0, vz: 0, ai: null, flee: 0, dash: 0 }); for (const q of x('hidSeekers')(G)) h.b[q].stun = 99; const x0 = b.x, z0 = b.z; for (let i = 0; i < 150; i++) x('hidMove')(G, b, x('hidThink')(G, b, 0.034), 0.034); r.push(+Math.hypot(b.x - x0, b.z - z0).toFixed(2)); } void pr; return r; });
    say('somebody who drops out stays where they hid (does not walk away by itself)', tk.length > 4 && tk.every(d => d < 0.15), tk.join(' '));
    const maps = await X(t, () => { // 36 张地图、10 个人：开始的位置不可以卡在东西里 / 被围住；东西几乎都戳得到
      const P = window.__party, x = n => P.x(n), h = x('hid'), HID = x('HID'), r = [], ids = [P.me.id].concat([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => 'bot' + i)); for (const k of ['house', 'market', 'klcc']) for (let q = 0; q < 12; q++) { const seed = 1000 + q * 37; x('hidRound')({ maps: [k], rn: 0, seed, ids, sk: [['bot1', 'bot2', 'bot3']], got: {}, ph: 'hide' }); const M = h.M, N = M.nav, pt = []; for (let i = 0; i < N.ok.length; i++) if (N.ok[i]) pt.push([M.x0 + (i % N.nx + 0.5) * HID.CELL, M.z0 + (Math.floor(i / N.nx) + 0.5) * HID.CELL]); const no = [], sp = [];
        for (const p of M.props) if (p.c && !x('HID_P')[p.k].no && p.y < 2 && !pt.some(c => x('hidEdge')(p.c, c[0], c[1]) < HID.POKE)) no.push(p.k); for (const id of ids) { const b = h.b[id], d = Math.min(...pt.map(c => Math.hypot(c[0] - b.x, c[1] - b.z))), ov = x('hidNear')(M, b.x, b.z, 0.5).some(c => { if (c.y0 > 1.4 || c.y1 < 0.3) return false; const o = x('hidOut')(c, b.x, b.z, 0.3); return o && Math.hypot(...o) > 0.06; }); if (d > 0.52 || ov) sp.push([b.x, b.z, +d.toFixed(2), ov ? 1 : 0]); } r.push([k, seed, M.props.length, no, sp]); } return r; });
    say('36 maps x 10 people: nobody starts stuck or shut in', maps.every(m => !m[4].length), maps.filter(m => m[4].length).map(m => [m[0], m[1], m[4]]).slice(0, 6)); say('…and nearly every prop can be poked', maps.every(m => m[3].length <= m[2] * 0.03), maps.filter(m => m[3].length).map(m => m[0] + m[1] + ':' + m[3].join('+')).slice(0, 8));
    await t.page.close();
  }
  if (want('net')) {
    const h = await client('房主', { init }), code = (await h.st()).code, a = await client('小明', { room: code, init }), b = await client('小红', { room: code, init }); await until(async () => (await h.st()).players.length === 3); say('3 phones start', await start(h, { map: 'house', n: 2, T: 150, fill: 6, diff: 1 })); for (const c of [a, b]) await up(c);
    for (let i = 0; i < 1; i++) await X(h, () => { window.__party.x('hid').noForce = 1; }); say('seek', await toPhase(h, 'seek')); await calm(h); for (const c of [a, b]) { await until(() => X(c, () => window.__party.x('hid').pk === '0seek')); await calm(c); } await sleep(1500);
    const H = await X(h, () => window.__party.me.id), G = (await h.st()).g, bots = G.ids.filter(i => i.startsWith('bot') && !G.sk[0].includes(i)), look = (c, ids) => X(c, ids => { const q = window.__party.x('hid'); return ids.map(i => [+q.b[i].x.toFixed(1), +q.b[i].z.toFixed(1), q.b[i].p, q.hurt[i] || 0]); }, ids);
    await X(h, i => { window.__party.x('hid').hurt[i] = 1; }, bots[0]); await sleep(2200); const p0 = await look(h, bots); say('computers are hidden', bots.length > 0 && p0.every(v => v[2] >= 0), p0);
    await h.page.addInitScript(() => { let n = 0; const t = setInterval(() => { const q = window.__party && window.__party.x && window.__party.x('hid'); if (q) { q.botsOff = q.noForce = 1; if (++n > 200) clearInterval(t); } }, 5); }); // 一开就先停住电脑：只看位置有没有留着
    await h.page.reload(); await until(() => X(h, () => window.__party.x('hid').pk === '0seek'), 15000); await sleep(1500); const p1 = await look(h, bots), same = p1.every((v, i) => Math.hypot(v[0] - p0[i][0], v[1] - p0[i][1]) < 0.6 && v[2] === p0[i][2]);
    say('host reloads: the computers stay hidden where they were', same, { before: p0, after: p1 }); say('…and nobody gets their hearts back', p1[0][3] === 1, p1[0]);
    const now = await h.st(); say('…same round, host still host', now.g.rn === 0 && now.g.ph === 'seek' && now.hostId === H, [now.g.rn, now.g.ph]);
    // 抓的人（或躲的人）离开房间：少一个，照样打完
    await a.page.context().close(); await calm(h, 0); await X(h, () => { const q = window.__party.x('hid'); q.auto = 1; }); await sleep(7000); const own = await X(h, i => window.__party.x('hidOwn')(i), G.ids.find(i => !i.startsWith('bot') && i !== H && i !== undefined)); say('one friend leaves: the game keeps going', !!(await until(() => X(h, () => ['0seek', '0rev', '1hide', '1seek'].includes(window.__party.x('hid').pk)), 5000)), { takenOver: own });
    await X(h, () => { window.__party.x('hid').fast = 10; }); say('…and the whole match ends for the ones who stay', !!(await until(async () => (await h.st()).g.ph === 'over' && (await b.st()).g.ph === 'over', 150000, 300)), (await h.st()).g.rank);
  }
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_/.test(x)); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
