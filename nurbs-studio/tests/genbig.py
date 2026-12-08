import re,sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'out214.step')).read()
d0=src.index('DATA;')+5; d1=src.rindex('ENDSEC')
head=src[:d0]; body=src[d0:d1]
ids=[int(x) for x in re.findall(r'^#(\d+)=',body,re.M)]; mx=max(ids)
target=int(sys.argv[1])*1024*1024
out=open(sys.argv[2],'w'); out.write(head); n=0; size=len(head); i=0
while size<target:
    off=i*mx
    s=re.sub(r'#(\d+)',lambda m:'#%d'%(int(m.group(1))+off),body) if i else body
    out.write(s); size+=len(s); i+=1
out.write('ENDSEC;\nEND-ISO-10303-21;\n'); print(i,'copies',size/1e6,'MB')
