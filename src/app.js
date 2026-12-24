/* =====================================================================
   REDLINE — 게임 스타일 자동차 관리. 하나의 앱, 차고(고객)마다 다른 DB
   모드: cloud = Supabase (계정·초대 코드), sheets = 고객 본인 Google 시트, demo = 체험
   언어: 한국어 / Русский / English
   ===================================================================== */
const CFG = {
  SUPABASE_URL: "https://qqrftmziieecklxtmthl.supabase.co",
  SUPABASE_KEY: "sb_publishable_QRPahF6kLFu_lZtyIdDBkA_V3wqqV37", // 공개용 키 — 데이터는 RLS로 차고별 보호
  VERSION: "2.4"
};

/* ---------- utils ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const jp=(s,d)=>{try{const v=JSON.parse(s);return v==null?d:v}catch(e){return d}};
const pad=n=>String(n).padStart(2,"0");
const dsOf=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>dsOf(new Date());
const parse=s=>{const[a,b,c]=String(s).split("-").map(Number);return new Date(a,(b||1)-1,c||1)};
const dayDiff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const numOf=el=>Number(String(el.value).replace(/[^\d.]/g,""))||0;
/* ---------- Telegram Mini App ---------- */
const TG=(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData)?Telegram.WebApp:null;
const TGU=TG&&TG.initDataUnsafe&&TG.initDataUnsafe.user||null;
if(TG){try{TG.ready();TG.expand();TG.disableVerticalSwipes&&TG.disableVerticalSwipes();TG.setHeaderColor&&TG.setHeaderColor("#02060c");TG.setBackgroundColor&&TG.setBackgroundColor("#02060c");TG.setBottomBarColor&&TG.setBottomBarColor("#02060c");document.documentElement.classList.add("tg")}catch(e){}}
const haptic=(k)=>{try{if(TG&&TG.HapticFeedback){if(k==="ok")TG.HapticFeedback.notificationOccurred("success");else if(k==="err")TG.HapticFeedback.notificationOccurred("error");else TG.HapticFeedback.impactOccurred(k||"light");return true}}catch(e){}return false};
const buzz=p=>{if(haptic(Array.isArray(p)&&p.length>3?"ok":"light"))return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function addMo(d,n){const x=parse(d),day=x.getDate(),r=new Date(x.getFullYear(),x.getMonth()+n,1);r.setDate(Math.min(day,new Date(r.getFullYear(),r.getMonth()+1,0).getDate()));return dsOf(r)}
function shade(hex,p){let h=String(hex||"#888").replace("#","");if(h.length===3)h=h.split("").map(c=>c+c).join("");const n=parseInt(h,16);let r=n>>16,g=n>>8&255,b=n&255;const t=p<0?0:255,a=Math.abs(p);r=Math.round((t-r)*a+r);g=Math.round((t-g)*a+g);b=Math.round((t-b)*a+b);return"#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),1900)}

/* ---------- language ---------- */
const navL=((TGU&&TGU.language_code)||navigator.language||"").slice(0,2);
let LANG="ru"; // только русский
const T=(k,r,e)=>LANG==="ru"?r:LANG==="en"?e:k;
const loc=()=>T("ko-KR","ru-RU","en-US");
const num=n=>Math.round(n).toLocaleString(loc());
const won=n=>LANG==="ko"?num(n)+"원":"₩"+num(n);
const mshort=n=>LANG==="ko"?(n>=1e8?(n/1e8).toFixed(1).replace(/\.0$/,"")+"억":n>=1e4?String(Math.round(n/1e3)/10).replace(/\.0$/,"")+"만":num(n))
  :(n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,"")+"M":n>=1e3?Math.round(n/1e3)+"K":num(n));
const fmtIn=el=>{const v=String(el.value).replace(/[^\d]/g,"");el.value=v?Number(v).toLocaleString(loc()):""};
const sdate=d=>String(d).slice(2).replace(/-/g,".");
const DOW=()=>T(["일","월","화","수","목","금","토"],["Вс","Пн","Вт","Ср","Чт","Пт","Сб"],["S","M","T","W","T","F","S"]);
const MON_RU=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
const MON_EN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const monTitle=(y,m)=>T(y+"년 "+(m+1)+"월",MON_RU[m]+" "+y,MON_EN[m]+" "+y);
const dayTitle=d=>T((d.getMonth()+1)+"월 "+d.getDate()+"일",d.getDate()+"."+pad(d.getMonth()+1),MON_EN[d.getMonth()]+" "+d.getDate());
const durTxt=n=>{n=Math.abs(n);return n>=60?Math.round(n/30.4)+T("개월"," мес"," mo"):n+T("일"," дн"," d")};

/* ---------- constants (데이터에는 한국어 키로 저장, 화면에서만 번역) ---------- */
const SVC=[["🛢️","엔진오일"],["🛞","타이어"],["🛑","브레이크"],["🔋","배터리"],["🧽","세차"],["🪟","와이퍼"],["🌬️","에어컨필터"],["📋","정기검사"],["🛡️","보험·세금"],["🅿️","주차·통행료"],["🔧","수리"],["📦","기타"]];
const CATN={"엔진오일":["Моторное масло","Engine oil"],"타이어":["Шины","Tires"],"브레이크":["Тормоза","Brakes"],"배터리":["Аккумулятор","Battery"],"세차":["Мойка","Car wash"],"와이퍼":["Дворники","Wipers"],"에어컨필터":["Салонный фильтр","Cabin filter"],"정기검사":["Техосмотр","Inspection"],"보험·세금":["Страховка·налог","Insurance·tax"],"주차·통행료":["Парковка·дороги","Parking·tolls"],"수리":["Ремонт","Repair"],"기타":["Другое","Other"]};
const catN=c=>CATN[c]?T(c,CATN[c][0],CATN[c][1]):c;
const EMO=Object.fromEntries(SVC.map(([e,n])=>[n,e]));
const DEF={"엔진오일":[10000,12],"에어컨필터":[10000,12],"와이퍼":[0,12],"타이어":[50000,60],"브레이크":[40000,0],"배터리":[0,36],"정기검사":[0,24],"보험·세금":[0,12]};
const TRACK=Object.keys(DEF);
const BODIES=()=>[["sedan",T("세단","Седан","Sedan")],["suv","SUV"],["hatch",T("해치백","Хэтчбек","Hatchback")],["compact",T("경차·박스카","Компакт","Compact")],["van",T("승합·밴","Минивэн","Van")],["truck",T("트럭","Грузовик","Truck")]];
const COLORS=["#f4f5f7","#1d1f24","#9aa3ad","#d7263d","#ff8a3d","#ffd23f","#2ec4b6","#3a86ff","#7b2cbf"];
const FUELS=["휘발유","경유","LPG","하이브리드","전기"];
const FUELN={"휘발유":["Бензин","Gasoline"],"경유":["Дизель","Diesel"],"LPG":["Газ (LPG)","LPG"],"하이브리드":["Гибрид","Hybrid"],"전기":["Электро","Electric"]};
const fuelN=f=>FUELN[f]?T(f,FUELN[f][0],FUELN[f][1]):(f||"-");
const LICS=["1종 대형","1종 보통","2종 보통","2종 오토","원동기"];
const LICN={"1종 대형":["1 кл. большой","Class 1 Large"],"1종 보통":["1 кл. обычный","Class 1 Regular"],"2종 보통":["2 кл. обычный","Class 2 Regular"],"2종 오토":["2 кл. автомат","Class 2 Auto"],"원동기":["Мопед","Moped"]};
const LICS_SHORT={"1종 대형":"1 кл. бол","1종 보통":"1 кл.","2종 보통":"2 кл.","2종 오토":"2 кл. авт","원동기":"Мопед"};
const licS=l=>LICS_SHORT[l]||licN(l);
const licN=l=>LICN[l]?T(l,LICN[l][0],LICN[l][1]):(l||"-");
const AVS=["😎","🧑‍✈️","🦊","🐯","🐼","🐰","🦁","🐺","👩","🧔","👱‍♀️","🤖"];

/* ---------- session ---------- */
let REMEMBER=TG?true:ls.get("gar-remember","1")==="1";
const ss={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
let SESS=jp(ls.get("gar-sess"),null)||jp(ss.get("gar-sess"),null);
// "로그인 상태 유지" 체크 = localStorage(앱을 다시 열어도 바로 내 차고), 해제 = 이번 실행 동안만
const saveSess=()=>{const v=JSON.stringify(SESS);if(REMEMBER){ls.set("gar-sess",v);ss.del("gar-sess")}else{ss.set("gar-sess",v);ls.del("gar-sess")}};
const clearSess=()=>{ls.del("gar-sess");ss.del("gar-sess")};
const sid=()=>!SESS?"":SESS.mode==="cloud"?"c:"+SESS.garageId:SESS.mode==="sheets"?"s:"+SESS.url.slice(-30):"demo";

/* ---------- backends ---------- */
async function tfetch(url,opt){const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(url,Object.assign({signal:c.signal},opt||{}));return await r.json()}finally{clearTimeout(t)}}
let demoMem=null;
const Demo={
  async load(){let a=jp(ls.get("gar-demo"),null)||demoMem;if(!a){a=seedDemo();demoMem=a;ls.set("gar-demo",JSON.stringify(a))}return a},
  async save(r){const a=await this.load();const i=a.findIndex(x=>x.id===r.id);if(i>=0)a[i]=r;else a.push(r);demoMem=a;ls.set("gar-demo",JSON.stringify(a));return true},
  async del(id){const a=(await this.load()).filter(x=>x.id!==id);demoMem=a;ls.set("gar-demo",JSON.stringify(a));return true}
};
const ST={log:"car_log",cfg:"car_cfg",car:"car_info",driver:"car_driver"};
function fromSheet(e){const t=String(e.type||"");const n=jp(e.note,{})||{};
  const b={id:String(e.id),car:String(e.place||""),date:String(e.date||""),by:String(e.by||e.who||""),createdAt:+e.createdAt||0,updatedAt:+e.updatedAt||0};
  if(t==="car_log")return Object.assign(b,{type:"log",data:{kind:e.repeat==="service"?"service":"fuel",amount:+n.amount||0,liters:+n.liters||0,ppl:+n.ppl||0,odo:+n.odo||0,cat:n.cat||"",memo:e.title||""}});
  if(t==="car_cfg")return Object.assign(b,{type:"cfg",data:n});
  if(t==="car_info")return Object.assign(b,{type:"car",data:n});
  if(t==="car_driver")return Object.assign(b,{type:"driver",data:n});
  return null}
function toSheet(r){const d=r.data||{};const note=r.type==="log"?{amount:d.amount,liters:d.liters,ppl:d.ppl||0,odo:d.odo,cat:d.cat}:d;
  return{id:r.id,type:ST[r.type],title:r.type==="log"?(d.memo||""):(d.name||""),date:r.date||today(),time:"",endTime:"",place:r.car||"",note:JSON.stringify(note),who:r.by||"",repeat:r.type==="log"?d.kind:"",doneOn:{},by:r.by||"",createdAt:r.createdAt,updatedAt:r.updatedAt}}
const Sheets={
  async load(){const r=await tfetch(SESS.url+"?action=list&key="+encodeURIComponent(SESS.key)+"&t="+Date.now());if(!r||!r.ok)throw new Error(r&&r.error||"server");return(r.events||[]).map(fromSheet).filter(Boolean)},
  async post(p){const r=await tfetch(SESS.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({key:SESS.key},p))});return!!(r&&r.ok)},
  save(r){return this.post({action:"save",event:toSheet(r)})},
  del(id){return this.post({action:"delete",id})}
};
let sb=null;
const cloudOn=()=>!!(CFG.SUPABASE_URL&&CFG.SUPABASE_KEY&&window.supabase);
function sbc(){if(!sb&&cloudOn())sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,storage:REMEMBER?window.localStorage:window.sessionStorage}});return sb}
const Cloud={
  async load(){const{data,error}=await sbc().from("records").select("*").eq("garage_id",SESS.garageId);if(error)throw error;
    return data.map(x=>({id:x.id,type:x.type,car:x.car||"",date:x.date||"",by:x.by||"",data:x.data||{},createdAt:+x.created_at||0,updatedAt:+x.updated_at||0}))},
  async save(r){const{error}=await sbc().from("records").upsert({garage_id:SESS.garageId,id:r.id,type:r.type,car:r.car||"",date:r.date||"",by:r.by||"",data:r.data||{},created_at:r.createdAt,updated_at:r.updatedAt},{onConflict:"garage_id,id"});return!error},
  async del(id){const{error}=await sbc().from("records").delete().eq("garage_id",SESS.garageId).eq("id",id);return!error}
};
const BE=()=>SESS.mode==="cloud"?Cloud:SESS.mode==="sheets"?Sheets:Demo;

/* ---------- store + offline queue ---------- */
let RECS=new Map(),OUT=[],flushing=false,online=true;
function openStore(){RECS=new Map((jp(ls.get("gar-cache-"+sid()),[])).map(r=>[r.id,r]));OUT=jp(ls.get("gar-out-"+sid()),[])}
const cache=()=>ls.set("gar-cache-"+sid(),JSON.stringify([...RECS.values()]));
const saveOut=()=>ls.set("gar-out-"+sid(),JSON.stringify(OUT));
const okey=o=>o.op==="save"?o.rec.id:o.id;
async function refresh(){
  try{const arr=await BE().load();const m=new Map(arr.map(r=>[r.id,r]));OUT.forEach(o=>{if(o.op==="save")m.set(o.rec.id,o.rec);else m.delete(o.id)});RECS=m;cache();online=true}
  catch(e){online=false}
  netTag();render();flush();
}
function put(rec){const now=Date.now();rec.updatedAt=now;if(!rec.createdAt)rec.createdAt=now;if(!rec.by)rec.by=SESS.me||"";RECS.set(rec.id,rec);queue({op:"save",rec})}
function remove(id){RECS.delete(id);queue({op:"del",id})}
function queue(o){OUT=OUT.filter(x=>okey(x)!==okey(o));OUT.push(o);saveOut();cache();render();flush()}
async function flush(){if(flushing||!OUT.length)return;flushing=true;netTag();
  try{while(OUT.length){const o=OUT[0];const ok=o.op==="save"?await BE().save(o.rec):await BE().del(o.id);if(!ok)throw 0;OUT.shift();saveOut()}online=true}
  catch(e){online=false;setTimeout(flush,15000)}finally{flushing=false;netTag()}}
function netTag(){const n=$("net");if(!SESS||SESS.mode==="demo"){n.hidden=!0;return}
  if(OUT.length){n.hidden=!1;n.className="net off";n.textContent=(flushing?"⏳ ":"📱 ")+OUT.length}else if(!online){n.hidden=!1;n.className="net off";n.textContent=T("오프라인","Офлайн","Offline")}else n.hidden=!0}
