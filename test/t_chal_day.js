// 🤝 「今天」是哪一天（纯 node）：晚上问、锁屏、隔天早上才收到的回答，不可以拿来改手机的日期。不然按「今天开始」会一直说日期已经过了
const fs = require('fs'), path = require('path'), src = fs.readFileSync(process.env.CHAL || path.join(__dirname, '../src/chal.js'), 'utf8').replace(/\r\n/g, '\n');
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); }, cut = (a, b) => { const i = src.indexOf(a); if (i < 0) throw new Error('not found ' + a); return src.slice(i, src.indexOf(b, i)); };
const make = () => { const s = { now: 0, wait: 0, day: '' }, D = class extends Date { static now() { return s.now; } }, rpc = async () => { const today = s.day; s.now += s.wait; return { data: { today } }; };
  s.app = new Function('Date', 'netRace', 'chC', 'netErr', 'chSess', 'chAu', cut('  async function chApi(', '  const chId = ') + cut('  const chDay = t =>', '  const chWho = ') + 'return { chApi, chToday };')(D, p => p, () => ({ rpc }), () => 0, async () => {}, () => ({ user: () => null })); return s; }, MY = (d, h, m = 0) => Date.parse(`2026-12-${d}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+08:00`);
(async () => {
  const run = async (from, day, wait) => { const s = make(); s.now = from; s.day = day; s.wait = wait; await s.app.chApi('ch_get'); return s; };
  let s = await run(MY(27, 23, 30), '2026-12-27', 9 * 36e5); say('asked at 23:30, phone locked, answer comes at 08:30: today is the new day', s.app.chToday() === '2026-12-28', s.app.chToday());
  s = await run(MY(27, 23, 59), '2026-12-27', 90e3); say('asked at 23:59, answer 90 s later', s.app.chToday() === '2026-12-28', s.app.chToday());
  s = await run(MY(27, 12), '2026-12-27', 300); say('normal day', s.app.chToday() === '2026-12-27');
  s = await run(MY(25, 12), '2026-12-27', 300); say('phone set 2 days slow: still follows the server', s.app.chToday() === '2026-12-27', s.app.chToday()); s = await run(MY(29, 12), '2026-12-27', 8000); say('phone set 2 days fast, slow network: still follows the server', s.app.chToday() === '2026-12-27', s.app.chToday());
  console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
