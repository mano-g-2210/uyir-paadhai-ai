const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sosCount=+(localStorage.getItem('up_sos')||0),sosTimer=null,crashTimer=null,ambT=0,ambAnim=null,sorted=false;
let hospitals=[
{name:'KMCH Emergency Care',area:'Avinashi Road, Coimbatore',dist:2.4,beds:18,eta:7,phone:'108'},
{name:'PSG Hospitals Trauma Centre',area:'Peelamedu, Coimbatore',dist:3.8,beds:12,eta:10,phone:'108'},
{name:'Ganga Hospital',area:'Mettupalayam Road, Coimbatore',dist:4.6,beds:9,eta:12,phone:'108'},
{name:'Coimbatore Medical College Hospital',area:'Trichy Road, Coimbatore',dist:5.2,beds:25,eta:13,phone:'108'},
{name:'Sri Ramakrishna Hospital',area:'Sidhapudur, Coimbatore',dist:6.1,beds:7,eta:15,phone:'108'},
{name:'Kovai Medical Center — Trauma Unit',area:'Kalapatti, Coimbatore',dist:8.3,beds:14,eta:19,phone:'108'}];
let contacts=JSON.parse(localStorage.getItem('up_contacts')||'null')||[
{name:'Appa',phone:'98XXXXXX01',rel:'Father'},{name:'Amma',phone:'98XXXXXX02',rel:'Mother'},{name:'Kathir',phone:'98XXXXXX03',rel:'Friend'}];
let alerts=JSON.parse(localStorage.getItem('up_alerts')||'null')||[
'🚑 AMB-07 dispatched — Avinashi Road junction','🏥 KMCH trauma bed reserved','✅ SOS resolved — Peelamedu, patient stable'];
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function speak(text){try{const u=new SpeechSynthesisUtterance(text);u.lang='ta-IN';u.rate=.95;const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith('ta'));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
function logAlert(m){alerts.unshift(new Date().toLocaleTimeString()+' — '+m);localStorage.setItem('up_alerts',JSON.stringify(alerts.slice(0,20)));renderLog()}
function renderLog(){$('alertLog').innerHTML=alerts.length?alerts.map(a=>'<li><span>'+esc(a)+'</span></li>').join(''):'<li>No alerts yet. Stay safe.</li>'}
/* arrival -> login */
const quote='Every second saves a life.';$('quote').innerHTML=quote.split(' ').map((w,i)=>'<b style="animation-delay:'+(i*.18)+'s">'+w+'</b>').join(' ');
let p=0;const barInt=setInterval(()=>{p+=2;$('barFill').style.width=p+'%';if(p>=100)enterLogin()},90);
function enterLogin(){clearInterval(barInt);$('arrival').classList.add('hidden');$('loginGate').classList.remove('hidden');$('uid').focus()}
$('skipBtn').onclick=enterLogin;
/* login */
$('showPwd').onclick=()=>{const f=$('pwd');f.type=f.type==='password'?'text':'password';$('showPwd').textContent=f.type==='password'?'👁 Show password':'🙈 Hide password'};
/* backend login: Netlify Function checks credentials + stores the login record
   in Netlify Blobs. Local Go Live has no backend, so it falls back to a
   hash check in the browser and mirrors the record in localStorage. */
const PWD_HASH='7e77f7b1a0fae60588eb74dd38365408a8dd1f4010b2f4907efe1b34fa6038fa';
async function sha256Hex(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function enterApp(){$('loginGate').classList.add('hidden');$('app').classList.remove('hidden');toast('✅ Welcome, Admin');speak('வணக்கம். உயிர் பாதை ஏ ஐ தயார்.');drawChart();drawMap(0);loadLoginRecords()}
function mirrorLoginRecord(uid,success){try{const r=JSON.parse(localStorage.getItem('up_login_records')||'[]');r.unshift({userId:uid,success,at:new Date().toISOString(),local:true});localStorage.setItem('up_login_records',JSON.stringify(r.slice(0,50)))}catch(e){}}
async function doLogin(){const uid=$('uid').value.trim(),pwd=$('pwd').value;$('loginErr').textContent='';$('loginBtn').disabled=true;$('loginBtn').textContent='Checking…';
try{const res=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({userId:uid,password:pwd})});
const data=await res.json().catch(()=>null);
if(data&&typeof data.ok==='boolean'){mirrorLoginRecord(uid,data.ok);
if(data.ok){if(data.token)sessionStorage.setItem('up_token',data.token);enterApp()}
else{$('loginErr').textContent='❌ '+(data.error||'Wrong User ID or Password. Please try again.')}
return}
throw new Error('backend unavailable')}
catch(e){/* local fallback (Go Live / offline): hash check only, no password in code */
const ok=uid==='admin'&&await sha256Hex(pwd)===PWD_HASH;mirrorLoginRecord(uid,ok);
if(ok)enterApp();else $('loginErr').textContent='❌ Wrong User ID or Password. Please try again.'}
finally{$('loginBtn').disabled=false;$('loginBtn').textContent='Login → Dashboard'}}
async function loadLoginRecords(){const list=$('loginRecords'),st=$('loginRecStatus');if(!list)return;
const render=(recs,note)=>{st.textContent=note;list.innerHTML=recs.length?recs.map(r=>'<li><span>'+(r.success?'✅':'❌')+' '+esc(r.userId)+' — '+esc(new Date(r.at).toLocaleString())+(r.city||r.country?' · '+esc([r.city,r.country].filter(Boolean).join(', ')):'')+'</span></li>').join(''):'<li>No login records yet.</li>'};
const token=sessionStorage.getItem('up_token');
if(token){try{const res=await fetch('/api/login-records',{headers:{authorization:'Bearer '+token}});const data=await res.json().catch(()=>null);
if(data&&data.ok){render(data.records,'Stored in backend database (Netlify Blobs) · '+data.count+' record(s) total');return}}catch(e){}}
render(JSON.parse(localStorage.getItem('up_login_records')||'[]'),'Backend records load on the live Netlify site. Showing this browser\'s local copy.')}
$('refreshLogins').onclick=loadLoginRecords;
$('loginBtn').onclick=doLogin;[$('uid'),$('pwd')].forEach(f=>f.addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()}));
$('logoutBtn').onclick=()=>{sessionStorage.removeItem('up_token');$('app').classList.add('hidden');$('loginGate').classList.remove('hidden');$('pwd').value='';toast('Logged out')};
$('voiceBtn').onclick=()=>speak('உயிர் பாதை ஏ ஐ. விபத்து நடந்தால் எஸ் ஓ எஸ் அழுத்துங்கள். அருகில் உள்ள மருத்துவமனைக்கு ஆம்புலன்ஸ் உடனே வரும்.');
setInterval(()=>{$('clock').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})},1000);
/* chart */
function drawChart(){const c=$('chart'),x=c.getContext('2d'),data=[12,19,9,24,17,28,21],cols=['#059669','#ffb300','#ff5a3c','#ff2e88','#a3e635','#f59e0b','#e11d63'];x.clearRect(0,0,900,240);
data.forEach((v,i)=>{const h=v*6;x.fillStyle=cols[i];x.beginPath();x.roundRect?x.roundRect(60+i*120,210-h,72,h,14):x.rect(60+i*120,210-h,72,h);x.fill();x.fillStyle='#2b0a12';x.font='bold 20px Inter';x.fillText(v,88+i*120,200-h);x.fillText(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],82+i*120,235)})}
/* SOS */
function fireSos(source){sosCount++;localStorage.setItem('up_sos',sosCount);$('stSos').textContent=sosCount;
$('sosStatus').textContent='🚨 SOS SENT! Ambulance dispatched. Contacts alerted. Stay calm — help is coming.';
$('cancelSos').classList.add('hidden');logAlert('🆘 SOS sent ('+source+') — AMB-07 dispatched, '+contacts.length+' contacts alerted');
speak('அவசர உதவி அனுப்பப்பட்டது. ஆம்புலன்ஸ் வருகிறது. அமைதியாக இருங்கள்.');dispatch()}
$('sosBtn').onclick=()=>{let n=5;$('cancelSos').classList.remove('hidden');$('sosStatus').textContent='🚨 SOS sending in '+n+'… tap Cancel if pressed by mistake.';
clearInterval(sosTimer);sosTimer=setInterval(()=>{n--;if(n<=0){clearInterval(sosTimer);fireSos('button')}else $('sosStatus').textContent='🚨 SOS sending in '+n+'… tap Cancel if pressed by mistake.'},1000)};
$('cancelSos').onclick=()=>{clearInterval(sosTimer);clearTimeout(crashTimer);$('cancelSos').classList.add('hidden');$('sosStatus').textContent='✅ Alert cancelled. You are safe.';toast('SOS cancelled')};
$('shareLoc').onclick=()=>{const done=m=>{toast(m);logAlert('📍 '+m)};
if(navigator.geolocation){navigator.geolocation.getCurrentPosition(pos=>done('Location shared: '+pos.coords.latitude.toFixed(4)+', '+pos.coords.longitude.toFixed(4)),()=>done('Location shared: Avinashi Road, Coimbatore'))}else done('Location shared: Avinashi Road, Coimbatore')};
/* hospitals */
function renderHosp(){const q=$('hospSearch').value.toLowerCase();let list=hospitals.filter(h=>(h.name+' '+h.area).toLowerCase().includes(q));
if(sorted)list=[...list].sort((a,b)=>a.dist-b.dist);
$('hospList').innerHTML=list.length?list.map(h=>'<div class="hosp"><span class="pill '+(h.dist<3?'hot':'')+'">'+h.dist+' km • '+h.eta+' min</span><h3>🏥 '+esc(h.name)+'</h3><p>'+esc(h.area)+'</p><p>🛏 Trauma beds free: <b>'+h.beds+'</b></p><div class="row"><a class="ghost linkBtn" href="tel:'+h.phone+'">📞 Call</a><button onclick="routeTo(\''+esc(h.name)+'\')">🧭 Route</button></div></div>').join(''):'<div class="hosp">No hospital found.</div>'}
window.routeTo=name=>{toast('🧭 Route to '+name);logAlert('🧭 Route opened — '+name);document.querySelector('#ambulance').scrollIntoView({behavior:'smooth'});dispatch()};
$('hospSearch').oninput=renderHosp;$('sortHosp').onclick=()=>{sorted=true;renderHosp();toast('Sorted by nearest first')};
/* ambulance map */
function drawMap(t){const c=$('map'),x=c.getContext('2d');x.clearRect(0,0,900,420);
x.fillStyle='#fff3d6';x.fillRect(0,0,900,420);
x.strokeStyle='#d6c7a8';x.lineWidth=26;for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,60+i*70);x.lineTo(900,30+i*75);x.stroke();x.beginPath();x.moveTo(90+i*160,0);x.lineTo(50+i*165,420);x.stroke()}
const pts=[[90,350],[280,300],[430,230],[610,170],[800,90]];
x.strokeStyle='#e11d63';x.lineWidth=9;x.setLineDash([18,12]);x.beginPath();pts.forEach((pt,i)=>i?x.lineTo(pt[0],pt[1]):x.moveTo(pt[0],pt[1]));x.stroke();x.setLineDash([]);
const seg=Math.min(3,Math.floor(t*4)),f=t*4-seg,ax=pts[seg][0]+(pts[seg+1][0]-pts[seg][0])*f,ay=pts[seg][1]+(pts[seg+1][1]-pts[seg][1])*f;
x.font='44px serif';x.fillText('🚑',ax-22,ay+14);x.fillText('🏥',782,82);x.fillText('📍',72,382);
x.fillStyle='#2b0a12';x.font='bold 19px Inter';x.fillText('Accident Spot',52,408);x.fillText('KMCH Hospital',742,52)}
function dispatch(){cancelAnimationFrame(ambAnim);ambT=0;const step=()=>{ambT+=.006;drawMap(Math.min(1,ambT));
$('ambStatus').textContent=ambT>=1?'✅ Ambulance reached hospital. Patient handed over safely.':'🚑 AMB-07 on the way… ETA '+Math.max(1,Math.round((1-ambT)*7))+' min • Live tracking ON';
if(ambT<1)ambAnim=requestAnimationFrame(step);else logAlert('✅ Ambulance reached KMCH Hospital')};step()}
$('dispatchBtn').onclick=()=>{logAlert('🚑 Ambulance dispatched manually');dispatch()};
$('resetAmb').onclick=()=>{cancelAnimationFrame(ambAnim);ambT=0;drawMap(0);$('ambStatus').textContent='Ambulance AMB-07 ready at base.'};
/* crash */
$('speed').oninput=e=>{$('speedVal').textContent=e.target.value;$('crashStatus').textContent=e.target.value>80?'⚠️ Overspeed! Slow down — speed kills.':'Monitoring speed, impact & sudden stop…'};
$('crashBtn').onclick=()=>{$('speed').value=0;$('speedVal').textContent=0;let n=10;
$('crashStatus').textContent='💥 CRASH DETECTED! SOS auto-sends in '+n+'s. Tap “I Am Safe” to cancel.';$('cancelSos').classList.remove('hidden');
speak('விபத்து கண்டறியப்பட்டது. நீங்கள் பாதுகாப்பாக இருந்தால், நான் பாதுகாப்பாக இருக்கிறேன் என்று அழுத்துங்கள்.');
clearInterval(sosTimer);sosTimer=setInterval(()=>{n--;if(n<=0){clearInterval(sosTimer);$('crashStatus').textContent='🚨 No response — SOS auto-sent with location.';fireSos('crash detection')}else $('crashStatus').textContent='💥 CRASH DETECTED! SOS auto-sends in '+n+'s. Tap “I Am Safe” to cancel.'},1000)};
$('safeBtn').onclick=()=>{clearInterval(sosTimer);$('cancelSos').classList.add('hidden');$('crashStatus').textContent='✅ Marked safe. Monitoring continues.';logAlert('✅ Crash alert cancelled by user — safe');toast('Glad you are safe ❤️')};
/* contacts */
function renderContacts(){$('contactList').innerHTML=contacts.map((c,i)=>'<li><span>👤 <b>'+esc(c.name)+'</b> ('+esc(c.rel)+') — '+esc(c.phone)+'</span><span><a class="ghost linkBtn" href="tel:'+esc(c.phone)+'">📞</a> <button onclick="delContact('+i+')">Delete</button></span></li>').join('')||'<li>No contacts. Add one.</li>'}
window.delContact=i=>{contacts.splice(i,1);localStorage.setItem('up_contacts',JSON.stringify(contacts));renderContacts();toast('Contact deleted')};
$('addContact').onclick=()=>{const n=$('cName').value.trim(),p=$('cPhone').value.trim(),r=$('cRel').value.trim()||'Contact';
if(!n||!p)return toast('Name + phone podunga');contacts.push({name:n,phone:p,rel:r});localStorage.setItem('up_contacts',JSON.stringify(contacts));
$('cName').value=$('cPhone').value=$('cRel').value='';renderContacts();toast('✅ Contact added')};
/* ask ai */
function addMsg(t,who){const d=document.createElement('div');d.className='msg '+who;d.textContent=t;$('chat').appendChild(d);$('chat').scrollTop=99999}
function answer(q){q=q.toLowerCase();
if(q.includes('accident')||q.includes('crash')||q.includes('enna pannanum'))return 'Accident aana: 1) SOS press pannunga. 2) 108 call pannunga. 3) Injured person-a move pannaadhinga, bleeding irundha cloth vechu press pannunga. 4) Ambulance varum varaikum pakkathula irunga.';
if(q.includes('hospital'))return 'Nearest hospital: KMCH Emergency Care, 2.4 km, 7 min. Trauma beds 18 free. Hospitals section-la Route press pannunga.';
if(q.includes('ambulance'))return 'AMB-07 ready. Dispatch press panna live map-la tracking paarunga. Real emergency-na 108 call pannunga.';
if(q.includes('helmet')||q.includes('safe')||q.includes('safety'))return 'Helmet podunga, seatbelt podunga, speed 60 km/h kulla veinga, phone use pannaadhinga, drink panni drive pannaadhinga. Uyir mukkiyam ❤️';
if(q.includes('sos'))return 'SOS button press panna 5 seconds-la alert pogum. Cancel panna time iruku. Crash detection-la response illana auto SOS pogum.';
if(q.includes('contact'))return 'Emergency contacts section-la family number add pannunga. SOS time-la avangaluku alert pogum.';
return 'Naan Uyir Paadhai AI. SOS, hospital, ambulance, crash, safety pathi kelunga — answer panren.'}
function sendChat(){const v=$('chatInput').value.trim();if(!v)return;addMsg(v,'me');$('chatInput').value='';setTimeout(()=>{const a=answer(v);addMsg(a,'ai');speak(a)},350)}
$('chatSend').onclick=sendChat;$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});
['Accident aana enna pannanum?','Nearest hospital enga?','Ambulance eppo varum?','Safety tips sollu'].forEach(q=>{const b=document.createElement('button');b.className='ghost';b.textContent=q;b.onclick=()=>{$('chatInput').value=q;sendChat()};$('quickAsk').appendChild(b)});
$('clearLog').onclick=()=>{alerts=[];localStorage.setItem('up_alerts','[]');renderLog()};
$('stSos').textContent=sosCount;renderLog();renderHosp();renderContacts();
addMsg('Vanakkam! Naan Uyir Paadhai AI. Accident, hospital, ambulance pathi kelunga.','ai');

