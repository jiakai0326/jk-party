// Runs the whole release list as balanced lanes. One line per test. A failed test is run once more ALONE and, if green then,
// is marked "PASSED ON RERUN" (never hidden). A test that fails twice is a real failure: everything stops, exit 1.
//
//   node test/run_all.js                      whole list (test/release.txt), 2 lanes
//   node test/run_all.js t_smoke t_hook:duo   only these (a name that is not in the list is run with default weight)
//   --lanes N     number of lanes (default 2; each lane holds one test slot the whole time)
//   --shard i/n   only part i of n (for several machines; the split is fixed by the weights in the list)
//   --slot FILE   slot script (default: env JK_SLOT, else ../slot.js if it is there, else none)   --no-slot
//   --list FILE   other list         --out DIR   logs (default shots/run)        --timeout S (default 540)
//   --skip a,b    leave these specs or tags out (they are printed as LEFT OUT, never silently)
//   --keep-going  after a real failure run the rest anyway, so one run shows every red (still exit 1)
// In the list, tag `opt` = the test file is not in every branch: where it is missing the test is printed as ABSENT and not run.
//
// spec:  t_name            -> node test/t_name.js
//        t_name:arg        -> node test/t_name.js arg
//        t_all@K           -> part K of 5 of all games (KEYPART=K/5)
// A test passes when: exit code 0, no line with FAIL, ERRORS is [], BAD is 0 or [] (or only the entries allowed in the list with badok=).
const http = require('http'), fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = { lanes: 2, list: path.join(__dirname, 'release.txt'), out: path.join(ROOT, 'shots', 'run'), timeout: 540, skip: [] }, picks = [];
for (let i = 0; i < argv.length; i++) { const a = argv[i];
  if (a === '--lanes') opt.lanes = +argv[++i]; else if (a === '--shard') opt.shard = argv[++i]; else if (a === '--slot') opt.slot = argv[++i]; else if (a === '--no-slot') opt.noSlot = 1;
  else if (a === '--list') opt.list = argv[++i]; else if (a === '--out') opt.out = argv[++i]; else if (a === '--timeout') opt.timeout = +argv[++i]; else if (a === '--skip') opt.skip = argv[++i].split(',').filter(Boolean);
  else if (a === '--dry') opt.dry = 1; else if (a === '--keep-going') opt.keep = 1; else if (a.startsWith('--')) { console.error('unknown option ' + a); process.exit(2); } else picks.push(a); }
const slot = opt.noSlot ? null : opt.slot || process.env.JK_SLOT || (fs.existsSync(path.join(ROOT, '..', 'slot.js')) ? path.join(ROOT, '..', 'slot.js') : null);

