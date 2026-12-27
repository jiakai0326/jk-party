// 旧版的 src（测「房间里有人还没更新」用）：从 git 拿，没有就去 GitHub 拿那一个 commit（要写整个号码）。拿不到回 ''。不放进 repo
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), R = path.join(__dirname, '..');
module.exports = c => {
  const git = (...a) => cp.execFileSync('git', a, { cwd: R, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }), d = path.join(os.tmpdir(), 'jk_upd_' + c.slice(0, 10));
  try { if (fs.existsSync(path.join(d, 'src', '.ok'))) return path.join(d, 'src'); try { git('cat-file', '-e', c + '^{commit}'); } catch { git('fetch', '-q', '--depth=1', 'https://github.com/jiakai0326/jk-party.git', c); }
    fs.mkdirSync(path.join(d, 'src'), { recursive: true }); for (const f of String(git('ls-tree', '--name-only', c, 'src/')).trim().split('\n')) fs.writeFileSync(path.join(d, f), git('show', c + ':' + f)); fs.writeFileSync(path.join(d, 'src', '.ok'), ''); return path.join(d, 'src'); } catch { return ''; }
};
