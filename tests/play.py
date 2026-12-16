import os
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844})
 errors=[]
 p.set_default_timeout(4000)
 p.on("pageerror",lambda e:print(e) or errors.append(str(e)))
 p.on('console',lambda m:print(m.text) if m.type=='error' else None)
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765')
 p.screenshot(path='/tmp/a.jpg')
 p.fill('#nick','小明')
 p.click('text=開始單人遊戲')
 p.click('text=關掉鬧鐘，迎接新一天')
 p.click('text=換校服');p.click('text=穿好這套')
 p.click('text=出門上學');p.click('text=港鐵')
 p.evaluate('S.t=12;tick()');p.wait_for_timeout(200)
 p.screenshot(path='/tmp/b.jpg')
 print(p.inner_text('body'),errors)
 p.evaluate('S.t=69;tick();closeBox();move(4);quiz();answer(1);S.t=191;tick();closeBox();vote(0,0);S.t=300;tick()')
 p.wait_for_timeout(500)
 print(p.inner_text('body')[:120],errors)
 with p.expect_download(timeout=3500) as dl:p.click('text=下載結局卡')
 print(dl.value.suggested_filename)
 p.goto('http://localhost:8765')
 p.click('text=教師開房');p.fill('#pin','1234');p.click('text=建立班房')
 p.wait_for_timeout(600)
 print('teacher',p.inner_text('body')[:120],errors,p.locator('.qr svg').count())
 assert not errors