/* ===== ANIMATION LAYER ===== */
(function(){
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(pointer: fine)').matches;
/* scroll progress */
const prog=document.createElement('div');prog.id='scrollProgress';document.body.appendChild(prog);
addEventListener('scroll',()=>{const h=document.documentElement;prog.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight||1)*100)+'%'},{passive:true});
/* seamless marquee: duplicate ticker + band content */
document.querySelectorAll('.ticker,.marqueeTrack').forEach(t=>{const s=t.querySelector('span');if(s){const c=s.cloneNode(true);c.setAttribute('aria-hidden','true');t.appendChild(c);const c2=s.cloneNode(true);c2.setAttribute('aria-hidden','true');t.appendChild(c2)}});
/* particles — rising multi-colour sparks (no blue) */
if(!reduced){const cv=document.createElement('canvas');cv.id='particles';document.body.appendChild(cv);const cx=cv.getContext('2d');
const COLS=['#ffb300','#ff5a3c','#ff2e88','#7dff9a','#a3e635','#ffd54d','#ff9ecb'];let W,H,ps=[];
function size(){W=cv.width=innerWidth;H=cv.height=innerHeight}size();addEventListener('resize',size);
for(let i=0;i<55;i++)ps.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:1+Math.random()*3.2,s:.25+Math.random()*.9,drift:(Math.random()-.5)*.5,c:COLS[i%COLS.length],o:.25+Math.random()*.6});
(function loop(){requestAnimationFrame(loop);if(document.hidden||$('app').classList.contains('hidden')){cx.clearRect(0,0,W,H);return}
cx.clearRect(0,0,W,H);ps.forEach(p=>{p.y-=p.s;p.x+=p.drift+Math.sin(p.y/40)*.3;if(p.y<-8){p.y=H+8;p.x=Math.random()*W}
cx.globalAlpha=p.o;cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill()});cx.globalAlpha=1})()}
/* scroll reveals with stagger + variants */
const rvEls=document.querySelectorAll('.hero>div,.giant,.card,.panel,.hosp,footer h2,footer p,.marqueeBand');
rvEls.forEach((el,i)=>{el.classList.add('rv');if(i%4===1)el.classList.add('rv-l');else if(i%4===3)el.classList.add('rv-r');else if(el.classList.contains('panel'))el.classList.add('rv-z');
el.style.setProperty('--d',((i%6)*.09)+'s')});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
rvEls.forEach(el=>io.observe(el));
/* newly rendered hospital cards reveal too */
const hospObs=new MutationObserver(()=>document.querySelectorAll('#hospList .hosp:not(.rv)').forEach((el,i)=>{el.classList.add('rv','in');el.style.setProperty('--d',(i*.08)+'s')}));
hospObs.observe($('hospList'),{childList:true});
/* 3D tilt */
if(fine&&!reduced){const tilt=(el,max)=>{el.addEventListener('mousemove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
el.style.transform='perspective(800px) rotateY('+(x*max)+'deg) rotateX('+(-y*max)+'deg) translateY(-5px) scale(1.02)'});
el.addEventListener('mouseleave',()=>{el.style.transform=''})};
document.querySelectorAll('.card,.loginCard').forEach(el=>tilt(el,10));
document.addEventListener('mousemove',e=>{const o=document.querySelector('.orb');if(!o||$('app').classList.contains('hidden'))return;
const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;o.style.rotate=(x*14)+'deg';o.style.translate=(x*22)+'px '+(y*16)+'px'})}
/* count-up stats */
function countUp(el){const end=parseFloat(el.dataset.count),dec=+(el.dataset.dec||0),suf=el.dataset.suffix||'',t0=performance.now(),dur=1500;
(function step(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=(end*e).toFixed(dec)+suf;if(k<1)requestAnimationFrame(step)})(t0)}
let counted=false;
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting&&!counted){counted=true;
document.querySelectorAll('[data-count]').forEach(countUp);
const s=$('stSos');s.dataset.count=sosCount;s.dataset.suffix='';countUp(s);o.disconnect()}},{threshold:.25}).observe($('dashboard'));
/* SOS armed pulse + status flash + overspeed glow */
$('sosBtn').addEventListener('click',()=>$('sosBtn').classList.add('armed'));
['cancelSos','safeBtn'].forEach(id=>$(id).addEventListener('click',()=>$('sosBtn').classList.remove('armed')));
setInterval(()=>{if($('sosStatus').textContent.includes('SOS SENT'))$('sosBtn').classList.remove('armed')},600);
document.querySelectorAll('.status').forEach(s=>new MutationObserver(()=>{s.classList.remove('flash');void s.offsetWidth;s.classList.add('flash')}).observe(s,{childList:true,characterData:true,subtree:true}));
$('speed').addEventListener('input',e=>document.querySelector('.speed').classList.toggle('over',+e.target.value>80));
/* login error shake */
$('loginBtn').addEventListener('click',()=>setTimeout(()=>{if($('loginErr').textContent){const c=document.querySelector('.loginCard');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake')}},30));
/* hero parallax on scroll */
if(!reduced)addEventListener('scroll',()=>{const y=scrollY;if(y<innerHeight){const o=document.querySelector('.orbWrap');if(o)o.style.transform='translateY('+(y*.18)+'px)'}},{passive:true});
/* animated chart bars (override) */
window.drawChart=function(){const c=$('chart'),x=c.getContext('2d'),data=[12,19,9,24,17,28,21],cols=['#059669','#ffb300','#ff5a3c','#ff2e88','#a3e635','#f59e0b','#e11d63'],t0=performance.now();
(function frame(t){const k=reduced?1:Math.min(1,(t-t0)/1100),e=1-Math.pow(1-k,3);x.clearRect(0,0,900,240);
data.forEach((v,i)=>{const h=v*6*e;x.fillStyle=cols[i];x.beginPath();x.roundRect?x.roundRect(60+i*120,210-h,72,h,14):x.rect(60+i*120,210-h,72,h);x.fill();
x.fillStyle='#2b0a12';x.font='bold 20px Inter';x.fillText(Math.round(v*e),88+i*120,200-h);x.fillText(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],82+i*120,235)});
if(k<1)requestAnimationFrame(frame)})(t0)};
/* animated map: flowing route dashes, pulsing pins (override) */
let mapVisible=false;
new IntersectionObserver(es=>mapVisible=es[0].isIntersecting,{threshold:.15}).observe($('ambulance'));
window.drawMap=function(t){const c=$('map'),x=c.getContext('2d'),now=performance.now()/1000;x.clearRect(0,0,900,420);
x.fillStyle='#fff3d6';x.fillRect(0,0,900,420);
x.strokeStyle='#d6c7a8';x.lineWidth=26;for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,60+i*70);x.lineTo(900,30+i*75);x.stroke();x.beginPath();x.moveTo(90+i*160,0);x.lineTo(50+i*165,420);x.stroke()}
const pts=[[90,350],[280,300],[430,230],[610,170],[800,90]];
x.strokeStyle='#ffb300';x.lineWidth=13;x.lineCap='round';x.beginPath();pts.forEach((pt,i)=>i?x.lineTo(pt[0],pt[1]):x.moveTo(pt[0],pt[1]));x.stroke();
x.strokeStyle='#e11d63';x.lineWidth=8;x.setLineDash([20,14]);x.lineDashOffset=-now*46;x.beginPath();pts.forEach((pt,i)=>i?x.lineTo(pt[0],pt[1]):x.moveTo(pt[0],pt[1]));x.stroke();x.setLineDash([]);
const seg=Math.min(3,Math.floor(t*4)),f=t*4-seg,ax=pts[seg][0]+(pts[seg+1][0]-pts[seg][0])*f,ay=pts[seg][1]+(pts[seg+1][1]-pts[seg][1])*f;
[[90,350,'#ff2e88'],[800,90,'#059669']].forEach(p=>{for(let r=0;r<2;r++){const pr=((now*.7+r*.5)%1)*44;x.strokeStyle=p[2];x.globalAlpha=1-pr/44;x.lineWidth=4;x.beginPath();x.arc(p[0],p[1],10+pr,0,7);x.stroke()}x.globalAlpha=1});
x.font='44px serif';x.fillText('🚑',ax-22,ay+14+Math.sin(now*6)*3);x.fillText('🏥',782,82);x.fillText('📍',72,382);
x.fillStyle='#2b0a12';x.font='bold 19px Inter';x.fillText('Accident Spot',52,408);x.fillText('KMCH Hospital',742,52)};
/* idle map animation while visible and not dispatching */
(function idle(){requestAnimationFrame(idle);if(mapVisible&&!document.hidden&&!$('app').classList.contains('hidden')&&(ambT===0||ambT>=1))drawMap(Math.min(1,ambT))})();
})();