window.addEventListener("online",flush);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&SESS&&SESS.me)refresh()});
setInterval(()=>{if(!document.hidden&&SESS&&SESS.me&&SESS.mode!=="demo")refresh()},45000);

/* ---------- selectors ---------- */
const all=t=>[...RECS.values()].filter(r=>r.type===t);
const ID_NAMES={sm5:"SM5",ray:"레이"};
function cars(){
  const real=all("car").sort((a,b)=>a.createdAt-b.createdAt).map(r=>({key:r.car,rec:r,...r.data,name:(r.data&&(r.data.model||r.data.name))||"Авто"}));
  const keys=new Set(real.map(c=>c.key));
  [...all("log"),...all("cfg")].forEach(r=>{if(r.car&&!keys.has(r.car)){keys.add(r.car);real.push({key:r.car,virtual:true,name:ID_NAMES[r.car]||r.car.toUpperCase(),body:r.car==="ray"?"compact":"sedan",color:r.car==="ray"?"#7fd8be":"#f4f5f7"})}});
  return real}
const carOf=k=>cars().find(c=>c.key===k);
function drivers(){
  const real=all("driver").sort((a,b)=>a.createdAt-b.createdAt).map(r=>({key:r.car,rec:r,...r.data}));
  const keys=new Set(real.map(d=>d.key));
  if(SESS&&SESS.mode!=="cloud")all("log").forEach(r=>{if(r.by&&!keys.has(r.by)){keys.add(r.by);real.push({key:r.by,virtual:true,name:r.by,avatar:"😎"})}});
  return real}
const drvOf=k=>drivers().find(d=>d.key===k);
const lg=r=>Object.assign({id:r.id,car:r.car,date:r.date,by:r.by,created:r.createdAt},r.data);
function logs(car){return all("log").filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&(car==="all"||r.car===car)).map(lg).sort((a,b)=>a.date===b.date?((a.odo||0)-(b.odo||0)||a.created-b.created):(a.date<b.date?-1:1))}
function odoNow(car){const L=logs(car).filter(x=>x.odo);return L.length?L.reduce((m,x)=>x.odo>m.odo?x:m):null}
function intv(car,cat){const r=RECS.get("carcfg-"+car);const v=r&&r.data?r.data[cat]:null;return Array.isArray(v)?[+v[0]||0,+v[1]||0]:DEF[cat]}
function status(car,cat){
  const t=today(),L=logs(car),last=L.filter(x=>x.kind==="service"&&x.cat===cat).pop(),[ik,im]=intv(car,cat);
  if(!ik&&!im)return{cat,lv:"off"};
  if(!last)return{cat,lv:"none",ik,im};
  const now=odoNow(car),used=(now&&last.odo)?Math.max(0,now.odo-last.odo):null;
  const due=im?addMo(last.date,im):null,leftD=due?dayDiff(t,due):null,leftK=(ik&&used!=null)?ik-used:null;
  if(leftK==null&&!im)return{cat,lv:"na",last,ik,im};
  const r=Math.max(leftK!=null?used/ik:0,im?dayDiff(last.date,t)/(dayDiff(last.date,due)||1):0);
  return{cat,lv:r>=1?"due":r>=.85?"soon":"ok",r,last,leftK,leftD,ik,im}}
function dateMissions(car){const c=carOf(car)||{},o=[];
  [["insExp","🛡️",T("보험 갱신","Продление страховки","Insurance renewal")],["inspDue","📋",T("정기검사","Техосмотр","Inspection")]].forEach(([k,e,n])=>{if(!c[k])return;const d=dayDiff(today(),c[k]);o.push({k,e,n,date:c[k],d,lv:d<0?"due":d<=30?"soon":"ok"})});return o}
function missions(car){const ps=TRACK.map(c=>status(car,c)).filter(x=>x.lv!=="off"),dm=dateMissions(car);
  return{parts:ps.filter(p=>!(p.cat==="보험·세금"&&dm.some(x=>x.k==="insExp"))&&!(p.cat==="정기검사"&&dm.some(x=>x.k==="inspDue"))),dates:dm}}
function heat(car){const m=missions(car);const L=[...m.parts,...m.dates];return{due:L.filter(x=>x.lv==="due").length,soon:L.filter(x=>x.lv==="soon").length}}
const wantedStars=h=>Math.min(5,h.due*2+h.soon);
function condition(car){const ps=TRACK.map(c=>status(car,c)).filter(x=>x.r!=null);if(!ps.length)return null;return Math.round(ps.reduce((a,x)=>a+Math.max(0,1-Math.min(x.r,1.2)),0)/ps.length*100)}
function kmIn(L,from,to){let km=0;[...new Set(L.map(x=>x.car))].forEach(c=>{const a=L.filter(x=>x.car===c&&x.odo),b=a.filter(x=>x.date<from).pop(),i=a.filter(x=>x.date>=from&&x.date<=to);if(!i.length)return;const hi=Math.max(...i.map(x=>x.odo)),lo=b?b.odo:Math.min(...i.map(x=>x.odo));km+=Math.max(0,hi-lo)});return km}
const isEV=car=>(carOf(car)||{}).fuel==="전기";
const fuelWord=car=>isEV(car)?T("충전","Зарядка","Charge"):T("주유","Заправка","Fuel");

/* ---------- XP / level ---------- */
function xpOf(dk){let xp=0;all("log").filter(r=>r.by===dk).forEach(r=>{const d=r.data||{};xp+=d.kind==="service"?25:10;if(d.kind==="service"&&TRACK.includes(d.cat))xp+=15;if(d.odo)xp+=5});return xp}
const lvOf=xp=>Math.floor(Math.sqrt(xp/15))+1;
const lvXp=l=>15*(l-1)*(l-1);
const RANKS=()=>[[10,"LEGEND",T("레전드","Легенда","Legend")],[7,"PRO",T("프로","Профи","Pro")],[5,"RACER",T("레이서","Гонщик","Racer")],[3,"STREET",T("스트리트","Стритрейсер","Street")],[1,"ROOKIE",T("루키","Новичок","Rookie")]];
const rankOf=l=>RANKS().find(r=>l>=r[0]);
function achievements(dk){
  const L=all("log").filter(r=>r.by===dk).map(lg),F=L.filter(x=>x.kind==="fuel"),S=L.filter(x=>x.kind==="service");
  const months=new Set(L.map(x=>x.date.slice(0,7))).size;
  let km=0;[...new Set(L.map(x=>x.car))].forEach(c=>{const o=L.filter(x=>x.car===c&&x.odo).map(x=>x.odo);if(o.length>1)km+=Math.max(...o)-Math.min(...o)});
  const own=cars().filter(c=>c.owner===dk);
  const clean=own.length&&own.every(c=>heat(c.key).due===0&&TRACK.filter(t=>status(c.key,t).last).length>=3);
  const lv=lvOf(xpOf(dk));
  return[["🏁",T("첫 출발","Старт","First start"),T("첫 기록","Первая запись","First record"),L.length>=1],
    ["⛽",T("단골 주유소","Свой на заправке","Regular"),T("주유 10회","10 заправок","10 refuels"),F.length>=10],
    ["🔧",T("첫 정비","Первое ТО","First service"),T("정비 1회","1 обслуживание","1 service"),S.length>=1],
    ["🛢️",T("오일 체인지","Замена масла","Oil change"),T("엔진오일 교체","Сменить масло","Change engine oil"),S.some(x=>x.cat==="엔진오일")],
    ["🧽",T("세차왕","Король мойки","Wash king"),T("세차 5회","5 моек","5 washes"),S.filter(x=>x.cat==="세차").length>=5],
    ["📏","1,000km",T("주행 기록 1천km","Пробег 1000 км","1,000 km logged"),km>=1000],
    ["📅",T("꾸준함","Постоянство","Consistency"),T("3개월 이상 기록","Записи 3+ месяца","3+ months of logs"),months>=3],
    ["🛡️",T("완벽 관리","Идеальный уход","Perfect care"),T("내 차 긴급 미션 0","Нет срочных миссий","No urgent missions"),!!clean],
    ["⭐",T("레이서","Гонщик","Racer"),T("레벨 5 달성","Уровень 5","Reach level 5"),lv>=5]]}

/* ---------- car art (SVG) ---------- */
const SHP={
  sedan:{b:"M12,95 L12,83 Q13,74 30,71 L88,64 Q104,52 122,42 Q136,34 156,33 L208,33 Q228,34 244,47 L262,63 L292,69 Q307,73 308,86 L308,95 Z",
    w:"M126,63 Q138,46 150,41 L182,41 L182,63 Z M190,63 L190,41 L208,41 Q224,42 234,52 L244,63 Z",doors:[186,124,246],hl:[298,74,12,5],tl:[14,77,9,6],mirror:[118,58],wh:[80,250]},
  hatch:{b:"M18,96 L18,80 Q20,70 36,67 L84,61 Q100,48 118,38 Q130,31 150,30 L232,30 Q252,31 262,48 L270,62 L292,68 Q306,72 306,86 L306,96 Z",
    w:"M122,61 Q134,44 148,38 L192,38 L192,61 Z M200,61 L200,38 L234,38 Q248,39 254,50 L260,61 Z",doors:[196,118,262],hl:[296,72,12,5],tl:[20,72,8,9],mirror:[114,56],wh:[82,248]},
  suv:{b:"M12,98 L12,74 Q14,64 30,62 L76,57 L100,30 Q107,22 124,21 L252,21 Q266,22 272,36 L286,57 Q304,61 306,78 L306,98 Z",
    w:"M106,57 L124,30 L180,30 L180,57 Z M188,57 L188,30 L250,30 Q258,31 263,40 L274,57 Z",doors:[184,100,276],hl:[296,68,12,6],tl:[14,70,8,10],mirror:[98,52],wh:[82,250]},
  compact:{b:"M28,98 L28,70 Q30,60 44,58 L64,56 L88,22 Q94,15 108,15 L258,15 Q273,15 276,30 L281,60 Q293,64 293,80 L293,98 Z",
    w:"M72,56 L95,24 L160,24 L160,56 Z M168,56 L168,24 L262,24 Q269,25 270,34 L273,56 Z",doors:[164,66,278],hl:[285,68,10,7],tl:[30,66,6,12],mirror:[66,52],wh:[86,244]},
  van:{b:"M14,98 L14,66 Q16,56 30,54 L54,52 L82,18 Q88,11 104,11 L292,11 Q305,11 306,26 L306,98 Z",
    w:"M62,52 L88,20 L150,20 L150,52 Z M158,52 L158,20 L222,20 L222,52 Z M230,52 L230,20 L297,20 L297,52 Z",doors:[154,56,226],hl:[16,66,10,6],tl:[300,40,6,16],mirror:[56,48],wh:[80,252],flip:true},
  truck:{b:"M12,98 L12,72 Q14,62 28,60 L58,56 L80,24 Q86,17 100,17 L150,17 Q161,17 163,28 L165,60 L306,60 L306,98 Z",
    w:"M86,54 L103,27 L150,27 L152,54 Z",doors:[156,58],hl:[14,70,10,6],tl:[300,68,6,12],mirror:[80,50],wh:[78,258],flip:true}};
/* ---------- photos ---------- */
const PHU={}; // 클라우드 사진 signed URL 캐시
const phKey=k=>"gar-ph-"+sid()+"-"+k;
function photoSrc(c){if(!c||!c.photo)return null;
  if(c.photo==="local")return ls.get(phKey(c.key),null);
  const hit=PHU[c.photo]||jp(ls.get("gar-phu-"+c.photo),null);
  if(hit&&hit.exp>Date.now()+6e5){PHU[c.photo]=hit;return hit.url}
  if(SESS.mode==="cloud"&&!PHU[c.photo]){PHU[c.photo]={url:null,exp:0,pending:true};
    sbc().storage.from("car-photos").createSignedUrl(c.photo,7*86400).then(({data})=>{if(data){const v={url:data.signedUrl,exp:Date.now()+7*864e5};PHU[c.photo]=v;ls.set("gar-phu-"+c.photo,JSON.stringify(v));render()}})}
  return hit&&hit.url||null}
function shrink(file,max,q){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height)),cv=document.createElement("canvas");cv.width=Math.round(img.width*s);cv.height=Math.round(img.height*s);
  cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(u);cv.toBlob(b=>res({blob:b,url:cv.toDataURL("image/jpeg",q)}),"image/jpeg",q)};img.onerror=rej;img.src=u})}

/* ---------- view state ---------- */
const V={tab:ls.get("gar-tab","garage"),car:null,p:"month",cur:null,sel:-1,drv:null};
function curCar(){const cs=cars();if(!cs.length)return null;if(V.car&&cs.some(c=>c.key===V.car))return V.car;const me=drvOf(SESS.me);const mine=(me&&me.car&&cs.find(c=>c.key===me.car))||cs.find(c=>c.owner===SESS.me)||cs[0];return mine.key}
function carChips(sel,withAll){return'<div class="chips">'+cars().map(c=>'<button class="sk'+(c.key===sel?' on':'')+'" data-car="'+esc(c.key)+'"><span>'+esc(c.name)+'</span></button>').join("")+
  (withAll?'<button class="sk'+(sel==="all"?' on':'')+'" data-car="all"><span>'+T("전체","Все","All")+'</span></button>':'<button class="sk add plus" data-addcar aria-label="add car">＋</button>')+'</div>'}
const ddTxt=d=>d<0?"−"+(-d)+" дн":d===0?"СЕГОДНЯ":d+" дн";
const ddTag=d=>d==null?"":'<span class="dd '+(d<0?"r":d<=30?"o":"g")+'">'+ddTxt(d)+'</span>';
function starsHTML(n){let s='<span class="stars">';for(let i=0;i<5;i++)s+='<span class="'+(i<n?"on":"off")+'">★</span>';return s+"</span>"}
const specGrid=rows=>'<div class="spec">'+rows.map(([a,b])=>'<div><small>'+a+'</small><b>'+(String(b).indexOf("<span")>=0?b:esc(b))+'</b></div>').join("")+'</div>';

/* ---------- icons ---------- */
const IC={
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  tune:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>'
};

