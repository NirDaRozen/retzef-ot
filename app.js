import {createElement,Inbox,ClipboardList,FileClock,CircleCheck,CalendarDays,Settings,ChartNoAxesCombined,AlarmClock,Plus,Search,SlidersHorizontal,ArrowDownUp,ChevronLeft,Download,Mail,X,Layers} from 'lucide'
import write from 'write-excel-file/universal-single-thread'
const $=s=>document.querySelector(s),ic=(i,w=18)=>createElement(i,{width:w,height:w,'stroke-width':1.8}).outerHTML,esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const day=(n=0)=>new Date(Date.now()+86400000*n).toLocaleDateString('sv-SE',{timeZone:'Asia/Jerusalem'}),fmt=d=>d?d.split('-').reverse().join('.'):'—'
const states=['חדשה','בטיפול','ממתינה לדיווח','הושלמה'],titles=['חדשות','בטיפול','ממתינות לדיווח','הושלמו'],colors=['#2667ce','#7851c7','#b5660b','#008365'],bg=['#eaf2ff','#f2edff','#fff3df','#def7ee'],paint=i=>'--c:'+colors[i]+';--bg:'+bg[i],types=['אבחון תפקודי','שיקום כף יד','התפתחות הילד','ביקור בית','התאמת אביזרי עזר','שיקום נוירולוגי'],staff=['מיכל שחר','דנה לוי','יעל ברק','אור כהן']
const demo=()=>('נועה לוי,איתי כהן,רוני מזרחי,אורי ברק,מיכל פרץ,עידו כץ,תמר ישראלי,עומר הדר,נעמה שפירא,אייל גולן,ליה אלון,יונתן לב,אמה כהן,יובל נוי,עדי גבע,שי דיין,דניאל שגב,רון ארז,נוגה לין,ליאור בר,אורן לוי,שירה הדר,רות שלו,רועי כהן,דוד שביט,לינוי וייס,נמרוד טל,שחר רז,דנה גבע,טל שחר,אלה כץ,גיא לוי,אסף נוי,יעל גל,איתן אבן,רחל להב').split(',').map((name,i)=>{
let state=Number('010213102301321012133113232333331333'[i]),date=day(-Math.floor(i/2))
return {id:2048-i,name,state,date,type:types[i%6],owner:state?staff[(i*3)%4]:'',due:day([2,0,1,-1,3,1,2,4,0,2,3,5][i%12]),done:state>=2?date:'',reported:state===3?day(-Math.floor(i/3)):'',source:'Outlook (דוגמה)',log:[]}})
let live=false,token='',rows=JSON.parse(localStorage.getItem('ot-demo')||'null')||demo(),page=0,status=-1,f={},order=0,visible=[],timer
const dialog=$('dialog'),search=$('input'),late=r=>r.state!==3&&r.due&&r.due<day(),names=()=>[...new Set([...staff.filter(()=>!live),...rows.map(r=>r.owner).filter(Boolean)])]
function toast(t){$('output').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('output').textContent='',3400)}
function reset(){f={};status=-1;search.value='';render()}
function go(i){page=i;reset();scrollTo(0,0)}
function modal(title,html,save){dialog.innerHTML='<div class="flex"><h2>'+title+'</h2><button aria-label="סגירה">'+ic(X)+'</button></div>'+html;dialog.querySelector('button').onclick=()=>dialog.close();if(save)dialog.querySelector('form').onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;try{if(await save(Object.fromEntries(new FormData(e.target)))!==false)dialog.close()}catch{alert('הפעולה נכשלה. יש לבדוק את החיבור וההרשאות ולנסות שוב.')}finally{b.disabled=false}};dialog.showModal()}
const input=(label,k,v='',type='text',attrs='')=>`<label>${label}<input name="${k}" type="${type}" value="${esc(v)}" ${attrs}></label>`
const select=(label,k,v,arr)=>`<label>${label}<select name="${k}">${arr.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')}</select></label>`
const saveBtn=t=>'<div class="actions wide"><button class="primary">'+t+'</button></div>'
function edit(r={date:day(),due:day(2),state:0,log:[]}){
modal(r.id?'הפניה #'+r.id:'הפניה חדשה',`<form><small class="wide">${live?esc(r.source||'קליטה ידנית'):'הדגמה בלבד · אין להזין פרטי מטופלים אמיתיים'}</small>${input('שם המטופל','name',r.name,'text','required maxlength="90"')}${input('סוג הפניה','type',r.type,'text','required list="types"')}${input('אחראי/ת','owner',r.owner,'text','list="staff"')}${select('סטטוס','state',states[r.state],states)}${input('תאריך קבלה','date',r.date,'date','required max="'+day()+'"')}${input('מועד מעקב','due',r.due,'date')}${input('תאריך ביצוע','done',r.done,'date','max="'+day()+'"')}${input('תאריך דיווח','reported',r.reported,'date','max="'+day()+'"')}<label class="wide">הערות ודיווח<textarea rows="3" maxlength="3000" name="note">${esc(r.note)}</textarea></label>
<datalist id="staff">${names().map(x=>'<option>'+esc(x)+'</option>').join('')}</datalist><datalist id="types">${types.map(x=>'<option>'+x+'</option>').join('')}</datalist>
${r.id?'<details class="wide"><summary>היסטוריית הפניה</summary>'+[...r.log,fmt(r.date)+' · קליטה דרך '+r.source].map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':''}${saveBtn('שמירה')}</form>`,async d=>{
d.state=states.indexOf(d.state);d.name=d.name.trim();d.type=d.type.trim()
if(!d.name||!d.type||d.done&&d.done<d.date||d.reported&&(!d.done||d.reported<d.done)||d.state<3&&d.reported||d.state<2&&d.done||d.state>=2&&!d.done||d.state===3&&!d.reported||d.state<3&&(!d.due||d.due<d.date)){alert('יש לבדוק את השם, סוג ההפניה וסדר התאריכים. הפניה פתוחה דורשת מועד מעקב.');return false}
let item={...r,...d,source:r.source||'ידנית',log:[new Date().toLocaleString('he-IL')+' · '+states[d.state]+' · '+(d.owner||'טרם שויך'),...r.log]}
if(live){await api('POST',item);await refresh()}else{item.id??=Math.max(0,...rows.map(x=>x.id))+1;const next=[item,...rows.filter(x=>x.id!==item.id)];localStorage.setItem('ot-demo',JSON.stringify(next));rows=next}
if(!r.id)go(0);else render();toast('ההפניה נשמרה')})
let e=dialog.querySelector('form').elements
e.state.onchange=()=>{let s=e.state.selectedIndex;e.done.value=s>=2?e.done.value||day():'';e.reported.value=s===3?e.reported.value||day():''}
e.reported.onchange=e.done.onchange=()=>{e.state.selectedIndex=e.reported.value?3:e.done.value?2:1}
}
function spark(group,i){
let a=Array.from({length:14},(_,j)=>group.filter(r=>r.date===day(j-13)).length),max=Math.max(1,...a)
let path=a.map((v,j)=>j*8+','+(33-v*28/max)).join(' ')
return `<svg class="spark" viewBox="0 0 104 40" preserveAspectRatio="none"><title>הפניות לפי תאריך קבלה ב־14 הימים האחרונים</title><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${colors[i]}" stop-opacity=".21"/><stop offset="1" stop-color="${colors[i]}" stop-opacity="0"/></linearGradient></defs><polygon points="0,40 ${path} 104,40" fill="url(#g${i})"/><polyline points="${path}" fill="none" stroke="${colors[i]}" stroke-width="2" stroke-linejoin="round"/></svg>`
}
function render(){
const labels=['הפניות','באיחור','סטטיסטיקה','הגדרות']
$('nav').innerHTML=labels.map((s,i)=>'<button class="'+(page===i?'active':'')+'">'+ic([Layers,AlarmClock,ChartNoAxesCombined,Settings][i],20)+s+(i===1?'<b>'+rows.filter(late).length+'</b>':'')+'</button>').join('')
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>go(i))
$('h1').textContent=['ניהול הפניות','הפניות באיחור',...labels.slice(2)][page]
$('article').hidden=page>1;$('#metrics').hidden=page>1;$('#add').hidden=page>1;$('#excel').hidden=page===3
$('footer').innerHTML='<div class="avatar" style="'+paint(3)+'">'+ic(ClipboardList)+'</div><div>רכזת הפניות<small>'+(live?'גישה ארגונית':'סביבת הדגמה')+'</small></div>'
$('#sync').innerHTML=ic(Mail)+(live?'סנכרון · '+new Date().toLocaleTimeString('he-IL'):'הדגמה · Outlook לא מחובר')
let base=rows.filter(r=>(page!==1||late(r))&&(!f.owner||r.owner===f.owner)&&(!f.start||r.date>=f.start)&&(!f.end||r.date<=f.end)&&[r.name,r.id,r.type,r.owner].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
$('#metrics').innerHTML=titles.map((t,i)=>{let group=base.filter(r=>r.state===i);return `<button class="card ${status===i?'selected':''}" style="${paint(i)}"><span><i class="icon">${ic([Inbox,ClipboardList,FileClock,CircleCheck][i],20)}</i>${t}</span><strong>${group.length}</strong>${spark(group,i)}</button>`}).join('')
document.querySelectorAll('.card').forEach((b,i)=>b.onclick=()=>{status=status===i?-1:i;render()})
visible=base.filter(r=>status<0||r.state===status).sort((a,b)=>order?((a.state===3?'z':a.due)||( 'z')).localeCompare((b.state===3?'z':b.due)||'z'):b.date.localeCompare(a.date)||b.id-a.id)
$('#count').textContent=visible.length+' הפניות'
$('#sort').innerHTML=ic(ArrowDownUp)+'<span>'+(order?'מעקב קרוב':'החדשות קודם')+'</span>'
$('#filter').innerHTML=ic(SlidersHorizontal)+(Object.values(f).some(Boolean)?'סינון •':'סינון')
$('#list').innerHTML='<div class="row head"><span>מטופל/ת</span><span>סוג הפניה</span><span>תאריך קבלה</span><span>אחראי/ת</span><span>סטטוס</span><span>מועד מעקב</span></div>'+visible.map((r,i)=>`<button class="row"><span class="who"><span class="avatar" style="${paint((r.id+1)%4)}">${esc(r.name.split(' ').map(x=>x[0]).join('').slice(0,2))}</span><span>${esc(r.name)}<small>#${r.id}</small></span></span><span>${esc(r.type)}</span><span class="received">${fmt(r.date)}</span><span class="owner">${esc(r.owner||'טרם שויך')}</span><span class="status" style="${paint(r.state)}">${states[r.state]}</span><span class="due ${late(r)?'late':''}">${r.state===3?'—':r.due===day()?'היום':fmt(r.due)}${late(r)?' · באיחור':''}</span>${ic(ChevronLeft)}</button>`).join('')+(!visible.length?'<div class="empty">אין הפניות להצגה<button id="clear">איפוס סינון</button></div>':'')
document.querySelectorAll('button.row').forEach((b,i)=>b.onclick=()=>edit(visible[i]));if($('#clear'))$('#clear').onclick=reset
const bars=(title,arr)=>'<div class="box"><h3>'+title+'</h3>'+arr.map(([x,n])=>'<div class="flex"><span>'+esc(x)+'</span><b>'+n+'</b></div><div class="bar"><div style="width:'+100*n/Math.max(1,rows.length)+'%"></div></div>').join('')+'</div>'
let done=rows.filter(r=>r.done)
$('#other').innerHTML=page===2?`<div class="box">סה״כ ${rows.length} הפניות · ${done.length} בוצעו · זמן ממוצע עד ביצוע ${done.length?(done.reduce((s,r)=>s+(Date.parse(r.done)-Date.parse(r.date))/86400000,0)/done.length).toFixed(1)+' ימים':'—'}</div><div class="grid">${bars('לפי סטטוס',titles.map((x,i)=>[x,rows.filter(r=>r.state===i).length]))}${bars('הפניות פתוחות לפי אחראי/ת',[...names(),''].map(x=>[x||'טרם שויך',rows.filter(r=>r.owner===x&&r.state!==3).length]))}${bars('לפי סוג הפניה',[...new Set(rows.map(r=>r.type))].map(x=>[x,rows.filter(r=>r.type===x).length]))}${bars('ב־7 הימים האחרונים',['התקבלו','בוצעו','דווחו'].map((x,i)=>[x,rows.filter(r=>r[['date','done','reported'][i]]>=day(-6)).length]))}</div>`:page===3?'<div class="box"><h2>חיבור ל־Outlook</h2><p>'+(live?'הנתונים מתעדכנים כל 30 שניות. הקליטה תלויה בתהליך הפעיל ב־Power Automate.':'מצב הדגמה. השינויים נשמרים בדפדפן זה בלבד. אין להזין מידע אמיתי. להפעלה נדרש חיבור ארגוני לתיקיית הפניות ייעודית ב־Outlook דרך Power Automate.')+'</p><button id="login">'+(live?'התנתקות':'כניסת צוות')+'</button></div>':''
if($("#login")){ $("#login").hidden=!location.hostname.endsWith(".vercel.app"); $("#login").onclick=login }
}
$('#add').innerHTML=ic(Plus)+'הפניה חדשה';$('#add').onclick=()=>edit()
$('#sync').onclick=()=>go(3)
$('#date').innerHTML=innerWidth<761?'רצף · ריפוי בעיסוק':ic(CalendarDays)+new Date().toLocaleDateString('he-IL',{dateStyle:'full',timeZone:'Asia/Jerusalem'})
$('#search').insertAdjacentHTML('afterbegin',ic(Search));search.oninput=render
$('#sort').onclick=()=>{order=1-order;render();toast(order?'מועד המעקב הקרוב קודם':'החדשות קודם')}
$('#filter').onclick=()=>{modal('סינון הפניות','<form>'+select('אחראי/ת','owner',f.owner,['',...names()])+select('סטטוס','status',states[status],['',...states])+input('קבלה מתאריך','start',f.start,'date')+input('עד תאריך','end',f.end,'date')+'<button type="button" id="reset">איפוס</button><button class="primary">הצגת תוצאות</button></form>',d=>{if(d.start&&d.end&&d.start>d.end){alert('טווח תאריכים שגוי');return false}status=states.indexOf(d.status);delete d.status;f=d;render()});$('#reset').onclick=()=>{dialog.close();reset()}}
$('#excel').innerHTML=ic(Download)+'<span>ייצוא ל־Excel</span>';$('#excel').ariaLabel='ייצוא ל־Excel'
$('#excel').onclick=async()=>{try{const data=[['מספר','מטופל','סוג','קבלה','אחריות','סטטוס','מעקב','ביצוע','דיווח','הערות','מקור'],...visible.map(r=>[r.id,r.name,r.type,r.date,r.owner,states[r.state],r.state===3?'':r.due,r.done,r.reported,r.note,r.source])]
let blob=await write(data.map((a,i)=>a.map(v=>({value:String(v??''),fontWeight:i?'normal':'bold'}))),{columns:data[0].map(()=>({width:22})),rightToLeft:true}).toBlob()
let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='referrals-'+day()+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast('יוצאו '+visible.length+' הפניות')}catch{toast('הייצוא נכשל')}}
async function api(method='GET',data){let r=await fetch('/api/referrals',{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});if(!r.ok)throw Error();return r.json()}
async function refresh(){const result=await api();rows=result;live=true;render()}
function login(){if(live)return location.reload();modal('כניסת צוות','<form>'+input('דוא״ל ארגוני','email','','email','required')+input('סיסמה','password','','password','required')+saveBtn('כניסה')+'</form>',async d=>{let res=await api('POST',{login:d});token=res.token;await refresh();go(0)})}
setInterval(()=>{if(live&&!dialog.open)refresh().catch(()=>{token='';location.reload()})},30000)
render()