/* ===== UI/UX 3D LAYER v2 ===== */
(function(){
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(pointer: fine)').matches;
/* cursor glow + magnetic buttons */
if(fine&&!reduced){const g=document.createElement('div');g.id='cursorGlow';document.body.appendChild(g);
addEventListener('mousemove',e=>{g.style.left=e.clientX+'px';g.style.top=e.clientY+'px'},{passive:true});
document.querySelectorAll('button,.cta').forEach(b=>{b.addEventListener('mousemove',e=>{const r=b.getBoundingClientRect();
b.style.translate=((e.clientX-r.left-r.width/2)*.14)+'px '+((e.clientY-r.top-r.height/2)*.22)+'px'});
b.addEventListener('mouseleave',()=>b.style.translate='')})}
/* tilt panels + hospital cards (delegated for re-rendered cards) */
if(fine&&!reduced){document.addEventListener('mousemove',e=>{const el=e.target.closest('.panel,.hosp');if(!el)return;
const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
el.style.transform='perspective(950px) rotateY('+(x*5)+'deg) rotateX('+(-y*5)+'deg)'});
document.addEventListener('mouseout',e=>{const el=e.target.closest('.panel,.hosp');if(el&&!el.contains(e.relatedTarget))el.style.transform=''})}
/* active nav highlight */
const links=[...document.querySelectorAll('nav a')];
['dashboard','sos','hospitals','ambulance','crash','contacts','ask'].forEach(id=>{const s=$(id);if(s)new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id))}),{rootMargin:'-38% 0px -52%'}).observe(s)});
/* floating SOS after login + back to top */
setInterval(()=>$('floatSos').classList.toggle('show',!$('app').classList.contains('hidden')),700);
addEventListener('scroll',()=>$('topBtn').classList.toggle('show',scrollY>700),{passive:true});
$('topBtn').onclick=()=>scrollTo({top:0,behavior:reduced?'auto':'smooth'});
})();
