const path = require('path'), lib = require('./lib_room.js'), w0 = lib.world, re = new RegExp(process.env.WHO || '^$'), src = process.env.MIX; // 整套房间测试，几台手机换成旧版（t_upd_sweep.js 用）
lib.world = o => { const W = w0(o), p0 = W.phone; W.phone = (id, k = {}) => p0(id, re.test(id) ? { ...k, src } : k); return W; };