// ---- the list
const listed = fs.readFileSync(opt.list, 'utf8').split(/\r?\n/).map(l => l.replace(/#.*/, '').trim()).filter(Boolean).map(l => { const p = l.split(/\s+/), o = { spec: p[0], w: +p[1] || 90, badok: [], tags: [] }; for (const x of p.slice(2)) { if (x.startsWith('badok=')) o.badok = x.slice(6).split(','); else o.tags.push(x); } return o; });
let jobs = picks.length ? picks.map(s => listed.find(j => j.spec === s) || { spec: s, w: 90, badok: [], tags: [] }) : listed;
const leftOut = jobs.filter(j => opt.skip.includes(j.spec) || opt.skip.some(t => j.tags.includes(t))); jobs = jobs.filter(j => !leftOut.includes(j));
const absent = jobs.filter(j => j.tags.includes('opt') && !fs.existsSync(path.join(ROOT, 'test', j.spec.replace(/[@:].*/, '') + '.js'))); jobs = jobs.filter(j => !absent.includes(j));
jobs.sort((a, b) => b.w - a.w || (a.spec < b.spec ? -1 : 1));
if (opt.shard) { const [i, n] = opt.shard.split('/').map(Number), bins = Array.from({ length: n }, () => ({ w: 0, l: [] })); for (const j of jobs) { const b = bins.reduce((m, x) => (x.w < m.w ? x : m)); b.w += j.w; b.l.push(j); } jobs = bins[i - 1].l; }
fs.mkdirSync(opt.out, { recursive: true }); fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
jobs.forEach((j, i) => { const m = j.spec.match(/^([^@:]+)(?:@(\d+)|:(.*))?$/); j.id = i; j.file = 'test/' + m[1] + '.js'; j.args = m[3] != null ? [m[3]] : []; j.env = m[2] ? { KEYPART: m[2] + '/5' } : {}; j.log = path.join(opt.out, j.spec.replace(/[@:]/g, '_') + '.log'); j.timeout = opt.timeout; j.tries = 0; });

if (argv.includes('--dry')) { console.log(jobs.length + ' tests, weight ' + jobs.reduce((t, j) => t + j.w, 0) + ': ' + jobs.map(j => j.spec).join(' ')); if (absent.length) console.log('absent: ' + absent.map(j => j.spec).join(' ')); if (leftOut.length) console.log('left out: ' + leftOut.map(j => j.spec).join(' ')); process.exit(0); } // --dry: only print what would run

// ---- pass or fail, from the exit code and the log
function verdict(j, r) {
  let txt = ''; try { txt = fs.readFileSync(j.log, 'utf8'); } catch {}
  const why = [], notes = [];
  if (r.timedOut) why.push('timeout ' + j.timeout + ' s'); else if (r.code !== 0) why.push('exit ' + r.code);
  const fails = txt.split(/\r?\n/).filter(l => /FAIL/.test(l)); if (fails.length) why.push(fails.length + ' FAIL line(s): ' + fails[0].trim().slice(0, 140));
  for (let l of txt.split(/\r?\n/)) { // a line may be "BAD 0 ERRORS []": look at both halves
    const e = l.match(/(^|\s)ERRORS\s*(.*)$/); if (e) { if (e[2].trim() !== '[]') why.push('ERRORS ' + e[2].trim().slice(0, 300)); l = l.slice(0, e.index); }
    const m = l.match(/^BAD\s*(.*)$/); if (!m) continue; const v = m[1].trim(); if (v === '0' || v === '[]') continue; let arr = null; try { arr = JSON.parse(v); } catch {}
    if (Array.isArray(arr)) { const real = arr.filter(x => !j.badok.some(p => String(x).startsWith(p))); if (real.length) why.push('BAD ' + JSON.stringify(real).slice(0, 160)); else notes.push('known BAD ' + JSON.stringify(arr)); } else why.push('BAD ' + v.slice(0, 120)); }
  const skips = txt.split(/\r?\n/).filter(l => /^SKIP/.test(l)); if (skips.length) notes.push(skips.length + ' SKIP: ' + skips[0].trim().slice(0, 100));
  const lines = txt.split(/\r?\n/), show = lines.filter(l => /FAIL|^BAD [^0\[]|CRASH|Error|failed|TIMEOUT/.test(l)).slice(0, 14).map(l => l.trim().slice(0, 260)); // what a person needs to see
  if (!why.length) show.length = 0; else if (!fails.length) show.push(...lines.filter(Boolean).slice(-4).map(l => l.trim().slice(0, 260)));
  return { ok: !why.length, why: why.join('; '), notes: notes.join('; '), show: [...new Set(show)] };
}

// ---- hand out the work
const T0 = Date.now(), queue = jobs.slice(), waiting = [], busy = new Map(), rerunQ = []; let stopped = null, finishedLanes = 0, alone = null, doneCount = 0;
const mins = () => ((Date.now() - T0) / 60000).toFixed(1), say = s => console.log(s);
const GH = !!process.env.GITHUB_ACTIONS, gh = (level, title, lines) => { if (GH) console.log('::' + level + ' title=' + title.replace(/[,:\r\n]/g, ' ') + '::' + lines.join('\n').replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A')); }; // notes on the run page, readable without signing in
const detail = v => { for (const l of v.show || []) say('    | ' + l); };
const logOf = j => (j.tries ? j.log.replace(/\.log$/, '.rerun.log') : j.log);
const pub = j => ({ id: j.id, spec: j.spec, file: j.file, args: j.args, env: j.env, log: logOf(j), timeout: j.timeout });
function pump() {
  while (waiting.length) {
    if (stopped) { waiting.shift().send({ done: 1 }); continue; }
    if (alone) break; // a rerun is going: everybody else waits
    if (rerunQ.length) { if (busy.size) break; const j = rerunQ.shift(), w = waiting.shift(); alone = j; j.lane = w.lane; busy.set(j.id, j); say('RERUN ' + j.spec + ' alone (try 2 of 2) ...'); w.send({ ...pub(j), fresh: 1 }); continue; }
    if (!queue.length) { if (busy.size) break; waiting.shift().send({ done: 1 }); continue; } // a running test may still fail and need a rerun: wait for it
    const j = queue.shift(), w = waiting.shift(); j.lane = w.lane; busy.set(j.id, j); w.send(pub(j));
  }
}
function onResult(b) {
  const j = busy.get(b.id); if (!j) return; busy.delete(b.id);
  const v = fs.existsSync(path.join(ROOT, j.file)) ? verdict({ ...j, log: logOf(j) }, b) : { ok: false, why: 'no such file ' + j.file, notes: '' };
  j.tries++; const tail = b.secs + 's lane ' + b.lane + (v.notes ? ' | ' + v.notes : ''), at = () => ' [' + doneCount + '/' + jobs.length + ', ' + mins() + ' min]';
  if (alone === j) { alone = null; doneCount++;
    if (v.ok) { j.state = 'rerun'; j.secs2 = b.secs; say('PASSED ON RERUN ' + j.spec + ' ' + tail + ' | first try failed: ' + j.why1 + at()); gh('warning', 'PASSED ON RERUN ' + j.spec, ['first try failed: ' + j.why1, ...(j.show1 || [])]); }
    else { j.state = 'fail'; j.why2 = v.why; say('FAIL ' + j.spec + ' ' + tail + ' | ' + v.why + ' | failed twice (alone too): REAL FAILURE' + (opt.keep ? ', going on with the rest' : ', stopping')); detail(v); gh('error', 'FAIL ' + j.spec + ' (twice)', ['second try: ' + v.why, ...v.show, 'first try: ' + j.why1, ...(j.show1 || [])]); if (!opt.keep) stopped = 'real failure: ' + j.spec; }
  } else if (v.ok) { j.state = 'pass'; j.secs = b.secs; doneCount++; say('PASS ' + j.spec + ' ' + tail + at()); }
  else { j.secs = b.secs; j.why1 = v.why; j.show1 = v.show; say('failed once ' + j.spec + ' ' + tail + ' | ' + v.why + ' | will run it again alone'); detail(v); rerunQ.push(j); }
  pump();
}
const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); let body = ''; req.on('data', d => (body += d)); req.on('end', () => {
  const send = o => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/next') { const lane = u.searchParams.get('lane'); waiting.push({ lane, send }); return pump(); }
  if (u.pathname === '/result') { send({}); return onResult(JSON.parse(body)); }
  send({}); }); });
srv.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + srv.address().port, n = Math.max(1, Math.min(opt.lanes, jobs.length)), kids = [];
  say('run_all: ' + jobs.length + ' tests, ' + n + ' lane(s)' + (opt.shard ? ', shard ' + opt.shard : '') + (slot ? ', slots from ' + slot : ', no slot script') + ', logs in ' + opt.out);
  if (absent.length) say('ABSENT in this branch, not run (' + absent.length + '): ' + absent.map(j => j.spec).join(' '));
  if (leftOut.length) say('LEFT OUT on purpose (' + leftOut.length + ', run them elsewhere): ' + leftOut.map(j => j.spec).join(' '));
  const killAll = () => { for (const k of kids) { if (k.exitCode != null) continue; if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(k.pid), '/T', '/F'], { stdio: 'ignore' }); else { try { k.kill('SIGTERM'); } catch {} } } };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { say('run_all: stopped by signal'); killAll(); process.exit(130); });
  for (let i = 1; i <= n; i++) { const lane = [path.join(__dirname, 'lane.js'), url, String(i)], k = spawn(process.execPath, slot ? [slot, process.execPath, ...lane] : lane, { cwd: ROOT, stdio: 'inherit' }); kids.push(k);
    k.on('exit', code => { finishedLanes++; if (code && !stopped) say('run_all: lane ' + i + ' ended with code ' + code);
      for (const j of [...busy.values()]) if (j.lane === String(i)) { try { fs.appendFileSync(logOf(j), '\nFAIL run_all: the lane died while this test ran\n'); } catch {} onResult({ id: j.id, lane: i, code: 1, secs: 0, timedOut: false }); } // its test counts as failed
      if (finishedLanes === n) finish(); else pump(); }); }
  function finish() {
    const pass = jobs.filter(j => j.state === 'pass'), re = jobs.filter(j => j.state === 'rerun'), fail = jobs.filter(j => j.state === 'fail'), notRun = jobs.filter(j => !j.state);
    say('');
    if (re.length) say('PASSED ON RERUN (' + re.length + '): ' + re.map(j => j.spec + ' [first: ' + j.why1 + ']').join(' ; '));
    if (fail.length) say('REAL FAILURE: ' + fail.map(j => j.spec + ' [' + j.why2 + ']').join(' ; '));
    if (notRun.length) say('NOT RUN (' + notRun.length + '): ' + notRun.map(j => j.spec).join(' '));
    const red = fail.length || notRun.length;
    say('RESULT ' + (red ? 'RED' : 'GREEN') + ': ' + pass.length + ' passed first time, ' + re.length + ' passed on rerun, ' + fail.length + ' failed, ' + notRun.length + ' not run' + (leftOut.length ? ', ' + leftOut.length + ' left out' : '') + ', ' + mins() + ' min');
    gh(red ? 'error' : 'notice', (opt.shard ? 'part ' + opt.shard.split('/')[0] + ' ' : '') + (red ? 'RED' : 'GREEN'), [jobs.map(j => (j.state === 'pass' ? 'PASS ' : j.state === 'rerun' ? 'PASSED ON RERUN ' : j.state === 'fail' ? 'FAIL ' : 'NOT RUN ') + j.spec + (j.secs != null ? ' ' + (j.secs2 != null ? j.secs2 : j.secs) + 's' : '')).join(' | '), mins() + ' min' + (absent.length ? ' | absent: ' + absent.map(j => j.spec).join(' ') : '')]);
    say('seconds: ' + jobs.filter(j => j.secs != null).map(j => j.spec + ' ' + j.secs).join(', '));
    srv.close(); process.exit(red ? 1 : 0);
  }
});
