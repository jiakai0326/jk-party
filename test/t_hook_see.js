// 🪝 网慢（来回 60 / 150 / 300 毫秒、抖、掉 5%）时：勾中停格那一格，钩子要在被勾的人身上；被拉时不跳；分数每部一样（纯 node）。拿旧版比：GOU_SRC=旧的 g_hook.js node test/t_hook_see.js
process.env.GOU_CHECK = '1'; process.argv = [...process.argv.slice(0, 2), '3', '4', 'ffa']; require('./perf_hook_net');
