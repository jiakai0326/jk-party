import sys
t=open('src/tpl.html',encoding='utf8').read()
app=open('src/app.js',encoding='utf8').read()
extra=''.join(open('src/'+f,encoding='utf8').read() for f in ['g_new4.js'] if __import__('os').path.exists('src/'+f))
css=open('src/app.css',encoding='utf8').read()
import os
if os.path.exists('src/extra2.css'): css+=open('src/extra2.css',encoding='utf8').read()
MARK='  // ═══ MAIN ═══'
if extra:
    assert MARK in app; app=app.replace(MARK, extra+'\n'+MARK,1)
out=t.replace('/*CSS*/',css,1).replace('/*APP*/',app,1)
open('party.html','w',encoding='utf8').write(out); print(len(out))
