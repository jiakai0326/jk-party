// One lane of test/run_all.js. Asks the runner for the next test, runs it as its own node process, reports back.
// Keeps ONE browser open for the whole lane (tests get it through JK_BROKER in lib.js; every test still makes fresh contexts).
// A test that needs other browser flags (fake mic, ...) makes the lane close the browser and open one with those flags: never two at once.
// usage (run_all.js starts it): node test/lane.js <runner url> <lane number>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const ORCH = process.argv[2], LANE = process.argv[3], ROOT = path.join(__dirname, '..');
let server = null, key = null, used = 0, launching = Promise.resolve();
const closeBrowser = async () => { const s = server; server = null; key = null; used = 0; if (s) { let ok = 0; try { await Promise.race([s.close().then(() => { ok = 1; }), new Promise(r => setTimeout(r, 15000))]); } catch {} if (!ok) console.log('lane ' + LANE + ': browser did not close in 15 s, killed'); try { process.kill(s.process().pid, 'SIGKILL'); } catch {} } };
const lend = args => (launching = launching.then(async () => { // one at a time
  const k = JSON.stringify(args || []);
  if (server && k !== key) await closeBrowser();
  if (!server) { server = await chromium.launchServer({ args: args || [] }); key = k; }
  used++; return server.wsEndpoint();
}));
const broker = http.createServer((req, res) => { let b = ''; req.on('data', d => (b += d)); req.on('end', async () => {
  let out; try { out = { ws: await lend(JSON.parse(b || '{}').args) }; } catch (e) { out = { err: String(e.message || e).slice(0, 300) }; }
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out)); }); });
const killTree = pid => { if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }); else { try { process.kill(-pid, 'SIGKILL'); } catch {} try { process.kill(pid, 'SIGKILL'); } catch {} } };
const api = async (p, body) => { const r = await fetch(ORCH + p, body ? { method: 'POST', body: JSON.stringify(body) } : undefined); return r.json(); };
function runJob(job, brokerUrl) {
  return new Promise(resolve => {
    const t0 = Date.now(), log = fs.createWriteStream(job.log); let timedOut = false, child;
    const env = { ...process.env, ...job.env, JK_BROKER: brokerUrl }; if (job.noShare) delete env.JK_BROKER;
    try { child = spawn(process.execPath, [path.join(ROOT, job.file), ...job.args], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' }); }
    catch (e) { log.end('lane: cannot start: ' + e.message + '\n'); return resolve({ code: 1, secs: 0, timedOut }); }
    child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
    const timer = setTimeout(() => { timedOut = true; killTree(child.pid); }, job.timeout * 1000);
    child.on('error', e => { log.write('lane: ' + e.message + '\n'); });
    child.on('close', (code, sig) => { clearTimeout(timer); log.end(timedOut ? '\nlane: TIMEOUT after ' + job.timeout + ' s, killed\n' : '', () => resolve({ code: code == null ? 1 : code, secs: Math.round((Date.now() - t0) / 1000), timedOut })); });
  });
}
(async () => {
  await new Promise(r => broker.listen(0, '127.0.0.1', r));
  const brokerUrl = 'http://127.0.0.1:' + broker.address().port + '/';
  const bye = async code => { await closeBrowser(); broker.close(); process.exit(code); };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => bye(1));
  for (;;) {
    let job; try { job = await api('/next?lane=' + LANE); } catch (e) { console.error('lane ' + LANE + ': runner is gone (' + e.message + '), stopping'); return bye(1); }
    if (job.done) return bye(0);
    if (job.fresh || used >= 12) await closeBrowser(); // a rerun starts with a new browser; and a long lane gets a new one now and then
    const r = await runJob(job, brokerUrl);
    if (r.code !== 0 || r.timedOut) await closeBrowser(); // do not let a broken test leave anything behind
    try { await api('/result', { id: job.id, lane: LANE, ...r }); } catch (e) { console.error('lane ' + LANE + ': runner is gone, stopping'); return bye(1); }
  }
})().catch(async e => { console.error('lane ' + LANE + ' crashed: ' + (e.stack || e)); await closeBrowser(); process.exit(1); });