/* ---------- hologram car ---------- */
function carSVG(body,color,id,info){const s=SHP[body]||SHP.sedan,c=color||"#f4f5f7",g="g"+(id||"x"),C="#3ef2ff";
  const wheel=x=>{let sp="";for(let a=0;a<360;a+=30){const r=a*Math.PI/180;sp+='<line x1="'+(x+5*Math.cos(r))+'" y1="'+(98+5*Math.sin(r))+'" x2="'+(x+15*Math.cos(r))+'" y2="'+(98+15*Math.sin(r))+'" stroke="'+C+'" stroke-width=".7" opacity=".55"/>'}
    return'<circle cx="'+x+'" cy="98" r="21" fill="#02101a" stroke="'+C+'" stroke-width="1.4"/><circle cx="'+x+'" cy="98" r="15.5" fill="none" stroke="'+C+'" stroke-width=".9" opacity=".8"/>'+sp+'<circle cx="'+x+'" cy="98" r="4" fill="'+C+'" opacity=".8"/>'};
  const tf=s.flip?' transform="translate(320,0) scale(-1,1)"':"";
  const fw=s.flip?320-s.wh[0]:s.wh[1],rw=s.flip?320-s.wh[1]:s.wh[0];
  const co=(x1,y1,x2,txt,anchor)=>'<path d="M'+x1+','+y1+' L'+(x2+(anchor==="end"?-14:14))+',144 L'+x2+',144" fill="none" stroke="'+C+'" stroke-width=".7" opacity=".8"/><circle cx="'+x1+'" cy="'+y1+'" r="2" fill="'+C+'"/>'+
    '<text x="'+x2+'" y="140" font-family="Orbitron,Exo 2,sans-serif" font-size="7" letter-spacing=".8" fill="'+C+'" text-anchor="'+anchor+'">'+esc(txt)+'</text>';
  const inner='<path d="'+s.b+'" fill="url(#bd'+g+')"/><path d="'+s.b+'" fill="url(#sl'+g+')"/>'+
   '<path d="'+s.b+'" fill="none" stroke="'+C+'" stroke-width="1.5" filter="url(#gw'+g+')"/>'+
   '<path d="'+s.w+'" fill="rgba(62,242,255,.10)" stroke="'+C+'" stroke-width="1"/>'+
   s.doors.map((x,i)=>'<line x1="'+x+'" y1="'+(i===0?(body==="truck"?28:body==="van"?20:40):64)+'" x2="'+x+'" y2="92" stroke="'+C+'" stroke-width=".8" opacity=".55"/>').join("")+
   '<path d="M20,80 L300,80" stroke="'+C+'" stroke-width=".6" opacity=".35" stroke-dasharray="3 3"/>'+
   '<rect x="'+s.hl[0]+'" y="'+s.hl[1]+'" width="'+s.hl[2]+'" height="'+s.hl[3]+'" fill="#eaffff"/><ellipse cx="'+(s.hl[0]+s.hl[2])+'" cy="'+(s.hl[1]+3)+'" rx="22" ry="6" fill="#bff" opacity=".5" filter="url(#bl'+g+')"/>'+
   '<rect x="'+s.tl[0]+'" y="'+s.tl[1]+'" width="'+s.tl[2]+'" height="'+s.tl[3]+'" fill="#ff3b4e"/><ellipse cx="'+s.tl[0]+'" cy="'+(s.tl[1]+3)+'" rx="10" ry="5" fill="#ff3b4e" opacity=".7" filter="url(#bl'+g+')"/>';
  return'<svg viewBox="0 0 320 152" xmlns="http://www.w3.org/2000/svg"><defs>'+
   '<linearGradient id="bd'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c+'" stop-opacity=".75"/><stop offset=".55" stop-color="'+c+'" stop-opacity=".35"/><stop offset="1" stop-color="'+C+'" stop-opacity=".08"/></linearGradient>'+
   '<pattern id="sl'+g+'" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="'+C+'" opacity=".22"/></pattern>'+
   '<filter id="gw'+g+'" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
   '<filter id="bl'+g+'" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="5"/></filter></defs>'+
   '<ellipse class="ped" cx="160" cy="128" rx="150" ry="13" fill="none" stroke="'+C+'" stroke-width="1" stroke-dasharray="6 5" opacity=".7"/>'+
   '<ellipse class="ped2" cx="160" cy="128" rx="122" ry="9" fill="none" stroke="'+C+'" stroke-width=".6" stroke-dasharray="2 4" opacity=".6"/>'+
   '<ellipse cx="160" cy="128" rx="128" ry="8" fill="'+C+'" opacity=".16" filter="url(#bl'+g+')"/>'+
   '<g transform="translate(0,8)"><g'+tf+'>'+inner+'</g><g'+tf+'>'+wheel(s.wh[0])+wheel(s.wh[1])+'</g></g>'+
   (info?co(fw,127,316,info[0],"end")+co(rw,127,4,info[1],"start"):"")+'</svg>'}

/* ---------- small builders ---------- */
const seg12=(r,cls)=>{const n=12,f=Math.round(Math.max(0,Math.min(1,r))*n);let s='<div class="seg12 '+(cls||"")+'">';for(let i=0;i<n;i++)s+='<i class="'+(i<f?"f":"")+'"></i>';return s+"</div>"};
const gauge=(l,v,r,cls)=>'<div class="g"><div class="row1"><span class="lbl">'+l+'</span><span class="v">'+v+'</span></div>'+seg12(r,cls)+'</div>';
const tile=(l,b,cls)=>'<div class="tile '+(cls||"")+'"><span class="lbl sub">'+l+'</span><b>'+b+'</b></div>';
const ring=(r,col,emo)=>'<div class="ring"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="none" stroke="rgba(62,242,255,.12)" stroke-width="3"/><circle cx="22" cy="22" r="19" fill="none" stroke="'+col+'" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+(119.4*Math.max(0,Math.min(1,r))).toFixed(1)+' 120" style="filter:drop-shadow(0 0 3px '+col+')"/></svg><span>'+emo+'</span></div>';
const LVC={due:"#ff3b4e",soon:"#ffb020",ok:"#3dffa8",none:"#3ef2ff",na:"#6e98ab"};
const brk='<span class="br a"></span><span class="br b"></span><span class="br c"></span><span class="br d"></span>';
const wantedBox=(k,extra)=>{const h=heat(k),st=wantedStars(h),mi=missions(k),urgent=[...mi.parts.map(p=>({n:catN(p.cat),lv:p.lv})),...mi.dates].filter(x=>x.lv==="due"||x.lv==="soon");
  return'<button class="wanted'+(st?"":" ok")+'" data-tab="missions">'+starsHTML(st)+'<span class="m"><b>'+(st?"РОЗЫСК "+st+"/5":"ВСЁ В ПОРЯДКЕ")+'</b><small>'+(urgent.length?urgent.map(x=>(x.lv==="due"?"⚠ ":"● ")+esc(x.n)).join("  "):T("긴급 미션 없음","Срочных миссий нет","No urgent missions"))+'</small></span>'+(extra||'<span class="arrow">›</span>')+'</button>'};

/* ---------- render ---------- */
const TABL=()=>({garage:T("","ГАРАЖ","GARAGE"),missions:T("","МИССИИ","MISSIONS"),pit:T("","ЗАПИСЬ","ADD LOG"),stats:T("","СТАТИСТИКА","STATS"),driver:T("","ВОДИТЕЛЬ","DRIVER")});
function render(){
  if(!SESS||!SESS.me)return;
  const tl=TABL();document.querySelectorAll("[data-l]").forEach(e=>e.textContent=tl[e.dataset.l]);
  $("gName").textContent=(SESS.garageName&&SESS.garageName.trim().toLowerCase()!=="мой гараж")?SESS.garageName:"";if(0)$("gName").textContent=SESS.garageName||(SESS.mode==="demo"?T("체험 모드","Демо","Demo"):"");
  [...document.querySelectorAll(".tab")].forEach(t=>t.classList.toggle("on",t.dataset.tab===V.tab));
  const dueAll=cars().reduce((a,c)=>a+heat(c.key).due,0),bd=document.querySelector('.tab[data-tab="missions"] .badge');
  bd.textContent=dueAll||"";bd.classList.toggle("hide",!dueAll);
  const v=$("view");
  if(!cars().length&&V.tab!=="driver"){v.innerHTML='<div class="holo" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center"><div class="floor"></div>'+brk+'<div class="lbl">ГАРАЖ ПУСТ</div><div style="font-size:20px;font-weight:800;position:relative">'+T("첫 차를 등록하세요","Добавьте первую машину","Add your first car")+'</div><div class="btns" style="width:100%;max-width:280px;position:relative"><button class="go" data-addcar>＋ '+T("차 등록","Добавить","Add car")+'</button></div></div>';return}
  ({garage:rGarage,missions:rMissions,stats:rStats,driver:rDriver}[V.tab]||rGarage)(v);
}
function rGarage(v){
  const k=curCar(),c=carOf(k),t=today(),ym=t.slice(0,7),L=logs(k),o=odoNow(k);
  const mW=L.filter(x=>x.date.slice(0,7)===ym).reduce((a,x)=>a+x.amount,0);
  const from=dsOf(new Date(Date.now()-90*864e5)),km90=kmIn(L,from,t),lit90=L.filter(x=>x.kind==="fuel"&&x.date>=from).reduce((a,x)=>a+x.liters,0),eff=km90&&lit90?km90/lit90:0;
  const cond=condition(k),kmM=kmIn(L,ym+"-01",t),owner=drvOf(c.owner),ph=photoSrc(c),unit=isEV(k)?"km/kWh":"km/L";
  const info=["ШИНЫ "+(c.tire||"—"),(isEV(k)?"EV ":"ТОПЛИВО ")+(c.fuel?fuelN(c.fuel).toUpperCase():"—")+(c.oil?" · OIL "+c.oil:"")];
  const head='<div class="ttl"><span class="lbl">'+esc([c.year,fuelN(c.fuel)].filter(x=>x&&x!=="-").join(" · ")||"АВТОМОБИЛЬ")+'</span><b>'+esc(c.name)+'</b></div><div class="odo"><span class="lbl sub">ПРОБЕГ</span><div class="dg">'+(o?String(o.odo).padStart(6,"0"):"------")+'</div></div>'+
    (c.plate?'<div class="plate">'+esc(c.plate)+'</div>':"")+'<div class="tools"><button data-photo="'+esc(k)+'" aria-label="photo">'+IC.cam+'</button><button data-editcar="'+esc(k)+'" aria-label="tune">'+IC.tune+'</button></div>';
  const holo=ph?'<section class="holo ph"><img src="'+esc(ph)+'" alt=""><div class="tint"></div><div class="grid"></div><div class="reticle"></div><div class="scanbar"></div>'+brk+head+'</section>'
    :'<section class="holo nophoto"><div class="reticle"></div><div class="floor"></div><button class="np" data-photo="'+esc(k)+'">'+IC.cam+'<b>НЕТ ФОТО</b><small>'+T("","Нажмите, чтобы добавить фото","Tap to add a photo")+'</small></button><div class="scanbar"></div>'+brk+head+'</section>';
  const insD=c.insExp?dayDiff(t,c.insExp):null,inspD=c.inspDue?dayDiff(t,c.inspDue):null;
  v.innerHTML=carChips(k)+holo+wantedBox(k)+
   '<section class="hud perf">'+gauge("СОСТОЯНИЕ",cond==null?"--":cond+"%",cond==null?0:cond/100)+gauge("РАСХОД",eff?eff.toFixed(1)+'<small style="font-size:9px"> '+unit+'</small>':"--",eff/(isEV(k)?8:20),"w")+
     gauge("КМ · МЕСЯЦ",kmM?num(kmM)+"km":"--",kmM/2000,"p")+gauge("ТРАТЫ · МЕСЯЦ",mW?mshort(mW):"--",mW/500000,"w")+'</section>'+
   '<div class="tiles">'+tile(T("보험","Страховка","Insurance"),insD!=null?sdate(c.insExp).slice(3)+ddTag(insD):"—")+tile(T("정기검사","Техосмотр","Inspection"),inspD!=null?sdate(c.inspDue).slice(3)+ddTag(inspD):"—")+
     tile(T("운전자","Водитель","Driver"),owner?(owner.avatar||"")+" "+esc(owner.name):"—")+'</div>';
}
function rMissions(v){
  const k=curCar(),mi=missions(k),ord={due:0,soon:1,none:2,na:3,ok:4};
  const me=drvOf(SESS.me),dRen=me&&me.renew?dayDiff(today(),me.renew):null,tiles=[];
  mi.dates.forEach(x=>tiles.push({lv:x.lv,html:'<button class="mt '+x.lv+'" data-editcar="'+esc(k)+'"><span class="tag">СРОК</span>'+ring(x.d<=0?1:1-Math.min(x.d,365)/365,LVC[x.lv],x.e)+'<b>'+esc(x.n)+'</b><span class="st">'+ddTxt(x.d)+'</span><small>'+sdate(x.date)+'</small></button>'}));
  if(dRen!=null){const lv=dRen<0?"due":dRen<=60?"soon":"ok";tiles.push({lv,html:'<button class="mt '+lv+'" data-tab="driver"><span class="tag">СРОК</span>'+ring(dRen<=0?1:1-Math.min(dRen,730)/730,LVC[lv],"🪪")+'<b>'+T("면허 갱신","Права","License")+'</b><span class="st">'+ddTxt(dRen)+'</span><small>'+esc(me.name)+'</small></button>'})}
  mi.parts.slice().sort((a,b)=>ord[a.lv]-ord[b.lv]).forEach(p=>{
    const st={due:T("긴급","СРОЧНО","URGENT"),soon:T("곧","СКОРО","SOON"),ok:"НОРМА",none:"СТАРТ",na:"--"}[p.lv];
    let d="";if(p.lv==="none")d=[p.ik?mshort(p.ik)+"km":"",p.im?p.im+T("개월","мес","mo"):""].filter(Boolean).join("/");
    else if(p.lv==="na")d=T("주행거리 필요","нужен пробег","need km");
    else if(p.leftK!=null&&(p.leftD==null||p.leftK/(p.ik||1)<p.leftD/((p.im||1)*30.4)))d=(p.leftK<0?"+":"")+num(Math.abs(p.leftK))+"km";
    else if(p.leftD!=null)d=(p.leftD<0?"+":"")+durTxt(p.leftD);
    tiles.push({lv:p.lv,html:'<button class="mt '+p.lv+'" data-mis="'+esc(p.cat)+'" data-mcar="'+esc(k)+'">'+ring(p.r||0,LVC[p.lv],EMO[p.cat])+'<b>'+catN(p.cat)+'</b><span class="st">'+st+'</span><small>'+d+'</small></button>'})});
  v.innerHTML=carChips(k)+'<div class="mhead">'+wantedBox(k," ")+'<button class="mini2" data-cyc="'+esc(k)+'">'+IC.tune+T("주기","Интервалы","Intervals")+'</button></div>'+
   '<div class="mgrid">'+tiles.map(x=>x.html).join("")+'</div>';
}
function range(){const cur=V.cur||parse(today()),y=cur.getFullYear(),m=cur.getMonth(),DW=DOW();
  if(V.p==="week"){const s=new Date(cur);s.setDate(s.getDate()-s.getDay());const b=[];for(let i=0;i<7;i++){const d=new Date(s);d.setDate(s.getDate()+i);const k=dsOf(d);b.push({lab:DW[i],full:dayTitle(d),from:k,to:k})}const e=new Date(s);e.setDate(s.getDate()+6);return{from:dsOf(s),to:dsOf(e),title:dayTitle(s)+" – "+dayTitle(e),b}}
  if(V.p==="month"){const n=new Date(y,m+1,0).getDate(),b=[];for(let i=1;i<=n;i++){const d=new Date(y,m,i),k=dsOf(d);b.push({lab:(i===1||i%5===0)?String(i):"",full:dayTitle(d),from:k,to:k})}return{from:dsOf(new Date(y,m,1)),to:dsOf(new Date(y,m,n)),title:monTitle(y,m),b}}
  const b=[];for(let i=0;i<12;i++)b.push({lab:String(i+1),full:monTitle(y,i),from:dsOf(new Date(y,i,1)),to:dsOf(new Date(y,i+1,0))});return{from:y+"-01-01",to:y+"-12-31",title:String(y),b}}
