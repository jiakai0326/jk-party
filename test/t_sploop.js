const { spawnSync } = require('child_process'), path = require('path'); let g = 0, b = 0; const t0 = Date.now();
while (Date.now() - t0 < 440e3) { const r = spawnSync('node', [path.join(__dirname, 't_spone.js')], { encoding: 'utf8', timeout: 90e3 }), l = (r.stdout || '').split('\n').find(x => x.includes('tap the friend')) || 'none ' + (r.stdout || '').slice(-200), ok = /^ok/.test(l); ok ? g++ : b++; console.log(ok ? 'good' : 'FAIL ' + l); }
console.log('SUM good ' + g + ' bad ' + b);
