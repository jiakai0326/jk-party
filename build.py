import sys
t=open('src/tpl.html',encoding='utf8').read()
app=open('src/offline.js',encoding='utf8').read()+'\n'+open('src/app.js',encoding='utf8').read()  # offline.js 要先跑（✈️ 离线模式）
# 插在 app.js 的「MAIN」前面（同一个 IIFE 里，可以用 app.js 的东西）：g_new4 第四批合作游戏、g_cam 镜头大逃杀、g_pong 手挥大乒乓、g_hao 头顶号码、g_bow 手势射箭、g_hoop 手势投篮、g_hook 勾勾乐、mic 开麦
extra='\n'.join(open('src/'+f,encoding='utf8').read() for f in ['chx.js','wk.js','sk.js','my.js','g_new4.js','g_cam.js','g_pong.js','g_hao.js','g_bow.js','g_hoop.js','g_dunk.js','g_hook.js','g_hook_ko.js','g_escape.js','g_snipe.js','g_zap.js','cup.js','g_poolcup.js','g_pool.js','g_bond.js','adminedit.js','g_kart.js','g_rush.js','g_horde.js','g_move.js','g_hide.js','mic.js'] if __import__('os').path.exists('src/'+f))
css=open('src/app.css',encoding='utf8').read()
import os
for f in ['extra2.css','extra3.css','premium.css']:
    if os.path.exists('src/'+f): css+=open('src/'+f,encoding='utf8').read()
extra+='\n'+open('src/g_hook_rate.js',encoding='utf8').read()  # 勾勾乐的数据和评分（自己一行，几个分支才不会撞）
extra+='\n'+open('src/away.js',encoding='utf8').read()  # 📡 有人断线：先帮他玩 / 换房主
MARK='  // ═══ MAIN ═══'
if extra:
    assert MARK in app; app=app.replace(MARK, extra+'\n'+MARK,1)
out=t.replace('/*CSS*/',css,1).replace('/*APP*/',app,1)
open('party.html','w',encoding='utf8').write(out); print(len(out))