function rStats(v){
  const k=V.car==="all"?"all":curCar(),t=today(),R=range(),A=logs(k),I=A.filter(x=>x.date>=R.from&&x.date<=R.to);
  const fW=I.filter(x=>x.kind==="fuel").reduce((a,x)=>a+x.amount,0),sW=I.filter(x=>x.kind==="service").reduce((a,x)=>a+x.amount,0),km=kmIn(A,R.from,R.to),lit=I.filter(x=>x.kind==="fuel").reduce((a,x)=>a+x.liters,0);
  const eff=km&&lit?km/lit:0,per=km?(fW+sW)/km:0,ev=k!=="all"&&isEV(k);
  const B=R.b.map(b=>{const it=I.filter(x=>x.date>=b.from&&x.date<=b.to);return Object.assign({},b,{f:it.filter(x=>x.kind==="fuel").reduce((a,x)=>a+x.amount,0),s:it.filter(x=>x.kind==="service").reduce((a,x)=>a+x.amount,0)})});
  const W=340,H=150,Tp=8,BOT=16,Lx=30,Rr=4,n=B.length,cw=(W-Lx-Rr)/n,mx=Math.max(1,...B.map(b=>b.f+b.s)),sc=(H-Tp-BOT)/mx,bw=Math.max(2,Math.min(16,cw*.6)),base=H-BOT;
  let g='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="gf" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff8a00"/><stop offset="1" stop-color="#ffe14d"/></linearGradient><linearGradient id="gs" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d81"/><stop offset="1" stop-color="#ff9cc4"/></linearGradient></defs>';
  [mx,mx/2,0].forEach(val=>{const y=base-val*sc;g+='<line x1="'+Lx+'" x2="'+(W-Rr)+'" y1="'+y+'" y2="'+y+'" stroke="'+(val===0?"rgba(62,242,255,.4)":"rgba(62,242,255,.1)")+'" stroke-dasharray="'+(val===0?"0":"2 3")+'"/><text x="'+(Lx-4)+'" y="'+(y+3)+'" font-size="7.5" font-family="Orbitron,sans-serif" fill="#6e98ab" text-anchor="end">'+mshort(val)+'</text>'});
  B.forEach((b,i)=>{const x=Lx+i*cw+cw/2;if(i===V.sel)g+='<rect x="'+(Lx+i*cw)+'" y="'+Tp+'" width="'+cw+'" height="'+(H-Tp-BOT)+'" fill="rgba(62,242,255,.1)"/>';
    if(b.f)g+='<rect x="'+(x-bw/2)+'" y="'+(base-b.f*sc)+'" width="'+bw+'" height="'+Math.max(1,b.f*sc)+'" fill="url(#gf)"/>';
    if(b.s)g+='<rect x="'+(x-bw/2)+'" y="'+(base-(b.f+b.s)*sc)+'" width="'+bw+'" height="'+Math.max(1,b.s*sc)+'" fill="url(#gs)"/>';
    if(b.lab)g+='<text x="'+x+'" y="'+(H-4)+'" font-size="7.5" font-family="Orbitron,sans-serif" fill="#6e98ab" text-anchor="middle">'+b.lab+'</text>';
    g+='<rect data-ck="'+i+'" x="'+(Lx+i*cw)+'" y="0" width="'+cw+'" height="'+H+'" fill="transparent"/>'});
  g+="</svg>";
  const sb=B[V.sel],tip=sb?'<div class="tip">'+sb.full+' · ⛽'+mshort(sb.f)+' · 🔧'+mshort(sb.s)+'</div>':"";
  const rows=I.slice().reverse();
  v.innerHTML=carChips(k,true)+
   '<div class="sbar"><div class="seg">'+[["week",T("주","Нед","W")],["month",T("월","Мес","M")],["year",T("년","Год","Y")]].map(([a,l])=>'<button data-per="'+a+'" class="'+(V.p===a?"on":"")+'">'+l+'</button>').join("")+'</div>'+
   '<div class="nav"><button data-nav="-1">‹</button><b>'+R.title+'</b><button data-nav="1"'+(R.from<=t&&R.to>=t?" disabled":"")+'>›</button></div></div>'+
   '<div class="sum">'+tile("⛽ "+T("주유","Топливо","Fuel"),mshort(fW),"cf")+tile("🔧 "+T("정비","Сервис","Service"),mshort(sW),"cs")+tile("📏 Пробег",km?num(km):"--","ck")+'</div>'+
   '<div class="eff">Расход <b>'+(eff?eff.toFixed(1)+(ev?" km/kWh":" km/L"):"--")+'</b> · за 1 км <b>'+(per?won(per):"--")+'</b>'+(lit?' · <b>'+lit.toFixed(1)+(ev?"kWh":"L")+'</b>':"")+'</div>'+
   '<section class="hud chart">'+g+tip+'</section>'+
   '<section class="hud logbox"><div class="lbl">ЖУРНАЛ · '+I.length+'</div><div class="list">'+
   (rows.length?rows.map(x=>{const d=drvOf(x.by);return'<button class="row" data-edit="'+esc(x.id)+'"><span class="e">'+(x.kind==="fuel"?(isEV(x.car)?"⚡":"⛽"):(EMO[x.cat]||"🔧"))+'</span><span class="m"><span class="t">'+(x.kind==="fuel"?fuelWord(x.car)+(x.liters?" · "+x.liters+(isEV(x.car)?"kWh":"L"):""):esc(catN(x.cat||"수리")))+(x.memo?" · "+esc(x.memo):"")+'</span>'+
     '<span class="s">'+sdate(x.date).slice(3)+(k==="all"?" · "+esc((carOf(x.car)||{}).name||x.car):"")+(x.odo?" · "+num(x.odo)+"km":"")+(d?" · "+(d.avatar||"")+esc(d.name):"")+'</span></span><span class="a">'+won(x.amount)+'</span></button>'}).join(""):'<div class="empty">'+T("이 기간에는 기록이 없어요","Нет записей за период","No records for this period")+'</div>')+'</div></section>';
}
function expTxt(from,to){const a=parse(from),b=parse(to);let m=(b.getFullYear()-a.getFullYear())*12+(b.getMonth()-a.getMonth());if(b.getDate()<a.getDate())m--;if(m<0)return"—";
  const y=Math.floor(m/12),mo=m%12,yw=n=>n%10===1&&n%100!==11?"год":(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?"года":"лет";
  return y?(y+(mo?" г "+mo+" м":" "+yw(y))):(mo?mo+" мес":"< 1 мес")}
function rDriver(v){
  const ds=drivers();const k=V.drv&&ds.some(d=>d.key===V.drv)?V.drv:SESS.me;const d=drvOf(k)||{key:k,name:"Driver",avatar:"😎"};
  const xp=xpOf(k),lv=lvOf(xp),rk=rankOf(lv),lo=lvXp(lv),hi=lvXp(lv+1),t=today();
  const L=all("log").filter(r=>r.by===k).map(lg),spent=L.reduce((a,x)=>a+x.amount,0),lit=L.filter(x=>x.kind==="fuel").reduce((a,x)=>a+x.liters,0);
  const exp=d.licDate?expTxt(d.licDate,t):null,mc=carOf(d.car),canEdit=k===SESS.me||SESS.mode!=="cloud";
  v.innerHTML='<div class="chips">'+ds.map(x=>'<button class="sk'+(x.key===k?" on":"")+'" data-drv="'+esc(x.key)+'">'+(x.avatar||"")+" "+esc(x.name)+(x.key===SESS.me?" ◂":"")+'</button>').join("")+(SESS.mode!=="cloud"?'<button class="sk add" data-newdrv>＋</button>':"")+'</div>'+
   '<section class="hud"><div class="dcard"><div class="avw"><div class="av">'+(d.avatar||"😎")+'</div></div><div class="dn"><b>'+esc(d.name)+'</b><span class="rank">'+rk[2].toUpperCase()+'</span>'+
   '<div class="xp"><div class="lv"><span>УРОВЕНЬ <b>'+lv+'</b></span><span>'+(xp-lo)+'/'+(hi-lo)+' ОП</span></div><div class="xpbar"><i style="width:'+Math.round((xp-lo)/(hi-lo)*100)+'%"></i></div></div></div>'+
   (canEdit?'<button class="ibtn" data-editdrv="'+esc(k)+'" style="align-self:flex-start">'+IC.edit+'</button>':"")+'</div></section>'+
   '<div class="tiles t4">'+tile(T("면허","Права","Class"),esc(licS(d.lic)))+tile(T("경력","Стаж","Exp."),exp||"—")+tile(T("갱신","Продл.","Renew"),d.renew?ddTag(dayDiff(t,d.renew)):"—")+tile(T("차","Авто","Car"),mc?esc(mc.name):"—")+'</div>'+
   '<div class="sum">'+tile(T("기록","Записи","Records"),String(L.length),"ck")+tile(lit?T("주유 L","Литры","Liters"):T("주유","Заправки","Refuels"),String(lit?Math.round(lit):L.filter(x=>x.kind==="fuel").length),"cf")+tile(T("지출","Расходы","Spent"),mshort(spent),"cs")+'</div>'+
   '<div class="ach">'+achievements(k).map(([e,n,s,on])=>'<div class="'+(on?"on":"lk")+'"><div class="e">'+e+'</div><b>'+n+'</b><small>'+s+'</small></div>').join("")+'</div>';
}

/* ---------- modals (언어별로 다시 그림) ---------- */
function buildModals(){
  const btns=(del)=>'<div class="btns">'+(del?'<button type="button" class="del" id="'+del+'">'+T("삭제","Удалить","Delete")+'</button>':"")+'<button type="button" data-close>'+T("취소","Отмена","Cancel")+'</button><button type="submit" class="go">'+T("저장","Сохранить","Save")+'</button></div>';
  $("modals").innerHTML=
  '<div class="back" id="pitM"><form novalidate class="modal" id="pitF" autocomplete="off"><div class="mh"><h3 id="pitT"></h3><div class="seg" id="pitKind" style="flex:0 0 11rem"><button type="button" data-k="fuel" class="on"></button><button type="button" data-k="service">'+T("정비","Сервис","Service")+'</button></div><button type="button" class="ibtn x" data-close aria-label="close">✕</button></div>'+
   '<div id="pitCar" class="hide"></div><div id="pitSvc" class="f hide"><label>'+T("항목","Что сделали","Item")+'</label><div class="pick" id="pitCats"></div></div>'+
   '<div class="r2"><div class="f"><label for="pAmt">'+T("금액 (원)","Сумма (₩)","Amount (₩)")+'</label><input id="pAmt" class="bigin" inputmode="numeric" placeholder="0"></div><div class="f" id="pLitW"><label for="pLit" id="pLitL"></label><input id="pLit" class="bigin" inputmode="numeric" placeholder="1 785"></div></div>'+
   '<div class="r2"><div class="f"><label for="pOdo">'+T("주행거리 km (선택)","Пробег, км (необяз.)","Odometer km (optional)")+'</label><input id="pOdo" inputmode="numeric"></div><div class="f"><label for="pDate">'+T("날짜","Дата","Date")+'</label><input id="pDate" type="date"></div></div>'+
   '<div class="f"><label for="pMemo">'+T("메모 (선택)","Заметка (необяз.)","Note (optional)")+'</label><input id="pMemo" maxlength="60" placeholder="'+T("예: 셀프주유, 타이어 4개","напр.: самообслуживание, 4 шины","e.g. self-service, 4 tires")+'"></div>'+btns("pDel")+'</form></div>'+
  '<div class="back" id="carM"><form novalidate class="modal" id="carF" autocomplete="off"><div class="mh"><h3 id="carT"></h3><button type="button" class="ibtn x" data-close aria-label="close">✕</button></div>'+
   '<div class="f"><label>'+T("사진","Фото","Photo")+'</label><div class="phbox"><div class="pv" id="cPv">🚗</div><button type="button" id="cPhPick">📷 '+T("사진 선택","Выбрать фото","Choose photo")+'</button><button type="button" id="cPhDel" class="hide">✕</button></div></div>'+
   '<div class="f"><label for="cModel">'+T("모델","Марка и модель","Make & model")+'</label><input id="cModel" maxlength="30" placeholder="напр.: Kia Ray, Renault SM5"></div>'+
   '<div class="r2"><div class="f"><label for="cYear">'+T("연식","Год","Year")+'</label><input id="cYear" inputmode="numeric" maxlength="4" placeholder="2020"></div><div class="f"><label for="cPlate">'+T("번호판","Номер","Plate")+'</label><input id="cPlate" maxlength="14" placeholder="12가 3456"></div></div>'+
   '<div class="f"><label>'+T("차종","Кузов","Body")+'</label><div class="pick" id="cBody"></div></div><div class="f"><label>'+T("색상","Цвет","Color")+'</label><div class="pick" id="cColor"></div></div>'+
   '<div class="f"><label>'+T("연료","Топливо","Fuel")+'</label><div class="pick" id="cFuel"></div></div><div class="f"><label>'+T("주 운전자","Основной водитель","Main driver")+'</label><div class="pick" id="cOwner"></div></div>'+
   '<div class="r2"><div class="f"><label for="cIns">'+T("보험 만기일","Страховка до","Insurance until")+'</label><div class="dw" data-ph="'+T("","дд.мм.гггг","dd.mm.yyyy")+'"><input id="cIns" type="date" required></div></div><div class="f"><label for="cInsp">'+T("정기검사 기한","Техосмотр до","Inspection due")+'</label><div class="dw" data-ph="'+T("","дд.мм.гггг","dd.mm.yyyy")+'"><input id="cInsp" type="date" required></div></div></div>'+
   '<div class="r2"><div class="f"><label for="cTire">'+T("타이어 규격","Размер шин","Tire size")+'</label><input id="cTire" maxlength="24" placeholder="215/55R17"></div><div class="f"><label for="cOil">'+T("엔진오일 규격","Масло","Oil spec")+'</label><input id="cOil" maxlength="24" placeholder="5W-30"></div></div>'+
   '<div class="f"><label for="cMemo">'+T("메모","Заметка","Note")+'</label><input id="cMemo" maxlength="80" placeholder="'+T("보험사, 정비소 연락처 등","страховая, телефон сервиса…","insurer, garage phone…")+'"></div>'+btns("cDel")+'</form></div>'+
  '<div class="back" id="drvM"><form novalidate class="modal" id="drvF" autocomplete="off"><div class="mh"><h3>🪪 '+T("드라이버 프로필","Профиль водителя","Driver profile")+'</h3><button type="button" class="ibtn x" data-close aria-label="close">✕</button></div>'+
   '<div class="f"><label>'+T("아바타","Аватар","Avatar")+'</label><div class="pick" id="dAv"></div></div>'+
   '<div class="f"><label for="dName">'+T("이름","Имя","Name")+'</label><input id="dName" maxlength="16"></div>'+
   '<div class="f"><label>'+T("면허 종류","Категория прав","License class")+'</label><div class="pick" id="dLic"></div></div>'+
   '<div class="r2"><div class="f"><label for="dLicD">'+T("면허 취득일","Права получены","License since")+'</label><div class="dw" data-ph="'+T("","дд.мм.гггг","dd.mm.yyyy")+'"><input id="dLicD" type="date" required></div></div><div class="f"><label for="dRen">'+T("갱신·적성검사 기한","Продлить до","Renew by")+'</label><div class="dw" data-ph="'+T("","дд.мм.гггг","dd.mm.yyyy")+'"><input id="dRen" type="date" required></div></div></div>'+
   '<div class="f"><label>'+T("주 차량","Моя машина","Main car")+'</label><div class="pick" id="dCar"></div></div>'+
   btns(null)+'</form></div>'+
  '<div class="back" id="cycM"><form novalidate class="modal" id="cycF" autocomplete="off"><div class="mh"><h3 id="cycT"></h3><button type="button" class="ibtn x" data-close aria-label="close">✕</button></div><div class="note" style="margin:-4px 0 8px">'+T("둘 중 먼저 오는 쪽으로 미션이 떠요. 빈칸 = 사용 안 함","Миссия появится по тому, что наступит раньше. Пусто = не следить","Whichever comes first triggers the mission. Empty = off")+'</div><div id="cycL"></div>'+
   '<div class="btns"><button type="button" id="cycReset">'+T("기본값","По умолч.","Defaults")+'</button><button type="button" data-close>'+T("취소","Отмена","Cancel")+'</button><button type="submit" class="go">'+T("저장","Сохранить","Save")+'</button></div></form></div>'+
  '<div class="back" id="admM"><div class="modal adm"><div class="mh"><h3>📊 Статистика</h3><button class="ibtn" id="admRef" aria-label="refresh">⟳</button><button class="ibtn x" data-close aria-label="close">✕</button></div><div id="admBody"><div class="empty">…</div></div></div></div>'+
  '<div class="back" id="menuM"><div class="modal menu"><div class="mh"><h3>⚙️ '+T("설정","Настройки","Settings")+'</h3><button class="ibtn" data-close>✕</button></div><div id="menuBody"></div></div></div>';
  bindModals();
}

/* ---------- events ---------- */
document.addEventListener("click",e=>{
  const q=s=>e.target.closest(s);
  const cl=q("[data-close]");if(cl){cl.closest(".back").classList.remove("show");return}
  if(e.target.classList&&e.target.classList.contains("back")){if(e.target.id==="drvM"&&SESS&&!SESS.me){showStart(SESS.mode==="cloud"?"auth":"driver")}e.target.classList.remove("show");return}
  if(!SESS||!SESS.me||e.target.closest(".start"))return;
  let x;
  if(x=q("[data-tab]")){V.tab=x.dataset.tab;ls.set("gar-tab",V.tab);V.sel=-1;render();scrollTo({top:0});return}
  if(x=q("[data-car]")){V.car=x.dataset.car;V.sel=-1;render();return}
  if(q("[data-addcar]")){openCar(null);return}
  if(x=q("[data-photo]")){openCar(x.dataset.photo);$("phFile").value="";$("phFile").click();return}
  if(x=q("[data-editcar]")){openCar(x.dataset.editcar);return}
  if(x=q("[data-mis]")){openPit(null,"service",x.dataset.mis,x.dataset.mcar);return}
  if(x=q("[data-cyc]")){openCyc(x.dataset.cyc);return}
  if(x=q("[data-per]")){V.p=x.dataset.per;V.cur=null;V.sel=-1;render();return}
  if(x=q("[data-nav]")){const c=V.cur||parse(today()),k=+x.dataset.nav;if(V.p==="week"){const d=new Date(c);d.setDate(d.getDate()+7*k);V.cur=d}else if(V.p==="month")V.cur=new Date(c.getFullYear(),c.getMonth()+k,1);else V.cur=new Date(c.getFullYear()+k,0,1);V.sel=-1;render();return}
  if(x=q("[data-ck]")){const i=+x.dataset.ck;V.sel=V.sel===i?-1:i;render();return}
  if(x=q("[data-edit]")){openPit(x.dataset.edit);return}
  if(x=q("[data-drv]")){V.drv=x.dataset.drv;render();return}
  if(x=q("[data-editdrv]")){openDrv(x.dataset.editdrv);return}
  if(q("[data-newdrv]")){openDrv("d"+uid());return}
});
$("pitBtn").addEventListener("click",()=>{if(!cars().length)openCar(null);else openPit(null,"fuel")});
$("menuBtn").addEventListener("click",openMenu);

let P={id:null,kind:"fuel",car:null,cat:"엔진오일",arm:false};
let C={key:null,body:"sedan",color:COLORS[0],fuel:"휘발유",owner:"",arm:false,photo:null,newPhoto:null,dropPhoto:false};
let D={key:null,av:"😎",lic:"",car:""};
let cycCar=null;
function pitKind(k){P.kind=k;[...$("pitKind").children].forEach(b=>b.classList.toggle("on",b.dataset.k===k));$("pitSvc").classList.toggle("hide",k!=="service");$("pLitW").style.visibility=k==="fuel"?"":"hidden";
  const ev=isEV(P.car);$("pitKind").children[0].textContent=fuelWord(P.car);$("pitT").innerHTML=(k==="fuel"?(ev?"⚡ ":"⛽ ")+fuelWord(P.car):"🔧 "+T("정비","Сервис","Service"))+'<small class="pcar">'+esc((carOf(P.car)||{}).name||"")+'</small>';$("pLitL").textContent=ev?T("","Цена за кВт·ч (₩)","Price per kWh (₩)"):T("","Цена за литр (₩)","Price per liter (₩)")}
function pitCar(c){P.car=c;const lp=logs(c).filter(x=>x.kind==="fuel"&&(x.ppl||x.liters)).pop();$("pLit").placeholder=lp?num(lp.ppl||Math.round(lp.amount/lp.liters)):"1 785";const o=odoNow(c);$("pOdo").placeholder=o?T("마지막 ","Было ","Last ")+num(o.odo):"85,000";pitKind(P.kind)}
function pitCats(){$("pitCats").innerHTML=SVC.map(([e,n])=>'<button type="button" data-pk="'+n+'" class="'+(n===P.cat?"on":"")+'">'+e+" "+catN(n)+'</button>').join("")}
function openPit(id,kind,cat,car){const r=id?RECS.get(id):null,x=r?lg(r):null;P.id=r?r.id:null;P.cat=x&&x.cat?x.cat:(cat||"엔진오일");P.kind=x?x.kind:(kind||"fuel");
  pitCar(x?x.car:(car||curCar()));pitCats();
  $("pAmt").value=x&&x.amount?num(x.amount):"";$("pLit").value=x&&x.kind==="fuel"?(x.ppl?num(x.ppl):(x.liters&&x.amount?num(Math.round(x.amount/x.liters)):"")):"";$("pOdo").value=x&&x.odo?num(x.odo):"";$("pMemo").value=x?x.memo||"":"";$("pDate").value=x?x.date:today();
  P.arm=false;$("pDel").className="del"+(r?"":" hide");$("pDel").textContent=T("삭제","Удалить","Delete");$("pitM").classList.add("show")}
function fx(t,s,x,big,cls){const f=$("fx");f.innerHTML='<div class="ring"></div><div class="t '+(cls||"")+'">'+t+'</div><div class="s">'+esc(s)+'</div><div class="x">'+esc(x)+'</div>';f.classList.add("show");buzz(big?[30,60,30,60,90]:[20,40,20]);clearTimeout(f._t);f._t=setTimeout(()=>f.classList.remove("show"),1700)}
$("fx").addEventListener("click",()=>$("fx").classList.remove("show"));

function carPicks(){
  $("cBody").innerHTML=BODIES().map(([k,n])=>'<button type="button" data-cb="'+k+'" class="'+(C.body===k?"on":"")+'">'+n+'</button>').join("");
  $("cColor").innerHTML=COLORS.map(c=>'<button type="button" class="sw'+(C.color===c?" on":"")+'" data-cc="'+c+'" style="background:'+c+'"></button>').join("");
  $("cFuel").innerHTML=FUELS.map(f=>'<button type="button" data-cf="'+f+'" class="'+(C.fuel===f?"on":"")+'">'+fuelN(f)+'</button>').join("");
  $("cOwner").innerHTML=drivers().map(d=>'<button type="button" data-co="'+esc(d.key)+'" class="'+(C.owner===d.key?"on":"")+'">'+(d.avatar||"")+" "+esc(d.name)+'</button>').join("");
  const pv=C.newPhoto?C.newPhoto.url:(!C.dropPhoto&&C.key?photoSrc(carOf(C.key)):null);
  $("cPv").style.backgroundImage=pv?'url("'+pv+'")':"";$("cPv").textContent=pv?"":"НЕТ ФОТО";$("cPhDel").classList.toggle("hide",!pv)}
function openCar(key){const c=key?carOf(key):null;C={key:c?c.key:null,body:c&&c.body||"sedan",color:c&&c.color||COLORS[0],fuel:c&&c.fuel||"휘발유",owner:c&&c.owner||SESS.me,arm:false,photo:c&&c.photo||"",newPhoto:null,dropPhoto:false};
  $("carT").textContent=c?"🔧 "+T("튜닝","Тюнинг","Tune")+" · "+c.name:"🏁 "+T("새 차 등록","Новая машина","New car");
  [["cModel","model"],["cYear","year"],["cPlate","plate"],["cIns","insExp"],["cInsp","inspDue"],["cTire","tire"],["cOil","oil"],["cMemo","memo"]].forEach(([i,f])=>$(i).value=c&&c[f]||"");
  $("cDel").className="del"+(c?"":" hide");$("cDel").textContent=T("삭제","Удалить","Delete");carPicks();$("carM").classList.add("show")}
async function savePhoto(key){
  if(C.dropPhoto&&!C.newPhoto){if(C.photo&&C.photo!=="local"&&SESS.mode==="cloud")sbc().storage.from("car-photos").remove([C.photo]);ls.del(phKey(key));return""}
  if(!C.newPhoto)return C.photo;
  if(SESS.mode==="cloud"){const path=SESS.garageId+"/"+key+"-"+Date.now()+".jpg";
    const{error}=await sbc().storage.from("car-photos").upload(path,C.newPhoto.blob,{contentType:"image/jpeg",upsert:true});
    if(error){toast(T("사진을 올리지 못했어요","Не удалось загрузить фото","Photo upload failed"));return C.photo}
    if(C.photo&&C.photo!=="local")sbc().storage.from("car-photos").remove([C.photo]);
    PHU[path]={url:C.newPhoto.url,exp:Date.now()+36e5};return path}
  if(!ls.set(phKey(key),C.newPhoto.url)){toast(T("사진이 너무 커요","Фото слишком большое","Photo too large"));return C.photo}
  return"local"}
function drvPicks(){$("dAv").innerHTML=AVS.map(a=>'<button type="button" data-da="'+a+'" class="'+(D.av===a?"on":"")+'" style="font-size:22px;padding:5px 8px">'+a+'</button>').join("");
  $("dLic").innerHTML=LICS.map(l=>'<button type="button" data-dl="'+l+'" class="'+(D.lic===l?"on":"")+'">'+licN(l)+'</button>').join("");
  $("dCar").innerHTML=cars().map(c=>'<button type="button" data-dc="'+esc(c.key)+'" class="'+(D.car===c.key?"on":"")+'">'+esc(c.name)+'</button>').join("")||'<span class="note">-</span>'}
function openDrv(key,onDone){const d=drvOf(key);D={key,av:d&&d.avatar||"😎",lic:d&&d.lic||"",car:d&&d.car||"",done:onDone};
  $("dName").value=d?d.name||"":"";$("dLicD").value=d&&d.licDate||"";$("dRen").value=d&&d.renew||"";
  drvPicks();$("drvM").classList.add("show")}
function cycDraw(get){$("cycL").innerHTML=TRACK.map(c=>{const[k,m]=get(c);return'<div class="cyc"><span>'+EMO[c]+" "+catN(c)+'</span><input data-ck2="'+c+'" inputmode="numeric" value="'+(k?num(k):"")+'" placeholder="-"><small>km</small><input data-cm="'+c+'" inputmode="numeric" value="'+(m||"")+'" placeholder="-"><small>'+T("개월","мес","mo")+'</small></div>'}).join("")}
function openCyc(car){cycCar=car;$("cycT").textContent="⚙ "+T("교체 주기","Интервалы","Intervals")+" · "+(carOf(car)||{}).name;cycDraw(c=>intv(car,c));$("cycM").classList.add("show")}

function bindModals(){
  $("pitKind").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(b)pitKind(b.dataset.k)});
  $("pitCar").addEventListener("click",e=>{const b=e.target.closest("[data-pc]");if(b)pitCar(b.dataset.pc)});
  $("pitCats").addEventListener("click",e=>{const b=e.target.closest("[data-pk]");if(b){P.cat=b.dataset.pk;pitCats()}});
  ["pAmt","pOdo","pLit"].forEach(i=>$(i).addEventListener("input",()=>fmtIn($(i))));
  $("pitF").addEventListener("submit",e=>{e.preventDefault();const amount=numOf($("pAmt")),odo=numOf($("pOdo")),ppl=numOf($("pLit")),liters=ppl&&amount?+(amount/ppl).toFixed(2):0;
    if(!amount&&!odo){$("pAmt").focus();return}
    const prev=P.id?RECS.get(P.id):null,me=SESS.me,lv0=lvOf(xpOf(me));
    put({id:prev?prev.id:"car"+uid(),type:"log",car:P.car,date:$("pDate").value||today(),by:prev?prev.by:me,createdAt:prev?prev.createdAt:0,
      data:{kind:P.kind,amount,liters:P.kind==="fuel"?liters:0,ppl:P.kind==="fuel"?ppl:0,odo,cat:P.kind==="service"?P.cat:"",memo:$("pMemo").value.trim()}});
    $("pitM").classList.remove("show");
    if(prev){toast(T("수정했어요","Изменено","Updated"));return}
    const gain=(P.kind==="service"?25+(TRACK.includes(P.cat)?15:0):10)+(odo?5:0),lv1=lvOf(xpOf(me));
    if(P.kind==="service"&&TRACK.includes(P.cat))fx("МИССИЯ<br>ВЫПОЛНЕНА",EMO[P.cat]+" "+catN(P.cat),"+"+gain+" ОП",true);
    else{toast((P.kind==="fuel"?fuelWord(P.car):T("정비","Сервис","Service"))+" · +"+gain+" ОП");buzz(20)}
    if(lv1>lv0)setTimeout(()=>{const r=rankOf(lv1);fx("УРОВЕНЬ "+lv1,r[2],"НОВЫЙ УРОВЕНЬ!",true,"lv")},P.kind==="service"?1900:300)});
  $("pDel").addEventListener("click",()=>{if(!P.id)return;if(!P.arm){P.arm=true;$("pDel").classList.add("arm");$("pDel").textContent=T("한 번 더","Ещё раз","Tap again");return}remove(P.id);$("pitM").classList.remove("show");toast(T("삭제했어요","Удалено","Deleted"))});
  $("carF").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.cb){C.body=b.dataset.cb;carPicks()}else if(b.dataset.cc){C.color=b.dataset.cc;carPicks()}else if(b.dataset.cf){C.fuel=b.dataset.cf;carPicks()}else if(b.dataset.co){C.owner=b.dataset.co;carPicks()}
    else if(b.id==="cPhPick"){$("phFile").value="";$("phFile").click()}else if(b.id==="cPhDel"){C.newPhoto=null;C.dropPhoto=true;carPicks()}});
  $("carF").addEventListener("input",e=>{if(e.target.id==="cCustom")C.color=e.target.value});
  $("carF").addEventListener("submit",async e=>{e.preventDefault();const name=$("cModel").value.trim();if(!name){$("cModel").focus();return}
    const key=C.key||"c"+uid(),prev=RECS.get("carinfo-"+key),go=e.submitter||$("carF").querySelector(".go");go.disabled=true;
    const photo=await savePhoto(key);go.disabled=false;
    put({id:"carinfo-"+key,type:"car",car:key,date:today(),createdAt:prev?prev.createdAt:0,by:prev?prev.by:SESS.me,
      data:{name,model:$("cModel").value.trim(),year:$("cYear").value.trim(),plate:$("cPlate").value.trim(),body:C.body,color:C.color,fuel:C.fuel,owner:C.owner,insExp:$("cIns").value,inspDue:$("cInsp").value,tire:$("cTire").value.trim(),oil:$("cOil").value.trim(),memo:$("cMemo").value.trim(),photo}});
    V.car=key;$("carM").classList.remove("show");if(!C.key)fx("НОВАЯ МАШИНА",name,"В ГАРАЖЕ +1",true);else toast(T("튜닝 완료 🔧","Тюнинг готов 🔧","Tuned up 🔧"))});
  $("cDel").addEventListener("click",()=>{if(!C.key)return;const L=all("log").filter(r=>r.car===C.key);
    if(!C.arm){C.arm=true;$("cDel").classList.add("arm");$("cDel").textContent=L.length?T("기록 "+L.length+"건도 삭제","+ "+L.length+" записей","+ "+L.length+" records"):T("한 번 더","Ещё раз","Tap again");return}
    L.forEach(r=>remove(r.id));if(RECS.has("carcfg-"+C.key))remove("carcfg-"+C.key);if(RECS.has("carinfo-"+C.key))remove("carinfo-"+C.key);
    if(C.photo&&C.photo!=="local"&&SESS.mode==="cloud")sbc().storage.from("car-photos").remove([C.photo]);ls.del(phKey(C.key));
    V.car=null;$("carM").classList.remove("show");toast(T("차량을 삭제했어요","Машина удалена","Car deleted"))});
  $("drvF").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.da){D.av=b.dataset.da;drvPicks()}else if(b.dataset.dl){D.lic=b.dataset.dl;drvPicks()}else if(b.dataset.dc){D.car=D.car===b.dataset.dc?"":b.dataset.dc;drvPicks()}});
  $("drvF").addEventListener("submit",e=>{e.preventDefault();const name=$("dName").value.trim();if(!name){$("dName").focus();return}const prev=RECS.get("driver-"+D.key);
    put({id:"driver-"+D.key,type:"driver",car:D.key,date:today(),by:D.key,createdAt:prev?prev.createdAt:0,data:{name,nick:(prev&&prev.data&&prev.data.nick)||"",avatar:D.av,lic:D.lic,licDate:$("dLicD").value,renew:$("dRen").value,car:D.car,motto:(prev&&prev.data&&prev.data.motto)||""}});
    $("drvM").classList.remove("show");V.drv=D.key;toast("🪪 "+T("저장했어요","Сохранено","Saved"));if(D.done)D.done(D.key)});
  $("cycL").addEventListener("input",e=>{if(e.target.dataset.ck2)fmtIn(e.target)});
  $("cycReset").addEventListener("click",()=>cycDraw(c=>DEF[c]));
  $("cycF").addEventListener("submit",e=>{e.preventDefault();const o={};TRACK.forEach(c=>{o[c]=[numOf($("cycL").querySelector('[data-ck2="'+c+'"]')),Math.round(numOf($("cycL").querySelector('[data-cm="'+c+'"]')))]});
    const prev=RECS.get("carcfg-"+cycCar);put({id:"carcfg-"+cycCar,type:"cfg",car:cycCar,date:today(),createdAt:prev?prev.createdAt:0,data:o});$("cycM").classList.remove("show");toast(T("저장했어요","Сохранено","Saved"))});
  $("menuBody").addEventListener("click",menuClick);
}
$("phFile").addEventListener("change",async()=>{const f=$("phFile").files[0];if(!f)return;
  try{const local=SESS.mode!=="cloud";C.newPhoto=await shrink(f,local?720:1280,local?.72:.82);C.dropPhoto=false;carPicks()}catch(e){toast(T("사진을 열 수 없어요","Не удалось открыть фото","Can't open photo"))}});

