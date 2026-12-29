const RAW='https://raw.githubusercontent.com/foufou16700/Chess-friends/main/';
const px=async f=>{const r=await fetch(RAW+f,{cf:{cacheTtl:3600,cacheEverything:true}});return new Response(r.body,{status:r.status,headers:{'content-type':f.endsWith('png')?'image/png':'image/jpeg','cache-control':'public,max-age=3600'}})};
const TM=[300,600,900,1800,3600,86400];
const san=p=>{p=p||{};return{n:String(p.n||'').slice(0,16),r:Math.max(0,Math.min(3500,+p.r|0)),c:/^[A-Z]{2}$/.test(p.c)?p.c:'',ph:/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]{0,14000}$/.test(p.ph||'')?p.ph:'',pr:p.pr?1:0,co:Math.max(0,+p.co|0),w:Math.max(0,+p.w|0)}};

export class Room{
constructor(){this.k=[];this.s={w:null,b:null};this.pf={w:{},b:{}};this.m=[];this.h=[];this.e=null;this.tm=0;this.cl={w:0,b:0};this.last=0}
fetch(req){
if(req.headers.get('Upgrade')!=='websocket')return new Response('x',{status:426});
const[c,w]=Object.values(new WebSocketPair());w.accept();const o={w,id:'',c:'s'};this.k.push(o);
w.addEventListener('close',()=>{this.k=this.k.filter(q=>q!==o)});
w.addEventListener('message',ev=>{let d;try{d=JSON.parse(ev.data)}catch(e){return}
const me=o.c;
if(d.t==='join'){o.id=String(d.id).slice(0,24);
 if(!this.tm){this.tm=TM.includes(d.tm)?d.tm:600;this.cl={w:this.tm,b:this.tm}}
 if(this.s.w===o.id)o.c='w';else if(this.s.b===o.id)o.c='b';else if(!this.s.w)o.c='w';else if(!this.s.b)o.c='b';
 if(o.c!=='s'){this.s[o.c]=o.id;this.pf[o.c]=san(d.p)}
 this.init(o);this.all({t:'pf',pf:this.pf})}
else if(d.t==='prof'&&me!=='s'){this.pf[me]=san(d.p);this.all({t:'pf',pf:this.pf})}
else if(d.t==='move'&&me===(this.m.length%2?'b':'w')&&!this.e){
 const x=d.m||{},m={f:x.f&63,t:x.t&63};
 if(x.p&&'QRBN'.includes(x.p))m.p=x.p;if(x.ep)m.ep=1;if(x.cs)m.cs=x.cs|0;
 const now=Date.now();if(this.m.length)this.cl[me]-=(now-this.last)/1000;this.last=now;
 if(this.cl[me]<=0){this.cl[me]=0;this.end({w:me==='w'?'b':'w',r:'time'});return}
 this.m.push(m);this.all({t:'move',m,cl:this.cl})}
else if(d.t==='chat'){const x={t:'chat',n:(this.pf[me]&&this.pf[me].n)||'👀',x:String(d.x||'').slice(0,200)};this.h.push(x);if(this.h.length>60)this.h.shift();this.all(x)}
else if(d.t==='gift'&&me!=='s'){this.all({t:'gift',f:me,g:Math.max(0,Math.min(30,d.g|0))})}
else if(d.t==='resign'&&me!=='s'&&!this.e)this.end({w:me==='w'?'b':'w',r:'resign'});
else if(d.t==='flag'&&this.m.length&&!this.e){const q=this.m.length%2?'b':'w';if(this.cl[q]-(Date.now()-this.last)/1000<=.5)this.end({w:q==='w'?'b':'w',r:'time'})}
else if(d.t==='end'&&me!=='s'&&!this.e&&['mate','stale'].includes(d.r))this.end({w:d.r==='mate'?me:'d',r:d.r});
else if(d.t==='new'&&me!=='s'){[this.s.w,this.s.b]=[this.s.b,this.s.w];[this.pf.w,this.pf.b]=[this.pf.b,this.pf.w];this.m=[];this.e=null;this.cl={w:this.tm,b:this.tm};
 this.k.forEach(q=>{q.c=this.s.w===q.id?'w':this.s.b===q.id?'b':'s';this.init(q)});this.all({t:'pf',pf:this.pf})}
});
return new Response(null,{status:101,webSocket:c})}
end(e){this.e=e;this.all({t:'end',e})}
init(o){o.w.send(JSON.stringify({t:'init',c:o.c,pf:this.pf,m:this.m,h:this.h,e:this.e,cl:this.cl,el:this.m.length&&!this.e?(Date.now()-this.last)/1000:0,tm:this.tm}))}
all(x){const s=JSON.stringify(x);this.k=this.k.filter(o=>{try{o.w.send(s);return true}catch(e){return false}})}
}

