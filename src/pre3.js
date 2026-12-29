  // ═══ 🎬 按「开始」不要停一下（pre3.js）═══
  // 1. chx2Q：还没有 3D 时的平面画面用它画人。以前几个人在同一格当场画，手机一按开始就停 0.5 到 1.5 秒。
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
  // 2. 房间里选了 3D 游戏：先把 three.js 载好（wk 地图的游戏连图集也先画好），一次只做几毫秒，做完就没有计时器。换游戏、离开房间就放掉
  const PRE3 = { wall: 1, plane: 1, movers: 1, sumo: 1, hide: 1, street: 1, hook: 0, escape: 0, snipe: 0, kart: 0, rush: 0, horde: 0 }; // 1 = 用 wk 的图集
  let pre3S = null;
  function pre3Go(g) { if (pre3S && pre3S.g === g) return; pre3Off(); if (!(g in PRE3)) return; const s = (pre3S = { g, t: 0, it: null, ok: 0 }); s.t = setTimeout(pre3Step, 1200, s); }
  function pre3Stop() { if (pre3S) { clearTimeout(pre3S.t); pre3S.t = 0; pre3S = null; } } // 开始玩了：做好的留给游戏用
  function pre3Off() { if (!pre3S) return; pre3Stop(); wkAtP = null; }
  function pre3Step(s) {
    s.t = 0; if (s !== pre3S) return; if (document.hidden || lzQ.length || lzWt) { s.t = setTimeout(pre3Step, 1000, s); return; }
    if (!s.ok) { cmLoad3().then(k => { if (s !== pre3S || !k) return; s.ok = 1; if (s.g === 'hook') chxPrep(me.id, 0, [0]); /* 勾勾乐自己那个用最细的模型 */ if (PRE3[s.g]) s.t = setTimeout(pre3Step, 300, s); }); return; }
    if (!s.it) s.it = wkPreG(); if (!wkSlice(s.it, 4)) s.t = setTimeout(pre3Step, 60, s);
  }
