const KEY='miosalvadanaio_local_vfinal';
const $=id=>document.getElementById(id), euro=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(Number(n)||0), today=()=>{let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}, uid=()=>globalThis.crypto?.randomUUID?crypto.randomUUID():'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
const PEOPLE=['Lucia','Mamma','Enzo','Papà'];
let db;
try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){db=null}
if(!db||!db.orders)db={orders:[],rates:[],debts:[],expenses:[],future:[],teresa:[],subscriptions:[]};
if(!Array.isArray(db.teresa))db.teresa=[];
if(!Array.isArray(db.expenses))db.expenses=[];
if(!Array.isArray(db.subscriptions))db.subscriptions=[];
function normalizedOrderCode(value){return String(value??'').toLocaleLowerCase('it').replace(/[^a-z0-9]/g,'')}
function migrateLegacySubscriptions(target){
 if(!Array.isArray(target.subscriptions))target.subscriptions=[];
 if(!Array.isArray(target.expenses))target.expenses=[];
 const kept=[];
 target.expenses.forEach(x=>{
  const category=String(x.category||'').trim();
  const name=String(x.name||'').trim();
  const lower=name.toLocaleLowerCase('it');
  const kymaBus=/kyma/.test(lower)&&(/(bus|autobus|abbonament)/.test(lower)||category==='Abbonamento')&&!/mult/.test(lower);
  const veryMobile=/very\s*mobile/.test(lower);
  const legacyCategory=['Abbonamento','Ricarica telefonica','Telefonia'].includes(category);
  if(!legacyCategory&&!kymaBus&&!veryMobile){kept.push(x);return}
  const due=x.due||today(),period=due.slice(0,7),person=x.person||'Lucia';
  const existing=target.subscriptions.some(s=>(x.id&&s.id===x.id)||(String(s.name||'').trim().toLocaleLowerCase('it')===lower&&String(s.person||'Lucia')===person));
  if(!existing){
   let payments=Array.isArray(x.payments)?x.payments:[];
   if(!payments.length&&x.status==='Pagata')payments=[{amount:Number(x.share)||0,date:x.paidDate||due,note:'Pagamento migrato'}];
   const serviceCategory=veryMobile?'Telefonia':kymaBus?'Trasporti':category==='Ricarica telefonica'||category==='Telefonia'?'Telefonia':'Abbonamento digitale';
   target.subscriptions.push({id:x.id||uid(),name,category:serviceCategory,amount:Number(x.share??x.total)||0,person,day:Math.max(1,Math.min(31,Number(due.slice(8,10))||1)),activeFrom:period,payments:payments.map(p=>({id:p.id||uid(),period:(p.period||p.date||due).slice(0,7),amount:Number(p.amount)||0,paidDate:p.paidDate||p.date||due,note:p.note||''}))});
  }
 });
 target.expenses=kept;
 target.subscriptions.forEach(s=>{
  if(!Array.isArray(s.payments))s.payments=[];
  const lower=String(s.name||'').toLocaleLowerCase('it');
  if(/very\s*mobile/.test(lower))s.category='Telefonia';
  else if(/kyma/.test(lower)&&(/(bus|autobus|abbonament)/.test(lower)||['Abbonamento','Abbonamento digitale'].includes(s.category))&&!/mult/.test(lower))s.category='Trasporti';
  if(!s.day)s.day=1;
  if(!s.activeFrom)s.activeFrom=today().slice(0,7);
 });
}
migrateLegacySubscriptions(db);
(db.debts||[]).forEach(d=>(d.installments||[]).forEach(r=>{
 if(!r.shares){
   if(r.person==='Lucia'||r.person==='Papà')r.shares={Lucia:r.person==='Lucia'?+r.amount:0,'Papà':r.person==='Papà'?+r.amount:0};
   else if(r.person&&r.person!=='Condivisa')r.shares={[r.person]:+r.amount};
   else r.shares={'Da definire':+r.amount};
 }
 if(!r.shareStatus)r.shareStatus=Object.fromEntries(Object.keys(r.shares).map(p=>[p,r.status||'Da pagare']));
}));
try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(db));}
 catch(e){alert('Impossibile salvare i dati nell’archivio locale. Esporta un backup e verifica lo spazio disponibile.');throw e}
 try{render()}catch(e){console.error('Dati salvati, ma aggiornamento della schermata non riuscito:',e);const box=document.createElement('div');box.className='notice';box.textContent='I dati sono stati salvati. Ricarica la pagina per aggiornare la visualizzazione.';document.querySelector('main')?.prepend(box)}
}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function go(id){if(id==='calendar')renderCalendar();document.querySelector('header').classList.toggle('compact',id!=='home');document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));let active=['debtsPage','history','settings','future','more','teresa'].includes(id)?'more':id;document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===active));}
function openForm(title,html,fn){$('dlgTitle').removeAttribute('autofocus');$('dlgTitle').removeAttribute('tabindex');$('form').querySelector('.dlg-actions').style.display='flex';$('dlgTitle').textContent=title;$('body').innerHTML=html;$('dlg').scrollTop=0;$('body').scrollTop=0;$('form').noValidate=true;$('dlg').showModal();requestAnimationFrame(()=>{$('dlg').scrollTop=0;$('body').scrollTop=0});$('form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;for(const field of form.querySelectorAll('[required]')){if(!String(field.value||'').trim()){field.focus();alert('Compila tutti i campi obbligatori.');return}}try{let d=Object.fromEntries(new FormData(form).entries());if(fn(d)===false)return;$('dlg').close();save()}catch(err){console.error('Errore durante il salvataggio del modulo:',err);alert('Non è stato possibile completare il salvataggio. I dati inseriti sono ancora nel modulo: riprova.')}}}
function opts(arr,selected){return arr.map(x=>`<option ${x===selected?'selected':''}>${esc(x)}</option>`).join('')}
const dateLocal=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const personSelect=(val='Lucia',allowUnknown=true)=>`<select name="person">${opts(PEOPLE.concat(allowUnknown?['Da definire','Condivisa']:[]),val)}</select>`;
function monthSetup(){let s=$('month'),d=new Date(),a=[];for(let i=-12;i<=18;i++){let x=new Date(d.getFullYear(),d.getMonth()+i,1),v=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0');a.push([v,x.toLocaleDateString('it-IT',{month:'long',year:'numeric'})])}s.innerHTML=a.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');s.value=today().slice(0,7);let years=[d.getFullYear()-2,d.getFullYear()-1,d.getFullYear(),d.getFullYear()+1];$('yearFilter').innerHTML=years.map(y=>`<option>${y}</option>`).join('');$('yearFilter').value=d.getFullYear()}
function inMonth(d,m){return d&&d.slice(0,7)===m}
function teresaDefaultDueDate(value){const d=new Date((value||today())+'T12:00:00');return dateLocal(new Date(d.getFullYear(),d.getMonth()+1,0));}
function teresaDueDate(x){
 if(x.dueDate&&/^\d{4}-\d{2}-\d{2}$/.test(x.dueDate))return x.dueDate;
 const d=new Date((x.date||today())+'T12:00:00');
 return dateLocal(new Date(d.getFullYear(),d.getMonth()+1,0));
}
function expensePaid(x){
 if(Array.isArray(x.payments))return Math.round(x.payments.reduce((s,p)=>s+Math.max(0,Number(p.amount)||0),0)*100)/100;
 return x.status==='Pagata'?Math.max(0,Number(x.share)||0):0;
}
function expenseRemaining(x){return Math.max(0,Math.round(((Number(x.share)||0)-expensePaid(x))*100)/100)}
function expenseStatus(x){const paid=expensePaid(x),total=Math.max(0,Number(x.share)||0);return paid>=total&&total>0?'Pagata':paid>0?'Parzialmente pagata':'Da pagare'}
function registerExpensePayment(id){
 const x=db.expenses.find(v=>v.id===id);if(!x)return;
 const remaining=expenseRemaining(x);if(remaining<=0){alert('Questa spesa risulta già saldata.');return}
 openForm('Registra pagamento',`<div class="card"><div class="row"><span>Importo ancora da pagare</span><b>${euro(remaining)}</b></div><div class="row"><span>Già pagato</span><b>${euro(expensePaid(x))}</b></div></div><label>Importo del pagamento</label><input name="amount" type="number" min="0.01" max="${remaining.toFixed(2)}" step=".01" value="${remaining.toFixed(2)}" required><label>Data del pagamento</label><input name="date" type="date" value="${today()}" required><label>Nota (facoltativa)</label><input name="note" placeholder="Es. consegnati a papà">`,d=>{
  const amount=Math.round(Number(d.amount)*100)/100;
  if(!Number.isFinite(amount)||amount<=0||amount>remaining){alert('Inserisci un importo valido, non superiore al residuo.');return false}
  if(!Array.isArray(x.payments))x.payments=[];
  x.payments.push({id:uid(),amount,date:d.date,note:d.note||''});
  x.status=expenseStatus(x);x.paidDate=x.status==='Pagata'?(d.date||today()):'';
 });
}
function removeExpensePayment(id,paymentId){
 const x=db.expenses.find(v=>v.id===id);if(!x||!Array.isArray(x.payments))return;
 if(!confirm('Eliminare questo pagamento dallo storico?'))return;
 x.payments=x.payments.filter(p=>p.id!==paymentId);x.status=expenseStatus(x);x.paidDate=x.status==='Pagata'?(x.payments.at(-1)?.date||today()):'';save();
}
function subscriptionDueDate(s,period){
 const [y,mo]=period.split('-').map(Number),last=new Date(y,mo,0).getDate(),day=Math.min(Math.max(1,Number(s.day)||1),last);
 return `${y}-${String(mo).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
function subscriptionPayments(s,period){return (s.payments||[]).filter(p=>p.period===period)}
function subscriptionPaid(s,period){return Math.round(subscriptionPayments(s,period).reduce((a,p)=>a+Math.max(0,Number(p.amount)||0),0)*100)/100}
function subscriptionDone(s,period){return subscriptionPayments(s,period).length>0}
function subscriptionPeriodLabel(period){const [y,m]=period.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('it-IT',{month:'long',year:'numeric'})}
function subscriptionNextPeriod(s){
 const now=today().slice(0,7),start=s.activeFrom||now;
 return now<start?start:now;
}
function nextMonth(period){const [y,m]=period.split('-').map(Number);return `${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}`}
function registerSubscriptionPayment(id,period){
 const s=db.subscriptions.find(x=>x.id===id);if(!s)return;
 const existing=subscriptionPayments(s,period),due=subscriptionDueDate(s,period);
 openForm('Registra rinnovo / ricarica',`<div class="card"><div class="row"><span>Abbonamento</span><b>${esc(s.name)}</b></div><div class="row"><span>Scadenza ufficiale</span><b>${formatOrderDate(due)}</b></div><div class="row"><span>Importo previsto</span><b>${euro(s.amount)}</b></div>${existing.length?`<div class="meta">Già registrato nel periodo: ${euro(subscriptionPaid(s,period))}</div>`:''}</div><label>Importo effettivamente pagato (€)</label><input name="amount" type="number" min="0" step=".01" value="${Number(s.amount)||0}" required><label>Data effettiva del pagamento / ricarica</label><input name="paidDate" type="date" value="${today()}" required><label>Nota (facoltativa)</label><input name="note" placeholder="Es. ricarica da 5 €: credito residuo già presente">`,d=>{
  const amount=Math.round(Number(d.amount)*100)/100;
  if(!Number.isFinite(amount)||amount<0){alert('Inserisci un importo valido.');return false}
  if(!Array.isArray(s.payments))s.payments=[];
  s.payments.push({id:uid(),period,amount,paidDate:d.paidDate||today(),note:d.note||''});
 });
}
function removeSubscriptionPayment(id,paymentId){
 const s=db.subscriptions.find(x=>x.id===id);if(!s||!Array.isArray(s.payments))return;
 if(!confirm('Eliminare questa registrazione di rinnovo / ricarica?'))return;
 s.payments=s.payments.filter(p=>p.id!==paymentId);save();
}
function newSubscription(){
 openForm('Nuovo abbonamento ricorrente',`<label>Nome servizio</label><input name="name" required placeholder="Es. ChatGPT, iCloud+, Very Mobile"><label>Importo previsto per rinnovo / ricarica (€)</label><input name="amount" type="number" min="0" step=".01" required><label>Categoria</label><select name="category">${opts(['Abbonamento digitale','Telefonia','Trasporti','Casa','Altro'],'Abbonamento digitale')}</select><label>Persona</label>${personSelect('Lucia',false)}<label>Giorno di scadenza ufficiale</label><input name="day" type="number" min="1" max="31" value="27" required><label>Primo mese da monitorare</label><input name="activeFrom" type="month" value="${today().slice(0,7)}" required><div class="notice">Il rinnovo comparirà automaticamente ogni mese. Il giorno viene adattato all’ultimo giorno dei mesi più corti.</div>`,d=>db.subscriptions.push({id:uid(),name:d.name,amount:+d.amount,category:d.category,person:d.person||'Lucia',day:+d.day,activeFrom:d.activeFrom,payments:[]}));
}
function editSubscription(id){
 const s=db.subscriptions.find(x=>x.id===id);if(!s)return;
 openForm('Modifica abbonamento',`<label>Nome servizio</label><input name="name" value="${esc(s.name)}" required><label>Importo previsto (€)</label><input name="amount" type="number" min="0" step=".01" value="${s.amount}" required><label>Categoria</label><select name="category">${opts(['Abbonamento digitale','Telefonia','Casa','Altro'],s.category||'Abbonamento digitale')}</select><label>Persona</label>${personSelect(s.person||'Lucia',false)}<label>Giorno di scadenza ufficiale</label><input name="day" type="number" min="1" max="31" value="${s.day||1}" required><label>Primo mese da monitorare</label><input name="activeFrom" type="month" value="${s.activeFrom||today().slice(0,7)}" required><div class="meta">Le registrazioni dei rinnovi e delle ricariche già effettuate saranno conservate.</div>`,d=>Object.assign(s,{name:d.name,amount:+d.amount,category:d.category,person:d.person||'Lucia',day:+d.day,activeFrom:d.activeFrom}));
}
function renderSubscriptions(){
 const host=$('subscriptionList');if(!host)return;
 host.innerHTML=db.subscriptions.length?db.subscriptions.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'it')).map(s=>{
  const period=subscriptionNextPeriod(s),due=subscriptionDueDate(s,period),done=subscriptionDone(s,period),paid=subscriptionPaid(s,period),records=(s.payments||[]).slice().sort((a,b)=>(b.paidDate||'').localeCompare(a.paidDate||'')).slice(0,5);
  return `<div class="card"><div class="row"><b>${esc(s.name)}</b><span class="amount">${euro(s.amount)}</span></div><div class="meta">${esc(s.person||'Lucia')} · ${esc(s.category||'Abbonamento')} · Scadenza ufficiale: ${formatOrderDate(due)}</div><div class="row"><span class="pill ${done?'green':'orange'}">${done?'Rinnovo / ricarica registrato':'In attesa del rinnovo'}</span><span class="muted">${esc(subscriptionPeriodLabel(period))}</span></div>${done?`<div class="meta">Effettivamente pagato nel periodo: ${euro(paid)} · Data ultimo pagamento: ${formatOrderDate(records.find(p=>p.period===period)?.paidDate||due)}</div>`:`<div class="meta">Importo effettivo da registrare al rinnovo. Può essere diverso dall’importo previsto.</div>`}${records.length?`<div class="meta" style="margin-top:8px"><b>Ultime registrazioni</b></div>${records.map(p=>`<div class="row meta"><span>${esc(subscriptionPeriodLabel(p.period))} · ${formatOrderDate(p.paidDate)} · ${euro(p.amount)}${p.note?' · '+esc(p.note):''}</span><button class="ghost" onclick="removeSubscriptionPayment('${s.id}','${p.id}')">Annulla</button></div>`).join('')}`:''}<div class="actions">${!done?`<button onclick="registerSubscriptionPayment('${s.id}','${period}')">Registra rinnovo / ricarica</button>`:`<button class="secondary" onclick="registerSubscriptionPayment('${s.id}','${period}')">Aggiungi ricarica</button>`}<button class="secondary" onclick="editSubscription('${s.id}')">Modifica</button><button class="secondary" onclick="remove('subscriptions','${s.id}')">Elimina</button></div></div>`;
 }).join(''):'<div class="empty">Nessun abbonamento ricorrente. Aggiungi un servizio: le scadenze verranno generate automaticamente ogni mese.</div>';
}
function allItems(m){let a=[];db.rates.forEach(x=>a.push({kind:'Rata',date:ratePlanningDate(x),dueDate:x.due,name:x.label,person:x.person,amount:ratePayable(x),status:x.status,id:x.id}));db.debts.forEach(x=>x.installments.forEach((r,i)=>{let sh=r.shares||{[r.person||'Lucia']:+r.amount};Object.entries(sh).forEach(([person,amount])=>{if(+amount>0)a.push({kind:'Debito',date:r.due,name:x.name+' · rata '+(i+1),person,amount:+amount,status:r.shareStatus?.[person]||r.status,id:r.id,planId:x.id})})}));db.expenses.forEach(x=>a.push({kind:'Spesa',date:x.due,name:x.name,person:x.person,amount:expenseRemaining(x),paidAmount:expensePaid(x),status:expenseStatus(x),id:x.id}));db.subscriptions.forEach(s=>{if((s.activeFrom||'0000-00')<=m){const due=subscriptionDueDate(s,m),done=subscriptionDone(s,m),paid=subscriptionPaid(s,m);a.push({kind:'Abbonamento',date:due,dueDate:due,name:s.name,person:s.person||'Lucia',amount:done?0:Number(s.amount)||0,paidAmount:paid,status:done?'Pagata':'Da pagare',id:s.id,period:m})}});
 db.future.forEach(x=>a.push({kind:'Previsione',date:x.due,name:x.name,person:x.person,amount:+x.share,status:'Prevista',id:x.id}));(db.teresa||[]).forEach(x=>{const due=teresaDueDate(x);[['Lucia',x.lucia,x.paidLucia],['Mamma',x.mamma,x.paidMamma]].forEach(([person,amount,paid])=>{if(Number(amount)>0)a.push({kind:'Conto Teresa',date:due,dueDate:due,name:'Teresa · '+(x.description||'Acquisto'),person,amount:Number(amount),status:paid?'Pagata':'Da pagare',id:x.id+'-teresa-'+person,teresaId:x.id})})});return a.filter(x=>inMonth(x.date,m)).sort((x,y)=>x.date.localeCompare(y.date)||String(x.name||'').localeCompare(String(y.name||''),'it'))}
function render(){
 let m=$('month').value||today().slice(0,7);
 $('headerMonth').textContent=new Date(m+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'}).toLocaleUpperCase('it-IT');
 let items=allItems(m),open=items.filter(x=>x.status==='Da pagare'||x.status==='Parzialmente pagata'),paid=items.filter(x=>x.status==='Pagata');
 let sums=Object.fromEntries([...PEOPLE,'Papà'].map(p=>[p,open.filter(x=>x.person===p).reduce((s,x)=>s+x.amount,0)]));
 // Lucia: separa le normali uscite personali dalle quote SOGET/Comune.
 const luciaPersonalOpen=open.filter(x=>x.person==='Lucia'&&x.kind!=='Debito').reduce((s,x)=>s+x.amount,0);
 const luciaDebtOpen=open.filter(x=>x.person==='Lucia'&&x.kind==='Debito').reduce((s,x)=>s+x.amount,0);
 $('heroMine').textContent=euro(luciaPersonalOpen+luciaDebtOpen);
 $('heroHint').textContent=`Lucia · personale ${euro(luciaPersonalOpen)} + SOGET/Comune ${euro(luciaDebtOpen)}`;
 $('mLucia').textContent=euro(luciaPersonalOpen);$('mLuciaDebt').textContent=euro(luciaDebtOpen);$('mLuciaTotal').textContent=euro(luciaPersonalOpen+luciaDebtOpen);
 $('mMamma').textContent=euro(sums.Mamma);$('mEnzo').textContent=euro(sums.Enzo);$('mPapa').textContent=euro(sums['Papà']);$('mTotal').textContent=euro(open.reduce((s,x)=>s+x.amount,0));$('mOpen').textContent=open.length;$('mPaid').textContent=euro(paid.reduce((s,x)=>s+(Number(x.paidAmount)||x.amount),0));$('mExpenses').textContent=euro(items.filter(x=>x.kind==='Spesa').reduce((a,x)=>a+x.amount,0));$('mOverdue').textContent=euro(open.filter(x=>x.date<today()).reduce((a,x)=>a+x.amount,0));$('mUnassigned').textContent=euro(open.filter(x=>![...PEOPLE,'Papà'].includes(x.person)).reduce((a,x)=>a+x.amount,0));
 let next=items.filter(x=>x.status==='Da pagare'||x.status==='Parzialmente pagata').sort((a,b)=>a.date.localeCompare(b.date)||String(a.name||'').localeCompare(String(b.name||''),'it')).slice(0,8);
 $('next').innerHTML=next.length?next.map(itemHTML).join(''):'<div class="empty">Nessuna rata o uscita da pagare nel mese selezionato.</div>';
 const homeDebtRows=db.debts.flatMap(d=>(d.installments||[]).map(r=>({d,r})));
 const homeDebtRemainingCents=homeDebtRows.reduce((sum,{r})=>sum+['Lucia','Papà'].reduce((v,p)=>v+(debtShareStatus(r,p)==='Pagata'?0:Math.round(Number(r.shares?.[p]||0)*100)),0),0);
 const homeLuciaRemainingCents=homeDebtRows.reduce((sum,{r})=>sum+(debtShareStatus(r,'Lucia')==='Pagata'?0:Math.round(Number(r.shares?.Lucia||0)*100)),0);
 const homePapaRemainingCents=homeDebtRows.reduce((sum,{r})=>sum+(debtShareStatus(r,'Papà')==='Pagata'?0:Math.round(Number(r.shares?.['Papà']||0)*100)),0);
 const homeDebtOpenCount=homeDebtRows.filter(({r})=>['Lucia','Papà'].some(p=>Number(r.shares?.[p]||0)>0&&debtShareStatus(r,p)!=='Pagata')).length;
 const homeDebtPriorityCount=db.debts.filter(d=>['Urgente','Alta'].includes(d.priority||'Normale')).length;
 $('debts').innerHTML=db.debts.length?`<div class="card">
   <div class="row"><b>SOGET e Comune · riepilogo generale</b><span class="pill">${db.debts.length} ${db.debts.length===1?'provvedimento':'provvedimenti'}</span></div>
   <div class="meta">Residuo complessivo di tutte le cartelle, indipendentemente dal mese selezionato</div>
   <div class="metric" style="padding:10px 0"><small>Debito residuo totale</small><b>${euro(homeDebtRemainingCents/100)}</b></div>
   <div class="grid">
    <div class="metric"><small>Residuo Lucia</small><b>${euro(homeLuciaRemainingCents/100)}</b></div>
    <div class="metric"><small>Residuo papà</small><b>${euro(homePapaRemainingCents/100)}</b></div>
    <div class="metric"><small>Rate con quote ancora aperte</small><b>${homeDebtOpenCount}</b></div>
    <div class="metric"><small>Priorità alta/urgente</small><b>${homeDebtPriorityCount}</b></div>
   </div>
   <div class="actions"><button class="full" onclick="go('debtsPage')">Apri SOGET e Comune · dettagli e priorità →</button></div>
  </div>`:'<div class="card"><div class="empty">Nessun piano SOGET o Comune inserito.</div><button class="full" onclick="go(\'debtsPage\')">Aggiungi un piano</button></div>';
 const accountFilter=$('ordersAccount')?.value||'',codeQuery=normalizedOrderCode($('ordersSearch')?.value||'');
 const visibleOrders=db.orders.filter(o=>(!accountFilter||o.account===accountFilter)&&(!codeQuery||normalizedOrderCode(o.code||'').includes(codeQuery))).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||String(a.store||'').localeCompare(String(b.store||''),'it'));
 const accountNames=['Mio','Mamma','Enzo'];
 $('ordersAccountSummary').innerHTML=accountNames.map(a=>{let list=db.orders.filter(o=>o.account===a),total=list.reduce((s,o)=>s+orderPayableTotal(o),0);return `<div class="card"><div class="meta">Intestatario: ${esc(a)}</div><b>${list.length} ordini</b><div class="amount">${euro(total)}</div><div class="meta">Valore complessivo degli ordini</div></div>`}).join('');
 $('ordersList').innerHTML=visibleOrders.length?visibleOrders.map(o=>{let linked=db.rates.filter(r=>r.orderId===o.id),paid=linked.filter(r=>r.status==='Pagata').reduce((s,r)=>s+ratePayable(r),0),unpaidLate=linked.filter(r=>r.status!=='Pagata').reduce((s,r)=>s+rateLateFee(r),0),paidBase=linked.filter(r=>r.status==='Pagata').reduce((s,r)=>s+Number(r.amount),0),rem=Math.max(0,orderPayableTotal(o)-paidBase)+unpaidLate,groups=new Set(linked.map(r=>(r.number||'')+'|'+(r.due||''))),paidGroups=[...groups].filter(k=>linked.filter(r=>(r.number||'')+'|'+(r.due||'')===k).every(r=>r.status==='Pagata')).length;return `<div class="card order-card"><button class="order-open" onclick="showOrderDetail('${o.id}')" aria-label="Apri dettaglio ordine ${esc(o.store)}"><div class="row"><b>${esc(o.store)}</b><span class="pill">${esc(o.account)}</span></div><div class="meta">${esc(formatOrderDate(o.date))} · ${esc(o.channel||'Online')}${o.code?' · '+esc(o.code):''}</div><div class="row"><span class="amount">${euro(orderPayableTotal(o))}</span><span class="muted">Residuo ${euro(rem)}</span></div><div class="meta">${groups.size?`${paidGroups} di ${groups.size} rate pagate`:'Piano rate non ancora inserito'} · ${Number(o.fee)?'Commissioni ordine '+euro(o.fee):'Nessuna commissione ordine'}${linked.some(r=>rateLateFee(r)>0)?' · Ritardi '+euro(linked.reduce((s,r)=>s+rateLateFee(r),0)):''}</div><span class="order-detail-link">Visualizza dettaglio e piano rate →</span></button><div class="actions"><button onclick="generate('${o.id}')">Genera rate</button><button class="secondary" onclick="newRate('${o.id}')">＋ Rata</button><button class="secondary" onclick="editOrder('${o.id}')">Modifica</button><button class="secondary" onclick="remove('orders','${o.id}')">Elimina</button></div></div>`}).join(''):'<div class="empty">'+(codeQuery?'Nessun ordine trovato con questo codice.':accountFilter?'Nessun ordine per questo account.':'Nessun ordine trovato. Controlla il codice inserito o rimuovi il filtro.')+'</div>';
 let rf= $('rfPerson').value,rs=$('rfStatus').value,allR=db.rates.slice().sort((a,b)=>ratePlanningDate(a).localeCompare(ratePlanningDate(b))),groups=new Map();allR.forEach(x=>{let k=x.groupId||(x.orderId&&x.number&&x.due?`legacy:${x.orderId}:${x.number}:${x.due}`:x.id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)});let cards=[...groups.values()].filter(g=>(!rf||g.some(x=>x.person===rf))&&(!rs||g.some(x=>x.status===rs)));$('ratesList').innerHTML=cards.length?cards.map(g=>{let first=g[0],sum=g.reduce((a,x)=>a+ratePayable(x),0);return `<div class="card"><div class="row"><div><b>${esc(first.label)}</b><div class="meta">Pagamento previsto ${esc(formatOrderDate(first.paymentDate||first.due))} · Scadenza ${esc(formatOrderDate(first.due))} · ${esc(first.number||'')} · Account ${esc(first.account||'')}</div></div><div class="amount">${euro(sum)}</div></div>${g.map(x=>`<div class="item"><div class="row"><div>${esc(x.person)} <span class="pill ${x.status==='Pagata'?'green':'orange'}">${x.status}</span></div><b>${euro(ratePayable(x))}</b></div>${rateLateFee(x)?`<div class="meta">Quota base ${euro(x.amount)} · Commissione ritardo ${euro(rateLateFee(x))}</div>`:''}<div class="actions"><button onclick="toggle('rates','${x.id}')">${x.status==='Pagata'?'Riapri quota':'Segna quota pagata'}</button><button class="secondary" onclick="editRate('${x.id}')">Modifica quota</button><button class="secondary" onclick="remove('rates','${x.id}')">Elimina quota</button></div></div>`).join('')}</div>`}).join(''):'<div class="empty">Nessuna rata registrata.</div>';
 const debtMonthRows=db.debts.flatMap(d=>d.installments.map((r,i)=>({d,r,i}))).filter(x=>inMonth(x.r.due,m));
 const debtMonthOpen=debtMonthRows.filter(({r})=>['Lucia','Papà'].some(p=>+((r.shares||{})[p]||0)>0&&debtShareStatus(r,p)!=='Pagata'));
 const monthLucia=debtMonthOpen.reduce((a,{r})=>a+(debtShareStatus(r,'Lucia')==='Pagata'?0:+(r.shares?.Lucia||0)),0);
 const monthPapa=debtMonthOpen.reduce((a,{r})=>a+(debtShareStatus(r,'Papà')==='Pagata'?0:+(r.shares?.['Papà']||0)),0);
 const monthDebtPaid=debtMonthRows.reduce((a,{r})=>a+['Lucia','Papà'].reduce((z,p)=>z+(debtShareStatus(r,p)==='Pagata'?+(r.shares?.[p]||0):0),0),0);
 const debtRowsAll=db.debts.flatMap(d=>d.installments||[]);
 const allDebtInitialCents=debtRowsAll.reduce((sum,r)=>sum+Math.round(Number(r.amount||0)*100),0);
 const allLuciaPaidCents=debtRowsAll.reduce((sum,r)=>sum+(debtShareStatus(r,'Lucia')==='Pagata'?Math.max(0,Math.round(Number(r.shares?.Lucia||0)*100)):0),0);
 const allPapaPaidCents=debtRowsAll.reduce((sum,r)=>sum+(debtShareStatus(r,'Papà')==='Pagata'?Math.max(0,Math.round(Number(r.shares?.['Papà']||0)*100)):0),0);
 const allLuciaRemainingCents=debtRowsAll.reduce((sum,r)=>sum+(debtShareStatus(r,'Lucia')==='Pagata'?0:Math.max(0,Math.round(Number(r.shares?.Lucia||0)*100))),0);
 const allPapaRemainingCents=debtRowsAll.reduce((sum,r)=>sum+(debtShareStatus(r,'Papà')==='Pagata'?0:Math.max(0,Math.round(Number(r.shares?.['Papà']||0)*100))),0);
 const allDebtPaidCents=allLuciaPaidCents+allPapaPaidCents;
 const allDebtRemainingCents=allLuciaRemainingCents+allPapaRemainingCents;
 const allDebtInitial=allDebtInitialCents/100;
 const allDebtRemaining=allDebtRemainingCents/100;
 const allLuciaRemaining=allLuciaRemainingCents/100;
 const allPapaRemaining=allPapaRemainingCents/100;
 const allLuciaPaid=allLuciaPaidCents/100;
 const allPapaPaid=allPapaPaidCents/100;
 const allDebtPaid=allDebtPaidCents/100;
 // La base individuale comprende quote già pagate e ancora aperte: la percentuale
 // resta quindi corretta anche quando le rate hanno ripartizioni differenti.
 const allLuciaInitialCents=allLuciaPaidCents+allLuciaRemainingCents;
 const allPapaInitialCents=allPapaPaidCents+allPapaRemainingCents;
 const pct=(paid,total)=>total>0?Math.min(100,Math.max(0,paid/total*100)):0;
 const fmtPct=value=>value.toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
 const luciaPct=pct(allLuciaPaidCents,allLuciaInitialCents);
 const papaPct=pct(allPapaPaidCents,allPapaInitialCents);
 const totalPct=pct(allDebtPaidCents,allDebtInitialCents);
 const progress=(value,label)=>`<div class="progress-wrap"><div class="progress-label"><span>${label}</span><b>${fmtPct(value)}</b></div><div class="progress-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value.toFixed(1)}"><span style="width:${value.toFixed(2)}%"></span></div></div>`;
 $('debtSummary').innerHTML=`<div class="card"><b>Riepilogo del mese selezionato</b><div class="meta">${esc(new Date(m+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'}))} · tutte le cartelle SOGET e Comune insieme</div><div class="grid"><div><small>Quota Lucia da pagare</small><b>${euro(monthLucia)}</b></div><div><small>Quota papà da pagare</small><b>${euro(monthPapa)}</b></div></div><div class="row"><span>Totale da pagare nel mese</span><b>${euro(monthLucia+monthPapa)}</b></div><div class="meta">Già pagato nel mese: ${euro(monthDebtPaid)}</div></div><div class="card total-card"><b>Situazione complessiva di tutte le cartelle</b><div class="meta">Importo complessivo iniziale: ${euro(allDebtInitial)}</div><div class="grid"><div><small>Totale versato da Lucia</small><b class="green-text">${euro(allLuciaPaid)}</b><div class="meta">Residuo: ${euro(allLuciaRemaining)}</div>${progress(luciaPct,'Debito estinto da Lucia')}</div><div><small>Totale versato da Papà</small><b class="green-text">${euro(allPapaPaid)}</b><div class="meta">Residuo: ${euro(allPapaRemaining)}</div>${progress(papaPct,'Debito estinto da Papà')}</div></div><div class="row"><span>Totale effettivamente pagato</span><b class="green-text">${euro(allDebtPaid)}</b></div>${progress(totalPct,'Avanzamento complessivo')}</div><div class="row"><span>Residuo totale SOGET + Comune</span><b>${euro(allDebtRemaining)}</b></div><div class="meta">${db.debts.length} provvedimenti / cartelle registrati</div>`;
 $('debtList').innerHTML=db.debts.length?db.debts.slice().sort((a,b)=>({Urgente:0,Alta:1,Media:2,Normale:3}[a.priority||'Normale']-({Urgente:0,Alta:1,Media:2,Normale:3}[b.priority||'Normale'])||((a.installments?.[0]?.due||'').localeCompare(b.installments?.[0]?.due||'')))).map(d=>{let rem=d.installments.reduce((sum,r)=>sum+Object.entries(r.shares||{[r.person||'Lucia']:+r.amount}).reduce((z,[p,v])=>z+((r.shareStatus?.[p]||r.status)!=='Pagata'?+v:0),0),0);return `<div class="card"><div class="row"><b>${esc(d.name)}</b><span class="pill">${esc(d.category)}</span></div><div class="row"><span class="pill ${d.priority==='Urgente'?'red':d.priority==='Alta'?'orange':''}">Priorità: ${esc(d.priority||'Normale')}</span></div><div class="meta">Importo iniziale ${euro(d.total)} · Residuo ${euro(rem)}</div><div class="meta">Residuo Lucia ${euro(d.installments.reduce((a,r)=>a+((r.shareStatus?.Lucia||r.status)!=='Pagata'?+(r.shares?.Lucia||0):0),0))} · Papà ${euro(d.installments.reduce((a,r)=>a+((r.shareStatus?.['Papà']||r.status)!=='Pagata'?+(r.shares?.['Papà']||0):0),0))}</div>${d.installments.slice().sort((a,b)=>(a.due||'').localeCompare(b.due||'')).map((r,i)=>`<div class="item"><div class="row"><div><b>Rata ${i+1}</b><div class="meta">${esc(formatOrderDate(r.due))} · Totale ${euro(r.amount)}</div></div><span class="pill ${r.status==='Pagata'?'green':'orange'}">${esc(r.status)}</span></div><div class="meta">Lucia: ${euro(r.shares?.Lucia||0)} · Papà: ${euro(r.shares?.['Papà']||0)}</div><div class="actions">${Object.entries(r.shares||{}).filter(([p,v])=>+v>0).map(([person,amount])=>`<button onclick="toggleDebt('${d.id}','${r.id}','${person}')">${(r.shareStatus?.[person]||r.status)==='Pagata'?'Riapri · '+esc(person):'Segna pagata · '+esc(person)}</button>`).join('')}<button class="secondary" onclick="editDebtInstallment('${d.id}','${r.id}')">Modifica quote</button></div></div>`).join('')}<div class="actions"><button class="secondary" onclick="editDebt('${d.id}')">Modifica piano</button><button class="secondary" onclick="remove('debts','${d.id}')">Elimina piano</button></div></div>`}).join(''):'<div class="empty">Aggiungi i piani SOGET e Comune per monitorare rate e residui.</div>';
 $('expenseList').innerHTML=db.expenses.length?db.expenses.slice().sort((a,b)=>(a.due||'').localeCompare(b.due||'')).map(x=>`<div class="card">${itemHTML({kind:x.category,...x,name:x.name,amount:expenseRemaining(x),status:expenseStatus(x)})}<div class="meta">Totale quota: ${euro(x.share)} · Pagato: ${euro(expensePaid(x))} · Residuo: ${euro(expenseRemaining(x))}</div>${Array.isArray(x.payments)&&x.payments.length?`<div class="meta" style="margin-top:8px"><b>Pagamenti registrati</b></div>${x.payments.map(p=>`<div class="row meta"><span>${esc(formatOrderDate(p.date))} · ${euro(p.amount)}${p.note?' · '+esc(p.note):''}</span><button class="ghost" onclick="removeExpensePayment('${x.id}','${p.id}')">Annulla</button></div>`).join('')}`:''}<div class="actions">${expenseRemaining(x)>0?`<button onclick="registerExpensePayment('${x.id}')">Registra pagamento</button>`:`<span class="pill green">Saldo completato</span>`}<button class="secondary" onclick="editExpense('${x.id}')">Modifica</button><button class="secondary" onclick="remove('expenses','${x.id}')">Elimina</button></div></div>`).join(''):'<div class="empty">Nessuna spesa registrata.</div>';
 renderSubscriptions();
 $('futureList').innerHTML=db.future.length?db.future.slice().sort((a,b)=>(a.due||'').localeCompare(b.due||'')).map(x=>`<div class="card">${itemHTML({kind:'Previsione',...x,amount:x.share,status:'Prevista'})}<div class="actions"><button class="secondary" onclick="editFuture('${x.id}')">Modifica</button><button class="secondary" onclick="remove('future','${x.id}')">Elimina</button></div></div>`).join(''):'<div class="empty">Nessuna uscita prevista.</div>';
 renderTeresa();
 renderCalendar();renderHistory();renderForecast12();
}
function showLuciaBreakdown(){
 const m=$('month').value||today().slice(0,7),items=allItems(m).filter(x=>x.person==='Lucia'&&(x.status==='Da pagare'||x.status==='Parzialmente pagata'));
 const personal=items.filter(x=>x.kind!=='Debito').reduce((a,x)=>a+x.amount,0),debt=items.filter(x=>x.kind==='Debito').reduce((a,x)=>a+x.amount,0);
 $('form').querySelector('.dlg-actions').style.display='none';$('dlgTitle').textContent='Dettaglio quota Lucia';$('dlgTitle').removeAttribute('autofocus');
 $('body').innerHTML=`<div class="card"><div class="meta">${esc(new Date(m+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'}))}</div><div class="row"><span>Quota personale</span><b>${euro(personal)}</b></div><div class="meta">Ordini, rate e spese personali</div><div class="row" style="margin-top:14px"><span>Quota SOGET e Comune</span><b>${euro(debt)}</b></div><div class="meta">Rate delle cartelle ancora da pagare</div><hr><div class="row"><b>Totale quota Lucia</b><b>${euro(personal+debt)}</b></div></div><div class="actions"><button type="button" onclick="dlg.close();go('debtsPage')">Apri SOGET e Comune</button><button type="button" class="secondary" onclick="dlg.close()">Chiudi</button></div>`;
 $('dlg').showModal();
}
function teresaMonthData(m){
 const rows=(db.teresa||[]).filter(x=>teresaDueDate(x).slice(0,7)===m);
 const cents=n=>Math.max(0,Math.round((Number(n)||0)*100));
 const luciaDue=rows.reduce((s,x)=>s+(!x.paidLucia?cents(x.lucia):0),0)/100;
 const mammaDue=rows.reduce((s,x)=>s+(!x.paidMamma?cents(x.mamma):0),0)/100;
 const luciaPaid=rows.reduce((s,x)=>s+(x.paidLucia?cents(x.lucia):0),0)/100;
 const mammaPaid=rows.reduce((s,x)=>s+(x.paidMamma?cents(x.mamma):0),0)/100;
 const openRows=rows.filter(x=>(!x.paidLucia&&cents(x.lucia)>0)||(!x.paidMamma&&cents(x.mamma)>0));
 const dueDates=[...new Set(openRows.map(teresaDueDate))].sort();
 return {rows,luciaDue,mammaDue,luciaPaid,mammaPaid,totalDue:luciaDue+mammaDue,totalPaid:luciaPaid+mammaPaid,dueDates,nextDue:dueDates[0]||''};
}
function renderTeresa(){
 const homeMonth=$('month')?.value||today().slice(0,7),all=db.teresa||[],monthSelect=$('teresaMonth');
 if(monthSelect){
  const chosen=monthSelect.value||homeMonth;
  const months=[...new Set([homeMonth,...all.map(x=>teresaDueDate(x).slice(0,7)).filter(Boolean)])].sort().reverse();
  monthSelect.innerHTML=months.map(v=>`<option value="${v}">${esc(new Date(v+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'}))}</option>`).join('');
  monthSelect.value=months.includes(chosen)?chosen:homeMonth;
 }
 const homeData=teresaMonthData(homeMonth),m=monthSelect?.value||homeMonth,d=teresaMonthData(m);
 const outstandingLucia=all.reduce((s,x)=>s+(!x.paidLucia?Number(x.lucia)||0:0),0),outstandingMamma=all.reduce((s,x)=>s+(!x.paidMamma?Number(x.mamma)||0:0),0);
 const monthLabel=new Date(m+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'}),dueLabel=d.nextDue?formatOrderDate(d.nextDue):'Nessuna scadenza aperta';
 const homeCard=$('teresaHome');
 if(homeCard)homeCard.innerHTML=`<div class="card teresa-home-card"><div class="row"><b>Conto Teresa</b><span class="pill ${homeData.totalDue?'orange':'green'}">${homeData.rows.length} movimenti</span></div><div class="teresa-home-total">${euro(homeData.totalDue)}</div><div class="grid"><div class="metric"><small>Quota Lucia</small><b>${euro(homeData.luciaDue)}</b></div><div class="metric"><small>Quota Mamma</small><b>${euro(homeData.mammaDue)}</b></div></div><div class="meta">Da saldare entro: ${homeData.nextDue?esc(formatOrderDate(homeData.nextDue)):'—'} · ${esc(new Date(homeMonth+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'}))}</div><div class="actions"><button class="full" onclick="go('teresa')">Apri conto Teresa →</button></div></div>`;
 const page=$('teresaSummary');if(!page)return;
 page.innerHTML=`<div class="card teresa-month-card"><div class="row"><b>Riepilogo ${esc(monthLabel)}</b><span class="pill ${d.totalDue?'orange':'green'}">${d.rows.length} acquisti</span></div><div class="grid teresa-people"><div><small>Da dare Lucia</small><b>${euro(d.luciaDue)}</b><div class="meta">Già saldato: ${euro(d.luciaPaid)}</div></div><div><small>Da dare Mamma</small><b>${euro(d.mammaDue)}</b><div class="meta">Già saldato: ${euro(d.mammaPaid)}</div></div></div><div class="teresa-total-line"><span>Totale ancora da saldare</span><b>${euro(d.totalDue)}</b></div><div class="meta">Scadenza del saldo: <b>${esc(dueLabel)}</b></div><div class="meta">Totale già saldato sugli acquisti in scadenza nel mese: ${euro(d.totalPaid)}</div><div class="actions"><button ${d.luciaDue<=0?'class="secondary"':''} onclick="settleTeresaMonth('Lucia')">${d.luciaDue>0?'Segna saldo Lucia':'Riapri saldo Lucia'}</button><button ${d.mammaDue<=0?'class="secondary"':''} onclick="settleTeresaMonth('Mamma')">${d.mammaDue>0?'Segna saldo Mamma':'Riapri saldo Mamma'}</button></div></div><div class="card teresa-overall"><b>Situazione complessiva aperta</b><div class="grid"><div><small>Residuo Lucia</small><strong>${euro(outstandingLucia)}</strong></div><div><small>Residuo Mamma</small><strong>${euro(outstandingMamma)}</strong></div></div><div class="teresa-total-line"><span>Totale ancora da saldare</span><strong>${euro(outstandingLucia+outstandingMamma)}</strong></div></div>`;
 $('teresaList').innerHTML=d.rows.length?d.rows.slice().sort((a,b)=>teresaDueDate(a).localeCompare(teresaDueDate(b))||(a.date||'').localeCompare(b.date||'')).map(x=>`<div class="card teresa-movement"><div class="row"><b>${esc(x.description)}</b><span class="pill">${esc(x.category||'Altro')}</span></div><div class="meta">Acquisto: ${esc(formatOrderDate(x.date))} · Da saldare entro: <b>${esc(formatOrderDate(teresaDueDate(x)))}</b></div><div class="teresa-split-row"><div><b>Lucia</b><div class="meta">${x.paidLucia?'Saldato'+(x.paidDateLucia?' il '+esc(formatOrderDate(x.paidDateLucia)):''):'Da saldare'}</div></div><b>${euro(x.lucia)}</b></div><div class="actions"><button onclick="toggleTeresa('${x.id}','Lucia')">${x.paidLucia?'Riapri quota Lucia':'Segna saldata · Lucia'}</button></div><div class="teresa-split-row"><div><b>Mamma</b><div class="meta">${x.paidMamma?'Saldato'+(x.paidDateMamma?' il '+esc(formatOrderDate(x.paidDateMamma)):''):'Da saldare'}</div></div><b>${euro(x.mamma)}</b></div><div class="actions"><button onclick="toggleTeresa('${x.id}','Mamma')">${x.paidMamma?'Riapri quota Mamma':'Segna saldata · Mamma'}</button><button class="secondary" onclick="editTeresa('${x.id}')">Modifica</button><button class="secondary" onclick="remove('teresa','${x.id}')">Elimina</button></div>${x.notes?`<div class="meta">${esc(x.notes)}</div>`:''}</div>`).join(''):'<div class="empty">Nessun acquisto registrato per questo mese.</div>';
}
function settleTeresaMonth(person){
 const m=$('teresaMonth')?.value||$('month').value,key=person==='Lucia'?'paidLucia':'paidMamma',dateKey=person==='Lucia'?'paidDateLucia':'paidDateMamma';
 const rows=(db.teresa||[]).filter(x=>teresaDueDate(x).slice(0,7)===m);
 const hasOpen=rows.some(x=>!x[key]&&Number(person==='Lucia'?x.lucia:x.mamma)>0);
 if(hasOpen){if(!confirm(`Segnare come saldata tutta la quota di ${person} per ${new Date(m+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'})}?`))return;rows.forEach(x=>{if(Number(person==='Lucia'?x.lucia:x.mamma)>0){x[key]=true;x[dateKey]=today()}})}
 else {if(!confirm(`Riaprire tutte le quote di ${person} per questo mese?`))return;rows.forEach(x=>{x[key]=false;x[dateKey]=''})}
 save();
}
function newTeresaEntry(){
 openForm('Nuovo movimento · Teresa',`<label>Descrizione acquisto</label><input name="description" required placeholder="Es. Sigarette Lucia, acqua, prodotti vari"><label>Categoria</label><select name="category">${opts(['Sigarette','Acqua','Alimentari','Prodotti casa','Altro'],'Sigarette')}</select><div class="formgrid"><div><label>Data acquisto</label><input name="date" type="date" value="${today()}" required></div><div><label>Importo totale (€)</label><input id="teresaTotal" name="total" type="number" min="0.01" step="0.01" required></div></div><label>Data entro cui saldare</label><input id="teresaDueDate" name="dueDate" type="date" value="${teresaDefaultDueDate(today())}" required><p class="muted">Preimpostata all’ultimo giorno del mese di acquisto; puoi modificarla.</p><label>Ripartizione</label><select id="teresaSplit" name="split"><option value="equal">Dividi a metà</option><option value="custom">Quote personalizzate</option></select><label>Quota Lucia (€)</label><input id="teresaLucia" name="lucia" type="number" min="0" step="0.01" value="0" readonly><p id="teresaSplitHint" class="muted">La quota di Mamma verrà calcolata automaticamente come differenza.</p><label>Note (facoltative)</label><input name="notes" placeholder="Dettagli aggiuntivi">`,d=>{
  const total=Math.round(Number(d.total)*100),lucia=d.split==='equal'?Math.round(total/2):Math.round(Number(d.lucia)*100),mamma=total-lucia;
  if(!d.description?.trim()||!d.date||!Number.isFinite(total)||total<=0||!Number.isFinite(lucia)||lucia<0||mamma<0){alert('Controlla descrizione, data, importo e quota di Lucia. La quota di Lucia non può superare il totale.');return false}
  db.teresa.push({id:uid(),date:d.date,dueDate:d.dueDate,description:d.description.trim(),category:d.category||'Altro',total:total/100,lucia:lucia/100,mamma:mamma/100,paidLucia:false,paidMamma:false,paidDateLucia:'',paidDateMamma:'',notes:d.notes||''});
  return true;
 });
 const total=$('teresaTotal'),split=$('teresaSplit'),lucia=$('teresaLucia'),hint=$('teresaSplitHint');
 const purchaseDate=$('body').querySelector('input[name="date"]'),dueDate=$('teresaDueDate');let dueManuallyChanged=false;dueDate.addEventListener('change',()=>dueManuallyChanged=true);purchaseDate.addEventListener('change',()=>{if(!dueManuallyChanged)dueDate.value=teresaDefaultDueDate(purchaseDate.value)});
 const sync=()=>{let cents=Math.max(0,Math.round((Number(total.value)||0)*100));if(split.value==='equal'){let l=Math.round(cents/2);lucia.value=(l/100).toFixed(2);lucia.readOnly=true;hint.textContent=`Lucia ${euro(l/100)} · Mamma ${euro((cents-l)/100)}.`}else{lucia.readOnly=false;let l=Math.round((Number(lucia.value)||0)*100),rest=cents-l;hint.textContent=rest>=0?`Mamma: ${euro(rest/100)} (completa automaticamente il totale).`:'La quota di Lucia supera il totale: correggi l’importo.'}};
 total.addEventListener('input',sync);split.addEventListener('change',sync);lucia.addEventListener('input',sync);sync();
}
function editTeresa(id){
 const x=db.teresa.find(v=>v.id===id);if(!x)return;
 openForm('Modifica movimento · Teresa',`<label>Descrizione</label><input name="description" value="${esc(x.description)}" required><label>Categoria</label><select name="category">${opts(['Sigarette','Acqua','Alimentari','Prodotti casa','Altro'],x.category||'Altro')}</select><label>Data acquisto</label><input name="date" type="date" value="${x.date}" required><label>Data entro cui saldare</label><input name="dueDate" type="date" value="${teresaDueDate(x)}" required><label>Importo totale (€)</label><input name="total" type="number" min="0.01" step="0.01" value="${x.total}" required><label>Quota Lucia (€)</label><input name="lucia" type="number" min="0" step="0.01" value="${x.lucia}" required><label>Quota Mamma (€)</label><input name="mamma" type="number" min="0" step="0.01" value="${x.mamma}" required><label>Note</label><input name="notes" value="${esc(x.notes||'')}">`,d=>{
  let t=Math.round(Number(d.total)*100),l=Math.round(Number(d.lucia)*100),ma=Math.round(Number(d.mamma)*100);if(t!==l+ma||l<0||ma<0){alert('Le quote di Lucia e Mamma devono coincidere esattamente con il totale.');return false}
  Object.assign(x,{description:d.description,category:d.category,date:d.date,dueDate:d.dueDate,total:t/100,lucia:l/100,mamma:ma/100,notes:d.notes||''});
 });
}
function toggleTeresa(id,person){const x=db.teresa.find(v=>v.id===id);if(!x)return;const key=person==='Lucia'?'paidLucia':'paidMamma',dateKey=person==='Lucia'?'paidDateLucia':'paidDateMamma';x[key]=!x[key];x[dateKey]=x[key]?today():'';save()}
function itemHTML(x){let dateText=x.kind==='Conto Teresa'?'Scadenza saldo '+esc(formatOrderDate(x.date)):x.dueDate&&x.dueDate!==x.date?'Pagamento previsto '+esc(formatOrderDate(x.date))+' · Scadenza '+esc(formatOrderDate(x.dueDate)):esc(formatOrderDate(x.date||x.due));return `<div class="row"><div><div class="itemtitle">${esc(x.name||x.label)}</div><div class="meta">${dateText} · ${esc(x.person)} · ${esc(x.kind||'')}</div></div><div style="text-align:right"><div class="amount">${euro(x.amount)}</div><span class="pill ${x.status==='Pagata'?'green':x.status==='Prevista'?'':x.status==='Parzialmente pagata'?'orange':'orange'}">${esc(x.status)}</span></div></div>`}
function remove(k,id){if(confirm('Eliminare questo elemento?')){if(k==='orders'){db.rates=db.rates.filter(x=>x.orderId!==id)}if(k==='debts'){/* all installments are nested and removed with the plan */}db[k]=db[k].filter(x=>x.id!==id);save()}}
function toggle(k,id){
 let x=db[k].find(x=>x.id===id);
 if(k==='expenses'){
   if(x.status==='Pagata'){x.payments=[];x.status='Da pagare';x.paidDate='';}
   else {x.payments=[...(Array.isArray(x.payments)?x.payments:[]),{id:uid(),amount:expenseRemaining(x),date:today(),note:'Saldo'}];x.status='Pagata';x.paidDate=today();}
 }else{x.status=x.status==='Pagata'?'Da pagare':'Pagata';x.paidDate=x.status==='Pagata'?today():'';}
 if(k==='rates'&&x.orderId)autoSplitFutureInstallments(x.orderId);
 save();
}

function orderPayableTotal(o){let total=Number(o.total)||0,fee=Number(o.fee)||0;return Math.round((total+(o.feeIncluded?0:fee))*100)/100}
function rateLateFee(r){return Math.max(0,Number(r.lateFee)||0)}
function ratePayable(r){return Math.round((Number(r.amount||0)+rateLateFee(r))*100)/100}
function subtractDaysISO(iso,days){if(!iso)return '';let d=new Date(iso+'T12:00:00');d.setDate(d.getDate()-Math.max(0,Number(days)||0));return dateLocal(d)}
function ratePlanningDate(r){return r.paymentDate||r.due||''}

function autoSplitFutureInstallments(orderId){
 const order=db.orders.find(o=>o.id===orderId);
 if(!order)return;
 const related=db.rates.filter(r=>r.orderId===orderId);
 const groups=new Map();
 related.forEach(r=>{
   const key=String(r.number||'')+'|'+String(r.due||'');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(r);
 });
 const paidShared=[...groups.values()].filter(g=>
   g.length>=2&&g.every(r=>r.status==='Pagata')&&
   g.filter(r=>Math.round(Number(r.amount||0)*100)>0).length>=2
 );
 if(!paidShared.length)return;
 const totals={};
 paidShared.forEach(g=>g.forEach(r=>{
   const person=String(r.person||'').trim();
   const cents=Math.max(0,Math.round(Number(r.amount||0)*100));
   if(person&&person!=='Da definire'&&cents)totals[person]=(totals[person]||0)+cents;
 }));
 const people=Object.keys(totals).filter(p=>totals[p]>0).sort();
 const weightTotal=people.reduce((s,p)=>s+totals[p],0);
 if(people.length<2||!weightTotal)return;
 const weights=Object.fromEntries(people.map(p=>[p,totals[p]/weightTotal]));
 order.splitAuto={weights,basisInstallments:paidShared.map(g=>String(g[0].number||'')).filter(Boolean)};
 const allocate=(cents)=>{
   const parts=people.map(person=>{
     const raw=cents*totals[person]/weightTotal;
     const floor=Math.floor(raw);
     return {person,cents:floor,remainder:raw-floor};
   });
   let remaining=cents-parts.reduce((s,x)=>s+x.cents,0);
   parts.slice().sort((a,b)=>b.remainder-a.remainder||a.person.localeCompare(b.person)).slice(0,remaining).forEach(x=>{
     const target=parts.find(y=>y.person===x.person);
     target.cents++;
   });
   return parts;
 };
 [...groups.values()].forEach(g=>{
   if(g.every(r=>r.status==='Pagata'))return;
   // Do not rewrite an installment once any individual share has been paid.
   if(g.some(r=>r.status==='Pagata'))return;
   const baseCents=g.reduce((s,r)=>s+Math.max(0,Math.round(Number(r.amount||0)*100)),0);
   if(baseCents<=0)return;
   const lateCents=g.reduce((s,r)=>s+Math.max(0,Math.round(rateLateFee(r)*100)),0);
   const template=g[0],groupId=template.groupId||uid();
   const amounts=allocate(baseCents),lateParts=allocate(lateCents);
   const replacement=amounts.map((part,i)=>({
     ...template,
     id:uid(),
     groupId,
     person:part.person,
     amount:part.cents/100,
     lateFee:(lateParts[i]?.cents||0)/100,
     status:'Da pagare',
     paidDate:''
   }));
   const ids=new Set(g.map(r=>r.id));
   db.rates=db.rates.filter(r=>!ids.has(r.id));
   db.rates.push(...replacement);
 });
}

function formatOrderDate(value){if(!value)return 'Data non indicata';let d=new Date(value+'T12:00:00');return Number.isNaN(d.getTime())?String(value):d.toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'})}
function newOrder(){
 openForm('Nuovo ordine Scalapay',`<label>Negozio</label><input name="store" required placeholder="Es. Zalando, MD, OVS"><div class="formgrid"><div><label>Account intestatario</label><select name="account">${opts(['Mio','Mamma','Enzo'],'Mio')}</select></div><div><label>Data acquisto</label><input name="date" type="date" value="${today()}"></div></div><label>Codice ordine / riferimento</label><input name="code" placeholder="Es. #OS26E1A00GK9"><label>Modalità di acquisto</label><select name="channel">${opts(['Online','Negozio fisico'],'Online')}</select><label>Importo ordine (€)</label><input name="total" type="number" step=".01" min=".01" required><label>Commissioni di servizio (€) · facoltative</label><input name="fee" type="number" step=".01" min="0" value="0"><label class="checkline"><input type="checkbox" name="feeIncluded"> Commissioni già incluse nell'importo indicato</label><label>Note</label><input name="notes">`,d=>db.orders.push({...d,id:uid(),total:+d.total,fee:+(d.fee||0),feeIncluded:d.feeIncluded==='on',channel:d.channel||'Online'}))
}
function editOrder(id){
 let o=db.orders.find(x=>x.id===id);
 openForm('Modifica ordine',`<label>Negozio</label><input name="store" value="${esc(o.store)}" required><div class="formgrid"><div><label>Account</label><select name="account">${opts(['Mio','Mamma','Enzo'],o.account)}</select></div><div><label>Data</label><input name="date" type="date" value="${o.date||''}"></div></div><label>Codice ordine / riferimento</label><input name="code" value="${esc(o.code||'')}" placeholder="Codice ordine"><label>Modalità di acquisto</label><select name="channel">${opts(['Online','Negozio fisico'],o.channel||'Online')}</select><label>Importo ordine (€)</label><input name="total" type="number" step=".01" min=".01" value="${o.total}" required><label>Commissioni di servizio (€)</label><input name="fee" type="number" step=".01" min="0" value="${Number(o.fee)||0}"><label class="checkline"><input type="checkbox" name="feeIncluded" ${o.feeIncluded?'checked':''}> Commissioni già incluse nell'importo indicato</label><label>Note</label><input name="notes" value="${esc(o.notes||'')}">`,d=>Object.assign(o,{...d,total:+d.total,fee:+(d.fee||0),feeIncluded:d.feeIncluded==='on',channel:d.channel||'Online'}))
}
function showOrderDetail(id,preserveScroll=false){
 const detailScroll=preserveScroll?$('body').scrollTop:0;
 const o=db.orders.find(x=>x.id===id);if(!o)return;
 const related=db.rates.filter(r=>r.orderId===id).sort((a,b)=>ratePlanningDate(a).localeCompare(ratePlanningDate(b)));
 const groups=new Map();
 related.forEach(r=>{let key=(r.number||'')+'|'+(r.due||'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)});
 const installments=[...groups.values()].sort((a,b)=>ratePlanningDate(a[0]).localeCompare(ratePlanningDate(b[0])));
 const paidBase=related.filter(r=>r.status==='Pagata').reduce((a,r)=>a+Number(r.amount),0);
 const lateFees=related.reduce((a,r)=>a+rateLateFee(r),0);
 const unpaidLate=related.filter(r=>r.status!=='Pagata').reduce((a,r)=>a+rateLateFee(r),0);
 const remaining=Math.max(0,orderPayableTotal(o)-paidBase)+unpaidLate;
 const dateLabel=v=>v?new Date(v+'T12:00:00').toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'}):'Data non indicata';
 const fee=Number(o.fee)||0;
 $('form').querySelector('.dlg-actions').style.display='none';$('dlgTitle').textContent='Dettaglio ordine';$('dlgTitle').setAttribute('tabindex','-1');$('dlgTitle').setAttribute('autofocus','');
 $('body').innerHTML=`<div class="order-detail-head"><div class="meta">${esc(dateLabel(o.date))}${o.code?' · '+esc(o.code):''}</div><div class="order-detail-total">${euro(orderPayableTotal(o))}</div><div class="meta">${esc(o.store)} · Intestatario: ${esc(o.account)}</div><div class="detail-tags"><span class="pill">${esc(o.channel||'Online')}</span><span class="pill">${o.feeIncluded?'Commissioni incluse':'Commissioni escluse'}</span></div></div><div class="detail-summary"><div><span>Rate totali</span><b>${installments.length}</b></div><div><span>Rate pagate</span><b>${installments.filter(g=>g.every(x=>x.status==='Pagata')).length}</b></div><div><span>Rate residue</span><b>${installments.filter(g=>g.some(x=>x.status!=='Pagata')).length}</b></div><div><span>Residuo da pagare</span><b>${euro(remaining)}</b></div></div><div class="detail-meta"><div><span>Commissioni di servizio ordine</span><b>${euro(fee)}</b></div><div><span>Commissioni per ritardo sulle rate</span><b>${euro(lateFees)}</b></div><div><span>Modalità</span><b>${esc(o.channel||'Online')}</b></div>${o.notes?`<div><span>Note</span><b>${esc(o.notes)}</b></div>`:''}${o.splitAuto?.weights?`<div><span>Ripartizione automatica calcolata sulle rate pagate</span><b>${Object.entries(o.splitAuto.weights).map(([p,w])=>esc(p)+' '+(w*100).toLocaleString('it-IT',{maximumFractionDigits:2})+'%').join(' · ')}</b></div>`:''}</div><h3 class="detail-section-title">Piano dei pagamenti</h3>${installments.length?installments.map((g,i)=>{let base=g.reduce((a,x)=>a+Number(x.amount),0),late=g.reduce((a,x)=>a+rateLateFee(x),0),sum=g.reduce((a,x)=>a+ratePayable(x),0),done=g.every(x=>x.status==='Pagata'),num=String(g[0].number||('Rata '+(i+1))),due=String(g[0].due||'');return `<div class="detail-installment"><div class="row"><div><div class="meta">Pagamento previsto: ${esc(dateLabel(g[0].paymentDate||g[0].due))}</div><div class="meta">Scadenza: ${esc(dateLabel(g[0].due))}</div><b>${esc(num)}</b></div><span class="pill ${done?'green':'orange'}">${done?'Pagata':'Da pagare'}</span></div><div class="amount">${euro(sum)}</div><div class="detail-share"><span>Importo rata</span><b>${euro(base)}</b></div><div class="detail-share"><span>Commissione per ritardo</span><b>${euro(late)}</b></div><div class="detail-payment-control"><label for="paydate-${esc(g[0].id)}">Data prevista di pagamento</label><input id="paydate-${esc(g[0].id)}" type="date" value="${esc(g[0].paymentDate||g[0].due||'')}" onchange="changePaymentDate('${o.id}','${encodeURIComponent(num)}','${encodeURIComponent(due)}',this.value)"><p class="meta">La data scelta determina il mese in cui la rata compare nel riepilogo delle uscite. La scadenza ufficiale non cambia.</p></div>${g.map(x=>`<div class="detail-share"><span>${esc(x.person)} · ${x.status==='Pagata'?'Pagata':'Da pagare'}</span><b>${euro(ratePayable(x))}</b></div>`).join('')}<div class="actions"><button type="button" class="secondary" onclick="dlg.close();setLateFee('${o.id}','${encodeURIComponent(num)}','${due}')">${late?'Modifica commissione':'Aggiungi commissione ritardo'}</button></div></div>`}).join(''):'<div class="empty">Nessuna rata collegata a questo ordine. Usa «Genera rate» o «＋ Rata» per aggiungere il piano.</div>'}<div class="detail-footer"><button type="button" class="secondary" onclick="dlg.close()">Chiudi</button><button type="button" onclick="dlg.close();generate('${o.id}')">Genera rate</button><button type="button" class="secondary" onclick="dlg.close();newRate('${o.id}')">＋ Rata</button><button type="button" class="secondary" onclick="dlg.close();editOrder('${o.id}')">Modifica ordine</button></div>`;
 if(!$('dlg').open)$('dlg').showModal();$('body').scrollTop=detailScroll;
}
function changePaymentDate(orderId,encodedNumber,encodedDue,value){
 const number=decodeURIComponent(encodedNumber),due=decodeURIComponent(encodedDue);
 const group=db.rates.filter(r=>r.orderId===orderId&&String(r.number||'')===number&&String(r.due||'')===due);
 if(!group.length)return;
 if(value && !/^\d{4}-\d{2}-\d{2}$/.test(value)){alert('Inserisci una data valida.');showOrderDetail(orderId);return;}
 group.forEach(r=>{r.paymentDate=value||'';});
 save();
 showOrderDetail(orderId,true);
}
function setLateFee(orderId,encodedNumber,due){
 const number=decodeURIComponent(encodedNumber),group=db.rates.filter(r=>r.orderId===orderId&&String(r.number||'')===number&&String(r.due||'')===due);
 if(!group.length)return;
 const current=group.reduce((s,r)=>s+rateLateFee(r),0);
 openForm('Commissione per ritardo',`<div class="notice">Inserisci l'eventuale commissione applicata per il pagamento in ritardo di questa rata. L'importo verrà aggiunto alla rata e ripartito automaticamente tra le quote individuali.</div><label>Commissione complessiva (€)</label><input name="fee" type="number" min="0" step=".01" value="${current.toFixed(2)}" required><p class="muted">Puoi inserire 0,00 € per eliminare la commissione.</p>`,d=>{
  const cents=Math.max(0,Math.round((Number(String(d.fee).replace(',','.'))||0)*100));
  const weights=group.map(r=>Math.max(0,Math.round(Number(r.amount||0)*100))),total=weights.reduce((a,b)=>a+b,0);
  let allocated=0;
  group.forEach((r,i)=>{
   let part=i===group.length-1?cents-allocated:(total?Math.floor(cents*weights[i]/total):i===0?cents:0);
   allocated+=part;r.lateFee=part/100;
  });
 });
}
function newRate(orderId=''){
 let o=db.orders.find(x=>x.id===orderId);
 openForm('Nuova rata',`<label>Ordine collegato</label><select name="orderId"><option value="">Nessuno / altra rata</option>${db.orders.map(x=>`<option value="${x.id}" ${x.id===orderId?'selected':''}>${esc(x.store)} · ${esc(x.account)}</option>`).join('')}</select><label>Descrizione</label><input name="label" value="${esc(o?.store||'')}" required><label>Importo complessivo della rata (€)</label><input id="splitTotal" name="amount" type="number" step=".01" min=".01" required><label>Numero rata</label><input name="number" placeholder="1 di 3"><label>Scadenza ufficiale</label><input id="rateDue" name="due" type="date" required><label>Data prevista di pagamento</label><input name="paymentDate" type="date"><p class="muted">Se paghi prima della scadenza, inserisci qui la data in cui prevedi di pagare. La rata verrà conteggiata nel mese del pagamento previsto.</p><label>Account intestatario</label><select name="account">${opts(['Mio','Mamma','Enzo'],o?.account||'Mio')}</select><div class="notice">Puoi assegnare tutta la rata a una persona oppure dividerla tra più persone. La somma delle quote deve corrispondere all'importo complessivo.</div><label>Quote individuali (€)</label><div class="formgrid"><div><label>Lucia</label><input id="shareLucia" name="shareLucia" type="number" step=".01" min="0" value="0"></div><div><label>Mamma</label><input id="shareMamma" name="shareMamma" type="number" step=".01" min="0" value="0"></div><div><label>Enzo</label><input id="shareEnzo" name="shareEnzo" type="number" step=".01" min="0" value="0"></div></div><div id="splitCheck" class="notice">Inserisci importo e quote. La somma delle quote deve coincidere.</div><label>Stato iniziale</label><select name="status">${opts(['Da pagare','Pagata'],'Da pagare')}</select>`,
 d=>{
   const toCents=value=>{const n=Number(String(value??'').trim().replace(',','.'));return Number.isFinite(n)?Math.round(n*100):0};
   const total=toCents(d.amount);
   const parts=PEOPLE.map(person=>{
     const field=document.getElementById('share'+person);
     return {person,cents:toCents(field?.value)};
   }).filter(part=>part.cents>0);
   const sum=parts.reduce((acc,part)=>acc+part.cents,0);
   const check=document.getElementById('splitCheck');
   if(total<=0||parts.length===0||sum!==total){
     if(check){
       check.textContent=parts.length===0?'Inserisci la quota di almeno una persona.':`Le quote inserite (${euro(sum/100)}) devono corrispondere al totale (${euro(total/100)}).`;
       check.style.background='#fff2df';check.style.color='#a56813';
       check.scrollIntoView({block:'nearest',behavior:'smooth'});
     }
     return false;
   }
   const groupId=uid();
   parts.forEach(part=>db.rates.push({id:uid(),groupId,orderId:d.orderId||'',label:d.label,amount:part.cents/100,number:d.number,person:part.person,account:d.account,due:d.due,paymentDate:d.paymentDate||d.due,status:d.status,paidDate:d.status==='Pagata'?today():''}));
 });
 const cents=value=>{let n=Number(String(value??'').trim().replace(',','.'));return Number.isFinite(n)?Math.round(n*100):0};
 const update=()=>{let t=cents($('splitTotal').value),q=PEOPLE.reduce((a,p)=>a+cents($('share'+p).value),0),el=$('splitCheck');el.textContent=`Quote inserite: ${euro(q/100)} su ${euro(t/100)}.`;el.style.background=q===t&&t>0?'#e5f4ee':'#fff2df';el.style.color=q===t&&t>0?'#218467':'#a56813';el.dataset.valid=String(q===t&&t>0)};
 ['splitTotal',...PEOPLE.map(p=>'share'+p)].forEach(id=>$(id).addEventListener('input',update));
}
function generate(id){let o=db.orders.find(x=>x.id===id);if(db.rates.some(r=>r.orderId===id)){alert('Questo ordine ha già delle rate registrate. Modifica le rate esistenti per evitare duplicati.');return}openForm('Genera piano rate',`<div class="notice">L'importo viene suddiviso in parti uguali al centesimo. Dopo la creazione puoi modificare ogni pagatore e scadenza.</div><label>Numero rate</label><input name="count" type="number" min="1" max="36" value="3" required><label>Prima scadenza</label><input name="first" type="date" value="${today()}" required><label>Intervallo tra le scadenze (giorni)</label><input name="days" type="number" min="1" value="30" required><label>Anticipo pagamento previsto (giorni)</label><input name="leadDays" type="number" min="0" max="60" value="8" required><p class="muted">Esempio: scadenza 6 gennaio e anticipo 8 giorni = pagamento previsto 29 dicembre.</p><label>Pagatore iniziale</label>${personSelect('Da definire')}`,d=>{let n=Math.max(1,Math.min(36,+d.count)),c=Math.round(orderPayableTotal(o)*100),q=Math.floor(c/n),rem=c-q*n;for(let i=0;i<n;i++){let dt=new Date(d.first+'T12:00:00');dt.setDate(dt.getDate()+i*+d.days);db.rates.push({id:uid(),orderId:o.id,label:o.store+' · rata '+(i+1)+'/'+n,amount:(q+(i<rem?1:0))/100,number:(i+1)+' di '+n,person:d.person,account:o.account,due:dateLocal(dt),paymentDate:subtractDaysISO(dateLocal(dt),d.leadDays),status:'Da pagare'})}})}
function editRate(id){let r=db.rates.find(x=>x.id===id);openForm('Modifica rata',`<label>Descrizione</label><input name="label" value="${esc(r.label)}" required><label>Importo</label><input name="amount" type="number" step=".01" value="${r.amount}" required><label>Numero rata</label><input name="number" value="${esc(r.number||'')}"><label>Pagatore</label>${personSelect(r.person)}<label>Account intestatario</label><select name="account">${opts(['Mio','Mamma','Enzo'],r.account)}</select><label>Scadenza ufficiale</label><input name="due" type="date" value="${r.due}" required><label>Stato</label><select name="status">${opts(['Da pagare','Pagata'],r.status)}</select>`,d=>Object.assign(r,{...d,amount:+d.amount,paidDate:d.status==='Pagata'?(r.paidDate||today()):''}))}
function newDebt(){
 openForm('Nuovo piano SOGET / Comune',`<label>Ente</label><select name="category">${opts(['SOGET','Comune'],'SOGET')}</select><label>Descrizione / riferimento</label><input name="name" required placeholder="Es. TARI 2026"><label>Importo complessivo (€)</label><input name="total" type="number" min=".01" step=".01" required><label>Numero rate</label><input name="count" type="number" min="1" max="120" value="4" required><label>Prima scadenza</label><input name="first" type="date" required><label>Intervallo (giorni)</label><input name="days" type="number" min="1" value="30" required><div class="notice">Ripartizione di ogni rata tra te e tuo padre. La quota di Papà sarà calcolata automaticamente come differenza.</div><label>Priorità</label><select name="priority">${opts(['Normale','Media','Alta','Urgente'],'Normale')}</select><label>Quota Lucia (%)</label><input name="luciaPct" type="number" min="0" max="100" step="0.01" placeholder="Es. 40" required><p class="muted">Papà coprirà la percentuale restante. Potrai modificare le quote di ogni singola rata.</p>`,
 d=>{
   let n=Math.max(1,Math.min(120,+d.count)),c=Math.round(+d.total*100),q=Math.floor(c/n),rem=c-q*n,pct=Math.max(0,Math.min(100,+d.luciaPct))/100,ins=[];
   for(let i=0;i<n;i++){let cents=q+(i<rem?1:0),lucia=Math.round(cents*pct),dt=new Date(d.first+'T12:00:00');dt.setDate(dt.getDate()+i*+d.days);ins.push({id:uid(),amount:cents/100,due:dateLocal(dt),person:'Condivisa',shares:{Lucia:lucia/100,'Papà':(cents-lucia)/100},status:'Da pagare'})}
   db.debts.push({id:uid(),category:d.category,name:d.name,priority:d.priority||'Normale',total:c/100,installments:ins});
 });
}

function debtShareStatus(r,person){return r.shareStatus?.[person]||(r.status||'Da pagare')}
function autoSplitDebtFutureInstallments(debtId){
 const d=db.debts.find(x=>x.id===debtId);if(!d)return;
 const basis=d.installments.filter(r=>{
   const shares=r.shares||{};
   const active=['Lucia','Papà'].filter(p=>Math.round(Number(shares[p]||0)*100)>0);
   return active.length>0&&active.every(p=>debtShareStatus(r,p)==='Pagata');
 });
 if(!basis.length)return;
 const totals={Lucia:0,'Papà':0};
 basis.forEach(r=>['Lucia','Papà'].forEach(p=>totals[p]+=Math.max(0,Math.round(Number(r.shares?.[p]||0)*100))));
 const denominator=totals.Lucia+totals['Papà'];if(denominator<=0)return;
 d.splitAuto={weights:{Lucia:totals.Lucia/denominator,'Papà':totals['Papà']/denominator},basisInstallments:basis.map(r=>r.id)};
 const allocate=cents=>{
   const parts=['Lucia','Papà'].map(person=>{const exact=cents*totals[person]/denominator;return {person,cents:Math.floor(exact),remainder:exact-Math.floor(exact)}});
   let left=cents-parts.reduce((sum,x)=>sum+x.cents,0);
   parts.slice().sort((a,b)=>b.remainder-a.remainder||a.person.localeCompare(b.person)).slice(0,left).forEach(x=>parts.find(y=>y.person===x.person).cents++);
   return Object.fromEntries(parts.map(x=>[x.person,x.cents]));
 };
 d.installments.forEach(r=>{
   if(basis.includes(r))return;
   if(r.splitManual)return;
   if(['Lucia','Papà'].some(p=>debtShareStatus(r,p)==='Pagata'))return;
   const cents=Math.max(0,Math.round(Number(r.amount||0)*100));if(!cents)return;
   const split=allocate(cents);
   r.shares={Lucia:split.Lucia/100,'Papà':split['Papà']/100};
   r.person='Condivisa';r.shareStatus={Lucia:'Da pagare','Papà':'Da pagare'};r.status='Da pagare';
 });
}
function toggleDebt(did,rid,person){
 let d=db.debts.find(x=>x.id===did);autoSplitDebtFutureInstallments(did);let r=d.installments.find(x=>x.id===rid);
 if(!r.shareStatus)r.shareStatus={Lucia:r.status||'Da pagare','Papà':r.status||'Da pagare'};
 r.shareStatus[person]=r.shareStatus[person]==='Pagata'?'Da pagare':'Pagata';
 r.status=Object.entries(r.shares||{}).filter(([p,v])=>+v>0).every(([p,v])=>debtShareStatus(r,p)==='Pagata')?'Pagata':'Da pagare';
 r.paidDate=r.status==='Pagata'?today():'';
 autoSplitDebtFutureInstallments(did);save();
}

function editDebt(id){let d=db.debts.find(x=>x.id===id);openForm('Modifica piano debito',`<label>Ente</label><select name="category">${opts(['SOGET','Comune'],d.category)}</select><label>Descrizione</label><input name="name" value="${esc(d.name)}" required><label>Priorità</label><select name="priority">${opts(['Normale','Media','Alta','Urgente'],d.priority||'Normale')}</select><label>Importo complessivo (calcolato dalle rate)</label><input value="${d.total}" disabled>`,x=>{d.category=x.category;d.name=x.name;d.priority=x.priority;d.total=d.installments.reduce((a,r)=>a+Math.round(+r.amount*100),0)/100})}
function editDebtInstallment(did,rid){
 let d=db.debts.find(x=>x.id===did),r=d.installments.find(x=>x.id===rid);
 if(!r.shares||(!Object.prototype.hasOwnProperty.call(r.shares,'Lucia')&&!Object.prototype.hasOwnProperty.call(r.shares,'Papà')))r.shares={Lucia:r.person==='Lucia'?+r.amount:0,'Papà':r.person==='Papà'?+r.amount:0};
 if(!Number.isFinite(Number(r.shares.Lucia)))r.shares.Lucia=0;
 if(!Number.isFinite(Number(r.shares['Papà'])))r.shares['Papà']=0;
 if(!r.shareStatus)r.shareStatus={Lucia:r.status||'Da pagare','Papà':r.status||'Da pagare'};
 openForm('Modifica quota SOGET / Comune',`<label>Importo totale rata (€)</label><input id="debtSplitTotal" name="total" type="number" min=".01" step=".01" value="${r.amount}" required><div class="notice">Inserisci la tua quota: quella di Papà verrà completata automaticamente con la differenza. Puoi anche modificare direttamente la quota di Papà: in quel caso verrà aggiornata la tua. Le quote modificate manualmente non saranno sovrascritte dalla ripartizione automatica delle altre rate.</div><label>Quota Lucia (€)</label><input id="debtSplitLucia" name="lucia" type="number" min="0" step=".01" value="${r.shares.Lucia||0}" required><label>Quota Papà (€)</label><input id="debtSplitPapa" name="papa" type="number" min="0" step=".01" value="${r.shares['Papà']||0}" required><p id="debtSplitFeedback" class="muted" aria-live="polite">Totale quote: ${euro((+r.shares.Lucia||0)+(+r.shares['Papà']||0))} su ${euro(r.amount)}.</p><label>Scadenza</label><input name="due" type="date" value="${r.due}" required><label>Stato quota Lucia</label><select name="statusLucia">${opts(['Da pagare','Pagata'],r.shareStatus.Lucia)}</select><label>Stato quota Papà</label><select name="statusPapa">${opts(['Da pagare','Pagata'],r.shareStatus['Papà'])}</select>`,
 x=>{let l=Math.round(Number(String(x.lucia).replace(',','.'))*100),p=Math.round(Number(String(x.papa).replace(',','.'))*100),tot=Math.round(Number(String(x.total).replace(',','.'))*100);if(!Number.isFinite(l)||!Number.isFinite(p)||l<0||p<0||tot<=0||l+p!==tot){alert('Le quote di Lucia e Papà devono sommare esattamente '+euro(tot/100)+'.');return false}r.amount=tot/100;r.shares={Lucia:l/100,'Papà':p/100};r.person='Condivisa';r.due=x.due;r.shareStatus={Lucia:x.statusLucia,'Papà':x.statusPapa};r.status=(x.statusLucia==='Pagata'&&x.statusPapa==='Pagata')?'Pagata':'Da pagare';r.paidDate=r.status==='Pagata'?(r.paidDate||today()):'';r.splitManual=true;autoSplitDebtFutureInstallments(did);});
 const totalInput=$('debtSplitTotal'),luciaInput=$('debtSplitLucia'),papaInput=$('debtSplitPapa'),feedback=$('debtSplitFeedback');
 const cents=value=>{let n=Number(String(value??'').replace(',','.'));return Number.isFinite(n)?Math.round(n*100):0};
 const money=c=>Math.max(0,c)/100;
 const display=c=>(c/100).toFixed(2);
 const updateFeedback=()=>{let t=cents(totalInput.value),l=cents(luciaInput.value),p=cents(papaInput.value),ok=t>0&&l>=0&&p>=0&&l+p===t;feedback.textContent=ok?`Ripartizione corretta: ${euro(l/100)} Lucia + ${euro(p/100)} Papà = ${euro(t/100)}.`:`Differenza da assegnare: ${euro((t-l-p)/100)}. Le quote devono coincidere con il totale.`;feedback.style.color=ok?'var(--success)':'var(--muted)'};
 const updatePapa=()=>{let t=cents(totalInput.value),l=cents(luciaInput.value);if(t>=0&&l>=0&&l<=t)papaInput.value=display(t-l);else papaInput.value='0.00';updateFeedback()};
 const updateLucia=()=>{let t=cents(totalInput.value),p=cents(papaInput.value);if(t>=0&&p>=0&&p<=t)luciaInput.value=display(t-p);else luciaInput.value='0.00';updateFeedback()};
 luciaInput.addEventListener('input',updatePapa);
 papaInput.addEventListener('input',updateLucia);
 totalInput.addEventListener('input',updatePapa);
 updateFeedback();
}
function newExpense(){openForm('Nuova spesa',`<label>Descrizione</label><input name="name" required placeholder="Es. Netflix, bolletta, spesa"><label>Categoria</label><select name="category">${opts(['Spesa quotidiana','Casa','Trasporti','Altro'],'Spesa quotidiana')}</select><div class="formgrid"><div><label>Importo totale</label><input name="total" type="number" step=".01" min="0" required></div><div><label>Quota personale</label><input name="share" type="number" step=".01" min="0" required></div></div><label>Persona</label>${personSelect('Lucia',false)}<label>Scadenza / data</label><input name="due" type="date" value="${today()}" required><label>Stato iniziale</label><select name="status">${opts(['Da pagare','Pagata'],'Da pagare')}</select>`,d=>db.expenses.push({...d,id:uid(),total:+d.total,share:+d.share,payments:d.status==='Pagata'?[{id:uid(),amount:+d.share,date:today(),note:'Saldo iniziale'}]:[],paidDate:d.status==='Pagata'?today():''}))}
function editExpense(id){let x=db.expenses.find(x=>x.id===id);openForm('Modifica spesa',`<label>Descrizione</label><input name="name" value="${esc(x.name)}" required><label>Categoria</label><input name="category" value="${esc(x.category)}"><label>Importo totale</label><input name="total" type="number" step=".01" min="0" value="${x.total}"><label>Quota personale</label><input name="share" type="number" step=".01" min="0" value="${x.share}"><div class="meta">I pagamenti già registrati vengono conservati. Se riduci la quota sotto il totale già pagato, il residuo sarà considerato zero.</div><label>Persona</label>${personSelect(x.person,false)}<label>Data</label><input name="due" type="date" value="${x.due}"><label>Stato</label><select name="status">${opts(['Da pagare','Pagata'],x.status)}</select>`,d=>{const paid=expensePaid(x);Object.assign(x,{...d,total:+d.total,share:+d.share});if(!Array.isArray(x.payments)&&x.status==='Pagata')x.payments=[{id:uid(),amount:paid,date:x.paidDate||today(),note:'Pagamento precedente'}];if(d.status==='Pagata'&&expenseRemaining(x)>0){if(!Array.isArray(x.payments))x.payments=[];x.payments.push({id:uid(),amount:expenseRemaining(x),date:today(),note:'Saldo registrato durante modifica'});}x.status=expenseStatus(x);x.paidDate=x.status==='Pagata'?(x.payments?.at(-1)?.date||today()):''})}
function newFuture(){openForm('Nuova uscita prevista',`<label>Descrizione</label><input name="name" required><label>Categoria</label><input name="category" value="Acquisto previsto"><label>Importo stimato</label><input name="share" type="number" step=".01" min="0" required><label>Persona</label>${personSelect('Lucia')}<label>Data prevista</label><input name="due" type="date" required>`,d=>db.future.push({...d,id:uid(),share:+d.share}))}
function editFuture(id){let x=db.future.find(x=>x.id===id);openForm('Modifica previsione',`<label>Descrizione</label><input name="name" value="${esc(x.name)}" required><label>Categoria</label><input name="category" value="${esc(x.category)}"><label>Importo</label><input name="share" type="number" step=".01" value="${x.share}"><label>Persona</label>${personSelect(x.person)}<label>Data</label><input name="due" type="date" value="${x.due}">`,d=>Object.assign(x,{...d,share:+d.share}))}
function renderForecast12(){
 let start=new Date();start.setDate(1);let out=[];
 for(let i=0;i<12;i++){let d=new Date(start.getFullYear(),start.getMonth()+i,1),m=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),items=allItems(m).filter(x=>x.status==='Da pagare'||x.status==='Parzialmente pagata'||x.status==='Prevista'),total=items.reduce((a,x)=>a+x.amount,0);out.push({m,total,items})}
 $('forecast12').innerHTML=out.map(x=>`<div class="card"><div class="row"><b>${new Date(x.m+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'})}</b><b>${euro(x.total)}</b></div><div class="meta">${x.items.length} uscite previste o da pagare</div>${x.items.length?x.items.map(y=>`<div class="meta">${esc(formatOrderDate(y.date))} · ${esc(y.name)} · ${esc(y.person)} · ${euro(y.amount)} · ${esc(y.status)}</div>`).join(''):'<div class="meta">Nessuna uscita registrata</div>'}</div>`).join('');
}
let selectedCalendarDay='';
function shiftMonth(delta){
 let d=new Date(($('month').value||today().slice(0,7))+'-01T12:00:00');
 d.setMonth(d.getMonth()+delta);
 $('month').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
 selectedCalendarDay='';render();renderCalendar();
}
function renderCalendar(){
 let m=$('month').value||today().slice(0,7),p=$('calPerson').value,t=$('calType').value;
 let all=allItems(m).filter(x=>(!p||x.person===p)&&(!t||x.kind===({Rate:'Rata',Debiti:'Debito',Spese:'Spesa',Previsioni:'Previsione','Conto Teresa':'Conto Teresa'}[t]))).sort((x,y)=>x.date.localeCompare(y.date));
 let [yy,mm]=m.split('-').map(Number),first=new Date(yy,mm-1,1),offset=(first.getDay()+6)%7,days=new Date(yy,mm,0).getDate(),prevDays=new Date(yy,mm-1,0).getDate();
 $('calendarMonthLabel').textContent=first.toLocaleDateString('it-IT',{month:'long',year:'numeric'});
 let cells=[];
 for(let i=0;i<42;i++){
  let dayNum,iso,inMonthFlag;
  if(i<offset){dayNum=prevDays-offset+i+1;iso=dateLocal(new Date(yy,mm-2,dayNum));inMonthFlag=false}
  else if(i>=offset+days){dayNum=i-offset-days+1;iso=dateLocal(new Date(yy,mm,dayNum));inMonthFlag=false}
  else{dayNum=i-offset+1;iso=yy+'-'+String(mm).padStart(2,'0')+'-'+String(dayNum).padStart(2,'0');inMonthFlag=true}
  let count=all.filter(x=>x.date===iso).length,cl=[inMonthFlag?'':'muted-day',iso===today()?'today':'',iso===selectedCalendarDay?'selected':''].join(' ');
  cells.push(`<button class="calendar-day ${cl}" onclick="selectCalendarDay('${inMonthFlag?iso:''}')"><span>${dayNum}</span><span class="day-dots">${count?'<i></i>'.repeat(Math.min(count,3)):''}</span></button>`);
 }
 $('calendarGrid').innerHTML='<div class="calendar-grid">'+['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(x=>`<div class="calendar-weekday">${x}</div>`).join('')+cells.join('')+'</div>';
 let shown=selectedCalendarDay?all.filter(x=>x.date===selectedCalendarDay):all;
 $('agendaTitle').textContent=selectedCalendarDay?'Scadenze del '+formatOrderDate(selectedCalendarDay):'Scadenze del mese';
 $('calList').innerHTML=shown.length?shown.map(itemHTML).join(''):'<div class="empty">'+(selectedCalendarDay?'Nessuna scadenza in questo giorno.':'Nessuna scadenza nel mese selezionato.')+'</div>';
}
function selectCalendarDay(day){selectedCalendarDay=day;renderCalendar()}
function renderHistory(){let y=+$('yearFilter').value,all=[];for(let m=1;m<=12;m++){let key=y+'-'+String(m).padStart(2,'0'),it=allItems(key),open=it.filter(x=>x.status==='Da pagare'||x.status==='Parzialmente pagata'),paid=it.filter(x=>x.status==='Pagata');all.push({key,open:open.reduce((s,x)=>s+x.amount,0),paid:it.reduce((s,x)=>s+(Number(x.paidAmount)|| (x.status==='Pagata'?x.amount:0)),0)})}$('historyContent').innerHTML=all.map(x=>`<div class="card row"><div><b>${new Date(x.key+'-01T12:00:00').toLocaleDateString('it-IT',{month:'long'})}</b><div class="meta">Da pagare ${euro(x.open)} · Pagato ${euro(x.paid)}</div></div><div class="amount">${euro(x.open+x.paid)}</div></div>`).join('')}
function backup(){
 try{const payload={app:'Il Mio Salvadanaio',version:2,exportedAt:new Date().toISOString(),data:db};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='backup-il-mio-salvadanaio-'+today()+'.json';a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
 catch(e){console.error('Esportazione backup non riuscita:',e);alert('Non è stato possibile preparare il backup. Riprova.');}
}
function restore(){
 const f=$('restoreFile').files[0];if(!f)return alert('Seleziona un backup JSON.');
 const reader=new FileReader();
 reader.onerror=()=>alert('Non è stato possibile leggere il file selezionato.');
 reader.onload=()=>{
  let parsed;try{parsed=JSON.parse(reader.result)}catch(e){alert('Il file selezionato non contiene un JSON valido.');return}
  const source=parsed&&typeof parsed==='object'?(parsed.data&&typeof parsed.data==='object'?parsed.data:parsed):null;
  if(!source||!['orders','rates','debts','expenses','future'].some(k=>Array.isArray(source[k]))||['orders','rates','debts','expenses','future'].some(k=>source[k]!==undefined&&!Array.isArray(source[k]))){alert('Backup non valido o incompatibile: struttura dei dati non riconosciuta.');return}
  if(!confirm('Il ripristino sostituirà i dati presenti. Continuare?'))return;
  const restored={orders:[],rates:[],debts:[],expenses:[],future:[],teresa:[],subscriptions:[],...source};
  if(!Array.isArray(restored.teresa))restored.teresa=[];
  if(!Array.isArray(restored.subscriptions))restored.subscriptions=[];
  migrateLegacySubscriptions(restored);
  try{localStorage.setItem(KEY,JSON.stringify(restored));db=restored;}
  catch(e){alert('Backup letto correttamente, ma non è stato possibile salvarlo nell’archivio locale. Verifica lo spazio disponibile.');return}
  try{render();alert('Backup ripristinato correttamente.')}catch(e){console.error('Backup ripristinato, aggiornamento schermata non riuscito:',e);alert('Backup ripristinato e salvato. Ricarica la pagina per visualizzare i dati.');}
 };
 reader.readAsText(f);
}
monthSetup();$('month').addEventListener('change',()=>{selectedCalendarDay='';render();renderCalendar()});$('ordersAccount').addEventListener('change',render);$('ordersSearch').addEventListener('input',render);$('teresaMonth').addEventListener('change',renderTeresa);$('rfPerson').addEventListener('change',render);$('rfStatus').addEventListener('change',render);$('calPerson').addEventListener('change',renderCalendar);$('calType').addEventListener('change',renderCalendar);$('yearFilter').addEventListener('change',renderHistory);render();renderCalendar();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
