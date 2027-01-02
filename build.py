import sys, re
# 🆕 每次上线都要写「更新了什么」：src/news.js 最上面（不算草稿）那条的版本要等于 CHANGELOG.md 最上面的版本，不然停在这里
_m=re.search(r'^## v(\d+\.\d+\.\d+)', open('CHANGELOG.md',encoding='utf8').read(), re.M)
if not _m: sys.exit('build.py 停：CHANGELOG.md 找不到「## v1.2.3」这样的版本行')
VERSION=_m.group(1); _k=lambda v: tuple(int(x) for x in v.split('.'))
_nv=re.findall(r"^\s*\{\s*v:\s*'(\d+\.\d+\.\d+)'", open('src/news.js',encoding='utf8').read(), re.M)
_live=[v for v in _nv if _k(v)<=_k(VERSION)]
if not _live or _live[0]!=VERSION:
    sys.exit('build.py 停：CHANGELOG.md 最上面是 v%s，可是 src/news.js 没有这一版的「更新了什么」（现在最新的是 %s）。\n  → 在 src/news.js 的 NEWS 最上面加一条：{ v: \'%s\', d: \'年-月-日\', t: [\'🎯 一句玩家看得懂的话\'] }，再 build。' % (VERSION, ('v'+_live[0]) if _live else '没有', VERSION))
if _nv!=sorted(_nv,key=_k,reverse=True) or len(set(_nv))!=len(_nv): sys.exit('build.py 停：src/news.js 的 NEWS 要新的在上面、版本不可以重复：'+', '.join(_nv))
t=open('src/tpl.html',encoding='utf8').read()
app=open('src/offline.js',encoding='utf8').read()+'\n'+open('src/app.js',encoding='utf8').read()  # offline.js 要先跑（✈️ 离线模式）
# 插在 app.js 的「MAIN」前面（同一个 IIFE 里，可以用 app.js 的东西）：g_new4 第四批合作游戏、g_cam 镜头大逃杀、g_pong 手挥大乒乓、g_hao 头顶号码、g_bow 手势射箭、g_hoop 手势投篮、g_hook 勾勾乐、mic 开麦
# 💤 用到才读（src/lazy）：LZ(文件) = 这个文件的大 function 搬去旁边那一包，第一次用到才读。新的 g_xxx 自动算；大厅会用到的文件写在 LZ_NO
LZ_NO={'chx','adminedit','mic','bgk','ppl','sk'}  # 这里不写 .js：test/lib_room.js 照这份 build.py 里 .js 出现的次序接文件
LZ_KEEP='azDef,coActs,czDef,gfxRaf,n4Def,ez3Free,cmLoad3,cm3Free,gfxHide,gfxTick,gfxMkGo,gfxMkOff,gfxWait,zjPreHTML,sqSet,mvnMode,mvnLvs,bndMap,plrPg'  # 大厅、开机就会用到的 function（逗号隔开），留在原位。t_open1 会讲是哪一个
LZ=lambda f,s: "\n'@lz%s';\n" % ('' if f[:-3] in LZ_NO else ' '+f)+s+"\n'@lz';\n"
extra='\n'.join(LZ(f,open('src/'+f,encoding='utf8').read()) for f in ['chx.js','wk.js','sk.js','my.js','bgk.js','ppl.js','skin_bond.js','look_2.js','look_5.js','g_new4.js','g_cam.js','g_pong.js','g_hao.js','g_bow.js','g_hoop.js','g_dunk.js','hook_snd.js','g_hook.js','g_hook_ko.js','g_hook_sup.js','g_escape.js','g_escape3.js','g_esc4.js','g_esc4t.js','g_esc4u.js','g_esc5.js','g_esc5m.js','g_snipe.js','g_zap.js','cup.js','g_poolcup.js','g_pool.js','g_bond.js','g_bond_lv.js','adminedit.js','g_kart.js','g_rush.js','g_horde.js','g_move.js','g_move_n.js','g_hide.js','g_mozzie.js','g_wall.js','g_pigeon.js','g_pigeon3.js','g_pigeonm.js','g_street.js','g_street2.js','g_crown.js','g_plane.js','g_plane2.js','g_plane4.js','g_plane5.js','g_plane6.js','g_plane7.js','g_plane8.js','g_plane9.js','g_plane10.js','g_plane3.js','chxq.js','g_bump.js','g_talk.js','g_crew.js','g_mini.js','g_fart2.js','g_ndg2.js','look_7.js','look_8.js','g_shoot.js','g_snake.js','g_six1.js','g_five1.js','mic.js','g_five2.js','g_four1.js','g_three1.js'] if __import__('os').path.exists('src/'+f))
css=open('src/app.css',encoding='utf8').read()
import os
for f in ['extra2.css','extra3.css','premium.css','talk.css','look_7.css','look_8.css']:
    if os.path.exists('src/'+f): css+=open('src/'+f,encoding='utf8').read()