/* ---------- menu ---------- */
function setLang(l){LANG=l;ls.set("gar-lang",l);document.documentElement.lang=l;buildModals()}
function openMenu(){
  const me=drvOf(SESS.me),modeN={cloud:"☁️ "+T("클라우드 계정","Облачный аккаунт","Cloud account"),sheets:"📗 Google Sheets",demo:"🎮 "+T("체험 모드","Демо","Demo")}[SESS.mode];
  let inv="";
  if(SESS.mode==="cloud"){inv='<div class="card"><div class="h">'+T("초대 코드","Код приглашения","Invite code")+'</div><div class="code" id="invCode">······</div><div class="note" style="margin-top:8px">'+T("가족에게 이 코드를 알려 주면 같은 차고에 들어올 수 있어요.","Отправьте код семье — они войдут в этот же гараж.","Share this code so family can join this garage.")+'</div></div>';
    sbc().from("garages").select("invite_code").eq("id",SESS.garageId).single().then(({data})=>{if(data&&$("invCode"))$("invCode").textContent=data.invite_code})}
  $("menuBody").innerHTML='<div class="note" style="margin-bottom:6px">'+modeN+(SESS.email?" · "+(/@tg\.redline\.app$/.test(SESS.email)?"вход через Telegram":esc(SESS.email)):"")+'</div>'+inv+
   
   '<button class="it" data-m="name">🏠 '+T("차고 이름","Название гаража","Garage name")+' <span class="note" style="margin-left:auto">'+esc(SESS.garageName||"")+'</span></button>'+
   '<button class="it" data-m="me">🪪 '+T("내 프로필","Мой профиль","My profile")+' <span class="note" style="margin-left:auto">'+esc(me?me.name:"")+'</span></button>'+
   (SESS.mode!=="cloud"?'<button class="it" data-m="who">🔁 '+T("드라이버 바꾸기","Сменить водителя","Switch driver")+'</button>':"")+
   (IS_ADMIN?'<button class="it" data-m="adm">📊 Статистика приложения<span class="note" style="margin-left:auto">админ</span></button>':"")+
   '<button class="it" data-m="csv">📤 '+T("기록 내보내기 (CSV)","Экспорт записей (CSV)","Export records (CSV)")+'</button>'+
   '<button class="it" data-m="sync">🔄 '+T("지금 동기화","Синхронизировать","Sync now")+'</button>'+
   '<button class="it" data-m="out" style="color:var(--orange)">🚪 '+(SESS.mode==="demo"?T("체험 끝내기","Выйти из демо","Exit demo"):T("로그아웃","Выйти","Log out"))+'</button>'+
   (SESS.mode==="cloud"?'<div class="sec" style="margin-top:18px">ОПАСНАЯ ЗОНА</div><button class="it danger" data-m="reset">🧹 Очистить гараж<span class="note" style="margin-left:auto">машины, записи, фото</span></button><button class="it danger" data-m="delacc">⛔ Удалить аккаунт</button>':"")+
   '<div class="note" style="margin-top:12px;text-align:center">Мой гараж v'+CFG.VERSION+'</div>';
  $("menuM").classList.add("show")}
