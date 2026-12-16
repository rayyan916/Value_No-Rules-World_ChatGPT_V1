from playwright.sync_api import sync_playwright
import os,pathlib
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
 p=b.new_page()
 p.goto(pathlib.Path('NoSchoolRules.html').resolve().as_uri())
 states=p.evaluate("""()=>[
 'S.v.fill(80)','S.v[0]=80','S.v[6]=80;S.v[5]=65','S.v[4]=75',
 'S.quiz[13]=1','S.v[2]=90;add("投籃")','S.quiz[9]=1;add("實驗")',
 'for(let i=0;i<5;i++)add("玩手機")','S.late=50','S.v[0]=85;S.v[4]=30','','S.fixed=2'
 ].map(s=>{init('測試',300);S.arrived=true;let add=a=>S.log.push(['',a,0,'']);eval(s);return ending()})""")
 assert states==list(range(12)),states
 print('12 personal routes PASS')
 assert p.evaluate("""()=>[[90,90],[60,40],[60,60],[65,65],[25,25]].map(([q,h],i)=>{init('測試',300);S.school.fill(q);if(i===3)S.school[3]=20;S.history.push(Array(6).fill(h));return classId(S)})""")==list(range(5))
 print('5 class routes PASS')
 assert p.evaluate("""async()=>{let imgs=Object.values(assetList).map(src=>{let a=new Image;a.src=src;return a.decode()});await Promise.all(imgs);return imgs.length}""")==34
