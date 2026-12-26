const { spawnSync } = require('child_process'), path = require('path'); let g = 0, b = 0; const t0 = Date.now();
while (Date.now() - t0 < 440e3) { const r = spawnSync('node', [path.join(__dirname, 't_spone.js')], { env: { ...process.env, HTML: path.join(__dirname, '../index.html') }, encoding: 'utf8', timeout: 90e3 }), l = (r.stdout || '').split('\n').find(x => x.startsWith('LOOP')) || 'LOOP none ' + (r.stdout || '').slice(-200).replace(/FAIL/g, 'F-'); /good/.test(l) ? g++ : b++; console.log(l); }
console.log('SUM good ' + g + ' bad ' + b);
