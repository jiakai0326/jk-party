// turns heat.js output into run-page notes, one per game
const L = require('fs').readFileSync(process.argv[2], 'utf8').split('\n'), T = process.argv[3] || '', m = new Map(); let er = '';
for (const l of L) { if (l.startsWith('ERRORS')) er = l; if (!l.startsWith('HEAT ')) continue; const o = JSON.parse(l.slice(5)), k = o.tag.split(':')[0]; if (!m.has(k)) m.set(k, []); m.get(k).push(o); }
const esc = s => s.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A');
for (const [k, r] of m) { const t = r.map(o => { const { fns, cv, ...z } = o; const p = JSON.stringify(z); return p + (cv ? '\n  cv ' + JSON.stringify(cv.slice(0, 5)) : '') + (fns && fns.length ? '\n  fn ' + fns.slice(0, 5).join(' || ') : ''); }).join('\n'); console.log('::notice title=HEAT ' + T + ' ' + k + '::' + esc(t.slice(0, 9000))); }
if (er && er !== 'ERRORS []') console.log('::notice title=HEAT ' + T + ' ERRORS::' + esc(er));
