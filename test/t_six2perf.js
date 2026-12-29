// 🌡️ 四个游戏：现在线上那一版（仓库里的 index.html）对这次的，同一台、同一个假时钟、轮流画，每格多重（只印数字）。node test/t_six2perf.js sprint,swing,pool8,snooker
const { execSync, spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), old = path.join(R, 'old_live.html');
fs.writeFileSync(old, execSync('git show HEAD:index.html', { cwd: R, maxBuffer: 4e7 })); const nw = path.join(R, 'party.html');
const r = spawnSync('node', [path.join(__dirname, 'perf_look.js'), process.argv[2] || 'sprint,swing,pool8,snooker'], { cwd: R, env: { ...process.env, OLD: old, NEW: nw, N: /pool|snook/.test(process.argv[2]) ? '30' : '50' }, encoding: 'utf8', maxBuffer: 4e7 }); console.log(r.stdout, r.stderr); fs.unlinkSync(old);
const bad = /ERR|ERRORS/.test(r.stdout) || !/mid80/.test(r.stdout); console.log(bad ? 'BAD' : 'ALL OK'); process.exit(bad ? 1 : 0);