extra+='\n'+open('src/snd.js',encoding='utf8').read(); css+=open('src/snd.css',encoding='utf8').read()  # 🔈 没有声音的小牌子和修理卡
extra+=LZ('look_3.js',open('src/look_3.js',encoding='utf8').read())  # look_3：跑道、木头人、龙舟、跳绳、赶羊的画面
extra+=LZ('g_hook_rate.js',open('src/g_hook_rate.js',encoding='utf8').read())  # 勾勾乐的数据和评分（自己一行，几个分支才不会撞）
extra+='\n'+open('src/away.js',encoding='utf8').read()  # 📡 有人断线：先帮他玩 / 换房主
extra+=LZ('look_1.js',open('src/look_1.js',encoding='utf8').read())  # 🎨 LOOK1：叠高楼、别踩白块、眼力王的画面
extra+='\n'+open('src/room.js',encoding='utf8').read()  # 🏠 房间、换游戏、准备、菜单的画面
extra+='\n'+open('src/shell.js',encoding='utf8').read()  # 🏠 外壳：大厅 / 游戏 / 开房间 / 挑战 / 我
extra+='\n'+open('src/data.js',encoding='utf8').read()  # 📈 大家的数据：「我」页、个人卡、朋友今天
extra+='\n'+open('src/adminpage.js',encoding='utf8').read()  # ✅ 超级管理：打勾和打分
extra+='\n'+open('src/hud.js',encoding='utf8').read()  # 🏆 结算画面的领奖台
extra+='\n'+open('src/news.js',encoding='utf8').read()  # 🆕 更新了什么 + 有新版的提示
extra+='\n'+open('src/fb.js',encoding='utf8').read(); css+=open('src/fb.css',encoding='utf8').read()  # 🐑 写 feedback：怪怪的要先「阳」
extra+='\n'+open('src/online.js',encoding='utf8').read()  # 🟢 谁在线
extra+='\n'+open('src/auth.js',encoding='utf8').read()  # 👤 登入
css+=open('src/news.css',encoding='utf8').read()
for f in ['chal_split.js','chal_count.js','chal_login.js','chal_curve.js','chal.js','chal_cam.js','chal_run.js']: extra+='\n'+open('src/'+f,encoding='utf8').read()  # 🤝 朋友挑战
for f in ['sport_rule.js','sport.js']: extra+='\n'+open('src/'+f,encoding='utf8').read()  # 🏃 运动记录（要在 chal.js 后面）
css+=open('src/hud.css',encoding='utf8').read()  # 游戏里面的玻璃（只在 body 没有 .glass 的时候）
css+=open('src/glass.css',encoding='utf8').read()  # 玻璃（要最后）
css+=open('src/g_crew.css',encoding='utf8').read()  # 🍳 手忙脚乱
css+=open('src/six1.css',encoding='utf8').read()  # 🕶️ 红蓝密码、Ban Luck、炸翻天
css+=open('src/five1.css',encoding='utf8').read()  # 🎲 大话骰、想一样、你画我猜
css+=open('src/five2.css',encoding='utf8').read()  # 📡 同频、杀人游戏
css+=open('src/four1.css',encoding='utf8').read()  # ⚖️ 二选一、变色龙、盲人司机、太空内鬼
css+=open('src/three1.css',encoding='utf8').read()  # 🐺 狼人杀
css+=open('src/auth.css',encoding='utf8').read()  # 登入画面（用玻璃的颜色）
css+=open('src/room.css',encoding='utf8').read()  # 房间、换游戏、设置单、准备、菜单
css+=open('src/chal.css',encoding='utf8').read()
css+=open('src/sport.css',encoding='utf8').read()  # 运动记录
css+=open('src/mini8.css',encoding='utf8').read()  # 派对小游戏、屁屁泳圈、牛冬菇
css+=open('src/shell.css',encoding='utf8').read()  # 外壳
css+=open('src/data.css',encoding='utf8').read()  # 大家的数据
css+=open('src/adminpage.css',encoding='utf8').read()  # 超级管理那一页
# 🖼️ 游戏封面：covers/ 里有什么图就登记什么（网址带内容指纹，换了图手机才会重新下载）
import hashlib, json
_cv={f[:-5]:hashlib.md5(open('covers/'+f,'rb').read()).hexdigest()[:6] for f in (sorted(os.listdir('covers')) if os.path.isdir('covers') else []) if f.endswith('.webp')}
extra+='\n'+open('src/covers.js',encoding='utf8').read().replace('__COVERS__',json.dumps(_cv,separators=(',',':')),1)
MARK='  // ═══ MAIN ═══'
_i=app.index('  // ═════════ 牌桌'); _j=app.index(MARK); _n=[0]  # app.js 里的旧游戏：每一节一个标记（lazy.js 会把小的合起来）
def _mk(m): _n[0]+=1; return "  '@lz a%d';\n"%_n[0]+m[0]
app=app[:_i]+re.sub(r'^  // ═{5,} ',_mk,app[_i:_j],flags=re.M)+"  '@lz';\n"+app[_j:]
if extra:
    assert MARK in app; app=app.replace(MARK, extra+'\n'+MARK,1)
