/* Treadly NEXT 2.0 — mobile-first training intelligence.
   This layer is isolated from treadmill control and never sends FTMS commands. */
(function () {
  'use strict';
  const KEY = 'treadly_next_v2';
  const $ = id => document.getElementById(id);
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const load = () => {
    try {
      const x=JSON.parse(localStorage.getItem(KEY)||'{}');
      return {
        weeklyGoal:clamp(Number(x.weeklyGoal)||15,5,150),
        monthlyGoal:clamp(Number(x.monthlyGoal)||60,10,600),
        weeklyRunsGoal:clamp(Number(x.weeklyRunsGoal)||3,1,14),
        journal:x.journal&&typeof x.journal==='object'?x.journal:{},
        range:[7,30,90,365].includes(Number(x.range))?Number(x.range):30
      };
    } catch (_) { return {weeklyGoal:15,monthlyGoal:60,weeklyRunsGoal:3,journal:{},range:30}; }
  };
  let state=load(), root=null, toastTimer=null;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}};
  const allRuns=()=> (window.TreadlyData&&typeof window.TreadlyData.getHistory==='function'?window.TreadlyData.getHistory():[])
    .filter(x=>x&&x.dateIso&&Number.isFinite(Date.parse(x.dateIso)))
    .slice().sort((a,b)=>new Date(b.dateIso)-new Date(a.dateIso));
  const km=w=>Math.max(0,Number(w.distanceMeters)||0)/1000;
  const mins=w=>Math.max(0,Number(w.durationSec)||0)/60;
  const speed=w=>mins(w)>0?km(w)/(mins(w)/60):0;
  const pace=w=>speed(w)>0?60/speed(w):0;
  const fmtPace=p=>Number.isFinite(p)&&p>0?Math.floor(p)+':'+String(Math.round((p%1)*60)).padStart(2,'0')+'/km':'—';
  const dayKey=date=>{const d=new Date(date);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const daysAgo=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return d;};
  const since=(runs,days)=>runs.filter(r=>new Date(r.dateIso)>=daysAgo(days));
  const sum=(arr,fn)=>arr.reduce((s,x)=>s+fn(x),0);
  const avg=(arr,fn)=>arr.length?sum(arr,fn)/arr.length:0;
  const totalKm=runs=>sum(runs,km);
  const dateLabel=value=>new Date(value).toLocaleDateString('cs-CZ',{day:'numeric',month:'short',year:'numeric'});
  function streak(runs){
    const days=new Set(runs.map(r=>dayKey(r.dateIso)));
    let cursor=new Date();cursor.setHours(0,0,0,0);
    if(!days.has(dayKey(cursor)))cursor.setDate(cursor.getDate()-1);
    let count=0;while(days.has(dayKey(cursor))&&count<366){count++;cursor.setDate(cursor.getDate()-1);}
    return count;
  }
  function advice(runs){
    const week=since(runs,7),fortnight=since(runs,14),recent=runs[0],wk=totalKm(week);
    const previous=totalKm(fortnight.filter(r=>new Date(r.dateIso)<daysAgo(7)));
    if(!runs.length)return{title:'První kapitola začíná',body:'Začni krátkým, pohodlným tréninkem. Cílem je pravidelnost, ne rychlost.',next:'Lehký běh 15–20 min',kind:'start'};
    const gap=Math.floor((Date.now()-new Date(recent.dateIso).getTime())/86400000);
    if(week.length>=5||(previous>0&&wk>previous*1.65))return{title:'Dej prostor regeneraci',body:'V posledních dnech se nahromadilo více tréninků nebo rychle vzrostl objem. Zvaž odpočinek.',next:'Volno nebo lehká chůze',kind:'recovery'};
    if(gap===0)return{title:'Dnešní trénink máš za sebou',body:'Zapiš si pocity a nech tělo vstřebat dnešní práci. Další běh nemusí být hned zítra.',next:'Regenerace po tréninku',kind:'done'};
    if(gap>=3)return{title:'Vrať se postupně',body:'Po pauze začni volně a zkrať trénink. Tempo přizpůsob tomu, jak se cítíš.',next:'Lehký běh 20–25 min',kind:'easy'};
    if(week.length<=1)return{title:'Buduj pravidelnost',body:'Jeden až dva klidné tréninky týdně jsou dobrý základ. Přidávej postupně.',next:'Vytrvalost 25–30 min',kind:'build'};
    return{title:'Držíš dobrý rytmus',body:'Střídej lehčí a svižnější dny. Když se cítíš unaveně, uber místo dohánění plánu.',next:'Lehký běh nebo krátké intervaly',kind:'steady'};
  }
  function records(runs){
    const withDist=runs.filter(r=>km(r)>0),withTime=runs.filter(r=>mins(r)>0);
    return[
      {label:'Nejdelší běh',value:withDist.length?Math.max(...withDist.map(km)).toFixed(2)+' km':'—',icon:'↗'},
      {label:'Nejdelší trénink',value:withTime.length?Math.round(Math.max(...withTime.map(mins)))+' min':'—',icon:'◷'},
      {label:'Nejvyšší průměrná rychlost',value:withDist.length?Math.max(...withDist.map(speed)).toFixed(1)+' km/h':'—',icon:'⚡'},
      {label:'Největší převýšení',value:withDist.length?Math.max(...withDist.map(r=>Number(r.elevationMeters)||0)).toFixed(0)+' m':'—',icon:'⌁'}
    ];
  }
  function chart(runs,range){
    const start=daysAgo(range-1),count=range<=7?7:range<=30?6:range<=90?9:12;
    const buckets=Array.from({length:count},(_,i)=>({label:'',value:0}));
    runs.filter(r=>new Date(r.dateIso)>=start).forEach(r=>{
      const elapsed=(new Date(r.dateIso)-start)/86400000;
      const idx=clamp(Math.floor(elapsed/(range/count)),0,count-1);
      buckets[idx].value+=km(r);
    });
    buckets.forEach((b,i)=>b.label=range<=7?['Po','Út','St','Čt','Pá','So','Ne'][new Date(start.getTime()+((i+.5)*range/count)*86400000).getDay()===0?6:new Date(start.getTime()+((i+.5)*range/count)*86400000).getDay()-1]:range<=30?Math.round((i+1)*range/count)+'d':range<=90?Math.round((i+1)*range/count)+'d':'M'+(i+1));
    const max=Math.max(1,...buckets.map(b=>b.value));
    return '<div class="tln-chart" role="img" aria-label="Graf uběhnuté vzdálenosti za vybrané období">'+buckets.map(b=>'<div class="tln-bar-wrap"><span class="tln-bar-value">'+b.value.toFixed(1)+'</span><i class="tln-bar" style="height:'+Math.max(3,b.value/max*100)+'%"></i><small>'+esc(b.label)+'</small></div>').join('')+'</div>';
  }
  function dataHealth(runs){
    const missing=runs.filter(r=>!Array.isArray(r.records)||!r.records.length).length;
    const bad=runs.filter(r=>!Number.isFinite(Number(r.distanceMeters))||Number(r.distanceMeters)<0||!Number.isFinite(Number(r.durationSec))||Number(r.durationSec)<0).length;
    const noIncline=runs.reduce((n,r)=>n+(Array.isArray(r.records)?r.records.filter(p=>p.i==null||!Number.isFinite(Number(p.i))).length:0),0);
    return {missing,bad,noIncline};
  }
  function download(name,content,type){
    const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function showToast(message){
    let el=$('tlnToast');if(!el){el=document.createElement('div');el.id='tlnToast';el.className='tln-toast';document.body.appendChild(el);}
    el.textContent=message;el.classList.add('is-visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('is-visible'),2600);
  }
  function render(){
    if(!root)return;
    const runs=allRuns(),week=since(runs,7),month=since(runs,30),year=since(runs,365);
    const wkKm=totalKm(week),moKm=totalKm(month),coach=advice(runs),best=records(runs),health=dataHealth(runs);
    const nextMilestone=[5,10,25,50,75,100,150,200,300,500,750,1000].find(v=>v>totalKm(runs))||1000;
    const prevMilestone=[0,5,10,25,50,75,100,150,200,300,500,750,1000].filter(v=>v<=totalKm(runs)).slice(-1)[0]||0;
    const expedition=clamp((totalKm(runs)-prevMilestone)/Math.max(1,nextMilestone-prevMilestone)*100,0,100);
    const weeklyPct=clamp(wkKm/state.weeklyGoal*100,0,100),monthlyPct=clamp(moKm/state.monthlyGoal*100,0,100);
    const days=Array.from({length:28},(_,i)=>{const d=daysAgo(27-i),key=dayKey(d),n=runs.filter(r=>dayKey(r.dateIso)===key).length;return '<span class="tln-day '+(n?'is-active':'')+'" title="'+key+': '+n+' běhů" aria-label="'+key+': '+n+' běhů"><i></i></span>';}).join('');
    const recent=runs.slice(0,6);
    const notes=recent.length?recent.map(r=>{const id=String(r.id||r.dateIso),note=state.journal[id]||'';return '<article class="tln-note"><div><strong>'+esc(r.workoutName||'Běh')+'</strong><small>'+dateLabel(r.dateIso)+' · '+km(r).toFixed(2)+' km</small></div><textarea data-journal="'+esc(id)+'" rows="2" maxlength="400" placeholder="Jak ses cítil? Co se povedlo?">'+esc(note)+'</textarea><button type="button" class="tln-small-button" data-action="save-note" data-id="'+esc(id)+'">Uložit poznámku</button></article>';}).join(''):'<p class="tln-empty">Po prvním běhu se zde objeví tréninkový deník.</p>';
    const search=String(state.search||'').toLowerCase();
    const filtered=runs.filter(r=>!search||String(r.workoutName||'').toLowerCase().includes(search)||dateLabel(r.dateIso).toLowerCase().includes(search));
    const history=filtered.slice(0,12).map(r=>'<article class="tln-history-row"><div><strong>'+esc(r.workoutName||'Běh')+'</strong><small>'+dateLabel(r.dateIso)+' · '+Math.round(mins(r))+' min</small></div><div><b>'+km(r).toFixed(2)+' km</b><small>'+fmtPace(pace(r))+' · '+speed(r).toFixed(1)+' km/h</small></div></article>').join('')||'<p class="tln-empty">Žádný trénink neodpovídá hledání.</p>';
    const recordsHtml=best.map(x=>'<div class="tln-record"><span>'+x.icon+'</span><div><small>'+x.label+'</small><strong>'+x.value+'</strong></div></div>').join('');
    const noRecords=runs.length?'<span class="tln-status warn">'+health.missing+' běhů bez detailního průběhu</span>':'<span class="tln-status">Zatím bez uložených dat</span>';
    root.innerHTML=
      '<div class="tln-head"><div><span class="tln-kicker">TREADLY NEXT 2.0</span><h2>Tréninková inteligence</h2><p>Výkon, cíle, osobní rekordy a správa běžeckých dat.</p></div><span class="tln-orb">✦</span></div>'+
      '<section class="tln-card tln-coach tone-'+coach.kind+'"><div class="tln-card-top"><span class="tln-kicker">ADAPTIVNÍ TRENÉR</span><span class="tln-pill">Podle historie</span></div><h3>'+esc(coach.title)+'</h3><p>'+esc(coach.body)+'</p><div class="tln-next-session"><span>Další vhodný krok</span><strong>'+esc(coach.next)+'</strong></div><small class="tln-disclaimer">Doporučení vychází pouze z uložené historie. Není to zdravotní posouzení.</small></section>'+
      '<div class="tln-kpi-grid"><div class="tln-card"><small>7 DNÍ</small><strong>'+wkKm.toFixed(1)+' <i>km</i></strong><span>'+week.length+' běhů</span></div><div class="tln-card"><small>30 DNÍ</small><strong>'+moKm.toFixed(1)+' <i>km</i></strong><span>'+month.length+' běhů</span></div><div class="tln-card"><small>365 DNÍ</small><strong>'+totalKm(year).toFixed(1)+' <i>km</i></strong><span>'+year.length+' běhů</span></div><div class="tln-card"><small>AKTUÁLNÍ SÉRIE</small><strong>'+streak(runs)+' <i>dní</i></strong><span>Po sobě jdoucí dny</span></div></div>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">CÍLE</span><h3>Tvůj plán</h3></div><span class="tln-pill">Ukládá se v telefonu</span></div><div class="tln-goals-grid"><div><div class="tln-goal-head"><b>Týdenní vzdálenost</b><strong>'+wkKm.toFixed(1)+' / '+state.weeklyGoal+' km</strong></div><div class="tln-track"><i style="width:'+weeklyPct+'%"></i></div></div><div><div class="tln-goal-head"><b>Měsíční vzdálenost</b><strong>'+moKm.toFixed(1)+' / '+state.monthlyGoal+' km</strong></div><div class="tln-track"><i style="width:'+monthlyPct+'%"></i></div></div></div><div class="tln-goal-settings"><label>Týdenní km<input id="tlnWeeklyGoal" type="number" min="5" max="150" value="'+state.weeklyGoal+'"></label><label>Měsíční km<input id="tlnMonthlyGoal" type="number" min="10" max="600" value="'+state.monthlyGoal+'"></label><label>Běhů týdně<input id="tlnRunsGoal" type="number" min="1" max="14" value="'+state.weeklyRunsGoal+'"></label><button type="button" class="tln-button" data-action="save-goals">Uložit cíle</button></div><p class="tln-goal-foot">'+week.length+' / '+state.weeklyRunsGoal+' běhů tento týden</p></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">VÝVOJ V ČASE</span><h3>Vzdálenost</h3></div><div class="tln-range">'+[7,30,90,365].map(n=>'<button type="button" data-action="range" data-value="'+n+'" class="'+(state.range===n?'active':'')+'">'+(n===365?'1 ROK':n+' DNÍ')+'</button>').join('')+'</div></div>'+chart(runs,state.range)+'<div class="tln-chart-foot">Součet vzdálenosti v jednotlivých částech období. Nejde o odhad.</div></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">OSOBNÍ REKORDY</span><h3>Tvoje nejlepší výkony</h3></div></div><div class="tln-record-grid">'+recordsHtml+'</div></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">VIRTUÁLNÍ EXPEDICE</span><h3>Další vzdálenostní milník</h3></div><strong>'+totalKm(runs).toFixed(1)+' km</strong></div><div class="tln-track"><i style="width:'+expedition+'%"></i></div><div class="tln-meta"><span>'+prevMilestone+' km</span><b>'+(totalKm(runs)>=1000?'1 000 km splněno':nextMilestone+' km · další cíl')+'</b></div></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">KONZISTENCE</span><h3>Posledních 28 dní</h3></div><strong>'+week.length+' běhů tento týden</strong></div><div class="tln-calendar">'+days+'</div><div class="tln-legend"><span><i></i> Den s během</span><span>'+runs.length+' uložených tréninků</span></div></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">HISTORIE</span><h3>Najdi svůj běh</h3></div><span class="tln-pill">'+filtered.length+' výsledků</span></div><input id="tlnSearch" class="tln-search" type="search" value="'+esc(state.search||'')+'" placeholder="Hledat podle názvu nebo data…"><div class="tln-history-list">'+history+'</div></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">TRÉNINKOVÝ DENÍK</span><h3>Poznámky k posledním běhům</h3></div></div><div class="tln-notes">'+notes+'</div></section>'+
      '<section class="tln-card tln-data-card"><div><span class="tln-kicker">SPRÁVA DAT</span><h3>Záloha, obnova a diagnostika</h3><p>Vytvoř si kopii historie, přenes ji do jiného telefonu nebo stáhni tabulku pro vlastní analýzu.</p></div><div class="tln-actions"><button type="button" class="tln-button" data-action="export-json">Záloha JSON</button><button type="button" class="tln-button secondary" data-action="import-json">Obnovit ze zálohy</button><button type="button" class="tln-button secondary" data-action="export-csv">Export CSV</button><input id="tlnImportFile" type="file" accept=".json,application/json" hidden></div><div class="tln-health"><div><b>Kontrola dat</b>'+noRecords+'</div><small>'+health.bad+' podezřelých záznamů · '+health.noIncline+' bodů bez údaje o sklonu. Chybějící sklon není automaticky chyba — záleží na tom, zda ho pás posílá.</small></div></section>'+
      '<div id="tlnInlineStatus" class="tln-inline-status" aria-live="polite"></div>';
  }
  function exportJson(){
    const runs=allRuns(),payload={app:'Treadly',formatVersion:2,exportedAt:new Date().toISOString(),history:runs,journal:state.journal,goals:{weeklyKm:state.weeklyGoal,monthlyKm:state.monthlyGoal,weeklyRuns:state.weeklyRunsGoal}};
    download('treadly-zaloha-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(payload,null,2),'application/json');
    showToast('Záloha byla připravena.');
  }
  function exportCsv(){
    const runs=allRuns(),rows=[['Datum','Trénink','Vzdálenost km','Čas min','Průměrná rychlost km/h','Tempo min/km','Převýšení m','Průměrný tep','Maximální tep','Hodnocení']];
    runs.forEach(r=>rows.push([r.dateIso,r.workoutName||'Běh',km(r).toFixed(3),mins(r).toFixed(1),speed(r).toFixed(2),pace(r).toFixed(2),Number(r.elevationMeters)||0,r.avgHR||'',r.maxHR||'',r.rating||'']));
    const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
    download('treadly-historie-'+new Date().toISOString().slice(0,10)+'.csv',csv,'text/csv;charset=utf-8');
    showToast('CSV export byl připraven.');
  }
  async function importJson(file){
    if(!file)return;
    try{
      if(file.size>5*1024*1024)throw new Error('Soubor je příliš velký (maximum 5 MB).');
      const payload=JSON.parse(await file.text());
      if(!payload||payload.app!=='Treadly'||!Array.isArray(payload.history))throw new Error('Tohle není platná záloha Treadly.');
      if(!window.TreadlyData||typeof window.TreadlyData.importHistory!=='function')throw new Error('Obnova historie není v této verzi dostupná.');
      const result=window.TreadlyData.importHistory(payload.history,'merge');
      if(payload.journal&&typeof payload.journal==='object')state.journal={...state.journal,...payload.journal};
      if(payload.goals&&typeof payload.goals==='object'){
        state.weeklyGoal=clamp(Number(payload.goals.weeklyKm)||state.weeklyGoal,5,150);
        state.monthlyGoal=clamp(Number(payload.goals.monthlyKm)||state.monthlyGoal,10,600);
        state.weeklyRunsGoal=clamp(Number(payload.goals.weeklyRuns)||state.weeklyRunsGoal,1,14);
      }
      save();render();showToast('Obnoveno: '+result.added+' nových běhů. Duplicitní nebo neplatné záznamy byly přeskočeny.');
    }catch(error){showToast(error.message||'Zálohu se nepodařilo načíst.');}
  }
  function handleClick(event){
    const btn=event.target.closest('[data-action]');if(!btn||!root.contains(btn))return;
    const action=btn.dataset.action;
    if(action==='range'){state.range=Number(btn.dataset.value);save();render();}
    if(action==='save-goals'){
      const w=Number($('tlnWeeklyGoal').value),m=Number($('tlnMonthlyGoal').value),r=Number($('tlnRunsGoal').value);
      if(!Number.isFinite(w)||w<5||w>150||!Number.isFinite(m)||m<10||m>600||!Number.isFinite(r)||r<1||r>14){showToast('Zkontroluj rozsah zadaných cílů.');return;}
      state.weeklyGoal=Math.round(w);state.monthlyGoal=Math.round(m);state.weeklyRunsGoal=Math.round(r);save();render();showToast('Cíle byly uloženy.');
    }
    if(action==='save-note'){
      const id=btn.dataset.id,field=root.querySelector('[data-journal="'+CSS.escape(id)+'"]');if(!field)return;
      state.journal[id]=field.value.trim();save();btn.textContent='Uloženo ✓';showToast('Poznámka byla uložena.');
    }
    if(action==='export-json')exportJson();
    if(action==='export-csv')exportCsv();
    if(action==='import-json'){$('tlnImportFile')?.click();}
  }
  function handleInput(event){
    if(event.target.id==='tlnSearch'){state.search=event.target.value;const pos=event.target.selectionStart;render();const field=$('tlnSearch');if(field){field.focus();field.setSelectionRange(pos,pos);}}
  }
  function init(){
    if(!$('treadlyNextRoot')){
      const tab=$('tab-performance')||$('tab-history')||document.querySelector('main');if(!tab)return;
      const section=document.createElement('section');section.id='treadlyNextRoot';section.className='tln-root';tab.appendChild(section);
    }
    root=$('treadlyNextRoot');root.addEventListener('click',handleClick);root.addEventListener('input',handleInput);
    root.addEventListener('change',event=>{if(event.target.id==='tlnImportFile'){const file=event.target.files&&event.target.files[0];importJson(file);event.target.value='';}});
    render();
  }
  const link=document.createElement('link');link.rel='stylesheet';link.href='./treadly-next.css';document.head.appendChild(link);
  window.TreadlyNext={render,refresh:render,exportJson,exportCsv};
  window.addEventListener('treadly:history-updated',render);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();