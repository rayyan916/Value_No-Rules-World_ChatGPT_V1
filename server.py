import asyncio, json, os, secrets, time, io, mimetypes, pathlib, random, hmac
from websockets.asyncio.server import serve
from websockets.asyncio.server import broadcast
from websockets.http11 import Response
from websockets.datastructures import Headers
import qrcode,qrcode.image.svg
root=pathlib.Path(__file__).resolve().parent/'docs'
rooms={}
clock=time.monotonic
PIN=os.getenv('TEACHER_PIN') or secrets.token_hex(4)
if not os.getenv('TEACHER_PIN'): print('本機教師密碼',PIN,flush=True)
def http(conn,req):
    if req.path=='/ws' and req.headers.get('Upgrade','').lower()=='websocket': return
    path=req.path.split('?')[0].lstrip('/') or 'index.html'
    f=(root/path).resolve()
    if not f.is_relative_to(root) or not f.is_file(): return conn.respond(404,'Missing')
    return Response(200,'OK',Headers({'Content-Type':mimetypes.guess_type(str(f))[0] or 'application/octet-stream','Cache-Control':'no-cache'}),f.read_bytes())
def out(ws,**data):
    if ws: broadcast([ws],json.dumps(data,ensure_ascii=False))
def now(r):
    return min(300,r['t']+((clock()-r['base'])*300/r['duration'] if r['state']=='run' else 0))
def notify(r):
    t=now(r)
    if t>=300:r.update(t=300,state='end')
    ps=list(r['p'].values())
    msg=dict(type='sync',t=t,state=r['state'],duration=r['duration'],school=r['school'],people=[[p['loc'],p['look'],bool(p['ws'])] for p in ps],votes=r['votes'],neg=r['neg'],history=r['history'])
    broadcast([p['ws'] for p in ps if p['ws']],json.dumps(msg))
    out(r['host'],**msg,counts=r['counts'])
async def handle(ws):
    r=p=None
    try:
        async for raw in ws:
            d=json.loads(raw)
            op=d.get('op')
            if not r:
                if op=='create':
                    if not hmac.compare_digest(str(d.get('pin','')).encode(),PIN.encode()):return out(ws,error='教師密碼不正確')
                    code=str(secrets.randbelow(900000)+100000)
                    while code in rooms:code=str(secrets.randbelow(900000)+100000)
                    r=rooms[code]=dict(host=ws,key=secrets.token_urlsafe(18),p={},t=0,base=clock(),state='wait',duration=d['duration'] if d.get('duration') in [180,300,600] else 300,school=[85]*6,votes=[[],[]],neg=True,counts={},history=[[85]*6],born=clock())
                    url=str(d.get('url',''))[:500]+'?room='+code
                    buf=io.BytesIO()
                    qrcode.make(url,image_factory=qrcode.image.svg.SvgPathImage).save(buf)
                    out(ws,type='welcome',code=code,key=r['key'],id=-1,qr=buf.getvalue().decode().split('<svg',1)[1])
                else:
                    code=str(d.get('code'))
                    r=rooms.get(code)
                    if not r:return out(ws,error='找不到房間，請核對代碼')
                    k=d.get('key')
                    if k==r['key']:
                        r['host']=ws
                        out(ws,type='welcome',code=code,key=k,id=-1)
                    else:
                        if k in r['p']:p=r['p'][k]
                        elif k or r['state']!='wait' or len(r['p'])>=35:return out(ws,error='已滿座、已開始或連線憑證失效')
                        else:
                            k=secrets.token_urlsafe(18)
                            p=r['p'][k]=dict(id=len(r['p']),loc=0,look=0,last=-10,until=0,mute=False)
                        p['ws']=ws
                        out(ws,type='welcome',code=code,key=k,id=p['id'])
                notify(r)
            elif ws==r['host']:
                if op=='toggle' and r['state']!='end':
                    r.update(t=now(r),base=clock(),state='pause' if r['state']=='run' else 'run')
                if op=='end':r.update(t=300,state='end')
                if op=='neg':r['neg']=not r['neg']
                notify(r)
            elif p and p['ws']==ws:
                t=now(r)
                if op=='pos':
                    p.update(loc=max(0,min(15,int(d['loc']))),look=int(d['look'])%100000,mute=bool(d.get('mute')))
                if r['state']!='run' or t>=300:continue
                if op=='act' and t-p['last']>.45:
                    p['last']=t
                    for i,x in enumerate(d['delta'][:6]):r['school'][i]=max(0,min(100,r['school'][i]+max(-12,min(12,int(x)))*.38))
                    a=str(d['a'])[:30]
                    if a in r['counts'] or len(r['counts'])<400:r['counts'][a]=r['counts'].get(a,0)+1
                if op=='vote':
                    j=0 if 191<=t<236 else 1 if 272<=t<290 else -1
                    if j>=0 and not any(x[0]==p['id'] for x in r['votes'][j]):r['votes'][j].append([p['id'],int(d['v'])%4])
                if op=='social' and t>=p['until']:
                    a=int(d['a'])%26
                    bad=a>=18
                    if bad and (not r['neg'] or p['mute']):continue
                    p['until']=t+(25 if bad else 6)
                    group=[q for q in r['p'].values() if q!=p and q['ws'] and q['loc']==p['loc'] and (not bad or not q['mute'] and t>=q.get('safe',0))]
                    q=random.choice(group) if bad and group else next((q for q in group if q['id']==d.get('to')),None)
                    if q:
                        if bad:q['safe']=t+45
                        out(q['ws'],type='event',a=a,src=p['id'])
                        if bad and len(group)>1:out(next(u for u in group if u!=q)['ws'],type='witness',a=a)
                    else:out(ws,type='npc',a=a)
                if op=='reply':
                    target=next((q for q in r['p'].values() if q['id']==d.get('to')),None)
                    if target and t>=p.get('replyAt',0):
                        p['replyAt']=t+4
                        out(target['ws'],type='answer',v=int(d['v'])%3)
    except Exception: pass
    finally:
        if r and r['host']==ws:r['host']=None
        if p and p.get('ws')==ws:p['ws']=None
async def main():
    async with serve(handle,'0.0.0.0',int(os.getenv('PORT',8765)),process_request=http,max_size=4096):
        while True:
            await asyncio.sleep(.45)
            for code,r in list(rooms.items()):
                if clock()-r["born"]>7200:
                    r.update(state="end",t=300)
                    notify(r)
                    rooms.pop(code)
                    continue
                t=now(r)
                if t>=10*len(r['history']) and r['state']=='run':
                    bots=35-sum(bool(p['ws']) for p in r['p'].values())
                    for i in range(6):r['school'][i]=max(0,min(100,r['school'][i]+bots/35*random.choice([-5,-3,-2,1,2])))
                    for p in r['p'].values():
                        if not p['ws']:p['loc']=4 if t>65 else 3
                    r['history'].append(r['school'][:])
                notify(r)
if __name__=='__main__':asyncio.run(main())
