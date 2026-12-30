// 🍎 用 Safari 的引擎（WebKit）+ 真的触控跑别的测试：node test/t_ios.js t_smoke | t_tap:hold | t_all@3 | 320x568-t_newbie:mid（前面写大小 = 换成那个屏幕）| tap-t_tap:hold（CDP 的手指换成真的点一下）
// 只在 GitHub 跑（要另外装 WebKit）。怎样换的看 test/ios.js。WebKit 不等于真 iPhone：声音、麦、相机、显卡都不一样
const cp = require('child_process'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const a = process.argv[2] || 't_smoke', m = /^(?:(\d+x\d+)-)?(tap-)?([^@:]+)(?:@(\d+)|:(.*))?$/.exec(a), env = { ...process.env }; delete env.JK_BROKER; if (m[1]) env.IOS_VP = m[1]; if (m[2]) env.IOS_TAP = '1'; if (m[4]) env.KEYPART = m[4] + '/5';
const t0 = Date.now(), had = fs.existsSync(require('playwright').webkit.executablePath()); // 装 WebKit 要多久也印出来：卡住的时候才知道是装的慢还是测的慢
const MK = path.join(require('os').tmpdir(), 'jk_webkit_ok'); // 这台机器装过系统零件才有。同一个分支第二次跑会从缓存拿到 WebKit，但系统零件没有，一开就倒（2026-12-29）
// 分两步，做好的那步留着：以前绑在一起，一边慢过 150 秒就把下载好的也删掉从头来，三次都装不完，测试根本没跑到（2026-12-30 三次）
const step = (what, args, clean) => { for (let i = 0; i < 3; i++) { const t = Date.now(), r = cp.spawnSync('timeout', ['-k', '5', '240', 'npx', 'playwright', ...args], { encoding: 'utf8' }); if (r.status === 0) { console.log(`ios: ${what} ${Math.round((Date.now() - t) / 1000)} 秒`); return true; } console.log(`ios: ${what} 第 ${i + 1} 次没成功（${Math.round((Date.now() - t) / 1000)} 秒）`, String((r.stderr || '') + (r.stdout || '')).trim().split('\n').slice(-2).join(' | ').slice(-300)); cp.spawnSync('bash', ['-c', clean], { stdio: 'ignore', timeout: 60000 }); } return false; };
if (!had) step('下载 WebKit', ['install', 'webkit'], 'rm -rf ~/.cache/ms-playwright/webkit-* ~/.cache/ms-playwright/__dirlock');
if (!fs.existsSync(MK) && step('装系统零件', ['install-deps', 'webkit'], 'sudo pkill -9 apt-get; sudo dpkg --configure -a')) fs.writeFileSync(MK, '1');
console.log(had && Date.now() - t0 < 1500 ? 'ios: WebKit 本来就有' : 'ios: 装 WebKit 用了 ' + Math.round((Date.now() - t0) / 1000) + ' 秒');
const r = cp.spawnSync(process.execPath, ['-r', path.join(__dirname, 'ios.js'), path.join(__dirname, m[3] + '.js'), ...(m[5] != null ? [m[5]] : [])], { cwd: ROOT, env, stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);
