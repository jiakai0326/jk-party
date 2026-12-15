import sys
from PIL import Image
out=sys.argv[1]; ims=[Image.open(f'/home/claude/party/v5/shots/{n}.png') for n in sys.argv[2:]]
h=max(i.height for i in ims); w=sum(i.width for i in ims)+10*(len(ims)-1)
m=Image.new('RGB',(w,h),'#444'); x=0
for i in ims: m.paste(i,(x,0)); x+=i.width+10
if m.width>1800: m=m.resize((1800,int(m.height*1800/m.width)))
m.save(f'/home/claude/party/v5/shots/{out}.png')
