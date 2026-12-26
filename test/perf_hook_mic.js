// 勾勾乐 6 个人真的在打 + 麦克风：量数字用（GitHub 上跑，参数用 _ 分开，因为那边只能带一个参数）
// node test/perf_hook_mic.js 6_peer_all | 6_peer_off | 6_srv_all | 6_srv_off
const [n, how, mic] = (process.argv[2] || '6_srv_off').split('_');
Object.assign(process.env, { CONFIGS: n + ',hook,' + mic, PEER: how === 'peer' ? '1' : '0', D3: '0', TALK: '1', THR: '1', SECS: '10' });
require('./perf_mic');