async function menuClick(e){const lb=e.target.closest("[data-lang]");if(lb){setLang(lb.dataset.lang);render();openMenu();return}
  const b=e.target.closest("[data-m]");if(!b)return;const m=b.dataset.m;
  if(m==="name"){const n=prompt(T("차고 이름","Название гаража","Garage name"),SESS.garageName||"");if(n==null)return;SESS.garageName=n.trim().slice(0,24);saveSess();if(SESS.mode==="cloud")await sbc().from("garages").update({name:SESS.garageName}).eq("id",SESS.garageId);$("menuM").classList.remove("show");render();return}
  $("menuM").classList.remove("show");
  if(m==="adm")openAdmin();
  if(m==="me")openDrv(SESS.me);
  if(m==="who"){SESS.me="";saveSess();showStart("driver")}
  if(m==="sync"){toast("🔄");await refresh();toast(online?T("최신 상태예요","Всё актуально","Up to date"):T("연결할 수 없어요","Нет связи","Can't connect"))}
  if(m==="csv"){const rows=[[T("날짜","Дата","Date"),T("차량","Машина","Car"),T("구분","Тип","Type"),T("항목","Пункт","Item"),T("금액","Сумма","Amount"),"L/kWh","km",T("메모","Заметка","Note"),T("기록자","Кто","By")]].concat(logs("all").map(x=>[x.date,(carOf(x.car)||{}).name||x.car,x.kind==="fuel"?fuelWord(x.car):T("정비","Сервис","Service"),x.cat?catN(x.cat):"",x.amount,x.liters||"",x.odo||"",x.memo||"",(drvOf(x.by)||{}).name||x.by]));
    const csv="\ufeff"+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="moy-garazh-"+today()+".csv";a.click()}
  if(m==="reset"){
    if(!await askConfirm("Удалить все машины, записи, фото и профили водителей в этом гараже? Отменить будет нельзя."))return;
    toast("Очищаю…");
    try{const st=sbc().storage.from("car-photos"),{data:f}=await st.list(SESS.garageId,{limit:1000});if(f&&f.length)await st.remove(f.map(x=>SESS.garageId+"/"+x.name))}catch(err){}
    const{error}=await sbc().rpc("reset_garage",{g:SESS.garageId});if(error){toast("Не удалось очистить");return}
    RECS=new Map();OUT=[];saveOut();cache();V.car=null;haptic("ok");toast("Гараж очищен");
    $("app").classList.add("hide");$("tabs").classList.add("hide");const me=SESS.me;SESS.me="";openDrv(me,k=>enter(k));if(TGU&&!$("dName").value)$("dName").value=TGU.first_name||"";return}
  if(m==="delacc"){
    if(!await askConfirm("Удалить аккаунт? Ваш гараж, машины, записи и фото будут удалены навсегда. Если в гараже есть другие участники, гараж останется у них."))return;
    if(!await askConfirm("Точно удалить? Это действие нельзя отменить."))return;
    toast("Удаляю аккаунт…");
    const{error}=await sbc().functions.invoke("delete-account",{method:"POST",body:{}});
    if(error){toast("Не удалось удалить аккаунт");return}
    try{await sbc().auth.signOut({scope:"local"})}catch(err){}
    try{Object.keys(localStorage).filter(k=>k.indexOf("gar-")===0||k.indexOf("sb-")===0).forEach(k=>localStorage.removeItem(k))}catch(err){}
    SESS=null;clearSess();RECS=new Map();OUT=[];haptic("ok");showStart("auth");setTimeout(()=>toast("Аккаунт удалён"),300);return}
  if(m==="out"){if(OUT.length&&!confirm(T("업로드 안 된 기록 "+OUT.length+"건이 있어요. 나갈까요?","Не отправлено записей: "+OUT.length+". Всё равно выйти?",OUT.length+" records not uploaded yet. Log out anyway?")))return;
    if(SESS.mode==="cloud")try{await sbc().auth.signOut()}catch(err){}
    if(SESS.mode==="demo"){ls.del("gar-demo");demoMem=null}
    SESS=null;clearSess();RECS=new Map();OUT=[];showStart("auth")}}

function askConfirm(msg){return new Promise(res=>{try{if(TG&&TG.showConfirm){TG.showConfirm(msg,ok=>res(!!ok));return}}catch(e){}res(window.confirm(msg))})}