# 🧷 最外层的 function 同名：后面的会静静盖掉前面的（2026-12-25 大厅盖掉大乱斗的 shDraw），有就停
_fn=re.findall(r'^  (?:async )?function\*? ?([A-Za-z_$][\w$]*)',app,re.M); _dup=sorted({x for x in _fn if _fn.count(x)>1})
assert not _dup,'同名的 function：'+', '.join(_dup)
# 🧷 整个程式读不读得起来：const 跟 function 同名、少一个括号，页面会整张空白（2026-12-25 挑战页的 chWho）。没有 node 的机器就跳过
import subprocess, shutil
if shutil.which('node'):
    _r=subprocess.run(['node','--check','-'],input=app.encode('utf8'),capture_output=True)
    if _r.returncode: sys.exit('build.py 停：程式读不起来\n'+'\n'.join(l[:300] for l in _r.stderr.decode('utf8','replace').splitlines()[:6]))
# 🚪 先到的登入页（src/early.js）：放在最前面，大段的东西还在下载就看得到、写得进去。登入页的程式和 CSS 都是从正本剪来的，不会两边不一样
def cut(f,a,b):  # 剪 f 里面从 a 到 b（包括 b）的那一段；找不到或有两段就停
    s=open('src/'+f,encoding='utf8').read(); assert s.count(a)==1,'early 剪不到：%s %s'%(f,a); i=s.index(a); return s[i:s.index(b,i)+len(b)]
_auth=open('src/auth.js',encoding='utf8').read()
_pre='\n'.join([cut('app.js','  const $ = s =>','\n'),cut('app.js','  const NS = (','\n'),cut('app.js','  const store = {','\n  };\n'),cut('app.js','  const esc = s =>','\n'),cut('app.js','  const netErr = ','\n'),cut('app.js','  const uiGlass = ','\n'),cut('online.js','  const olName = ','\n')])
early=open('src/early.js',encoding='utf8').read()
for k,v in [('/*__PRE__*/',_pre),('/*__AUTH__*/',_auth),('/*__KB__*/',cut('app.js','  const vv = window.visualViewport;',"document.addEventListener('focusout', () => setTimeout(kbFit, 120));"))]:
    assert early.count(k)==1,k; early=early.replace(k,v)
css=re.sub(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'|/\*.*?\*/',lambda m:'' if m[0][:2]=='/*' else m[0],css,flags=re.S)
def css_early(s,words):  # 只留登入页用得到的规则（顺序不变）。后面整份 CSS 会再来一次，所以最后的样子跟以前一模一样
    out=[]; i=0
    while i<len(s):
        j=s.find('{',i); k=s.find(';',i)
        if j<0: break
        if 0<=k<j: out.append(s[i:k+1].strip()); i=k+1; continue  # @import 这种没有大括号的
        d=1; e=j+1
        while d: d+={'{':1,'}':-1}.get(s[e],0); e+=1
        h=s[i:j].strip(); body=s[j+1:e-1]; i=e
        if re.match(r'@(media|supports|layer|container)',h):
            x=css_early(body,words)
            if x: out.append(h+'{'+x+'}')
        elif h.startswith('@') or any(set(re.findall(r'[.#]([A-Za-z_][\w-]*)',re.sub(r':not\([^()]*\)','',q)))<=words for q in re.split(r',(?![^()]*\))',h)): out.append(h+'{'+body+'}')
    return ''.join(out)
