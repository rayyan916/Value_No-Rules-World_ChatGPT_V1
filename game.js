'use strict'
const $=id=>document.getElementById(id), app=$('app'),dlg=$('dlg'),clamp=(a,max=100)=>Math.max(0,Math.min(max,a)),avg=a=>a.reduce((s,n)=>s+n,0)/a.length, pick=a=>a[Math.floor(Math.random()*a.length)], range=n=>Array.from({length:n},(_,i)=>i),shuf=a=>[...a].sort(()=>Math.random()-.5)
const btn=(s,fn,c='')=>`<button class="${c}" onclick="${fn}">${s}</button>`,full=(s,f,c='')=>btn(s,f,'full '+c),img=k=>'art/'+k+'.webp',pic=k=>`<img class="hero" src="${img(k)}" alt="">`
const read=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch{}},save=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}}
let S,room,host=false,sock,online=false,live=false,info={},timer,last=0,audio,on=true,flash,deadline,expiry,mode='',retry=0,selected=0,keypad=0,requestData,latest,qr='',pending=false
const query=new URLSearchParams(location.search), server=()=>window.SERVER_URL||((location.port=='8765'||!location.hostname.endsWith('github.io')&&location.protocol.startsWith('http'))?location.origin:'')
function beep(f=620,d=.12){
 if(!on)return
 try{audio??=new AudioContext();audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.06;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}
}
function say(s){$('toast').textContent=s;clearTimeout(flash);flash=setTimeout(()=>$('toast').textContent='',3300)}
function closeBox(){dlg.close();mode='';deadline=expiry=null}
function popup(title,body,m='',sec=0,cb=null){
 closeBox();mode=m;dlg.innerHTML=btn('×','closeBox()','x')+'<h2>'+title+'</h2>'+body+(sec?'<small id="left"></small>':'');dlg.showModal();dlg.scrollTop=0
 if(sec){deadline=S.t+sec;expiry=cb}
}
dlg.oncancel=e=>{e.preventDefault();closeBox()}
function home(){
 app.innerHTML=`<div class="cover"><div class="intro"><span class="cap">校園模擬　/　01 日限定</span><h1 class="logo">沒有校規<br><span>的世界</span></h1><div class="card"><h3>今天，全校取消所有校規。</h3>當沒有人管你，你會怎樣過這一天？<input id="nick" maxlength="10" placeholder="輸入暱稱（請勿使用真名）" aria-label="暱稱">${full('開始單人遊戲　▶','startSolo()','gold')}<div class="row">${btn('加入班房','joinUI()','blue')+btn('教師開房','joinUI(true)')+btn('玩法','help()')}</div><div class="mini"><label>一局 <select id="duration" style="min-height:30px;padding:3px"><option value="180">3 分鐘</option><option selected value="300">5 分鐘</option><option value="600">10 分鐘</option></select></label>${btn('角色設定','avatarUI()')}</div></div></div></div>`
 if(query.get('room'))joinUI()
}
function help(){popup('今天由你決定',pic('s3')+'<p>06:30 起床。先穿校服、吃早餐，再按「出門」。到校後用地圖轉場，按同學互動。方向盤、點地面或 WASD 可在場內走動。M 開地圖，E 找同學，數字鍵選行動。</p><p>上課要自行回課室，體育在籃球場，科學可到實驗室。每節都有一題挑戰。小息與午膳會過去，留意鐘聲。</p><p>大家共享同一個校園。午膳和第九節可投票，實踐約定才會帶來改變。按「回顧」可補救。15:55 看見十年後其中一個可能。</p>'+full('知道了','closeBox()','gold'))}
function sprite(n){
 const face=['#ffdbb2','#e8ab76','#bd805b'][n%3],hair=['#142342','#59392e','#192d39'][Math.floor(n/3)%3],tee=['white','#183967','#f8c34c','#56bfc9'][Math.floor(n/100)%4],tie=Math.floor(n/1000)%3,pants=['#596278','#142544','#466aa1'][Math.floor(n/10000)%3]
 return `<svg viewBox="0 0 78 128" stroke="#102044" stroke-width="2.5" stroke-linejoin="round"><ellipse cx="39" cy="122" rx="30" ry="4" fill="#11274844" stroke="none"/><path fill="${pants}" d="M21 82H57L55 116H42L39 94 35 116H22Z"/><path fill="${Math.floor(n/30)%2?'white':'#172439'}" d="M21 112H35V122H14Q12 114 21 112M43 112H56Q68 115 63 122H43Z"/><rect x="12" y="54" width="54" height="36" rx="12" fill="${face}"/><path fill="${tee}" d="M22 52L9 66 16 75 22 72 20 ${Math.floor(n/60)%2?95:87}H58L56 72 63 75 69 66 56 52Z"/><path fill="#e8efff" d="M22 53L30 65 39 58 49 65 56 53"/>${tie==2?'':`<path fill="#1a4a89" d="M35 60L43 60 42 65 46 80 39 85 34 80 37 65Z" transform="rotate(${tie*22} 39 60)"/>`}<rect x="8" y="7" width="62" height="50" rx="24" fill="${face}"/><path fill="${hair}" d="M9 37L3 20 12 21 8 10 23 11Q40 -4 61 10L74 8 71 19 76 23 67 39 58 21 45 28 47 18 29 30 30 21Z"/><path d="M25 33v6M53 33v6" stroke-width="5" stroke-linecap="round"/><path d="M33 46Q39 51 45 46" fill="none"/>${Math.floor(n/9)%2?'<g fill="none"><circle cx="25" cy="36" r="9"/><circle cx="53" cy="36" r="9"/><path d="M34 36H44"/></g>':''}</svg>`
}
function avatarUI(){popup('選擇你的角色','<div id="av" style="width:105px;margin:auto">'+sprite(selected)+'</div>'+['膚色','髮色','眼鏡'].map((s,i)=>full('切換'+s,'changeAv('+i+')')).join('')+full('就這個造型','closeBox()','gold'))}
function changeAv(i){let k=[1,3,9][i],m=[3,3,2][i];selected+=k*(Math.floor(selected/k)%m===m-1?1-m:1);$('av').innerHTML=sprite(selected)}
function init(n,d){S={n:n.trim().replace(/[<>&"']/g,'').slice(0,10)||'同學',d,t:0,z:-1,loc:0,x:52,y:94,id:0,v:[50,50,75,65,50,50,50,50,85,60,20],school:Array(6).fill(85),history:[Array(6).fill(85)],wear:Array(10).fill(0),look:selected,base:selected,log:[],busy:0,until:0,arrived:false,ready:false,bag:false,phone:true,heard:false,done:{},quiz:{},votes:[[],[]],used:{},issues:[],fixed:0,neg:true,pause:false,seq:shuf(range(40)),events:0,feed:'鬧鐘響了！08:05 前到校。穿好校服，再選擇出門方式。',mood:0,late:0,auto:false}}
function startSolo(){if(!$('nick').value.trim())return $('nick').focus();init($('nick').value,+$('duration').value);beep();popup('「如果返學冇校規……」',pic('c5')+'<p>昨晚你說完這句話，手冊上的字突然全部消失。今早手機收到一則通告。</p><p><b>由今天起取消所有校規和校內扣分。請自行承擔行動的後果。</b></p><p>你仍可以向老師求助。現實法律與安全保障依然適用。</p>'+full('關掉鬧鐘，迎接新一天','begin()','gold'))}
function begin(){closeBox();live=true;app.innerHTML=`<div class="wrap"><header class="sticky"><b id="clock"></b><span id="period"></span><div>${btn('♪','sound(this)')} ${btn('選單','optionsUI()')}</div><progress id="progress" max="300"></progress></header><div class="screen"><div><div id="scene" class="scene" onclick="walk(event)"></div><div class="feed" id="feed"></div><nav>${btn('地圖 M','mapUI()','gold')+btn('同學 E','friends()')+btn('狀態','statusUI()')+btn('回顧','review()')}</nav></div><div class="card panel" id="panel"></div></div></div>`;last=performance.now();clearInterval(timer);draw();timer=setInterval(tick,125);tick();scrollTo(0,0)}
let music=false,note=0
function tune(){music=!music;closeBox();say(music?'背景音樂開啟':'背景音樂關閉')}
setInterval(()=>{
 if(!music||!live||!on||S.pause||document.hidden)return
 const a=avg(S.school)<50?[220,261.63,329.63,293.66,246.94,220,196,164.81]:[261.63,329.63,392,493.88,440,392,329.63,293.66,246.94,293.66,392,440,392,329.63,293.66,196]
 let f=a[note++%a.length];beep(f,.32);if(note%4===1)beep(f/2,.66)
},430)
function sound(el){on=!on;el.textContent=on?'♪':'靜';beep()}
function optionsUI(){popup('遊戲選單',(!online?full(S.pause?'繼續':'暫停','pauseSolo()'):'<p>班房 '+room.code+' · 由教師統一計時</p>')+full(S.mute?'接受情境互動':'拒絕負面互動','S.mute=!S.mute;pos();closeBox()')+full(music?'關閉背景音樂':'開啟背景音樂','tune()')+full('玩法','help()')+full('離開本局','quit()'))}
function pauseSolo(){S.pause=!S.pause;closeBox();last=performance.now();if(S.pause)popup('已暫停',full('繼續遊戲','pauseSolo()','gold'))}
function quit(){if(confirm('確定離開本局？')){save('session',null);location.href=location.pathname}}
function hh(m){return [Math.floor(m/60),Math.floor(m%60)].map(x=>String(x).padStart(2,'0')).join(':')}
function minute(){let z=Math.max(0,S.z);return mins[z]+(S.t-times[z])*(mins[z+1]-mins[z])/(times[z+1]-times[z])}
function at(m){let k=mins.findLastIndex(x=>x<=m);return k>=16?300:times[k]+(m-mins[k])/(mins[k+1]-mins[k])*(times[k+1]-times[k])}
function feed(s){S.feed=s;if($('feed'))$('feed').textContent=s}
function busy(){if(!live||S.pause||S.until>S.t||S.busy>S.t){say(S.pause?'遊戲暫停中':'請稍候，正在進行活動');return true}return false}
function tick(){
 let n=performance.now(),dt=(n-last)/1000;last=n
 if(!live)return
 if(!S.pause&&!online)S.t+=dt*300/S.d
 if(S.t>=300){finish();return}
 let z=times.findLastIndex(x=>x<=S.t)
 if(S.z!==z){
  let old=S.z;S.z=z
  if(old>=0){beep(850,.35);S.v[9]=clamp(S.v[9]-5);S.v[8]=clamp(S.v[8]-3);if(S.school[4]<50){S.v[10]=clamp(S.v[10]+3);S.v[3]=clamp(S.v[3]-2)};if(S.v[10]>65)S.v[8]=clamp(S.v[8]-3)
   if(lessons[old]&&!S.done[old]){S.v[0]=clamp(S.v[0]-2);S.v[1]=clamp(S.v[1]-2)}
   if(['quiz','vote','incident'].includes(mode))closeBox()
   if(z===3&&!S.heard)feed('早會結束了。你沒聽到分組地點，可以找同學補回資訊。')
   else if(z===11||z===14)feed('全班可以投票了！選一條想重建的約定。')
   else if(lessons[z])feed(stages[z]+'課開始。'+(inClass()?'準備好上課了嗎？':'你還在'+places[S.loc]+'，記得轉場。'))
   else feed(stages[z]+'鐘聲響起。你想去哪裏？')
   if(z===2&&S.loc===3&&!S.heard)feed('早會開始，按「聽早會」留意今天的重要消息。');if(S.auto&&lessons[z]&&inClass()&&S.until<=S.t)act('持續聽課','learn',true)
  }draw()
 }
 if(S.until&&S.t>=S.until){S.until=0;if(S.trip!==undefined){let p=S.trip;delete S.trip;move(p);if(p===2&&!S.arrived)arrive()}else feed('鬧鐘又響了。現在是 '+hh(minute())+'。');draw()}
 if(!online&&S.t>=10*S.history.length){let a=S.school.map(()=>pick([-5,-3,-2,1,2]));S.school=S.school.map((v,i)=>clamp(v+a[i]));S.history.push([...S.school]);scene()}
 if(deadline&&dlg.open){if($('left'))$('left').textContent='剩餘 '+Math.ceil((deadline-S.t)*S.d/300)+' 秒';if(deadline<=S.t){let cb=expiry;closeBox();if(cb)cb()}}
 if(!S.pause&&S.busy<=S.t&&S.t>=[57,87,119,150,178,212,249,268][S.events]&&!dlg.open&&!S.until&&S.arrived){incident(S.seq[S.events++])}
 if($('clock')){$('clock').textContent=hh(minute());$('period').textContent=(S.pause?'暫停':stages[z])+' · '+Math.ceil((times[z+1]-S.t)*S.d/300)+'s';$('progress').value=S.t;if($('wait'))$('wait').textContent=Math.ceil((S.until-S.t)*S.d/300)+' 秒'}
 if(online&&Math.floor(S.t)!==latest){latest=Math.floor(S.t);save('session',{S,room,host,qr})}
}
function inClass(){return S.loc===4||S.loc===11&&S.z===9||S.loc===9&&S.z===10}
function crowd(){
 if(!S.arrived||S.loc===0)return []
 let a=[],pp=info.people||[[0,0,true]]
 for(let i=0;i<35;i++){
 if(i==S.id)continue
 let j=Math.floor(S.t/10),loc=pp[i]?.[0]??(lessons[S.z]&&i%3?4:S.z===2&&i%3?3:2+(i+j*3)%14)
 if(loc===S.loc)a.push([i,pp[i]?.[1]??(i*7)%18,pp[i]?.[2]])}
 return a
}
function scene(){
 if(!$('scene'))return
 let el=$('scene'),a=crowd(),q=avg(S.school)
 el.style.backgroundImage='linear-gradient(#11234a00,rgba(23,30,61,'+clamp((80-q)/125,.65)+')),url('+img('s'+S.loc)+')'
 el.innerHTML='<div class="label">'+places[S.loc]+'<br><span class="tag">'+(S.loc?('附近 '+a.length+' 人'):'冬季上課日')+'</span></div>'+a.slice(0,6).map(([i,l,h],k)=>`<div class="boy" style="left:${13+k%3*36+k%2*6}%;top:${68+Math.floor(k/3)*24}%" onclick="event.stopPropagation();friends(${i})"><i>${h?'同學':'NPC'} ${i+1}</i>${sprite(l)}</div>`).join('')+`<div id="me" class="boy me" style="left:${S.x}%;top:${S.y}%"><i>▼ 你</i>${sprite(S.look)}</div><div class="pad" onpointerdown="pad(event)" onclick="event.stopPropagation()"></div>`+btn('全校 '+Math.round(q),'event.stopPropagation();statusUI()')+(S.school[2]<60?' <span style="position:absolute;bottom:5%;right:8%">🗑️ 🥤 📰</span>':'')
}
function step(x,y){if(!$('me')||S.pause||S.until)return;S.x=Math.max(8,Math.min(92,x));S.y=Math.max(54,Math.min(99,y));$('me').style.left=S.x+'%';$('me').style.top=S.y+'%'}
function walk(e){let r=$('scene').getBoundingClientRect();step((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height)}
function pad(e){let el=e.target,r=el.getBoundingClientRect(),x,y;el.setPointerCapture(e.pointerId);el.onpointermove=p=>{x=(p.clientX-r.left)/r.width-.5;y=(p.clientY-r.top)/r.height-.5};el.onpointermove(e);clearInterval(keypad);keypad=setInterval(()=>step(S.x+clamp(x+1,2)*9-9,S.y+clamp(y+1,2)*9-9),90);el.onlostpointercapture=()=>clearInterval(keypad)}
document.addEventListener('keydown',e=>{if(!live||dlg.open)return;let k=e.key.toLowerCase();if(k=='m')mapUI();if(k=='e')friends();if(+k>0)$('panel').querySelectorAll('button')[+k-1]?.click();let d={w:[0,-6],s:[0,6],a:[-6,0],d:[6,0],arrowup:[0,-6],arrowdown:[0,6],arrowleft:[-6,0],arrowright:[6,0]}[k];if(d){e.preventDefault();step(S.x+d[0],S.y+d[1])}})
function actionBtn(s){let [a,k]=s.split(':');return btn(a,"act('"+a+"','"+k+"')")}
function draw(){
 if(!$('panel'))return
 scene();feed(S.feed)
 let z=S.z,p=S.loc,b=[],j=z===11?0:z===14?1:-1
 if(S.until){$('panel').innerHTML='<h2>'+S.doing+'</h2><p>還有 <b id="wait"></b></p>'+full('查看今天的狀態','statusUI()');return}
 if(!p)b.push(btn('換校服','dress()','blue'),btn('出門上學','travel()','gold'),btn('再睡 5 分鐘','nap(5)'),btn('再睡 15 分鐘','nap(15)'),btn('再睡 30 分鐘','nap(30)'),btn('關掉鬧鐘','nap(30+Math.floor(Math.random()*61))'))
 else{
 if(j>=0&&!S.votes[j].some(a=>a[0]==S.id))b.push(btn('全班投票','voteUI('+j+')','gold'))
 if(lessons[z]){if(inClass())b.push(btn(S.quiz[z]?'挑戰已完成':'課堂挑戰','quiz()','gold'),btn(S.auto?'停止自動聽課':'持續專心上課','autoStudy()','blue'))
 else b.push(btn('前往'+places[z===10?9:z===9?11:4],'go('+(z===10?9:z===9?11:4)+')','gold'))}
 if(z<=2&&p!==3)b.push(btn('去早會','go(3)','gold'))
 if(p===2&&S.phone)b.push(btn('鎖好手機','lockPhone()','blue'))
 if(S.phone)b.push(actionBtn('玩手機:phone'))
 if(!S.heard&&z>=3)b.push(actionBtn('補問早會消息:care'))
 if(p===7&&S.school[5]<50)b.push(btn('協助恢復秩序','act(\'排好隊伍\',\'line\')','gold'))
 if(S.issues.length)b.push(btn('補救行動','review()','blue'))
 }
 b.push(...split(menus[p]).map(actionBtn));if(p>0)b.push(btn('再換裝','dress()'))
 $('panel').innerHTML='<h3>'+(!p?'早晨，'+S.n:'你想做甚麼？')+'</h3><div class="mini">體力 '+S.v[8]+'　飽足 '+S.v[9]+'　壓力 '+S.v[10]+'</div><div class="grid">'+b.join('')+'</div>'
}
function dress(){
 if(busy())return
 let opts=['校服白恤衫 校褸 便服 運動上衣','正確佩呔 鬆開 不佩呔','紮衣 放出衣腳','扣好 鬆開衣鈕','灰西褲 運動褲 牛仔褲','黑皮帶 深啡皮帶 無皮帶','白襪 黑襪 彩襪','黑皮鞋 運動鞋','不加外套 校冷 羽絨校褸','整齊 凌亂 染髮']
 popup('冬季衣櫥','<div style="width:75px;margin:auto" id="preview"></div><div class="grid">'+opts.map((s,i)=>'<select aria-label="服飾'+i+'" onchange="preview()" id="w'+i+'">'+split(s).map((a,j)=>'<option '+(S.wear[i]==j?'selected':'')+'>'+a+'</option>').join('')+'</select>').join('')+'</div><p></p><div class="row">'+btn('整套校服','randomWear(false)')+btn('隨意配搭','randomWear(true)')+'</div>'+full('穿好這套','commitWear()','gold'),'dress');preview()
}
function randomWear(r){range(10).forEach(i=>{let el=$('w'+i);el.selectedIndex=r?Math.floor(Math.random()*el.length):0});preview()}
function preview(){let w=range(10).map(i=>$('w'+i).selectedIndex),n=S.base+w[7]*30+w[2]*60+(w[8]?1:w[0])*100+w[1]*1000+w[4]*10000;$('preview').innerHTML=sprite(n);return [w,n]}
function commitWear(){if(busy())return;[S.wear,S.look]=preview();S.ready=true;closeBox();record('選好衣着',1,S.wear.some(Boolean)?'鏡子裏的你，今天有自己的選擇。':'校呔、恤衫和黑皮鞋都穿好了。');pos();draw()}
function record(a,r,s){S.log.push([hh(minute()),a,r,s]);feed(s);beep(460)}
function waitFor(t,doing){S.until=Math.min(300,t);S.doing=doing;draw()}
function nap(m){if(busy())return;S.v[8]=clamp(S.v[8]+Math.ceil(m/2));record('賴床 '+m+' 分鐘',0,'恢復了體力，準備時間也縮短了。');waitFor(at(minute()+m),'再睡一會……')}
function travel(){if(busy())return;popup('怎樣上學？','<p>'+(S.ready?'已換裝':'還沒換裝，出門將穿便服')+' · '+(S.bag?'已收拾書包':'未收拾書包')+'</p>'+['步行','巴士','港鐵','家人接送','先到便利店再步行'].map((a,i)=>{let d=[35,25,20,15,45][i];return full(a+'　'+d+' 分鐘 · '+(minute()+d>=955?'放學後':hh(minute()+d)+' 抵達'),'depart('+d+')')}).join(''))}
function depart(m){if(busy())return;closeBox();if(!S.ready){S.look=S.base+2200;S.wear[0]=2}move(1);S.trip=2;waitFor(at(minute()+m),'上學途中 · '+hh(minute()+m)+' 抵達');feed('校門在前方。你會把手機放進手機櫃嗎？')}
function arrive(){S.arrived=true;S.late=Math.max(0,Math.floor(minute())-485);if(S.late)S.v[1]-=Math.min(12,S.v[1],Math.ceil(S.late/5));record('到校',0,S.late?'遲了 '+S.late+' 分鐘。現在仍可補回錯過的資訊。':'準時到了！早會在操場，記得先處理手機。');if(!S.ready)S.log.push([hh(minute()),'直接穿便服出門',1,'沒有預留換裝時間。'])}
function move(p){if(p===0)S.arrived=false;S.loc=p;S.x=51;S.y=94;pos();draw()}
function mapUI(){if(busy())return;if(!S.loc)return travel();popup('去哪裏？','<p>選一個地點前往。時鐘會繼續走。</p><div class="map">'+places.map((a,i)=>btn('<img src="'+img('s'+i)+'">'+a,'go('+i+')',i===S.loc?'gold':'')).join('')+'</div>','map')}
function go(i){if(busy())return;closeBox();if(i===S.loc)return
 if((i===15||!i)&&S.z!==11)act('離開校園','skip',true)
 let delay=S.school[1]<40&&[5,6].includes(i)?4:1.25
 S.trip=i;waitFor(S.t+delay,'前往'+places[i]);feed(delay>2?'通道發生碰撞，大家要繞路。':'下一站 · '+places[i])}
function effect(str,a){
 let delta=Array(6).fill(0)
 for(let x of split(str)){let i=keys.indexOf(x[0]),v=+x.slice(1)
 if(i<11)S.v[i]=clamp(S.v[i]+v);else delta[i-11]+=v}
 if(S.loc===0&&a!=='主動補救')delta.fill(0);if(online)send({op:'act',delta,a});else S.school=S.school.map((v,i)=>clamp(v+delta[i]));return delta
}
function act(a,k,force=false){
 if(!force&&busy())return
 let id=S.z+a
 if(!force&&S.used[id])return say('這個時段已做過了，試試別的選擇。')
 S.used[id]=1
 let [r,str,msg]=kinds[k],p=S.loc,z=S.z
 if(a==='刷牙洗面'||a==='洗面刷牙')msg='冷水讓你清醒了。'
 if(a==='整理床鋪')msg='房間整齊了。'
 if(p===0&&k==='phone'){str='d8 b-3';msg='多看了一段影片，還剩多少時間出門？'}
 if(a==='吃早餐'||a==='買三文治'||a==='吃便當')msg='你吃飽了，接下來較容易集中。'
 if(a==='整理書包'){S.bag=true;msg='書簿和文具都帶齊了。';r=7}
 if(a==='聽早會'||a==='補問早會消息'){if(z===2&&a==='聽早會'||a!=='聽早會'){S.heard=true;msg='記好！今天自修課的分組活動在花園。';r=2}else {delete S.used[id];return say(z<2?'早會 08:10 開始':'早會已經結束')}}
 if(a==='進校前關機'){S.off=true;msg='已關機，還可以鎖進手機櫃。';r=5}
 if(a==='玩手機'&&S.phone)S.off=false; if(a==='玩手機'&&!S.phone)return say('手機已經收好。')
 if(k==='play'&&((z===5||z===8)&&p!==8||minute()>=470&&minute()<490||minute()>=825&&minute()<840)){str+=' B-7 F-6';msg='大家正要集合或經過球場，你的球差點碰到人。'}
 if(k==='play'&&S.wear[4]===1){str+=' i4';msg+=' 運動褲讓你活動更自在。'}
 if(k==='learn'&&lessons[z]&&inClass()){S.done[z]=true;if(S.school[0]<60||!S.bag||S.v[9]<25||S.v[8]<25){str+=' a-4 k5';msg=(S.school[0]<60?'課室太吵':!S.bag?'忘了帶書':'又餓又倦')+'，你只記住部分內容。'}}
 if(k==='eat'&&p===7){str+=' F4';if(S.school[5]<50){msg='隊伍失序，多花了時間才買到飯。';S.busy=S.t+4}}
 if(S.school[2]<45&&k==='eat'){str+=' d-5';msg+=' 周圍都是垃圾，胃口也差了。'}
 if(k==='care'&&S.school[3]<45){str+=' e-4';msg='大家仍有戒心，建立信任需要時間。'}
 if(['noise','harm','cheat','skip','mess','rush','risk'].includes(k))S.issues.push([a,k,r])
 if(['sleep','skip','phone','noise'].includes(k))S.auto=false
 if(a==='真誠道歉'){let i=S.issues.findIndex(x=>x[1]==='harm');if(i>=0){S.issues.splice(i,1);S.fixed++}}
 let vow=winning(z===15?1:0)
 if(z>=12&&(['learn','order'].includes(k)&&vow===0||k==='line'&&vow===1||k==='care'&&vow===2)){str+=' A3 D3 F3';msg+=' 你實踐了班約。'}
 effect(str,a);record(a,r,msg);S.busy=Math.max(S.busy,S.t+1);draw()
}
function autoStudy(){if(busy())return;S.auto=!S.auto;if(S.auto)act('持續聽課','learn');draw()}
function lockPhone(){if(busy())return;S.phone=false;effect('b5 A3','存放手機');record('鎖好手機',5,'關機並鎖好手機，少了一份誘惑。');draw()}
let puzzle
function puzzleClick(i){
 if(!puzzle||mode!=='quiz'||S.pause)return
 let el=$('tile'+i)
 if(puzzle.kind==='pair'){
  if(puzzle.first===null){puzzle.first=i;el.className='gold';return}
  if(puzzle.first===i)return
  if(puzzle.first%3!==i%3){$('tile'+puzzle.first).className='';puzzle.first=null;$('pmsg').textContent='再找一組意思相近的詞語。';return}
  $('tile'+puzzle.first).disabled=el.disabled=true;puzzle.first=null;puzzle.idx+=2
 }else{
 if(puzzle.items[i]===puzzle.items[puzzle.idx])i=puzzle.idx;if(i!==puzzle.idx){$('pmsg').textContent='再想一想，下一步是甚麼？';return}
 el.disabled=true;el.className='gold';puzzle.idx++
 }
 if(puzzle.idx===puzzle.items.length)answer(1)
 else $('pmsg').textContent='進度 '+puzzle.idx+' / '+puzzle.items.length
}
function quiz(){
 if(busy()||S.quiz[S.z])return
 let q=lessons[S.z]
 let tasks={3:['配對三組近義詞','堅毅 誠實 勤奮 堅定 坦白 勤勉'],4:['按次序拼出「學校」的英文','S C H O O L'],9:['排列實驗步驟','聽安全指示 穿戴防護用品 按指示操作 整理器材'],13:['按彩虹由外至內排列','紅 橙 黃 綠 藍']}
 if(tasks[S.z]){
  let [title,tiles]=tasks[S.z],items=split(tiles)
  puzzle={items,kind:S.z===3?'pair':'order',idx:0,first:null}
  let ix=shuf(range(items.length))
  popup(stages[S.z]+' · '+title,'<p id="pmsg">點選下列方格</p><div class="grid">'+ix.map(i=>'<button id="tile'+i+'" onclick="puzzleClick('+i+')">'+items[i]+'</button>').join('')+'</div>','quiz',10,()=>feed('時間到了，仍可再試。'))
  return
 }
 if(S.z===10){
  puzzle=null
  popup('體育 · 反應訓練','<p>先熱身。等按鈕變成黃色，再按「起跑」！</p>'+full('預備…','answer(this.dataset.go?1:2)','blue" id="sprint'),'quiz',7)
  setTimeout(()=>{let b=$('sprint');if(b&&mode==='quiz'){b.className='full gold';b.dataset.go=1;b.textContent='起跑！';beep(980)}},1300+Math.random()*1000);return
 }
 puzzle=null
 popup(stages[S.z]+' · 限時挑戰','<p>'+q[0]+'</p>'+shuf([1,2,3]).map(i=>full(q[i],'answer('+i+')')).join(''),'quiz',8,()=>feed('挑戰逾時，仍可以聽課。'))
}
function answer(i){closeBox();let q=lessons[S.z];if(!q)return;S.quiz[S.z]=i;S.done[S.z]=true;effect(i===1?'a6 b2 d4 A2':'a1','課堂挑戰');record(stages[S.z]+'挑戰',7,puzzle?'完成了！知識補充 · '+q[0]+' '+q[1]:S.z===10?(i===1?'成功起跑！':'搶跑了，下次留意訊號。'):(i===1?'答對了！':'再看一次，答案是 ')+q[1]);puzzle=null;draw()}
function incident(i){let [t,...opts]=situations[i].split('|');if(!S.neg||S.mute)opts=opts.filter(o=>!o.endsWith(':harm'));popup('突發事件',pic('s'+S.loc)+'<h3>'+t+'</h3><div class="grid">'+shuf(opts).map(a=>actionBtn(a).replace('act(','closeBox();act(')).join('')+'</div><br>'+full('暫時旁觀','closeBox()'),'incident',8)}
function bars(names,v){return names.map((s,i)=>'<div class="bar">'+s+'<div><i style="width:'+v[i]+'%;background:'+(v[i]<40?'#e66f44':'#2161cc')+'"></i></div>'+Math.round(v[i])+'</div>').join('')}
function statusUI(){popup('今天的我',bars(stats,S.v)+'<h3>共同校園 · '+schoolName(S)+'</h3>'+bars(pub,S.school)+'<p>'+voteReport()+'</p>'+full('回到校園','closeBox()','gold'))}
function records(){return [...S.log].reverse().map(([t,a,r,s])=>'<p><b>'+t+'　'+a+'</b><br>'+s+'<br><small>手冊第 '+refs[r]+'</small></p>').join('')}
function review(){popup('今天的足跡',S.issues.map(([a,k],i)=>full('補救「'+a+'」 · '+remedy(k),'repair('+i+')','gold')).join('')+records())}
function remedy(k){return ({harm:'道歉並聆聽',mess:'清潔及報告',cheat:'說出實情並重做',skip:'補回進度',rush:'讓路並致歉',noise:'協助恢復安靜',risk:'請老師協助'})[k]}
function repair(i){if(busy())return;closeBox();let [a,k,r]=S.issues.splice(i,1)[0];S.fixed++;effect('g5 h4 i-5 D4 C2 A2','主動補救');record(remedy(k),r,'你為「'+a+'」付出時間補救，影響需要慢慢修復。');waitFor(S.t+3,'正在補救')}
const rules=['課堂留心，收起手機','排隊輪候，靠左慢行','尊重同學，主動幫忙','暫不訂立班約']
function winning(j){let a=S.votes[j];if(!a.length)return 3;let v=rules.map((_,i)=>a.filter(x=>x[1]===i).length),m=Math.max(...v);return v.filter(x=>x===m).length===1?v.indexOf(m):3}
function voteReport(){return S.votes.map((a,j)=>(j?'第九節':'午膳')+' · '+(a.length?rules[winning(j)]+'（'+a.length+' 票參與）':'未投票')).join('<br>')}
function voteUI(j){popup('如果由你重訂班約？','<p>選一項大家願意實踐的約定。票數相同則暫緩。</p>'+rules.map((a,i)=>full(a,'vote('+j+','+i+')')).join(''),'vote')}
function vote(j,v){closeBox();if(S.votes[j].some(x=>x[0]==S.id))return
 S.votes[j].push([S.id,v]);if(online)send({op:'vote',v});else for(let i=1;i<35;i++)S.votes[j].push([i,pick([0,1,2,3,v])])
 feed('暫時結果 · '+rules[winning(j)]+'。投票後也要付諸行動。');draw()}
function friends(i){
 if(busy())return;if(!S.arrived||S.loc===0)return say('回校後可以找同學。')
 let a=crowd(),id=i??a[0]?.[0]??-1
 popup('同學互動','<select class="full" id="target">'+(a.length?a.map(([k,l,h])=>'<option value="'+k+'" '+(k==id?'selected':'')+'>'+(h?'同學 ':'NPC ')+(k+1)+'</option>').join(''):'<option value="-1">附近的 NPC</option>')+'</select><p><small>不友善情境由系統匿名配對，不能指定對象。</small></p><div class="grid">'+social.map((x,k)=>k>=18&&(!S.neg||S.mute)?'':btn(x,'interact('+k+')')).join('')+'</div>')
}
function interact(a){
 if(busy())return
 if(S.socialAt>S.t||a>=18&&(S.bad||0)>=3)return sayDialog('先休息一下，或選擇其他活動。')
 let to=+$('target').value;closeBox();S.socialAt=S.t+(a>=18?25:6)
 if(a>=18)S.bad=(S.bad||0)+1
 let k=a>=18?'harm':a===11?'fix':'care'
 act(social[a],k,true);if(online)send({op:'social',a,to});else npc(a)
 if(online){pending=true;setTimeout(()=>{if(pending&&live){pending=false;npc(a)}},8000)}
}
function sayDialog(s){let e=$('hint');if(!e){e=document.createElement('p');e.id='hint';dlg.prepend(e)}e.textContent=s;dlg.scrollTop=0}
function npc(a){pending=false;say(a>=18?'NPC 同學說「我不喜歡這樣，請停下來。」':a===10?'NPC 同學說「多謝你願意道歉，我需要一點時間。」':'NPC 同學說「多謝你！一齊努力啦。」')}
function receive(d){
 if(!live||S.pause||dlg.open||S.until||d.a>=18&&S.mute)return
 let bad=d.a>=18,w=d.type==='witness'
 let opts=w?['陪對方求助','提醒同學停止','暫時離開']:bad?['表達感受，要求停止','尋求老師協助','離開']:['接受及回應','禮貌婉拒','稍後再談']
 popup(w?'你目睹一次互動':'同學向你發出互動','<h3>'+social[d.a]+'</h3>'+opts.map((s,i)=>full(s,'reply('+i+','+(d.src??-1)+','+bad+')')).join(''),'incident',7)
}
function reply(v,to,bad){closeBox();if(to>=0)send({op:'reply',v,to});if(v<2)effect(bad?'g2 B3':'e3 D3','回應同學');feed(bad?'你可以保護自己，也可以請老師幫忙。':'你回應了同學。')}
function joinUI(h=false){
 let url=server()
 popup(h?'教師開房':'加入班房',(h?'<input id="pin" type="password" placeholder="教師密碼"><p>局長按首頁的時間設定。學生最多 35 人。</p>':'<input id="alias" maxlength="10" placeholder="輸入暱稱"><input id="code" inputmode="numeric" maxlength="6" placeholder="六位數房號">')+'<label>班房伺服器<input id="url" placeholder="https://…" autocomplete="off"></label><small>只連接老師提供的伺服器。暱稱保留在本機。GitHub Pages 需另設多人服務。</small><p id="hint"></p>'+full(h?'建立班房':'進入等候室','connectUI('+h+')','gold'))
 $('url').value=url;if(!h){$('code').value=query.get('room')||'';$('alias').value=$('nick').value}
}
function connectUI(h){
 try{let u=new URL($('url').value);if(!['http:','https:','ws:','wss:'].includes(u.protocol))throw 0;room={url:(u.protocol.includes('s:')?'wss://':'ws://')+u.host+'/ws'}}catch{return sayDialog('請先填寫老師提供的多人服務網址。')}
 if(!h&&(!/^\d{6}$/.test($('code').value)||!$('alias').value.trim()))return sayDialog('請輸入暱稱及六位數房號。')
 host=h;init(h?'教師':$('alias').value,+$('duration').value)
 link(h?{op:'create',pin:$('pin').value,duration:S.d,url:location.protocol.startsWith('http')?location.origin+location.pathname:$('url').value}:{op:'join',code:$('code').value})
}
function send(d){if(sock?.readyState===1)sock.send(JSON.stringify(d))}
function pos(){if(online&&!host)send({op:'pos',loc:S.loc,look:S.look,mute:S.mute})}
function link(req){
 if(sock){sock.onclose=null;sock.close()}
 let w;try{w=sock=new WebSocket(room.url)}catch{return sayDialog('連線失敗，請檢查 HTTPS 網址。')}
 w.onopen=()=>send(req)
 w.onmessage=e=>{
 let d=JSON.parse(e.data)
 if(d.error){w.onclose=null;save('session',null);if(live){live=false;clearInterval(timer);home()};if(dlg.open)sayDialog(d.error);else{say(d.error);if(!live)home()}return}
 if(d.type==='welcome'){if(!/^\d{6}$/.test(d.code)||!Number.isInteger(d.id))return;online=true;retry=0;room.code=d.code;room.key=d.key;S.id=d.id
 if(d.qr){let doc=new DOMParser().parseFromString('<svg'+d.qr,'image/svg+xml'),path=doc.querySelector('path')?.getAttribute('d')||'',vb=doc.documentElement.getAttribute('viewBox')||'';if(/^[MLHVZmlhvz0-9.,\s-]+$/.test(path)&&/^[0-9. ]+$/.test(vb))qr='<svg viewBox="'+vb+'"><path d="'+path+'"/></svg>'}
 closeBox();pos();save('session',{S,room,host,qr});return}
 if(d.type==='sync'){
 let prev=info;info=d;S.school=d.school;S.history=d.history;S.neg=d.neg;S.votes=d.votes;S.t=d.t;S.d=d.duration;S.pause=d.state==='pause';if(S.pause&&dlg.open)closeBox()
 if(host){teacher();if(d.state==='end'){S.ended=true;save('session',null);sock.close()}return}
 if(d.state==='wait'){app.innerHTML='<div class="wrap narrow card">'+pic('s3')+'<h2>班房 '+room.code+' · '+(S.id+1)+' 號</h2><p>你已入座。班房有 '+d.people.length+' 人。老師開始後，按「換校服」及「出門上學」。今天取消所有校規，仍可向老師求助。</p>'+btn('離開','quit()')+'</div>';return}
 if(!live&&!S.ended)begin()
 if(live&&(JSON.stringify(prev.people)!==JSON.stringify(d.people)||prev.state!==d.state))scene()
 if(live&&S.t>=300)finish()
 }
 if(['event','witness'].includes(d.type))receive(d)
 if(d.type==='answer'){pending=false;say(['對方已回應，請尊重他的意願。','對方選擇婉拒或求助。','對方選擇離開或稍後再談。'][d.v])}
 if(d.type==='npc')npc(d.a)
 }
 w.onclose=()=>{if(S?.ended)return;if(!room.key)return dlg.open?sayDialog('未能連接。請確認多人服務已啟動。'):say('未能連接')
 S.pause=true;closeBox();say('正在重新連線…');setTimeout(()=>link({op:'join',...room}),Math.min(6000,1000*++retry))}
}
function chart(h){
 return '<svg viewBox="0 0 320 112" class="full" style="background:#f2f6fb">'+[20,50,80].map(y=>'<path d="M0 '+y+'H320" stroke="#ccd7df"/>').join('')+pub.map((_,i)=>'<polyline fill="none" stroke="hsl('+i*55+',70%,42%)" stroke-width="2" points="'+h.map((s,j)=>j*315/Math.max(1,h.length-1)+','+(105-s[i])).join(' ')+'"/>').join('')+'</svg>'+pub.map((s,i)=>'<small style="color:hsl('+i*55+',70%,32%)">● '+s+' </small>').join('')
}
function teacher(){
 let d=info,c=d.people.filter(x=>x[2]).length
 if(!$('dashboard'))app.innerHTML='<div class="wrap"><header><b>教師控制台　'+room.code+'</b>'+btn('離開','quit()')+'</header><div class="screen"><div class="card"><div id="dashboard"></div><div class="row">'+btn('開始','teacherSend(\'toggle\')','gold" id="toggle')+btn('停用負面互動','teacherSend(\'neg\')','" id="neg')+btn('結束','endClass()')+'</div><br>'+full('下載匿名 CSV','csv()')+'</div><div class="card"><div class="qr">'+qr+'</div><div id="detail"></div></div></div></div>'
 $('toggle').textContent=({wait:'開始',pause:'繼續',run:'暫停',end:'已結束'})[d.state];$('toggle').disabled=d.state==='end';$('neg').textContent=d.neg?'停用負面互動':'允許情境互動'
 $('dashboard').innerHTML='<h2>'+c+' 人在線 · '+(35-c)+' NPC · '+Math.round(d.t/3)+'%</h2>'+bars(pub,d.school)+chart(d.history)+'<p>'+voteReport()+'</p>'
 $('detail').innerHTML='<h3>即時位置</h3>'+places.map((x,i)=>[x,d.people.filter(p=>p[2]&&p[0]===i).length]).filter(x=>x[1]).map(x=>x.join(' ')).join('　')+'<h3>行動次數</h3>'
 $('detail').append(document.createTextNode(Object.entries(d.counts).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' × ')).join('　')))
}
function teacherSend(op){send({op})}
function endClass(){if(confirm('立即結束並顯示全班結局？'))teacherSend('end')}
function dl(url,name){let a=document.createElement('a');a.href=url;a.download=name;a.click()}
function csv(){let rows=[['行動','次數'],...Object.entries(info.counts),['進度',...pub],...S.history.map((x,i)=>[i*10,...x]),...S.votes.map((a,i)=>[i?'第九節':'午膳',...rules.map((s,j)=>s+' '+a.filter(x=>x[1]===j).length)])];dl(URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(x=>'"'+String(x).replace(/"/g,'""').replace(/^[\s=+@-]+/,'')+'"').join(',')).join('\r\n')],{type:'text/csv'})),'class.csv')}
const classNames=split('自律的理想校園 重建秩序的校園 自由與混亂並存 失去信任的校園 全面失序的校園')
function classId(s){let q=avg(s.school);return q<35?4:s.school[3]<40?3:q-Math.min(...s.history.map(avg))>=8&&q>55?1:q>=75?0:2}
function schoolName(s){return classNames[classId(s)]}
function count(re){return S.log.filter(x=>re.test(x[1])).length}
function ending(){
 let [a,b,c,d,e,f,g,h]=S.v
 if(S.fixed>=2&&S.issues.length<3)return 11
 if(count(/手機|短片/)-count(/鎖好手機/)>3)return 7
 if(!S.arrived||S.late>40)return 8
 if(a>=70&&e<45)return 9
 if(avg(S.v.slice(0,8))<46||h<30||S.issues.length>=5)return 10
 if(a>=70&&b>=60&&e>=60&&g>=60&&h>=50)return 0
 if(c>=85&&count(/球|投籃|發球/))return 5
 if(S.quiz[13]===1&&d>=65)return 4
 if(S.quiz[9]===1&&count(/指示|觀察|設施|破損|實驗/))return 6
 if(g>=65&&f>=58)return 2
 if(e>=60)return 3
 if(a>=65)return 1
 return 10
}
function awards(){return ['準時到校','早會情報員','整裝出發','帶齊書簿','早餐充電','數碼自律','勤學','答題達人','地圖高手','語文達人','數學高手','科學新星','藝術之眼','運動健將','守信','自律','好拍檔','負責任','樂天','環保先鋒','重新出發','實踐民主','愛閱者','留心聽書','關愛同行'].filter((s,i)=>[S.arrived&&!S.late,S.heard,S.ready&&S.wear.every(x=>!x),S.bag,count(/早餐/),!S.phone,S.v[0]>=70,Object.values(S.quiz).filter(v=>v===1).length>=4,S.quiz[7]===1,S.quiz[3]===1&&S.quiz[4]===1,S.quiz[6]===1,S.quiz[9]===1,S.quiz[13]===1,S.v[2]>=85,S.v[7]>=65,S.v[1]>=65,S.v[4]>=65,S.v[6]>=65,S.v[3]>=80,count(/清理|拾起/),S.fixed,S.votes.some(a=>a.some(x=>x[0]===S.id)),count(/閱讀/),count(/聽書|聽課/)>=3,count(/關懷|陪|安慰/)][i])}
function finish(){
 live=false;clearInterval(timer);clearInterval(keypad);closeBox();S.ended=true;S.t=300;save('session',null);if(sock){sock.onclose=null;sock.close()}
 if(S.v[9]<25)S.v[2]=clamp(S.v[2]-10)
 let id=ending(),c=classId(S),past=read('past'),q=schoolName(S),score=Math.round(avg(S.school));save('past',{q,score})
 let tr=['求知','自律','活力','樂觀','關愛','領袖','承擔','誠信'];if(count(/邀請逃課|起哄|插隊/)>1)tr[3]='跟隨';if(count(/玩手機|碌手機/)>2)tr[3]='享樂'
 let top=range(8).sort((a,b)=>S.v[b]-S.v[a])
 let choices=[...S.log].sort((a,b)=>Number([3,7,9].includes(b[2]))-Number([3,7,9].includes(a[2]))).slice(0,3)
 app.innerHTML=`<div class="wrap narrow"><header><b>15:55　放學</b>沒有校規的一天</header><section class="card result"><img src="${img('e'+id)}" alt="十年後的生活"><div><span class="tag">十年後的一種可能 · ${id+1} / 12</span><h2>${endings[id][0]}</h2><p>${endings[id][1]}</p><b>${S.n} · ${S.fixed?'反思成長':tr[top[0]]} / ${tr[top[1]]}</b><p><small>如果今天的做法成為習慣……這是模擬故事，並非升學或職業預測。</small></p></div></section><section class="card"><h2>你留下的足跡</h2>${choices.map(x=>'<p><b>'+x[0]+'　'+x[1]+'</b><br>'+x[3]+'</p>').join('')||'今天你沒有採取行動。時間仍然過去了。'}${bars(stats.slice(0,8),S.v)}<p>${awards().map(a=>'<span class="tag">★ '+a+'</span> ').join('')}</p><p>下次試試 · ${['把握每節課的第一個問題','出門前預留十五分鐘','吃過早餐再上學','為自己留點休息時間','主動問候一位同學','履行一個承諾','主動補救一次錯誤','先獨立試做才求助'][top.at(-1)]}。</p><div class="row">${btn('下載結局卡','card(false)','gold')+btn('分享圖片','card(true)','blue')}</div><small>分享只包括插畫、結局及能力圖，不含姓名。請先預覽再自行分享。</small></section><section class="card"><h2>全班結局 · ${q}</h2>${pic('c'+c)}<p>${['沒有人扣分，同學仍然自發照顧彼此。','混亂過後，大家為恢復校園付出了時間。','有人想專心，有人想玩。誰的自由受影響？','當同學不再信任彼此，連借一支筆也變得困難。','每個人都搶先，結果大家一起耽擱。'][c]}</p>${bars(pub,S.school)}${chart(S.history)}<p>${voteReport()}</p>${past?'<p>上局 '+past.q+' · 校園平均 '+past.score+' → 今局 '+score+'</p>':''}</section><section class="card"><h2>回到現實校園</h2><details open><summary>今天的選擇與真實校規（${S.log.length}）</summary>${records()}</details><details><summary>校規摘要及頁碼</summary>${refs.map(x=>'<p>第 '+x+'</p>').join('')}</details><h3>如果再來一天……</h3><p>哪一刻你希望同學守規矩？你享受的自由，曾令誰要多等一會？如果只能保留一條班規，你會選哪一條？</p>${full('再玩一局 · 比較兩次結果','location.href=location.pathname','gold')}</section></div>`
 scrollTo(0,0);[440,554,660,880].forEach((f,i)=>setTimeout(()=>beep(f,.45),i*160))
}
async function card(share){
 let cv=document.createElement('canvas');cv.width=1080;cv.height=1350;let x=cv.getContext('2d'),id=ending(),a=new Image();a.src=img('e'+id);await a.decode()
 x.fillStyle='#11284b';x.fillRect(0,0,1080,1350);x.drawImage(a,0,a.height*.12,a.width,a.height*.71,0,0,1080,760)
 function txt(t,y,size,c='white',xx=540){x.fillStyle=c;x.font='900 '+size+'px sans-serif';x.textAlign='center';x.fillText(t,xx,y)}
 txt('沒有校規的世界　/　十年後的我',820,36);txt(endings[id][0],908,72,'#ffda42')
 function polygon(v,fill){x.beginPath();range(8).forEach(i=>{let t=Math.PI*i/4;x.lineTo(540+Math.sin(t)*v[i]*1.25,1110-Math.cos(t)*v[i]*1.25)});x.closePath();x.fillStyle=fill;x.fill();x.strokeStyle='white';x.lineWidth=3;x.stroke()}
 polygon(Array(8).fill(100),'#2458ac');polygon(S.v,'#ffda42');range(8).forEach(i=>txt(stats[i],1120-152*Math.cos(i*Math.PI/4),27,'white',540+215*Math.sin(i*Math.PI/4)));txt('每一個選擇，都需要一份承擔。　·　模擬故事',1320,28)
 let blob=await new Promise(r=>cv.toBlob(r)),url=URL.createObjectURL(blob),f=new File([blob],'ending.png',{type:'image/png'})
 if(!share)return dl(url,'ending.png')
 popup('預覽分享卡','<img width="100%" src="'+url+'"><button id="share" class="full gold">分享或下載</button>')
 $('share').onclick=async()=>{if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!='AbortError')dl(url,f.name)}}else dl(url,f.name)}
}
let cache=read('session')
if(cache?.room?.key&&(!query.get('room')||query.get('room')===cache.room.code)){({S,room,host,qr}=cache);app.innerHTML='<div class="wrap card">重新連線中…'+btn('回首頁','quit()')+'</div>';link({op:'join',...room})}else home()
