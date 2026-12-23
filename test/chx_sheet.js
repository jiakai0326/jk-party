// 开发用：把 src/chx.js 单独打开，画出人物检查图（不上线）。node test/chx_sheet.js [输出文件夹] [要画的：line face run jump aim ko cheer ... | 人物 id=fox,can]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const out = process.argv[2] || path.join(__dirname, '..', 'shots'), want = process.argv.slice(3).filter(a => !a.includes('=')), only = (process.argv.find(a => a.startsWith('id=')) || '').slice(3).split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });
const src = fs.readFileSync(path.join(__dirname, '../src/chx.js'), 'utf8'), three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
const page0 = `<!doctype html><meta charset=utf8><body style="margin:0;background:#cfe3ff"><script>${three}</script><script>
const LODV=${process.env.LOD||'null'};const P=()=>[],pcolor=()=>'#ff9f43';
${src}
Object.assign(window,{CHX,chx3,chxOf,CHX_AN,CHX_MOOD,chxData,chxImg:typeof chxImg=='undefined'?null:chxImg,chx2:typeof chx2=='undefined'?null:chx2,chxSkin,chxData,chxTop});
window.sheet=function(o){ // o:{cols,rows,cw,ch,bg,cells:[{id,yaw,anim,t,mood,zoom,cy,sil,opts,label,dark}]}
  document.querySelectorAll('canvas,div.l').forEach(x=>x.remove());
  const W=o.cols*o.cw,H=o.rows*o.ch,r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(window.PR||1);r.setSize(W,H);r.autoClear=false;document.body.appendChild(r.domElement);r.domElement.style.display='block';r.setScissorTest(true);
  const st=performance.now();
  o.cells.forEach((c,i)=>{const x=(i%o.cols)*o.cw,y=(o.rows-1-Math.floor(i/o.cols))*o.ch;r.setViewport(x,y,o.cw,o.ch);r.setScissor(x,y,o.cw,o.ch);
    const s=new THREE.Scene();s.background=new THREE.Color(c.sil?'#ffffff':c.bg||(i+Math.floor(i/o.cols))%2?'#bfe0f5':'#d3ecfb');const hm=new THREE.HemisphereLight(c.night?0x6a78d8:0xfff4e2,c.night?0x20183a:0x8f86c8,c.night?0.7:1.1);s.add(hm);if(c.night)s.background=new THREE.Color('#141433');const sun=new THREE.DirectionalLight(c.night?0x9db4ff:0xfff1dd,c.night?0.9:2.4);sun.position.set(-2.4,4.5,3.6);s.add(sun);
    const gd=new THREE.Mesh(new THREE.CircleGeometry(30,40),new THREE.MeshBasicMaterial({color:c.sil?'#ffffff':c.night?'#26304f':'#a9d58c'}));gd.rotation.x=-Math.PI/2;gd.position.y=-0.002;s.add(gd);
    const k=chx3(c.id,{h:1,hd:LODV==null,lod:LODV||0,ring:c.sil?false:'#ff9f43',shadow:!c.sil,...(c.opts||{})});k.g.rotation.y=c.yaw||0;s.add(k.g);k.set(c.anim||'idle',{speed:c.speed,t:0});if(c.mood)k.face(c.mood);if(c.aim)k.aim(c.aim);
    const n=Math.round((c.t||0)/0.016);k.tick(0.2);k.set(c.anim||'idle',{speed:c.speed,t:0});for(let j=0;j<n;j++){if(c.move)k.g.position.z+=c.move*0.016;k.tick(0.016);}if(!n)k.tick(0.0001);if(c.y)k.g.position.y=c.y;
    if(c.gun){const b=new THREE.Mesh(new THREE.BoxGeometry(.05,.07,.42),new THREE.MeshLambertMaterial({color:'#3a3550'}));b.position.set(0,.05,.12);k.hr.add(b);}
    if(c.sil)k.g.traverse(m=>{if(m.isMesh){m.material=new THREE.MeshBasicMaterial({color:'#15101f',side:2});}});
    const z=c.zoom||1,cam=new THREE.PerspectiveCamera(24,o.cw/o.ch,0.05,60),cy=c.cy==null?0.52:c.cy,e=c.el==null?0.16:c.el,D=3.1/z;cam.position.set(0,cy+Math.sin(e)*D,Math.cos(e)*D+k.g.position.z);cam.lookAt(0,cy,k.g.position.z);if(c.move)gd.position.z=k.g.position.z;
    r.render(s,cam);window.info={calls:r.info.render.calls,tri:r.info.render.triangles};k.dispose();
    if(c.label){const l=document.createElement('div');l.className='l';l.textContent=c.label;l.style.cssText='position:absolute;left:'+(x+6)+'px;top:'+(H-y-o.ch+4)+'px;font:600 13px sans-serif;color:#2a1b3d';document.body.appendChild(l);}
  });
  window.info.ms=performance.now()-st;return window.info;
};
</script>`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html;charset=utf8'); r.end(page0); }).listen(0), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|deprecated/i.test(m.text())) console.log(m.type(), m.text().slice(0, 900)); });
  await pg.goto('http://localhost:' + srv.address().port); const ids = only.length ? only : await pg.evaluate(() => CHX.map(d => d.id)), n = ids.length;
  const S = {
    line: () => { const N = Math.min(8, n); return [0, 1, 2, 3].map(r => 0) && { cols: N, rows: 4, cw: 260, ch: 330, cells: [0, 0.5, Math.PI, 0].flatMap((y, r) => ids.slice(0, N).map(id => ({ id, yaw: r === 1 ? -Math.PI / 2 : y, sil: r === 3, t: 0.4 }))) }; },
    face: () => ({ cols: 6, rows: n, cw: 210, ch: 200, cells: ids.flatMap(id => ['ok', 'happy', 'angry', 'scared', 'smug', 'ko'].map((m, i) => ({ id, mood: m, zoom: 2.25, cy: 0.72, el: 0.05, yaw: i % 2 ? 0.35 : -0.25, label: m, t: 0.2 }))) }),
    face2: () => ({ cols: 4, rows: n, cw: 260, ch: 250, cells: ids.flatMap(id => ['focus', 'wow', 'hurt', 'ok'].map((m, i) => ({ id, mood: m, zoom: 2.25, cy: 0.72, el: 0.05, yaw: 0, label: m, t: 0.2 }))) }),
    small: () => ({ cols: n * 2, rows: 3, cw: 110, ch: 130, cells: [0, 1, 2].flatMap(r => ids.flatMap(id => [0.6, 2.7].map(yaw => ({ id, yaw, anim: r === 1 ? 'run' : 'idle', t: 0.5, speed: 2, zoom: [1.15, 1.0, 0.72][r], cy: 0.55, el: 0.42, night: r === 2 })))) }),
    tris: () => null,
    big: () => ({ cols: Math.min(4, n), rows: Math.ceil(n / 4), cw: 420, ch: 520, cells: ids.map(id => ({ id, yaw: -0.45, t: 0.4, zoom: 1.12 })) }),
    bigb: () => ({ cols: Math.min(4, n), rows: Math.ceil(n / 4), cw: 420, ch: 520, cells: ids.map(id => ({ id, yaw: 2.6, t: 0.4, zoom: 1.12 })) }),
  };
  const strip = (a, ts, o = {}) => ({ cols: ts.length, rows: n, cw: 200, ch: 230, cells: ids.flatMap(id => ts.map(t => ({ id, anim: a, t, yaw: 0.9, zoom: 0.92, cy: 0.55, label: t.toFixed(2), ...o, ...(o.f ? o.f(t) : {}), f: undefined }))) });
  Object.assign(S, { run: () => strip('run', [0.4, 0.47, 0.54, 0.61, 0.68, 0.75], { move: 1.9, speed: 1.9 }), walk: () => strip('walk', [0.4, 0.5, 0.6, 0.7, 0.8, 0.9], { move: 0.7, speed: 0.7 }), jump: () => strip('jump', [0.03, 0.1, 0.18, 0.28, 0.4, 0.5], { f: t => ({ y: Math.max(0, Math.sin(Math.min(1, t / 0.5) * 1.6) * 0.32) * (t > 0.06 ? 1 : 0) }) }), land: () => strip('land', [0, 0.06, 0.12, 0.2, 0.28, 0.38]), aim: () => strip('aim', [0.3, 0.3, 0.3, 0.3, 0.3, 0.3], { gun: 1, yaw: 0.7 }), ko: () => strip('ko', [0.08, 0.25, 0.42, 0.55, 0.7, 1.15]), cheer: () => strip('cheer', [0.05, 0.14, 0.24, 0.34, 0.48, 0.62], { yaw: 0.3 }), fall: () => strip('fall', [0.05, 0.15, 0.25, 0.35, 0.42, 0.48], { y: 0.2 }) });
  const names = want.length ? want : ['line', 'face', 'run', 'jump', 'land', 'aim', 'ko', 'cheer'];
  for (const k of names) { if (k === 'tris') { console.log(await pg.evaluate(() => CHX.map(d => d.id + ' ' + [-1, 0, 1].map(l => { const D = chxData(d, l), n = D.I.length / 3, m = Array.from(D.I).filter((v, i) => D.O[D.I[i - i % 3] * 2] > (l<0?0:l?.62:.42)).length / 3; return n + '+' + m; }).join('  ')).join('\n'))); continue; } let o = S[k] ? S[k]() : strip(k, [0, 0.12, 0.25, 0.4, 0.6, 0.9]); if (k === 'aim') o.cells.forEach((c, i) => { const j = i % 6; c.yaw = [0.7, -0.7, 0, 1.57, 1.57, 0.7][j]; c.aim = [0, 0, 0, 0.6, -0.6, 0][j]; if (j === 5) { c.anim = 'shoot'; c.t = 0.05; } c.label = ['front', 'left', 'front0', 'up', 'down', 'shoot'][j]; }); const W = o.cols * o.cw, H = o.rows * o.ch; await pg.setViewportSize({ width: W, height: H }); const i = await pg.evaluate(o => sheet(o), o); await pg.screenshot({ path: path.join(out, 'chx_' + k + '.png') }); console.log(k, JSON.stringify(i)); }
  await b.close(); srv.close();
})();
