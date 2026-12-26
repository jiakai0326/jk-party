// temp: repeat runs
const { spawnSync } = require('child_process'), path = require('path'), H = { base: path.join(__dirname, 'ab', 'base.html'), next: path.join(__dirname, '..', 'party.html') };
const run = (f, v) => { const r = spawnSync(process.execPath, [path.join(__dirname, f), 'duo'], { env: { ...process.env, HTML: H[v] }, encoding: 'utf8', timeout: 150000 }), o = (r.stdout || '') + (r.stderr || ''); const bad = r.status !== 0 || /FAIL/.test(o) || !/ERRORS \[\]/.test(o); return { bad, why: (o.match(/.*FAIL.*/) || o.match(/TypeError.*/) || ['exit ' + r.status + ' ' + o.slice(-150)])[0].slice(0, 200) }; };
let bad = 0;
if (process.argv[2] === 'force') { for (const v of ['base', 'next', 'base', 'next']) { const r = run('t_hfold.js', v); console.log('forced old test', v, r.bad, r.why); if (!r.bad || !/wins|textContent/.test(r.why)) { bad++; console.log('FAIL not reproduced on ' + v + ': ' + r.why); } } }
else { for (let i = 0; i < 5; i++) { const w = i === 4, r = run(w ? 't_hfnew.js' : 't_hook.js', 'next'); if (r.bad) { bad++; console.log('FAIL run ' + i + (w ? ' forced ' : ' ') + r.why); } } }
console.log('ERRORS []'); process.exit(bad ? 1 : 0);
