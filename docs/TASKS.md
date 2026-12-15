# Tasks
_Updated: 2026-12-16 by Claude Code_

## Now
- [x] 🔢 头顶号码 18:04 上线。
- [x] 三个 session 的 branch（真乒乓、投篮、射箭）18:35 merge 上线。
- [x] 射箭三局两胜 + 局间 / 最终结算画面（claude/bow-game-5467d6 4dcabc1）19:00 上线。
- [x] 认手搬到后台线程（乒乓 / 投篮 / 射箭不卡）+ 头顶号码地上捡道具，22:03 上线（v0.7.0）。
- [x] 投篮改成真的投篮动作（v0.8.0 上线）：举手停一下 → 往上推 → 手腕压（压了比较准）；画面有第一人称的手拿球、镜头小画面画整只手骨架。
- [x] 乒乓「还是有延迟、打到那一下掉帧」：自己打到马上回球不等房主、换球不跳、挥拍认得更快、画面省力（v0.9.0 上线）。
- [x] 🪝 勾勾乐（v0.10.0 上线）：走位、👊 打、⚡ 闪现、🪝 按住转圈放手勾（拉过来 + 晕），3 条命 2 分钟，一个人有电脑。
- [ ] 真手机几个人玩勾勾乐：延迟感觉、钩子转速（GOU.H_SPIN 4.2 ≈ 1.5 秒一圈）、伤害 / 冷却合不合适，照他的感觉调。
- [ ] 真手机试：乒乓挥拍门槛（1.15 / 4.2）、投篮 HP.HAND 1.9 / HP.SWIPE 2.0、射箭捏住判定，照他的感觉调。
- [x] v0.4.0（乒乓 + iPhone 开麦）17:55 上线。
- [ ] 上线后：iPhone 再试开麦（原因是 AudioSession，已修）；真手机试乒乓认手顺不顺。
- [ ] 真手机看 3D 卡不卡；卡就降画质（pixelRatio 1、去 antialias）或给 2D 开关。
- [ ] 等 Jia Kai 3–4 人真手机玩一局镜头大逃杀，照 feedback 改。

## Next
- [ ] 等 Jia Kai 跟朋友用真手机玩过之后的 feedback 再改（先看 `docs/KNOWN_ISSUES.md` 里「还没验证」那几个）。
- [ ] 玩法用的是「叫号杀」（他没选，用了推荐的），玩过再问要不要改。要看的点在 KNOWN_ISSUES「还没验证」。

## Blocked
- [ ] 真手机 / 真人测试 — waiting on: Jia Kai 跟朋友

## Recently done (last 5)
- 2026-12-15 clone 到 `C:\Users\poo\Documents\jk-party`，源码从 `jk-party-v5-src.zip` 放进来
- 2026-12-15 `py build.py` = 线上 index.html；`t_reg.js` 全过；`t_all.js` 98/100（阿瓦隆、狼人杀要 5 人，预期）
- 2026-12-15 建 project-log 文档
- 2026-12-15 源码 + 文档 push 到 main（26ab514，用 jiakai0326）
- 2026-12-15 做了 📸 镜头大逃杀（src/g_cam.js）和 🎤 开麦（src/mic.js），加 t_cam.js / t_mic.js；同天上线（e94bb4a 源码、fdea741 index.html）