/* ---------- start / onboarding ---------- */
const TACHO='<svg class="tacho" viewBox="0 0 200 112"><line x1="29.0" y1="100.0" x2="16.0" y2="100.0" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="23.2" y1="94.0" x2="16.3" y2="93.4" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="23.9" y1="88.0" x2="17.0" y2="86.9" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="25.1" y1="82.0" x2="18.3" y2="80.4" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="26.8" y1="76.2" x2="20.1" y2="74.0" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="34.4" y1="72.8" x2="22.4" y2="67.9" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="31.4" y1="65.0" x2="25.2" y2="61.9" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="34.3" y1="59.8" x2="28.4" y2="56.1" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="37.7" y1="54.7" x2="32.0" y2="50.6" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="41.4" y1="50.0" x2="36.1" y2="45.4" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="49.8" y1="49.8" x2="40.6" y2="40.6" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="50.0" y1="41.4" x2="45.4" y2="36.1" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="54.7" y1="37.7" x2="50.6" y2="32.0" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="59.8" y1="34.3" x2="56.1" y2="28.4" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="65.0" y1="31.4" x2="61.9" y2="25.2" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="72.8" y1="34.4" x2="67.9" y2="22.4" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="76.2" y1="26.8" x2="74.0" y2="20.1" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="82.0" y1="25.1" x2="80.4" y2="18.3" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="88.0" y1="23.9" x2="86.9" y2="17.0" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="94.0" y1="23.2" x2="93.4" y2="16.3" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="100.0" y1="29.0" x2="100.0" y2="16.0" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="106.0" y1="23.2" x2="106.6" y2="16.3" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="112.0" y1="23.9" x2="113.1" y2="17.0" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="118.0" y1="25.1" x2="119.6" y2="18.3" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="123.8" y1="26.8" x2="126.0" y2="20.1" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="127.2" y1="34.4" x2="132.1" y2="22.4" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="135.0" y1="31.4" x2="138.1" y2="25.2" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="140.2" y1="34.3" x2="143.9" y2="28.4" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="145.3" y1="37.7" x2="149.4" y2="32.0" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="150.0" y1="41.4" x2="154.6" y2="36.1" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="150.2" y1="49.8" x2="159.4" y2="40.6" stroke="#fff" stroke-width="3" stroke-opacity="1"/><line x1="158.6" y1="50.0" x2="163.9" y2="45.4" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="162.3" y1="54.7" x2="168.0" y2="50.6" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="165.7" y1="59.8" x2="171.6" y2="56.1" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="168.6" y1="65.0" x2="174.8" y2="61.9" stroke="#3ef2ff" stroke-width="1.3" stroke-opacity="0.8"/><line x1="165.6" y1="72.8" x2="177.6" y2="67.9" stroke="#ff2d4a" stroke-width="3" stroke-opacity="1"/><line x1="173.2" y1="76.2" x2="179.9" y2="74.0" stroke="#ff2d4a" stroke-width="1.3" stroke-opacity="0.8"/><line x1="174.9" y1="82.0" x2="181.7" y2="80.4" stroke="#ff2d4a" stroke-width="1.3" stroke-opacity="0.8"/><line x1="176.1" y1="88.0" x2="183.0" y2="86.9" stroke="#ff2d4a" stroke-width="1.3" stroke-opacity="0.8"/><line x1="176.8" y1="94.0" x2="183.7" y2="93.4" stroke="#ff2d4a" stroke-width="1.3" stroke-opacity="0.8"/><line x1="171.0" y1="100.0" x2="184.0" y2="100.0" stroke="#ff2d4a" stroke-width="3" stroke-opacity="1"/><path d="M180.8,66.5 A87.5,87.5 0 0 1 187.5,100.0" fill="none" stroke="#ff2d4a" stroke-width="4.5" style="filter:drop-shadow(0 0 5px #ff2d4a)"/><text x="41.0" y="104.5" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">0</text><text x="45.5" y="81.9" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">1</text><text x="58.3" y="62.8" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">2</text><text x="77.4" y="50.0" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">3</text><text x="100.0" y="45.5" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">4</text><text x="122.6" y="50.0" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">5</text><text x="141.7" y="62.8" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#fff">6</text><text x="154.5" y="81.9" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#ff2d4a">7</text><text x="159.0" y="104.5" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="700" font-size="12.5" fill="#ff2d4a">8</text><g class="needle"><line x1="100" y1="100" x2="100" y2="22" stroke="#fff" stroke-width="5" stroke-linecap="round" style="filter:drop-shadow(0 0 4px #fff)"/></g><circle cx="100" cy="100" r="9.5" fill="#02060c" stroke="#3ef2ff" stroke-width="3.2"/></svg>';
let stErr="",authMode=ls.get("gar-authmode","login"),introT=null;
function showStart(step){$("start").classList.add("show");$("tabs").classList.add("hide");$("app").classList.add("hide");renderStart(step||"intro")}
function hideStart(){$("start").classList.remove("show");$("tabs").classList.remove("hide");$("app").classList.remove("hide")}
function shell(){ // 로고 + 패널 틀 (한 번만 만들고, 패널 내용만 바꿈)
  const s=$("startIn");if($("lockup"))return;
  s.innerHTML='<div class="langs" id="sLangs"></div><div class="lockup" id="lockup"><div class="big-logo"><span id="lgTxt">МОЙ <i>ГАРАЖ</i></span></div>'+TACHO+'<div class="tag" id="sTag"></div></div><div class="authp" id="authp"></div>'}
function paintLangs(step){$("sLangs").innerHTML="";
  $("sTag").textContent=T("우리 차 관리, 게임처럼","Уход за машиной — как в игре","Car care. Game on.")}
// 위쪽 빈 공간(언어 버튼 아래 ~ 폼 위)을 로고+타코미터로 꽉 채움
function placeLockup(){const st=$("start"),lk=$("lockup"),p=$("authp");if(!lk||!p)return;
  const lt=$("lgTxt"),lsp=parseFloat(getComputedStyle(lt).letterSpacing)||0,lw=Math.max(1,lt.offsetWidth-lsp),tc=lk.querySelector(".tacho");if(tc){tc.style.width=lw+"px";tc.style.maxWidth="none";tc.style.transform="translateX("+(-lsp/2)+"px)"}
  if(!st.classList.contains("up")){lk.style.top="";lk.style.transform="";return}
  const top=$("sLangs").offsetTop+$("sLangs").offsetHeight+14,bottom=p.offsetTop-18,avail=bottom-top,h=lk.offsetHeight||1;
  const W=$("start").clientWidth-28,sc=Math.max(.45,Math.min(1.15,avail/h,W/lw));lk.style.top=Math.round(top+(avail-h*sc)/2)+"px";lk.style.transform="translateY(0) scale("+sc.toFixed(3)+")"}
window.addEventListener("resize",()=>requestAnimationFrame(placeLockup));
function renderStart(step){shell();paintLangs(step);placeLockup();const p=$("authp"),st=$("start");requestAnimationFrame(()=>requestAnimationFrame(placeLockup));
  if(step==="intro"){st.classList.remove("up");p.innerHTML="";clearTimeout(introT);introT=setTimeout(()=>renderStart("auth"),2600);return}
  st.classList.add("up");
  if(step==="auth"&&TG){
    p.innerHTML='<div id="auF" class="tgonly"><div class="note tgn">'+T("","Вход выполняется через ваш аккаунт Telegram","")+'</div>'+
     '<button type="button" class="tgbtn" id="auTG">'+TGICON+T("","Войти через Telegram","Continue with Telegram")+'</button>'+
     '<div class="err" id="auErr">'+esc(stErr)+'</div></div>';
    $("auTG").onclick=()=>tgAuth(false);return}
  if(step==="auth"){
    p.innerHTML='<form id="auF" class="'+(authMode==="signup"?"su":"")+'" autocomplete="on"><div class="seg wide"><button type="button" data-am="login" class="'+(authMode==="login"?"on":"")+'">'+T("로그인","Войти","Log in")+'</button><button type="button" data-am="signup" class="'+(authMode==="signup"?"on":"")+'">'+T("회원가입","Регистрация","Sign up")+'</button></div>'+
     '<div class="f"><label>Email</label><input id="auE" type="email" autocomplete="email" inputmode="email" value="'+esc(ls.get("gar-email",""))+'"></div>'+
     '<div class="f"><label>'+T("비밀번호","Пароль","Password")+(authMode==="signup"?T(" (6자 이상)"," (от 6 символов)"," (6+ chars)"):"")+'</label><input id="auP" type="password" autocomplete="'+(authMode==="signup"?"new-password":"current-password")+'"></div>'+
     '<label class="chk"><input type="checkbox" id="auR"'+(REMEMBER?" checked":"")+'><span class="box"></span>'+T("로그인 상태 유지","Запомнить меня","Remember me")+'</label>'+
     '<div class="err" id="auErr">'+esc(stErr)+'</div>'+
     '<div class="btns" style="margin-top:4px"><button class="go" id="auGo">'+(authMode==="login"?T("로그인","Войти","Log in"):T("가입하고 시작","Создать аккаунт","Create account"))+'</button></div>'+
     '</form>';
    $("auF").onsubmit=e=>{e.preventDefault();doAuth()};return}
  if(step==="sheets"){p.innerHTML='<form id="shF"><div class="h">📗 Google Sheets</div>'+
    '<div class="f"><label>Apps Script URL</label><input id="shUrl" placeholder="https://script.google.com/macros/s/…/exec" value="'+esc(ls.get("gar-lasturl",""))+'"></div>'+
    '<div class="f"><label>'+T("비밀번호","Пароль","Password")+'</label><input id="shKey" type="password" autocomplete="current-password"></div>'+
    '<label class="chk"><input type="checkbox" id="auR"'+(REMEMBER?" checked":"")+'><span class="box"></span>'+T("로그인 상태 유지","Запомнить меня","Remember me")+'</label><div class="err">'+esc(stErr)+'</div>'+
    '<div class="btns"><button type="button" data-st="auth">'+T("뒤로","Назад","Back")+'</button><button class="go">'+T("연결","Подключить","Connect")+'</button></div></form>';
    $("shF").onsubmit=async e=>{e.preventDefault();setRemember($("auR").checked);const url=$("shUrl").value.trim(),key=$("shKey").value.trim();if(!/^https:\/\/script\.google\.com\//.test(url)){stErr=T("URL을 확인해 주세요","Проверьте URL","Check the URL");renderStart("sheets");return}
      stErr="";$("shF").querySelector(".err").textContent="…";SESS={mode:"sheets",url,key,me:"",garageName:T("우리 차고","Наш гараж","Our garage")};
      try{await Sheets.load();ls.set("gar-lasturl",url);saveSess();openStore();await refresh();renderStart("driver")}catch(err){SESS=null;stErr=String(err.message)==="auth"?T("비밀번호가 맞지 않아요","Неверный пароль","Wrong password"):T("연결하지 못했어요","Не удалось подключиться","Couldn't connect");renderStart("sheets")}};return}
  if(step==="driver"){const ds=drivers();p.innerHTML='<div class="h">'+T("드라이버 선택","Выбор водителя","Select driver")+'</div><div class="dsel">'+
    ds.map(d=>'<button data-pickdrv="'+esc(d.key)+'"><div class="av">'+(d.avatar||"😎")+'</div><b>'+esc(d.name)+'</b><div class="note">УР. '+lvOf(xpOf(d.key))+'</div></button>').join("")+
    '<button data-pickdrv="new"><div class="av" style="background:rgba(62,242,255,.08)">＋</div><b>'+T("새 드라이버","Новый водитель","New driver")+'</b></button></div>'+
    '<div class="alt"><button data-st="auth">‹ '+T("처음으로","В начало","Back")+'</button></div>';return}
}
function setRemember(v){if(v!==REMEMBER){REMEMBER=v;ls.set("gar-remember",v?"1":"0");sb=null}}
const GICON='<svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
// Google 로그인: Supabase OAuth → 구글 → 다시 이 페이지로 돌아옴 (boot에서 세션 감지)
async function googleAuth(){setRemember($("auR").checked);if(!cloudOn()){$("auErr").textContent=T("","Сервер недоступен","Server unavailable");return}
  $("auErr").textContent="…";const{error}=await sbc().auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:"select_account"}}});
  if(error)$("auErr").textContent=/not enabled|provider/i.test(error.message)?T("","Вход через Google пока не настроен","Google sign-in isn't set up yet"):error.message}
// Вход через Telegram: initData → Edge Function tg-auth → сессия Supabase
const TGICON='<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="12" fill="#fff"/><path d="M5.5 11.7l11-4.3c.5-.2 1 .1.8.9l-1.9 8.8c-.1.6-.5.8-1 .5l-2.8-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-2.9 5.3-4.8c.2-.2 0-.3-.3-.1l-6.6 4.1-2.8-.9c-.6-.2-.6-.6.1-.8z" fill="#229ED9"/></svg>';
const tgOwn=u=>!!(u&&TGU&&String(u.email||"").toLowerCase()==="tg"+TGU.id+"@tg.redline.app");
async function tgAuth(silent){if(!TG||!cloudOn())return false;const e=$("auErr");if(e&&!silent)e.textContent="…";
  try{const r=await fetch(CFG.SUPABASE_URL+"/functions/v1/tg-auth",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.SUPABASE_KEY},body:JSON.stringify({initData:TG.initData})});
    const j=await r.json();if(!r.ok||!j.access_token)throw new Error(j.error||"error");
    const{data,error}=await sbc().auth.setSession({access_token:j.access_token,refresh_token:j.refresh_token});if(error||!data.session)throw error||new Error("session");
    ls.set("gar-tg","1");haptic("ok");cloudGarages(data.session.user);return true}
  catch(err){if(!silent&&$("auErr"))$("auErr").textContent=String(err.message)==="not_configured"?T("","Вход через Telegram ещё не настроен","Telegram sign-in isn't set up yet"):T("","Не удалось войти через Telegram","Telegram sign-in failed");return false}}
async function doAuth(){
  setRemember($("auR").checked);
  const email=$("auE").value.trim(),pw=$("auP").value,err=m=>{stErr=m;$("auErr").textContent=m};
  if(!email||pw.length<6)return err(T("이메일과 6자 이상 비밀번호를 입력해 주세요","Введите email и пароль от 6 символов","Enter email and a 6+ char password"));
  if(!cloudOn())return err(T("서버에 연결할 수 없어요","Сервер недоступен","Server unavailable"));
  $("auErr").textContent="…";$("auGo").disabled=true;
  const r=authMode==="signup"?await sbc().auth.signUp({email,password:pw,options:{emailRedirectTo:location.origin+location.pathname}}):await sbc().auth.signInWithPassword({email,password:pw});
  $("auGo").disabled=false;
  if(r.error){const m=String(r.error.message||"");
    return err(/confirm/i.test(m)?T("메일함의 인증 링크를 먼저 눌러 주세요","Сначала подтвердите email по ссылке в письме","Please confirm your email first")
      :/signups?.*disabled|not allowed/i.test(m)?T("","Регистрация временно закрыта. Попробуйте позже","Sign-ups are closed for now. Try again later")
      :/registered|exists/i.test(m)?T("이미 가입된 이메일이에요. 로그인해 주세요","Этот email уже зарегистрирован — войдите","Email already registered — log in")
      :authMode==="signup"?T("가입하지 못했어요: ","Ошибка регистрации: ","Sign-up failed: ")+m:T("이메일 또는 비밀번호가 맞지 않아요","Неверный email или пароль","Wrong email or password"))}
  if(!r.data.session){authMode="login";ls.set("gar-authmode","login");stErr=T("메일함의 인증 링크를 누른 뒤 로그인해 주세요","Подтвердите email по ссылке в письме и войдите","Confirm your email via the link, then log in");renderStart("auth");return}
  if(REMEMBER)ls.set("gar-email",email);else ls.del("gar-email");
  stErr="";ls.set("gar-authmode","login");cloudGarages(r.data.user)}
