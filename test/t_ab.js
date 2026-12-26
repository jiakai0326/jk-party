// temp: same machine, live version and new version take turns
const { spawn, spawnSync } = require('child_process'), path = require('path'), os = require('os');
const [load, reps] = (process.argv[2] || '0x3').split('x').map(Number), out = [], V = { base: path.join(__dirname, 'ab', 'base.html'), next: path.join(__dirname, '..', 'party.html') };
const L = []; for (let i = 0; i < load; i++) L.push(spawn(process.execPath, ['-e', 'for(;;);'], { stdio: 'ignore' }));
const R = { base: [], next: [] }, fps = { base: [], next: [] };
for (let i = 0; i < reps; i++) for (const k of i % 2 ? ['next', 'base'] : ['base', 'next']) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 't_hookd.js'), 'duo'], { env: { ...process.env, HTML: V[k] }, encoding: 'utf8', timeout: 200000 }), o = (r.stdout || '') + (r.stderr || '');
  R[k].push(r.status === 0 ? 0 : 1); (o.match(/FPS k\d (.*)/g) || []).forEach(x => fps[k].push(x.slice(7)));
  if (r.status !== 0) { const d = (o.match(/DIAG.*/) || o.match(/\w*Error.*/) || [''])[0].replace(/"/g, ''); for (let j = 0; j < d.length && j < 1000; j += 235) out.push('FAIL ' + k + ' ' + d.slice(j, j + 235)); }
}
L.forEach(p => p.kill()); const s = a => a.reduce((x, y) => x + y, 0);
console.log(`FAIL SUM cpus ${os.cpus().length} ${os.cpus()[0].model} load ${load}: base ${s(R.base)}/${R.base.length} next ${s(R.next)}/${R.next.length}`); console.log(`FAIL FPS base ${fps.base.slice(0, 9).join(' ')} next ${fps.next.slice(0, 9).join(' ')}`); out.slice(0, 11).forEach(x => console.log(x)); process.exit(1);
