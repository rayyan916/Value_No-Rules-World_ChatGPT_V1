"""Run against a fresh local server with TEACHER_PIN=1234."""
import asyncio,json,websockets
async def connect():
 return await websockets.connect('ws://127.0.0.1:8765/ws',proxy=None,max_queue=128)
async def send(w,**d):await w.send(json.dumps(d))
async def wait(w,match):
 async with asyncio.timeout(8):
  while True:
   d=json.loads(await w.recv())
   if match(d):return d
async def test():
 h=await connect()
 await send(h,op='create',pin='1234',duration=300)
 code=(await wait(h,lambda d:'code' in d))['code']
 async def join(key=None):
  w=await connect()
  await send(w,op='join',code=code,key=key)
  return w, json.loads(await w.recv())
 group=await asyncio.gather(*(join() for _ in range(35)))
 group.sort(key=lambda g:g[1]['id'])
 assert (await join())[1].get('error')
 await send(h,op='toggle')
 for w,_ in group:
  await wait(w,lambda d:d.get('state')=='run')
  await send(w,op='pos',loc=4,look=1)
  await send(w,op='act',delta=[-1]*6,a='test')
 await wait(h,lambda d:d.get('counts',{}).get('test')==35)
 await send(group[0][0],op='social',a=1,to=1)
 await wait(group[1][0],lambda d:d.get('type')=='event')
 await send(h,op='toggle')
 await wait(h,lambda d:d.get('state')=='pause')
 await group[2][0].close()
 w,d=await join(group[2][1]['key'])
 assert d['id']==2
 await send(h,op='end')
 await wait(w,lambda d:d.get('state')=='end')
 print('PASS 35 players, capacity, actions, social, pause, reconnect, end')
asyncio.run(test())
