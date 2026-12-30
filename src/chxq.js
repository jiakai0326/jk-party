  // ═══ 🎬 按「开始」不要停一下（chxq.js）═══
  // chx2Q：还没有 3D 时的平面画面用它画人。以前几个人在同一格当场画，手机一按开始就停 0.5 到 1.5 秒。
  //    现在叫 Worker 画，画好之前先画一个他颜色的小人影；游戏自己加的动作 Worker 不认识，就 30 毫秒最多当场画一张，其他人先用很像的动作（as）
  let preAt = 0;
  function preOld(k, an) { for (let i = k.indexOf(an); i > 0; i = k.indexOf(an, i + 1)) if (chxLast[k.slice(0, i)]) return true; return false; } // 这个人画过别的动作：chx2 自己会先用旧的那张，不会停
  function preDot(x, px, py, h, c) { x.save(); x.globalAlpha *= 0.75; x.fillStyle = c; x.beginPath(); x.arc(px, py - h * 0.68, h * 0.2, 0, 7); x.fill(); x.beginPath(); x.ellipse(px, py - h * 0.24, h * 0.17, h * 0.24, 0, 0, 7); x.fill(); x.restore(); }
  function chx2Q(x, who, px, py, h, o, as) {
    if (!as && !chxWkBad) { if (chx2(x, who, px, py, h, { ...o, wk: 2 }) !== false) return; } else {
      const n = (chxNeed = {}); try { chx2(x, who, px, py, h, o); } finally { chxNeed = null; } if (!n.o) return; if (preOld(n.key, o.anim)) { chx2(x, who, px, py, h, o); return; }
      if (performance.now() - preAt > 30) { if (chxDat[n.d.id + n.o.lod]) { chx2(x, who, px, py, h, o); preAt = performance.now(); return; } chxData(n.d, n.o.lod); preAt = performance.now(); /* 先做身体，下一次才画 */ }
      if (as && !chxWkBad && chx2(x, who, px, py, h, { ...o, anim: as, wk: 2 }) !== false) return;
    }
    preDot(x, px, py, h, o.ring || pcolor(who));
  }