_cls=lambda s:[x[0]+x[1] for x in re.findall(r'(?:class|id)="([^"]*)"|className = \'([^\']*)\'',s)]
_w=set(re.findall(r'[A-Za-z_][\w-]*',' '.join(_cls(early)+_cls(t[:t.index('/*EARLY*/')]))))|set(re.findall(r"auBtn\('(\w+)'",_auth))|{'glass','kb','sm'}
css0=css_early(css,_w); _kf=set(re.findall(r'animation(?:-name)?:([^;}]+)',re.sub(r'@(?:-webkit-)?keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}','',css0)))
css0=re.sub(r'@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}',lambda m:m[0] if any(re.search(r'(?<![\w-])'+re.escape(m[1])+r'(?![\w-])',x) for x in _kf) else '',css0)
# ✂️ 拿掉程式里的注解和每行前面的空格（压缩后省约 13%）。用 node 自己的解析器切，切完再读一次，每一个字都要跟原本一样，不一样就停。没有 node = 不切，照样能用
def squeeze(js,name):
    if not shutil.which('node'): print('没有 node：注解没拿掉'); return js
    r=subprocess.run(['node','--no-warnings','--expose-internals','src/squeeze.js'],input=js.encode('utf8'),capture_output=True)
    if r.returncode: sys.exit('build.py 停：%s 拿掉注解以后不一样\n%s'%(name,r.stderr.decode('utf8','replace')[:600]))
    return r.stdout.decode('utf8')
app=squeeze(app,'app'); early=squeeze(early,'early')
_lzn=len(re.findall(r"^'@lz[^'\n]*';$",app,re.M)); lz=[]
if shutil.which('node'):
    _r=subprocess.run(['node','--no-warnings','--expose-internals','src/lazy.js',str(_lzn),LZ_KEEP],input=app.encode('utf8'),capture_output=True)
    if _r.returncode: sys.exit('build.py 停：搬「用到才读」的时候\n'+_r.stderr.decode('utf8','replace')[:1500])
    _z=json.loads(_r.stdout.decode('utf8')); print('💤 app %d → %d，搬走 %d 包 %d'%(len(app),len(_z['main']),len(_z['parts']),sum(map(len,_z['parts'])))); app=_z['main']; lz=_z['parts']
    if '-v' in sys.argv: print('\n'.join(' '.join(map(str,x)) for x in _z['info'])); print(_z['games'])
for _s in (app,early,*lz):  # iOS 16.4 以前的 Safari 看不懂 (?<=…) 和 (?<!…)：有一个，整份程式就不跑，app 开不了
    if '(?<=' in _s or '(?<!' in _s: sys.exit('build.py 停：程式里有 (?<= 或 (?<! ，旧 iPhone 会整个开不了，换个写法')
assert '</script' not in early.lower() and app.count('// ═══ chx.js')==1 and app.count('// ═══ chx 只在页面 ═══')==1  # chx.js 的 Worker 靠这两行找自己的程式
out=t.replace('/*CSS0*/',css0,1).replace('/*CSS*/',css,1).replace('/*EARLY*/',early,1).replace('<!--LZ-->',''.join('<script type="text/plain" id="lz%d">%s</script>\n'%(i,x) for i,x in enumerate(lz)),1).replace('/*APP*/',app,1)
assert out.count('__JKP_VER__')==1; out=out.replace('__JKP_VER__',VERSION)
assert out.count('__ALL__')==1; out=out.replace('__ALL__',str(out.index('<script type="text/plain" id="lz')))  # 下载到大厅出来为止有多长（后面是游戏，大厅先出来）
open('version.json','w',encoding='utf8',newline='\n').write('{"v":"%s"}\n' % VERSION)  # 开着不关的人靠这个小文件知道有新版；上线时跟 index.html 一起 commit
_d=[v for v in _nv if _k(v)>_k(VERSION)]
print('news: v%s ok'%VERSION + (('，草稿（玩家还看不到）：'+', '.join(_d)) if _d else ''))
open('party.html','w',encoding='utf8').write(out); print(len(out))
