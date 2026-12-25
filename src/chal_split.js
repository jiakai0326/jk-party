  // ═══ 🤝 挑战：钱怎样分（纯计算，不碰网络、不碰画面）═══
  // 全部用「仙」（整数）算，加起来一定刚好。这份跟 docs/challenge_sql_draft.sql 里的 ch_share / ch_nets / ch_transfers 是同一套规则，改一边要改两边。
  // 1. 一个人放的钱平均分到每一天；除不尽的仙，从第 1 天开始每天多 1 仙。
  // 2. 那天没做的人，那天的份拿出来，平均分给那天有做的人；除不尽的仙，从第 (天数-1) 个人开始轮流多拿 1 仙（每天换人开始，不会一直是同一个人）。
  // 3. 那天没有人做 = 大家都留着自己的。大家都做 = 也没有东西要分。
  // 4. 最后谁给谁：找最少次数（把刚好互相抵掉的人分成最多组）。
  const CHS = (() => {
    const share = (amt, days, d) => Math.floor(amt / days) + (d <= amt % days ? 1 : 0); // d 从 1 开始
    // amts[i] = 第 i 个人放多少仙；done[d][i] = 第 d+1 天第 i 个人有没有做（只放已经结束的天）
    function nets(amts, days, done) {
      const n = amts.length, lost = Array(n).fill(0), got = Array(n).fill(0), log = [];
      done.forEach((row, k) => {
        const d = k + 1, win = [], miss = []; for (let i = 0; i < n; i++) (row[i] ? win : miss).push(i);
        if (!win.length || !miss.length) return;
        let pot = 0; miss.forEach(i => { const s = share(amts[i], days, d); lost[i] += s; pot += s; log.push({ d, i, sen: -s }); });
        const base = Math.floor(pot / win.length), rem = pot % win.length;
        win.forEach((i, j) => { const s = base + ((j - (d - 1) % win.length + win.length) % win.length < rem ? 1 : 0); got[i] += s; if (s) log.push({ d, i, sen: s }); });
      });
      return { lost, got, net: got.map((g, i) => g - lost[i]), log };
    }
    function transfers(net) {
      const id = net.map((v, i) => i).filter(i => net[i]), n = id.length, out = []; if (!n) return out;
      const full = (1 << n) - 1, sum = new Array(full + 1).fill(0), best = new Array(full + 1).fill(0), pick = new Array(full + 1).fill(0);
      for (let m = 1; m <= full; m++) { let b = -1; for (let i = 0; i < n; i++) if (m >> i & 1) { const q = m ^ (1 << i); sum[m] = sum[q] + net[id[i]]; if (best[q] > b) { b = best[q]; pick[m] = i; } } best[m] = b + (sum[m] === 0 ? 1 : 0); }
      if (sum[full]) throw new Error('net does not add up to 0');
      let m = full, grp = [];
      const flush = () => { // 一组里面：欠最多的先给要收最多的
        const L = grp.map(i => ({ i, v: net[i] })).sort((a, b) => a.i - b.i); grp = [];
        for (;;) { let a = null, b = null; for (const x of L) { if (x.v < 0 && (!a || x.v < a.v)) a = x; if (x.v > 0 && (!b || x.v > b.v)) b = x; } if (!a) break; const s = Math.min(-a.v, b.v); a.v += s; b.v -= s; out.push({ from: a.i, to: b.i, sen: s }); }
      };
      while (m) { const i = pick[m]; grp.push(id[i]); m ^= 1 << i; if (sum[m] === 0) flush(); }
      return out;
    }
    const rm = (sen, sign) => (sen < 0 ? '−' : sign && sen > 0 ? '+' : '') + 'RM' + (Math.abs(sen) % 100 ? (Math.abs(sen) / 100).toFixed(2) : String(Math.abs(sen) / 100));
    return { share, nets, transfers, rm };
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = CHS; // 测试和假服务器用
