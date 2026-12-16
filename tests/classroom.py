import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
 errors=[]
 def page():
  p=b.new_page()
  p.set_default_timeout(4500)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto('http://127.0.0.1:8765/')
  return p
 h=page()
 h.click('text=教師開房');h.fill('#pin','1234');h.click('text=建立班房');h.wait_for_selector('#toggle')
 code=h.evaluate('room.code')
 assert h.locator('.qr svg').count()==1
 g=[]
 for i in [0,1]:
  p=page();p.click('text=加入班房');p.fill('#alias','測試');p.fill('#code',code);p.click('text=進入等候室');p.wait_for_selector('text=你已入座');g.append(p)
 h.click('#toggle')
 for p in g:
  p.wait_for_selector('#scene');p.evaluate('S.arrived=true;move(3)')
 g[0].wait_for_timeout(800)
 g[0].evaluate('friends(1);interact(0)')
 g[1].wait_for_selector('text=接受及回應');g[1].click('text=接受及回應')
 h.click('#toggle');g[0].wait_for_function('S.pause');g[0].reload();g[0].wait_for_selector('#scene')
 h.click('#toggle');g[0].wait_for_function('!S.pause')
 h.on('dialog',lambda d:d.accept());h.click('button:text-is("結束")')
 for p in g:p.wait_for_selector('text=下載結局卡')
 print('browser classroom PASS',errors)
 assert not errors
