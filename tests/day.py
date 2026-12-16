import os,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
 errors=[]
 for wh in [(360,780),(768,1024),(1366,768),(844,390)]:
  p=b.new_page(viewport=dict(zip(('width','height'),wh)))
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(pathlib.Path('NoSchoolRules.html').resolve().as_uri())
  p.evaluate("init('學生',300);begin();clearInterval(timer);last=performance.now()")
  print(wh,p.evaluate("""()=>{let z=[],over=0;for(let i=0;i<=300;i++){
 S.t=i;last=performance.now();tick()
 if(i===300)break
 if(!z.includes(S.z))z.push(S.z)
 if(mode==='incident')dlg.querySelector('.grid button').click()
 if(i===1)act('整理書包','order')
 if(i===4)act('吃早餐','eat')
 if(i===7){dress();commitWear()}
 if(i===12)depart(20)
 if(i===30)go(3)
 if(i===52)act('聽早會','order')
 if(i===61)go(4)
 if(lessons[S.z]&&i-times[S.z]===4){quiz();answer(1)}
 if(i===194)vote(0,0)
 if(i===274)vote(1,1)
 over=Math.max(over,document.documentElement.scrollWidth-innerWidth)
 }return [z.length,over,S.arrived,S.heard,S.log.length,Object.keys(S.quiz).length,S.ended]}"""))
  assert p.locator('section').count()==4
  print(p.evaluate("""async()=>{for(let a of Array.from(document.images))await a.decode();return 'images OK'}"""))
  p.close()
 print(errors);assert not errors