export default{async fetch(r,env){const u=new URL(r.url),p=u.pathname;
if(p==='/ws')return env.ROOM.get(env.ROOM.idFromName((u.searchParams.get('r')||'x').slice(0,24))).fetch(r);
const h=(b,t)=>new Response(b,{headers:{'content-type':t,'cache-control':'public,max-age=3600'}});
if(p==='/i/192'||p==='/i/512')return px('unnamed%20(1).png');
if(p==='/coin')return px('depositphotos_209203500-stock-photo-gold-coin-sign-isolated-white.jpg');
if(p==='/gifts')return px('1000064799.jpg');
if(p==='/code'){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode((u.searchParams.get('c')||'').trim().toUpperCase().slice(0,40)));return new Response([...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')==='93892a806231c8206d7a4861ba01ff28a94f1e31d4480b558346bde02f19b84a'?'1':'0',{headers:{'cache-control':'no-store'}})}
if(p==='/sw.js')return h("self.addEventListener('fetch',()=>{})",'text/javascript');
if(p==='/manifest.json')return h(JSON.stringify({name:'Chess Coin',short_name:'Chess Coin',start_url:'/',display:'standalone',background_color:'#0b0907',theme_color:'#0b0907',icons:[{src:'/i/192',sizes:'192x192',type:'image/png'},{src:'/i/512',sizes:'512x512',type:'image/png'}]}),'application/manifest+json');
return new Response(PAGE,{headers:{'content-type':'text/html;charset=utf-8'}})}};

const PAGE=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Chess Coin</title><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/i/192"><meta name="theme-color" content="#0b0907">
<style>
:root{--bs:min(96vw,56vh,520px)}body.big{--bs:100vw}
*{box-sizing:border-box;margin:0}
body{background:#0b0907;color:#f1e6c8;font:16px/1.4 Georgia,serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.sc{display:none;min-height:100vh;padding:18px 14px;flex-direction:column;align-items:center;gap:12px}.sc.on{display:flex}
h1{font:700 40px Georgia,serif;letter-spacing:3px;text-align:center;background:linear-gradient(#fff3b8,#c9962f 55%,#7d5a14);-webkit-background-clip:text;background-clip:text;color:transparent}
#ttl{min-height:60px;background:none;color:#f4dc94;white-space:pre;transition:transform 1.2s}#ttl.big{transform:scale(1.4)}#ttl span{animation:in .4s}@keyframes in{from{opacity:0;transform:translateY(12px)}}
button,select,input{font:inherit;color:#f1e6c8;background:#1b150b;border:1px solid #6b5420;border-radius:10px;padding:10px 14px}
button.g{background:linear-gradient(#f4dc94,#b88a2e);color:#1b1305;border:0;font-weight:700}
button.on{outline:2px solid #f4dc94}
.card{width:100%;max-width:420px;border:1px solid #6b5420;border-radius:14px;padding:14px;background:#14100a;display:flex;flex-direction:column;gap:8px}
.row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%}
.sw{width:120px;height:120px;border-radius:10px;border:3px solid transparent;padding:0}.sw.on{border-color:#f4dc94;outline:0}
#bd{display:grid;grid-template-columns:repeat(8,1fr);width:var(--bs);aspect-ratio:1;direction:ltr;border:3px solid #6b5420}
.q{display:flex;align-items:center;justify-content:center;font-size:calc(var(--bs)/10);line-height:1;position:relative;user-select:none}
.q.l{background-color:var(--l)}.q.d{background-color:var(--d)}
.pw{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 2px #000}.pb{color:#111}
.sel{box-shadow:inset 0 0 0 3px #f4dc94}.lm{background-image:linear-gradient(#ffd70059,#ffd70059)}.ck{background-image:radial-gradient(#f33,transparent 70%)}
.dot::after{content:"";position:absolute;width:28%;height:28%;border-radius:50%;background:#0000004d}
.cap::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 4px #d2282880}
.pl{display:flex;justify-content:space-between;align-items:center;width:var(--bs);gap:6px;font-size:14px;min-height:40px}
.av{width:30px;height:30px;border-radius:50%;object-fit:cover;vertical-align:middle}
.clk{font:700 20px monospace;background:#1b150b;border:1px solid #6b5420;border-radius:8px;padding:2px 8px}
#ch{height:110px;overflow:auto;width:var(--bs);font-size:14px;background:#14100a;border:1px solid #3a2e12;border-radius:8px;padding:6px}
#mv{width:var(--bs);font-size:13px;color:#b9a56b;max-height:48px;overflow:auto}
.md{position:fixed;inset:0;background:#000c;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;z-index:9;text-align:center;padding:20px}
#ov{font:900 64px Georgia}#ov.win{color:#f4dc94;text-shadow:0 0 30px #d9b055}#ov.lose{color:#c33}
#cn img,#bm img{width:min(60vw,240px);clip-path:circle(38%);animation:sp 1s ease-out}@keyframes sp{from{transform:rotateY(720deg) scale(.2)}}
#gear{position:fixed;top:calc(8px + env(safe-area-inset-top));inset-inline-end:10px;z-index:5;padding:6px 10px}
#xb{display:none;position:fixed;top:6px;inset-inline-start:6px;z-index:6}body.big #xb{display:block}body.big .hb{display:none}
label{display:flex;flex-direction:column;gap:4px;font-size:14px}
#gm{justify-content:flex-start;overflow:auto}.gg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:420px}.gi{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px;font-size:12px}.gs{width:64px;height:64px;background:url(/gifts) 0 0/720% 540% no-repeat;border-radius:8px}.gs.big{width:170px;height:170px;animation:sp 1s ease-out}
</style></head><body>
<button id="gear">⚙</button><button id="xb">✕</button>
<section class="sc on" id="s0"><div style="height:6vh"></div><img src="/i/512" width="230" height="230" style="border-radius:28px"><div id="wl" style="font-size:28px;color:#f4dc94">Welcome</div><h1 id="ttl" dir="ltr"></h1></section>
<section class="sc" id="s1"><h1 style="font-size:30px">CHESS COIN</h1>
<div class="card"><b data-t="free"></b><p data-t="freeD"></p><button class="g" id="pf" data-t="free"></button></div>
<div class="card"><b>👑 <span data-t="prem"></span></b><p data-t="premD"></p><button class="g" id="pp" data-t="prem"></button></div></section>
<section class="sc" id="s2"><h1 style="font-size:28px" data-t="set"></h1><div class="card">
<label><span data-t="name"></span><input id="fn" maxlength="16"></label>
<label><span data-t="rating"></span><input id="fr" type="number" min="0" max="3500"></label>
<label><span data-t="country"></span><select id="fc"></select></label>
<div class="row"><img id="fp" class="av" style="width:56px;height:56px"><button id="fb" data-t="photo"></button><input id="ff" type="file" accept="image/*" hidden></div>
<label><span data-t="lang"></span><select id="fl"><option value="0">العربية</option><option value="1">English</option></select></label>
<label><span>Code Access</span><input id="oc" dir="ltr" autocomplete="off" placeholder="CC-XXXX-XXXX-XXXX"></label><div id="om" style="text-align:center"></div><button class="g" id="fs" data-t="save"></button><button id="sh" data-t="share"></button><button id="inst" data-t="inst" style="display:none"></button><button id="lo" data-t="out"></button></div></section>
<section class="sc" id="s3"><h1 style="font-size:28px" data-t="board"></h1>
<div class="row"><button class="sw" id="b0" style="background:repeating-conic-gradient(#d18b47 0 25%,#ffce9e 0 50%) 0 0/50% 50%"></button><button class="sw" id="b1" style="background:repeating-conic-gradient(#8b9ab9 0 25%,#e9e2d6 0 50%) 0 0/50% 50%"></button></div>
<div id="tw" style="width:100%"><h2 style="text-align:center;font-size:18px" data-t="time"></h2><div class="row" id="tb"></div></div>
<button class="g" id="st" data-t="play"></button></section>
<section class="sc" id="s4" style="gap:6px;padding:8px 0">
<div class="pl hb"><span id="t1"></span><span class="clk" id="c1"></span></div>
<div id="bd"></div>
<div class="pl"><span id="t2"></span><span class="clk" id="c2"></span></div>
<div id="stt" class="hb" style="font-weight:700;color:#f4dc94;text-align:center"></div>
<div class="row hb"><button id="bn" data-t="newg"></button><button id="br" data-t="resign"></button><button id="bf" data-t="flip"></button><button id="bgb" data-t="bigb"></button><button id="bs" data-t="share"></button><button id="bg" data-t="gift"></button></div>
<div id="mv" class="hb"></div><div id="ch" class="hb"></div>
<div class="row hb" id="em"></div>
<div class="row hb" style="width:var(--bs)"><input id="ci" style="flex:1;min-width:0" maxlength="200"><button class="g" id="cs" data-t="sendb"></button></div></section>
<div class="md" id="pr"></div><div class="md" id="gm"></div><div class="md" id="gp"></div><div class="md" id="ov"></div>
<div class="md" id="cn"><img src="/coin"><b style="font-size:22px" data-t="pq"></b></div>
<div class="md" id="bm"><img src="/coin"><p data-t="premD" style="max-width:360px"></p><button class="g" id="by" data-t="buy"></button><small data-t="demo"></small><button id="bx" data-t="cancel"></button></div>
<script>
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const T={tap:['اضغط للبدء','Tap to start'],free:['مجاني','Free'],prem:['بريميوم','Premium'],
freeD:['العب مع أصدقائك مجاناً بدون كوينات.','Play with friends for free, no coins.'],
premD:['10$ أو 10€ مقابل 30 كوين ذهبية. كل خسارة أو انسحاب تفقد 3 كوينات، وكل 30 كوين تربحها ترتقي بها رتبة من 12 رتبة.','$10 or €10 for 30 gold coins. Each loss or quit costs 3 coins, and every 30 coins you win ranks you up (12 ranks).'],
buy:['شراء 30 كوين','Buy 30 coins'],demo:['نسخة تجريبية: لا يوجد دفع حقيقي بعد.','Demo: no real payment yet.'],cancel:['إلغاء','Cancel'],pq:['تمت إضافة 30 كوين','30 coins added'],
set:['الإعدادات','Settings'],name:['اسم اللاعب','Player name'],rating:['مستواك بنقاط الشطرنج','Chess rating'],country:['البلد','Country'],photo:['تغيير الصورة','Change photo'],lang:['اللغة','Language'],save:['حفظ ومتابعة','Save & continue'],out:['تسجيل الخروج','Log out'],share:['مشاركة','Share'],inst:['تثبيت التطبيق','Install app'],
board:['اختر الرقعة','Choose your board'],time:['الوقت','Time'],play:['ابدأ اللعب','Start playing'],
tw:['دور الأبيض','White to move'],tb:['دور الأسود','Black to move'],chk:[' - كش!',' - Check!'],mate:['كش مات','Checkmate'],stale:['تعادل','Draw'],wait:['بانتظار الخصم... شارك الرابط','Waiting for opponent... share the link'],
resign:['انسحاب','Resign'],newg:['لعبة جديدة','New game'],flip:['قلب','Flip'],bigb:['تكبير','Enlarge'],sendb:['إرسال','Send'],cp:['تم نسخ الرابط','Link copied'],ww:['فاز الأبيض','White wins'],bw:['فاز الأسود','Black wins'],gift:['هدية','Gift'],nof:['لا تملك كوينات كافية (بريميوم)','Not enough coins (Premium)'],close:['إغلاق','Close']};
const TL=[['5 د','10 د','15 د','30 د','ساعة','يوم'],['5 min','10 min','15 min','30 min','1 h','1 day']],TS=[300,600,900,1800,3600,86400];
const RN=[['الخادم','Servant'],['الجندي','Soldier'],['المعلم','Teacher'],['الفارس','Knight'],['القائد','Commander'],['المستشار','Advisor'],['الحاكم','Governor'],['الجنرال','General'],['اللواء','Major General'],['الوزير','Minister'],['الأمير','Prince'],['الملك','King']],RI=['🧹','🪖','📚','🐎','⚔️','📜','🏛️','🎖️','🛡️','💼','🤴','👑'];
const CODES='AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW XK'.split(' ');
const fl=c=>c?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):'';
const G={K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟'},BT=[['#d18b47','#ffce9e'],['#8b9ab9','#e9e2d6']];
let AC;const SN={click:[[900,0,.05,'square',.05]],move:[[330,0,.07,'triangle',.15],[260,.06,.08,'triangle',.12]],
intro:[[196,0,.6],[261,.5,.6],[329,1,.6],[392,1.5,.8],[523,2.3,1],[392,3.3,.4],[523,3.7,1.3,'triangle']],
enter:[[392,0,.2],[523,.15,.2],[659,.3,.2],[784,.45,.5,'triangle']],tick:[[1800,0,.06,'square',.08],[1800,.12,.06,'square',.08]],
win:[[523,0,.15],[659,.15,.15],[784,.3,.15],[1047,.45,.4],[784,.85,.1],[1047,.95,.5,'triangle']],lose:[[392,0,.3],[330,.3,.3],[262,.6,.3],[196,.9,.6,'sawtooth',.08]],coin:[[988,0,.1,'square',.08],[1319,.1,.5,'square',.08]]};
function snd(k){try{AC=AC||new(window.AudioContext||webkitAudioContext)();if(AC.state==='suspended')AC.resume();SN[k].forEach(([f,s,d,ty,v])=>{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+s;o.type=ty||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d)})}catch(e){}}
document.addEventListener('click',e=>{if(e.target.closest('button,select,input'))snd('click')});
/* ---- chess engine ---- */
function start(){const b=Array(64).fill(null),o='RNBQKBNR';for(let i=0;i<8;i++){b[i]='b'+o[i];b[8+i]='bP';b[48+i]='wP';b[56+i]='w'+o[i]}return{b,t:'w',c:'KQkq',e:-1}}
function att(b,s,by){const r=s>>3,f=s&7,at=(R,F,p)=>R>=0&&R<8&&F>=0&&F<8&&b[R*8+F]===by+p;
for(const[d,e]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])if(at(r+d,f+e,'N'))return 1;
for(let d=-1;d<2;d++)for(let e=-1;e<2;e++)if((d||e)&&at(r+d,f+e,'K'))return 1;
const pr=by==='w'?r+1:r-1;if(at(pr,f-1,'P')||at(pr,f+1,'P'))return 1;
for(const[d,e,k]of[[1,0,'R'],[-1,0,'R'],[0,1,'R'],[0,-1,'R'],[1,1,'B'],[1,-1,'B'],[-1,1,'B'],[-1,-1,'B']]){let R=r+d,F=f+e;while(R>=0&&R<8&&F>=0&&F<8){const x=b[R*8+F];if(x){if(x[0]===by&&(x[1]===k||x[1]==='Q'))return 1;break}R+=d;F+=e}}return 0}
function gen(S,s){const b=S.b,p=b[s],c=p[0],r=s>>3,f=s&7,M=[],o=c==='w'?'b':'w',ok=(R,F)=>R>=0&&R<8&&F>=0&&F<8,add=(t,x)=>M.push({f:s,t,...x});
if(p[1]==='P'){const d=c==='w'?-1:1,R=r+d;
if(ok(R,f)&&!b[R*8+f]){if(R===0||R===7)for(const q of'QRBN')add(R*8+f,{p:q});else{add(R*8+f);if(r===(c==='w'?6:1)&&!b[(r+2*d)*8+f])add((r+2*d)*8+f)}}
for(const e of[-1,1])if(ok(R,f+e)){const t=R*8+f+e,x=b[t];if(x&&x[0]===o){if(R===0||R===7)for(const q of'QRBN')add(t,{p:q});else add(t)}else if(t===S.e)add(t,{ep:1})}}
else{const D={N:[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],K:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],R:[[1,0],[-1,0],[0,1],[0,-1]],B:[[1,1],[1,-1],[-1,1],[-1,-1]]};D.Q=D.K;
const sl=p[1]==='R'||p[1]==='B'||p[1]==='Q';
for(const[d,e]of D[p[1]]){let R=r+d,F=f+e;while(ok(R,F)){const x=b[R*8+F];if(!x||x[0]===o)add(R*8+F);if(x||!sl)break;R+=d;F+=e}}
if(p[1]==='K'){const h=c==='w'?56:0;if(s===h+4&&!att(b,s,o)){
if(S.c.includes(c==='w'?'K':'k')&&!b[h+5]&&!b[h+6]&&b[h+7]===c+'R'&&!att(b,h+5,o)&&!att(b,h+6,o))add(h+6,{cs:1});
if(S.c.includes(c==='w'?'Q':'q')&&!b[h+3]&&!b[h+2]&&!b[h+1]&&b[h]===c+'R'&&!att(b,h+3,o)&&!att(b,h+2,o))add(h+2,{cs:2})}}}
return M}
function app(S,m){const b=S.b.slice(),p=b[m.f],c=p[0];let e=-1,cr=S.c;const rm=x=>{cr=cr.replace(x,'')};
b[m.t]=m.p?c+m.p:p;b[m.f]=null;
if(m.ep)b[m.t+(c==='w'?8:-8)]=null;
if(m.cs===1){b[m.t-1]=b[m.t+1];b[m.t+1]=null}
if(m.cs===2){b[m.t+1]=b[m.t-2];b[m.t-2]=null}
if(p[1]==='P'&&Math.abs(m.t-m.f)===16)e=(m.f+m.t)/2;
if(p[1]==='K'){if(c==='w'){rm('K');rm('Q')}else{rm('k');rm('q')}}
for(const[q,x]of[[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.f===q||m.t===q)rm(x);
return{b,t:c==='w'?'b':'w',c:cr,e}}
function leg(S,s){const p=S.b[s];if(!p||p[0]!==S.t)return[];return gen(S,s).filter(m=>{const N=app(S,m);return!att(N.b,N.b.indexOf(S.t+'K'),N.t)})}
function all(S){let n=0;for(let i=0;i<64;i++)if(S.b[i]&&S.b[i][0]===S.t)n+=leg(S,i).length;return n}
/* ---- app ---- */
let L=0,P={n:'',r:1200,c:'',ph:'',pr:0,co:0,w:0,b:0},K=600,S=start(),H=[],me='s',sel=-1,tg=[],lm=null,over=null,flip=0,PF={w:{},b:{}},cl={w:0,b:0},ct=0,ws,applied=0,fg=0,ls=0,dp=null;
const qr=new URLSearchParams(location.search).get('r'),code=qr||Math.random().toString(36).slice(2,8),joining=!!qr;
let pid;try{const z=JSON.parse(localStorage.cc);Object.assign(P,z.P);L=z.L|0;pid=localStorage.pid}catch(e){}
if(!pid){pid=Math.random().toString(36).slice(2);try{localStorage.pid=pid}catch(e){}}
const sv=()=>{try{localStorage.cc=JSON.stringify({P,L})}catch(e){}};
const rk=p=>Math.min(11,(p.w||0)/30|0);
function show(id){document.querySelectorAll('.sc').forEach(e=>e.classList.toggle('on',e.id===id));$('gear').style.display=id==='s0'||id==='s4'?'none':'block';
if(id==='s2'){$('fn').value=P.n;$('fr').value=P.r;$('fc').value=P.c;$('fl').value=L;$('fp').src=P.ph||'/i/192'}
if(id==='s3'){$('b0').classList.toggle('on',!P.b);$('b1').classList.toggle('on',!!P.b);$('tw').style.display=joining?'none':'block'}}
function lang(){document.documentElement.dir=L?'ltr':'rtl';document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T[e.dataset.t][L]);
$('ci').placeholder=L?'Message':'اكتب رسالة';
let dn;try{dn=new Intl.DisplayNames([L?'en':'ar'],{type:'region'})}catch(e){}
const o=CODES.map(c=>[c,(()=>{try{return dn.of(c)}catch(e){return c}})()]).sort((a,b)=>a[1].localeCompare(b[1]));
$('fc').innerHTML='<option value="">-</option>'+o.map(x=>'<option value="'+x[0]+'">'+fl(x[0])+' '+esc(x[1])+'</option>').join('');
$('tb').innerHTML=TS.map((s,i)=>'<button data-s="'+s+'" class="'+(s===K?'on':'')+'">'+TL[L][i]+'</button>').join('');
document.querySelectorAll('#tb button').forEach(b=>b.onclick=()=>{K=+b.dataset.s;document.querySelectorAll('#tb button').forEach(x=>x.classList.toggle('on',x===b))})}
setTimeout(()=>{$('wl').style.display='none';[...'CHESS COIN'].forEach((c,i)=>setTimeout(()=>{const e=document.createElement('span');e.textContent=c;e.style.display='inline-block';e.style.whiteSpace='pre';$('ttl').appendChild(e)},i*220));setTimeout(()=>$('ttl').classList.add('big'),2400);setTimeout(()=>show('s1'),4200)},1500);
const nx=()=>{snd('enter');show(P.n?'s3':'s2')};
$('pf').onclick=()=>{P.pr=0;sv();nx()};
$('pp').onclick=()=>{if(P.pr)nx();else $('bm').style.display='flex'};
$('bx').onclick=()=>$('bm').style.display='none';
function coin(){$('cn').style.display='flex';snd('coin');setTimeout(()=>$('cn').style.display='none',2200)}
$('by').onclick=()=>{$('bm').style.display='none';P.pr=1;P.co+=30;sv();coin();setTimeout(nx,2300)};
$('gear').onclick=()=>show('s2');
$('oc').oninput=async()=>{const v=$('oc').value.trim();if(v.length<17){$('om').textContent='';return}try{const ok=await(await fetch('/code?c='+encodeURIComponent(v))).text()==='1';if(ok){P.own=1;P.pr=1;P.co=Math.max(P.co,999);sv();$('oc').value=''}$('om').textContent=ok?'👑 ✅':'❌'}catch(e){$('om').textContent='❌'}};
$('fb').onclick=()=>$('ff').click();
$('ff').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=72;const s=Math.min(im.width,im.height);c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,72,72);P.ph=c.toDataURL('image/jpeg',.7);$('fp').src=P.ph};im.src=URL.createObjectURL(f)};
$('fs').onclick=()=>{const n=$('fn').value.trim();if(!n){$('fn').focus();return}P.n=n;P.r=+$('fr').value||0;P.c=$('fc').value;L=+$('fl').value;sv();lang();if(ws&&ws.readyState===1)ws.send(JSON.stringify({t:'prof',p:P}));show('s3')};
$('lo').onclick=()=>{try{localStorage.removeItem('cc')}catch(e){}location.href='/'};
const shr=u=>{if(navigator.share)navigator.share({title:'Chess Coin',url:u}).catch(()=>{});else{try{navigator.clipboard.writeText(u)}catch(e){}alert(T.cp[L])}};
$('sh').onclick=()=>shr(location.origin);$('bs').onclick=()=>shr(location.href);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('inst').style.display='block'});$('inst').onclick=()=>dp&&dp.prompt();
if(navigator.serviceWorker)navigator.serviceWorker.register('/sw.js').catch(()=>{});
$('b0').onclick=()=>{P.b=0;sv();show('s3')};$('b1').onclick=()=>{P.b=1;sv();show('s3')};
$('st').onclick=()=>{snd('enter');history.replaceState(0,'','?r='+code);show('s4');conn()};
function inf(c){const p=PF[c]||{},k=rk(p);return(p.ph?'<img class="av" src="'+p.ph+'"> ':'')+fl(p.c)+' <b>'+esc(p.n||'...')+'</b> <small>'+(p.r||'')+'</small>'+(p.pr?' '+RI[k]+' '+RN[k][L]+' 🪙'+(p.co|0):'')}
const fm=s=>{s=Math.ceil(s);const h=s/3600|0,m=(s%3600)/60|0,x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const nm=i=>'abcdefgh'[i&7]+(8-(i>>3));
function draw(){const bd=$('bd'),th=BT[P.b||0];bd.style.setProperty('--d',th[0]);bd.style.setProperty('--l',th[1]);bd.innerHTML='';
const k=S.b.indexOf(S.t+'K'),chk=att(S.b,k,S.t==='w'?'b':'w'),n=all(S);
for(let i=0;i<64;i++){const s=flip?63-i:i,p=S.b[s],d=document.createElement('div');
d.className='q '+(((s>>3)+(s&7))%2?'d':'l')+(sel===s?' sel':'')+(lm&&(lm.f===s||lm.t===s)?' lm':'')+(p===S.t+'K'&&chk?' ck':'')+(tg.includes(s)?(p?' cap':' dot'):'')+(p?(p[0]==='w'?' pw':' pb'):'');
if(p)d.textContent=G[p[1]]+'\uFE0E';d.onclick=()=>clk(s);bd.appendChild(d)}
let m;if(over)m=over.w==='d'?T.stale[L]:(over.w==='w'?T.ww[L]:T.bw[L])+' ('+({mate:T.mate[L],resign:T.resign[L],time:'⏱'}[over.r]||'')+')';
else if(!(PF.w&&PF.w.n&&PF.b&&PF.b.n))m=T.wait[L];
else if(!n)m=chk?T.mate[L]:T.stale[L];else m=(S.t==='w'?T.tw:T.tb)[L]+(chk?T.chk[L]:'');
$('stt').textContent=m;$('t1').innerHTML=inf(flip?'w':'b');$('t2').innerHTML=inf(flip?'b':'w');
$('mv').textContent=H.map((x,i)=>(i%2?'':((i/2|0)+1)+'. ')+nm(x.f)+'-'+nm(x.t)+(x.p?'='+x.p:'')).join('  ')}
function clk(s){if(over||me==='s'||S.t!==me)return;
const mv=tg.length?leg(S,sel).filter(m=>m.t===s):[];
if(mv.length){if(mv.length>1&&mv[0].p){const o=$('pr');o.innerHTML='';mv.forEach(m=>{const b=document.createElement('button');b.className='g';b.style.fontSize='40px';b.textContent=G[m.p]+'\uFE0E';b.onclick=()=>{o.style.display='none';snd('click');sendm(m)};o.appendChild(b)});o.style.display='flex';return}sendm(mv[0]);return}
const p=S.b[s];if(p&&p[0]===me){sel=s;tg=leg(S,s).map(m=>m.t)}else{sel=-1;tg=[]}draw()}
function sendm(m){sel=-1;tg=[];ws.send(JSON.stringify({t:'move',m}))}
function mv(m,q){const c=S.t;S=app(S,m);H.push(m);lm=m;if(!q){snd('move');if(me===c&&!over){const n=all(S),ch=att(S.b,S.b.indexOf(S.t+'K'),c);if(!n)ws.send(JSON.stringify({t:'end',r:ch?'mate':'stale'}))}}}
function cm(n,x){const d=document.createElement('div');d.textContent=n+': '+x;$('ch').appendChild(d);$('ch').scrollTop=1e9}
function ov(w){snd(w?'win':'lose');const o=$('ov');o.className='md '+(w?'win':'lose');o.textContent=w?'WINNER':'LOSER';o.style.display='flex';setTimeout(()=>o.style.display='none',w?1500:2500)}
function fin(e,live){over=e;draw();if(!live||applied||me==='s')return;applied=1;
if(e.w!=='d'){const win=e.w===me;ov(win);if(P.pr){if(win){P.co+=3;P.w+=3}else if(!P.own)P.co=Math.max(0,P.co-3);sv();ws.send(JSON.stringify({t:'prof',p:P}))}}}
function conn(){ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?r='+code);
ws.onopen=()=>ws.send(JSON.stringify({t:'join',id:pid,tm:joining?0:K,p:P}));
ws.onmessage=ev=>{const d=JSON.parse(ev.data);
if(d.t==='init'){me=d.c;PF=d.pf;S=start();H=[];lm=null;sel=-1;tg=[];flip=me==='b'?1:0;applied=d.e?1:0;cl=d.cl;ct=Date.now()-d.el*1000;fg=0;ls=0;d.m.forEach(m=>mv(m,1));over=d.e;$('ch').innerHTML='';d.h.forEach(x=>cm(x.n,x.x));$('ov').style.display='none';draw()}
else if(d.t==='pf'){PF=d.pf;draw()}
else if(d.t==='move'){mv(d.m);cl=d.cl;ct=Date.now();fg=0;ls=0;draw()}
else if(d.t==='chat')cm(d.n,d.x);
else if(d.t==='end')fin(d.e,1);
else if(d.t==='gift')gotGift(d)};
ws.onclose=()=>setTimeout(conn,2000)}
setInterval(()=>{if(!$('s4').classList.contains('on'))return;
const run=H.length&&!over?S.t:'',v=c=>Math.max(0,(cl[c]||0)-(run===c?(Date.now()-ct)/1000:0));
$('c1').textContent=fm(v(flip?'w':'b'));$('c2').textContent=fm(v(flip?'b':'w'));
if(run&&run===me){const r=v(me),s=Math.ceil(r);if(r<=30&&r>0&&s!==ls){ls=s;snd('tick')}if(r<=0&&!fg){fg=1;ws.send(JSON.stringify({t:'flag'}))}}},250);
$('bn').onclick=()=>ws.send(JSON.stringify({t:'new'}));
$('br').onclick=()=>{if(!over&&me!=='s'&&confirm(T.resign[L]+'?'))ws.send(JSON.stringify({t:'resign'}))};
$('bf').onclick=()=>{flip=!flip;draw()};
$('bgb').onclick=()=>document.body.classList.add('big');$('xb').onclick=()=>document.body.classList.remove('big');
const say=()=>{const x=$('ci').value.trim();if(x){ws.send(JSON.stringify({t:'chat',x}));$('ci').value=''}};
$('cs').onclick=say;$('ci').onkeydown=e=>{if(e.key==='Enter')say()};
$('em').innerHTML=['😀','😂','😍','😎','🤔','😢','😡','👏','👍','🔥','🏆','🎉'].map(e=>'<button style="padding:4px 8px">'+e+'</button>').join('');
document.querySelectorAll('#em button').forEach(b=>b.onclick=()=>{$('ci').value+=b.textContent});
const GN=[['زهرة صغيرة','Small flower'],['وردة','Rose'],['باقة زهور','Bouquet'],['قلب','Heart'],['كأس قهوة','Coffee'],['نجمة','Star'],['كعكة عيد ميلاد','Birthday cake'],['ساعة فاخرة','Luxury watch'],['قبعة','Hat'],['قلادة','Necklace'],['فستان','Dress'],['هاتف','Phone'],['درع','Shield'],['حاسوب','Laptop'],['حصان','Horse'],['حصان أبيض','White horse'],['دراجة نارية','Motorcycle'],['خاتم ألماس','Diamond ring'],['سيارة','Car'],['مفتاح ذهبي','Golden key'],['كأس البطولة','Trophy'],['نسر ذهبي','Golden eagle'],['شمعدان','Candelabra'],['صولجان','Scepter'],['سيارة رياضية','Sports car'],['يخت','Yacht'],['طائرة خاصة','Private jet'],['تنين','Dragon'],['قلعة','Castle'],['أسد','Lion'],['تاج','Crown']];
const gp=i=>i?i*3:3,gv=(i,b)=>i?'<div class="gs'+(b?' big':'')+'" style="background-position:'+((20+190*((i-1)%6))/9.92)+'% '+((10+166*((i-1)/6|0))/7.04)+'%"></div>':'<span style="font-size:'+(b?120:48)+'px;line-height:1.3">🌸</span>';
$('bg').onclick=()=>{if(me==='s')return;const o=$('gm');o.innerHTML='<b>🪙 '+(P.pr?P.co:0)+'</b><div class="gg">'+GN.map((g,i)=>'<button class="gi" data-i="'+i+'">'+gv(i)+'<span>'+g[L]+'</span><b>🪙 '+gp(i)+'</b></button>').join('')+'</div><button id="gx">'+T.close[L]+'</button>';o.style.display='flex';$('gx').onclick=()=>o.style.display='none';
o.querySelectorAll('.gi').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,pr=gp(i);if(!(PF.w&&PF.w.n&&PF.b&&PF.b.n)){alert(T.wait[L]);return}if(!P.pr||P.co<pr){alert(T.nof[L]);return}P.co-=pr;sv();ws.send(JSON.stringify({t:'prof',p:P}));ws.send(JSON.stringify({t:'gift',g:i}));o.style.display='none'})};
function gotGift(d){const i=Math.min(30,d.g|0),o=$('gp');o.innerHTML=gv(i,1)+'<b style="font-size:20px">'+GN[i][L]+' 🪙 '+gp(i)+'</b>';o.style.display='flex';snd('coin');setTimeout(()=>o.style.display='none',2200);cm((PF[d.f]||{}).n||'?','🎁 '+GN[i][L]+' (+'+gp(i)+')');
if(me!=='s'&&d.f!==me){P.co+=gp(i);sv();ws.send(JSON.stringify({t:'prof',p:P}))}}
lang();show('s0');
</script></body></html>`;
