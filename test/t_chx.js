// 🧍 共用人物（src/chx.js）：找得到人、电脑不撞人、每个动作没有 NaN、2D / 头像不用 three、3D 收得干净、12 个人的速度
const { boot, client, sleep, done } = require('./lib');
const path = require('path');
(async () => {
  await boot(process.env.GPU ? { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] } : { lat: 20 });
  const h = await client('Jia Kai'), g = await client('Ali', { room: (await h.st()).code }); await sleep(600);
  let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
  const X = f => h.ev(new Function('const x = window.__party.x; return (' + f + ')(x)'));
  // 找人物
  const look = await X(`x => { const of = x('chxOf'), C = x('CHARS'), A = x('CHX'); return { old: C.filter(c => !of(c) || !of(c).id).join(''), n: C.length, ids: A.every(d => of(d.id) === d && of(d.k) === d), odd: ['', null, undefined, 'bot1', 'toString', '__proto__', '🍔', {}].every(k => of(k) && of(k).mk), txt: A.every(d => d.n && d.tag && d.line && d.k), uniq: new Set(A.map(d => d.id)).size === A.length && new Set(A.map(d => d.n)).size === A.length, cnt: A.length }; }`);
  say('all 30 old emoji resolve', look.old === '' && look.n === 30, look.old); say('ids and emoji resolve', look.ids && look.uniq); say('odd keys never null', look.odd); say('name, job, line', look.txt, look.cnt + ' characters');
  // 电脑：不撞真人、两台机一样、每次一样
  await h.ev(() => window.__party.lobby.bot()); await sleep(300); await h.ev(() => window.__party.lobby.bot()); await sleep(600);
  const who = `x => x('P')().map(p => [p.id, x('chxOf')(p.id).id, !!p.bot])`, a = await X(who), b = await g.ev(new Function('const x = window.__party.x; return (' + who + ')(x)'));
  const hum = a.filter(p => !p[2]).map(p => p[1]), bots = a.filter(p => p[2]).map(p => p[1]);
  say('bots differ from humans and each other', bots.length === 2 && new Set(bots).size === 2 && !bots.some(k => hum.includes(k)), JSON.stringify(a.map(p => p[1])));
  say('same pick on both phones', JSON.stringify(a.map(p => p.slice(0, 2)).sort()) === JSON.stringify(b.map(p => p.slice(0, 2)).sort()));
  // 动作
  const ANIMS = 'idle walk run sprint jump fall land roll aim shoot reload throw punch kick block hit ko down crawl revive carry carrywalk push pull lift drop sit drive climb swim wave point cheer dance1 dance2 dance3 cry sleep shrug'.split(' ');
  const an = await h.ev(A => { const x = window.__party.x, S = x('chxSolve'), P0 = x('chxP0'), AN = x('CHX_AN'), out = { miss: A.filter(k => !AN[k]), nan: [], jump: [] }; for (const d of x('CHX')) { const B = x('chxBind')(d); for (const k of A) { if (!AN[k]) continue; const L = AN[k], pose = q => { const p = P0(d); L.f(p, q, q * L.d, d, 0.5); return p; }; for (let i = 0; i <= 24; i++) { const s = S(d, B, pose(L.loop ? (i / 24) % 1 : i / 24), i % 3 ? 0 : 0.6); if (![...s.Q.flat(), ...s.T.flat(), ...s.root.q, ...s.root.p, s.root.sx, s.root.sy].every(Number.isFinite) || s.Q.length !== 22) { out.nan.push(d.id + ':' + k); break; } } if (L.loop) { const p = pose(0), q = pose(0.999), m = Math.max(...Object.keys(p).map(z => (z === 'rb' ? Math.abs(Math.sin((p[z] - q[z]) / 2)) : Math.abs(p[z] - q[z])))); if (m > 0.12) out.jump.push(d.id + ':' + k + m.toFixed(2)); } } } return out; }, ANIMS);
  say('all contract anims exist', !an.miss.length, an.miss.join()); say('no NaN in any pose', !an.nan.length, an.nan.join()); say('loops close', !an.jump.length, an.jump.join());
  const geo = await X(`x => x('CHX').flatMap(d => [-1, 0, 1].map(l => { const D = x('chxData')(d, l), ok = [D.P, D.N, D.W, D.C, D.U].every(a => a.every(Number.isFinite)); let top = -9; const t = x('chxTop')(d); return { id: d.id + l, ok, tri: D.I.length / 3, max: Math.max(...D.P.filter((v, i) => i % 3 === 1)), t }; }))`);
  say('mesh has no NaN', geo.every(g => g.ok)); say('triangle budget', geo.every(g => /-1$/.test(g.id) || g.tri < (/1$/.test(g.id) ? 2300 : 6200)), geo.filter(g => !/-1$/.test(g.id)).map(g => g.id + ' ' + g.tri).join(', '));
  // 2D 和头像：还没有 three
  const two = await X(`x => { const no3 = typeof THREE === 'undefined', A = x('CHX'), im = A.map(d => x('chxImg')(d.id, 64)), c = document.createElement('canvas'); c.width = 400; c.height = 400; const g = c.getContext('2d'), miss = []; for (const d of A) for (const v of ['side', 'front', 'back', 'top']) for (const dir of [1, -1]) { g.clearRect(0, 0, 400, 400); x('chx2')(g, d.id, 200, 300, 90, { anim: 'run', t: 0.2, view: v, dir, team: dir > 0 ? 0 : undefined, shadow: false }); const q = g.getImageData(0, 0, 400, 400).data; let n = 0, lo = 400, hi = 0; for (let i = 3; i < q.length; i += 4) if (q[i] > 100) { n++; const y = (i >> 2) / 400 | 0; lo = Math.min(lo, y); hi = Math.max(hi, y); } if (n < 1200 || hi > 323 || lo < 130) miss.push([d.id, v, dir, n, lo, hi].join(' ')); } return { no3, img: im.every(u => /^data:image/.test(u) && u.length > 900), uniq: new Set(im).size === A.length, same: x('chxImg')(A[0].id, 64) === im[0], miss }; }`);
  say('portraits and 2D work without three', two.no3 && two.img && two.uniq && two.same); say('2D draws in every view, feet on the ground', !two.miss.length, two.miss.slice(0, 4).join(' | '));
  // 3D
  const ok3 = await h.ev(async () => await window.__party.x('cmLoad3')()); say('three loaded', !!ok3);
  const d3 = await h.ev(A => { const x = window.__party.x, T = THREE, r = new T.WebGLRenderer({ antialias: true }); r.setSize(844, 390); const s = new T.Scene(), cam = new T.PerspectiveCamera(45, 844 / 390, 0.1, 100); cam.position.set(0, 4, 9); cam.lookAt(0, 0.8, 0); s.add(new T.HemisphereLight(0xffffff, 0x8877aa, 1)); const sun = new T.DirectionalLight(0xffffff, 2); sun.position.set(-3, 6, 4); s.add(sun); r.render(s, cam);
    const m0 = { ...r.info.memory }, C = x('CHX'), out = { nan: [] }, mk = lod => [...Array(12)].map((_, i) => { const c = x('chx3')(C[i % C.length].id, { h: 1.6, team: i % 3 ? i % 2 : undefined, ring: true, lod }); c.g.position.set((i % 6) * 1.4 - 3.5, 0, i < 6 ? 0 : -2); s.add(c.g); return c; });
    const run = (cs, n) => { const t0 = performance.now(); let j = 0; for (let k = 0; k < n; k++) { for (const c of cs) { c.set('run', { speed: 3 }); c.tick(0.016); } j += 0; r.render(s, cam); } r.getContext().finish(); return (performance.now() - t0) / n; }, cpu = cs => { const t0 = performance.now(); for (let k = 0; k < 60; k++) for (const c of cs) c.tick(0.016); return (performance.now() - t0) / 60; };
    let cs = mk(0); run(cs, 3); out.ms0 = run(cs, 10); out.calls0 = r.info.render.calls; out.tri0 = r.info.render.triangles; out.cpu = cpu(cs);
    cs.forEach(c => c.lod(1)); run(cs, 3); out.ms1 = run(cs, 10); out.calls1 = r.info.render.calls; out.tri1 = r.info.render.triangles; cs.forEach(c => c.lod(0)); cs[0].lod(1); run(cs, 2);
    for (const a of A) { cs.forEach(c => { c.set(a, { speed: 1 }); c.aim && c.aim(0.3); }); for (let k = 0; k < 8; k++) cs.forEach(c => c.tick(0.05)); s.updateMatrixWorld(true); cs.forEach(c => { if (!c.bones.every(b => b.matrixWorld.elements.every(Number.isFinite))) out.nan.push(a); }); }
    cs.forEach(c => { c.flash('#fff', 0.2); c.fade(0.5); c.face('wow'); c.steer(1); c.tick(0.016); }); const hd = new T.Vector3(); cs[1].set('idle'); for (let k = 0; k < 40; k++) cs[1].tick(0.05); cs[1].head.getWorldPosition(hd); out.head = hd.y / 1.6; r.render(s, cam);
    cs.forEach(c => { c.dispose(); c.dispose(); }); cs.forEach(c => { c.tick(0.016); c.lod(1); c.set('run'); }); out.left = s.children.length; r.render(s, cam); out.m0 = m0; out.m1 = { ...r.info.memory }; out.cache = Object.keys(x('chxRes')).length; r.dispose(); r.forceContextLoss(); return out; }, ANIMS);
  say('3D: no NaN bones in any anim', !d3.nan.length, [...new Set(d3.nan)].join()); say('dispose frees everything', d3.m1.geometries === d3.m0.geometries && d3.m1.textures === d3.m0.textures && !d3.cache && d3.left === 2, JSON.stringify([d3.m0, d3.m1, d3.cache, d3.left]));
  say('draw calls', d3.calls0 <= 12 * 8 && d3.calls1 <= 12 * 5, `12 chars: lod0 ${d3.calls0} calls ${d3.tri0} tris ${d3.ms0.toFixed(1)}ms, lod1 ${d3.calls1} calls ${d3.tri1} tris ${d3.ms1.toFixed(1)}ms (${process.env.GPU ? 'real' : 'software'} GPU), tick ${d3.cpu.toFixed(2)}ms`);
  say('head anchor sits near the top', d3.head > 0.75 && d3.head < 1.35, d3.head.toFixed(2));
  // 旧的选人还在
  await h.ev(() => window.__party.x('home')()); await h.page.waitForSelector('#chBig', { timeout: 15000 }).catch(() => 0); say('picker still there', (await h.has('#chBig')));
  const er = await done([h, g]); console.log('BAD', bad); console.log('ERRORS', JSON.stringify(er));
})();
