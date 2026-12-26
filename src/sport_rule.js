  // ═══ 🏃 运动记录：有哪几种、合不合理、曲线要的数（纯计算，node 可以直接测）═══
  // 合不合理的数字跟 docs/sport_sql_draft.sql 的 sp_check 一样，改一边要改两边（test/t_sport_sql.js 会对）
  const SPR = (() => {
    // u：数什么。rep = 几下，sec = 几秒，m = 几米，空 = 只算几分钟。cam：镜头 / GPS 数得到。need：两个都要写
    const K = {
      push: { n: '俯卧撑', u: 'rep', cam: 'cam' }, squat: { n: '深蹲', u: 'rep', cam: 'cam' }, plank: { n: '平板撑', u: 'sec', cam: 'cam' }, run: { n: '跑步', u: 'm', cam: 'gps', need: 1 },
      walk: { n: '走路', u: 'm' }, swim: { n: '游泳', u: 'm' }, bike: { n: '骑脚车', u: 'm' }, ball: { n: '羽球 / 打球' }, gym: { n: '健身' }, other: { n: '其他' },
    };
    const DAYMAX = { push: [1500, '俯卧撑超过 1500 下'], squat: [2000, '深蹲超过 2000 下'], plank: [3600, '平板撑超过 1 小时'], run: [60000, '跑超过 60 公里'], walk: [60000, '走超过 60 公里'], swim: [20000, '游超过 20 公里'], bike: [300000, '骑超过 300 公里'] };
    const FAST = { push: [2, '一秒超过 2 下，太快了。看一下几下和几分钟'], squat: [2, '一秒超过 2 下，太快了。看一下几下和几分钟'], run: [6.5, '比人跑得还快。看一下公里和时间'], walk: [2.8, '走路没有这么快。是跑步的话，记跑步'], swim: [2.2, '比人游得还快。看一下公里和时间'], bike: [17, '骑得太快了，像坐车。看一下公里和时间'] };
    // v / s = 这一笔（没有写 = null），tv / ts = 那天同一种已经有多少、那天全部已经几秒。可以存 = 空的字
    function check(k, v, s, tv, ts) {
      if (!K[k]) return '选一种运动';
      if ((v != null && v < 1) || (s != null && s < 1)) return '数字要大过 0';
      if (K[k].u === 'rep' && v == null) return '写几下';
      if (k === 'plank' && v == null) return '写几分几秒';
      if (k === 'run' && (v == null || s == null)) return '写几公里和几分钟';
      if (K[k].u === 'm' && v == null && s == null) return '写几公里或几分钟';
      if (!K[k].u && s == null) return '写几分钟';
      if (s > 43200) return '一次最多 12 小时';
      if (DAYMAX[k] && v != null && tv + v > DAYMAX[k][0]) return '一天' + DAYMAX[k][1] + '，不像真的。看一下有没有写错';
      if (FAST[k] && v != null && s != null && v > s * FAST[k][0]) return FAST[k][1];
      if (ts + (s || 0) > 57600) return '一天运动超过 16 小时，不像真的。看一下有没有写错';
      return '';
    }
    const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
    // 曲线：到 today 为止 n 天，每天多少。k = 'all' 是全部运动几分钟（秒加起来）；by = 'v' 数几下 / 几米 / 几秒，'s' 数时间
    function days(L, today, n, k, by) {
      const o = Array.from({ length: n }, (_, i) => ({ d: add(today, i - n + 1), v: 0, self: 0 })), at = {}; o.forEach(x => (at[x.d] = x));
      for (const r of L) { const x = at[r.d]; if (!x || (k !== 'all' && r.k !== k)) continue; const v = (k === 'all' || by === 's' ? r.s : r.v) || 0; x.v += v; if (r.src === 'self') x.self += v; }
      return o;
    }
    return { K, check, days, add, NOTE: 24, NAME: 12, BACK: 7, MAX: 30 };
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = SPR; // 测试和假服务器用