let IS_ADMIN=false;
function checkAdmin(){IS_ADMIN=false;if(!SESS||SESS.mode!=="cloud"||!cloudOn())return;sbc().rpc("is_garage_admin").then(({data})=>{IS_ADMIN=data===true}).catch(()=>{})}
async function openGarage(user,g){SESS={mode:"cloud",garageId:g.id,garageName:g.name,me:user.id,email:user.email};ls.set("gar-lastg",g.id);saveSess();openStore();await refresh();
  if(!RECS.has("driver-"+user.id)){hideStart();$("app").classList.add("hide");$("tabs").classList.add("hide");SESS.me="";openDrv(user.id,k=>enter(k));if(TGU&&!$("dName").value)$("dName").value=TGU.first_name||"";return}
  enter(user.id)}
async function cloudGarages(user,showList){
  const{data}=await sbc().rpc("my_garages");const gs=data||[];
  if(!showList&&gs.length===1)return openGarage(user,gs[0]);
  const last=gs.find(g=>g.id===ls.get("gar-lastg",""));if(!showList&&last)return openGarage(user,last);
  renderStart("garages");const p=$("authp");
  p.innerHTML='<div class="h">'+T("내 차고","Мои гаражи","My garages")+'</div>'+
   gs.map(g=>'<button class="mode" data-gact="open" data-g="'+g.id+'" data-gn="'+esc(g.name)+'"><span class="e">🏠</span><span><b>'+esc(g.name)+'</b><small>👥 '+g.members+'</small></span></button>').join("")+
   (gs.length?'':'<div class="btns" style="margin-top:6px"><button class="go" data-gact="new">'+T("","Войти в гараж","Enter garage")+' →</button></div><div class="or"><span>'+T("","или по приглашению","or by invite")+'</span></div>')+
   '<div class="f"><label>'+T("초대 코드로 참여","Войти по коду приглашения","Join with invite code")+'</label><div class="row2"><input id="gCode" placeholder="ABC123" maxlength="6" style="text-transform:uppercase;letter-spacing:4px"><button class="go sm" data-gact="join">→</button></div></div><div class="err" id="gErr"></div>';requestAnimationFrame(placeLockup);
  p.onclick=async e=>{const b=e.target.closest("[data-gact]");if(!b)return;let g=null;
    if(b.dataset.gact==="open")g={id:b.dataset.g,name:b.dataset.gn};
    if(b.dataset.gact==="new"){b.disabled=true;const r=await sbc().rpc("create_garage",{p_name:T("","Мой гараж","My garage")});b.disabled=false;if(r.error){$("gErr").textContent="Error";return}g=r.data}
    if(b.dataset.gact==="join"){const r=await sbc().rpc("join_garage",{p_code:$("gCode").value.trim().toUpperCase()});if(r.error||!r.data){$("gErr").textContent=T("코드를 확인해 주세요","Проверьте код","Check the code");return}g=r.data}
    if(!g)return;p.onclick=null;openGarage(user,g)};
}
$("startIn").addEventListener("click",e=>{const b=e.target.closest("[data-st],[data-pickdrv],[data-slang],[data-am]");if(!b)return;
  if(b.dataset.slang){setLang(b.dataset.slang);renderStart(b.dataset.step==="intro"?"auth":b.dataset.step);return}
  if(b.dataset.am){authMode=b.dataset.am;ls.set("gar-authmode",authMode);stErr="";renderStart("auth");return}
  if(b.dataset.st){stErr="";clearTimeout(introT);if(b.dataset.st==="demo"){SESS={mode:"demo",me:"",garageName:T("체험 차고","Демо-гараж","Demo garage")};saveSess();openStore();refresh().then(()=>renderStart("driver"));return}renderStart(b.dataset.st);return}
  if(b.dataset.pickdrv){const k=b.dataset.pickdrv;
    if(k==="new"||(drvOf(k)||{}).virtual){hideStart();$("app").classList.add("hide");$("tabs").classList.add("hide");openDrv(k==="new"?"d"+uid():k,key=>enter(key));return}
    enter(k)}
});
$("start").addEventListener("click",e=>{if(!$("start").classList.contains("up")&&!e.target.closest("[data-slang]")){clearTimeout(introT);renderStart("auth")}});
function enter(key){SESS.me=key;saveSess();checkAdmin();hideStart();V.drv=null;render();if(!cars().length)setTimeout(()=>openCar(null),300)}

/* ---------- admin: статистика приложения ---------- */
const fmtD=(v,t)=>{if(!v)return"—";const d=new Date(v),p=n=>String(n).padStart(2,"0");return p(d.getDate())+"."+p(d.getMonth()+1)+(t?" "+p(d.getHours())+":"+p(d.getMinutes()):"")};
const agoTxt=v=>{if(!v)return"—";const m=Math.round((Date.now()-new Date(v))/6e4);return m<1?"сейчас":m<60?m+" мин назад":m<1440?Math.round(m/60)+" ч назад":Math.round(m/1440)+" дн назад"};
async function openAdmin(){$("admM").classList.add("show");$("admBody").innerHTML='<div class="empty">…</div>';$("admRef").onclick=openAdmin;
  const{data:a,error}=await sbc().rpc("admin_stats");
  if(error||!a){$("admBody").innerHTML='<div class="empty">'+(error&&/forbidden/.test(error.message)?"Нет доступа":"Не удалось загрузить")+'</div>';return}
  const k=(l,v,sub,c)=>'<div class="ak"><span>'+l+'</span><b'+(c?' style="color:'+c+'"':"")+'>'+v+'</b>'+(sub?'<small>'+sub+'</small>':"")+'</div>';
  const D=a.daily||[],mx=Math.max(1,...D.map(x=>Math.max(x.u,x.l))),W=300,H=90,bw=W/D.length;
  const bars=D.map((x,i)=>{const hu=x.u/mx*(H-12),hl=x.l/mx*(H-12),X=i*bw;
    return'<rect x="'+(X+bw*.12).toFixed(1)+'" y="'+(H-hl).toFixed(1)+'" width="'+(bw*.38).toFixed(1)+'" height="'+hl.toFixed(1)+'" fill="#ffc83d"/><rect x="'+(X+bw*.5).toFixed(1)+'" y="'+(H-hu).toFixed(1)+'" width="'+(bw*.38).toFixed(1)+'" height="'+hu.toFixed(1)+'" fill="#3ef2ff"/>'}).join("");
  const lbl=D.length?'<div class="axl"><span>'+fmtD(D[0].d)+'</span><span>'+fmtD(D[D.length-1].d)+'</span></div>':"";
  $("admBody").innerHTML=
   '<div class="sec">ПОЛЬЗОВАТЕЛИ</div><div class="agrid">'+
     k("Всего",a.users,"Telegram: "+a.tg)+k("Новые 24ч",a.new1,"7 дн: "+a.new7+" · 30 дн: "+a.new30,"#3ef2ff")+k("Заходили 7 дн",a.seen7,"24ч: "+a.seen1+" · 30 дн: "+a.seen30,"#4dff9a")+'</div>'+
   '<div class="sec">ДАННЫЕ</div><div class="agrid">'+
     k("Гаражи",a.garages,"общих: "+a.shared)+k("Машины",a.cars,"с фото: "+a.photos)+k("Записи",a.logs,"⛽ "+a.fuel+" · 🔧 "+a.service,"#ffc83d")+'</div>'+
   '<div class="agrid">'+k("Записей за 7 дн",a.logs7)+k("Активные гаражи",a.actg7,"7 дн · 30 дн: "+a.actg30)+k("В среднем",a.garages?(a.logs/a.garages).toFixed(1):"0","записей на гараж")+'</div>'+
   '<div class="sec">30 ДНЕЙ <span class="lg"><i style="background:#3ef2ff"></i>новые <i style="background:#ffc83d"></i>записи</span></div>'+
   '<div class="achart"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">'+bars+'<line x1="0" y1="'+H+'" x2="'+W+'" y2="'+H+'" stroke="rgba(62,242,255,.3)"/></svg>'+lbl+'</div>'+
   '<div class="sec">ПОПУЛЯРНЫЕ МАШИНЫ</div><div class="alist">'+((a.models||[]).map(x=>'<div class="ar"><span>'+esc(x.m)+'</span><b>'+x.n+'</b></div>').join("")||'<div class="note">пока нет</div>')+'</div>'+
   '<div class="sec">ПОСЛЕДНИЕ ПОЛЬЗОВАТЕЛИ</div><div class="alist">'+(a.recent||[]).map(u=>'<div class="ar u"><span class="ic">'+(u.tg?"✈️":"✉️")+'</span><span class="nm"><b>'+esc(u.name||"—")+'</b><small>с '+fmtD(u.created)+' · был '+agoTxt(u.seen)+'</small></span><span class="cnt">🚗 '+u.cars+' · 📝 '+u.logs+'</span></div>').join("")+'</div>'+
   '<div class="note" style="text-align:center;margin-top:10px">обновлено '+fmtD(a.at,true)+'</div>'}

/* ---------- demo data ---------- */
function seedDemo(){const now=Date.now(),R=[];let n=0;const rec=(type,car,date,by,data,id)=>R.push({id:id||"d"+(n++),type,car,date,by,data,createdAt:now-1e6+n,updatedAt:now});
  const ru=LANG==="ru",en=LANG==="en";
  const A=ru?"Денис":en?"Alex":"준호",B=ru?"Аня":en?"Mia":"지민";
  rec("driver","jun",today(),"jun",{name:A,nick:T("새벽의 질주자","Ночной гонщик","Midnight Racer"),avatar:"😎",lic:"1종 보통",licDate:"2012-03-15",renew:dsOf(new Date(Date.now()+40*864e5)),car:"k5",motto:T("안전운전이 최고의 튜닝","Безопасность — лучший тюнинг","Safety is the best mod")},"driver-jun");
  rec("driver","min",today(),"min",{name:B,nick:T("레이 마스터","Королева парковки","Parking Queen"),avatar:"🦊",lic:"2종 보통",licDate:"2018-07-02",renew:"2028-07-02",car:"ray",motto:T("주차는 한 번에","Паркуюсь с первого раза","One-shot parking")},"driver-min");
  rec("car","k5",today(),"jun",{name:T("화이트 볼트","Белая молния","White Bolt"),model:"Kia K5",year:"2019",plate:"12가 3456",body:"sedan",color:"#f4f5f7",fuel:"휘발유",owner:"jun",insExp:dsOf(new Date(Date.now()+21*864e5)),inspDue:"2027-05-10",tire:"215/55R17",oil:"5W-30"},"carinfo-k5");
  rec("car","ray",today(),"min",{name:T("민트 박스","Мятный кубик","Mint Box"),model:"Kia Ray",year:"2012",plate:"34나 7890",body:"compact",color:"#7fd8be",fuel:"휘발유",owner:"min",insExp:"2027-03-02",inspDue:dsOf(new Date(Date.now()-5*864e5)),tire:"155/70R14",oil:"5W-30"},"carinfo-ray");
  const day=d=>dsOf(new Date(Date.now()-d*864e5));let o1=84200,o2=61300;
  for(let d=240;d>=2;d-=9){o1+=Math.round(380+Math.random()*120);rec("log","k5",day(d),"jun",{kind:"fuel",amount:Math.round((52000+Math.random()*16000)/100)*100,liters:+(33+Math.random()*9).toFixed(1),odo:o1,cat:"",memo:""})}
  for(let d=236;d>=4;d-=12){o2+=Math.round(260+Math.random()*90);rec("log","ray",day(d),"min",{kind:"fuel",amount:Math.round((38000+Math.random()*9000)/100)*100,liters:+(22+Math.random()*6).toFixed(1),odo:o2,cat:"",memo:""})}
  rec("log","k5",day(200),"jun",{kind:"service",amount:89000,liters:0,odo:84900,cat:"엔진오일",memo:""});
  rec("log","k5",day(150),"jun",{kind:"service",amount:25000,liters:0,odo:86100,cat:"에어컨필터",memo:""});
  rec("log","k5",day(60),"jun",{kind:"service",amount:15000,liters:0,odo:0,cat:"세차",memo:""});
  rec("log","ray",day(230),"min",{kind:"service",amount:62000,liters:0,odo:61400,cat:"엔진오일",memo:""});
  rec("log","ray",day(95),"min",{kind:"service",amount:340000,liters:0,odo:64000,cat:"타이어",memo:""});
  rec("log","ray",day(40),"min",{kind:"service",amount:18000,liters:0,odo:0,cat:"와이퍼",memo:""});
  rec("cfg","ray",today(),"min",Object.assign({},DEF,{"엔진오일":[7000,12]}),"carcfg-ray");
  return R}

/* ---------- Telegram BackButton закрывает открытое окно ---------- */
if(TG&&TG.BackButton){const topModal=()=>[...document.querySelectorAll(".back.show")].pop();
  const sync=()=>{try{topModal()?TG.BackButton.show():TG.BackButton.hide()}catch(e){}};
  new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});
  TG.BackButton.onClick(()=>{const m=topModal();if(m){m.classList.remove("show");if(m.id==="drvM"&&SESS&&!SESS.me)showStart(SESS.mode==="cloud"?"auth":"driver")}})}

/* ---------- no zoom ---------- */
['gesturestart','gesturechange'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
let lastTouch=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lastTouch<300&&!e.target.closest('input,textarea'))e.preventDefault();lastTouch=n},{passive:false});

/* ---------- boot ---------- */
(async function boot(){
  document.documentElement.lang=LANG;buildModals();
  if(!SESS){
    const back=/[?#&](code|access_token|error_description)=/.test(location.href),oErr=/error_description=/.test(location.href);
    if(cloudOn()){const{data}=await sbc().auth.getSession();
      if(back)history.replaceState(null,"",location.pathname);
      if(data.session&&TG&&!tgOwn(data.session.user)){await sbc().auth.signOut({scope:"local"});data.session=null}
      if(data.session){showStart("auth");$("authp").innerHTML='<div class="empty">…</div>';cloudGarages(data.session.user);return}
      if(oErr){stErr=T("","Не удалось войти через Google","Google sign-in failed")}}
    if(TG&&cloudOn()){showStart();const ok=await tgAuth(true);if(ok){clearTimeout(introT);return}return}
    showStart(back?"auth":undefined);return}
  if(SESS.mode==="cloud"){if(!cloudOn()){SESS=null;showStart("auth");return}const{data}=await sbc().auth.getSession();if(data.session&&TG&&!tgOwn(data.session.user)){await sbc().auth.signOut({scope:"local"});SESS=null;clearSess();location.reload();return}if(!data.session){SESS=null;clearSess();showStart("auth");return}}
  openStore();
  if(!SESS.me){await refresh();showStart("driver");return}
  hideStart();render();refresh();checkAdmin();
})();
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
