/* Treadly Arsenal — first implementation wave.
   Independent insights/tools layer. Read-only access to completed run history;
   it never sends FTMS commands and never rewrites existing workouts. */
(function () {
  'use strict';
  const STORE = 'treadly_arsenal_v1';
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const readState = () => {
    try {
      const x = JSON.parse(localStorage.getItem(STORE) || '{}');
      return {
        shoes: Array.isArray(x.shoes) ? x.shoes.slice(0,20) : [],
        effort: x.effort && typeof x.effort === 'object' ? x.effort : {},
        favorites: Array.isArray(x.favorites) ? x.favorites : [],
        checks: x.checks && typeof x.checks === 'object' ? x.checks : {},
        weeklyGoal: clamp(Number(x.weeklyGoal) || 15, 1, 200),
        tab: ['overview','tools','gear'].includes(x.tab) ? x.tab : 'overview'
      };
    } catch (_) {
      return {shoes:[],effort:{},favorites:[],checks:{},weeklyGoal:15,tab:'overview'};
    }
  };
  let state = readState(), root = null;
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (_) { toast('V telefonu není dost místa pro uložení nastavení.'); } };
  const getRuns = () => {
    try {
      const api = window.TreadlyData;
      return api && typeof api.getHistory === 'function' ? api.getHistory().filter(r => r && r.dateIso && Number.isFinite(Date.parse(r.dateIso))).slice().sort((a,b) => Date.parse(b.dateIso)-Date.parse(a.dateIso)) : [];
    } catch (_) { return []; }
  };
  const km = r => Math.max(0, Number(r.distanceMeters) || 0) / 1000;
  const mins = r => Math.max(0, Number(r.durationSec) || 0) / 60;
  const speed = r => mins(r) > 0 ? km(r) / (mins(r)/60) : 0;
  const pace = r => speed(r) > 0 ? 60/speed(r) : 0;
  const fmtPace = p => Number.isFinite(p) && p > 0 ? Math.floor(p)+':'+String(Math.round((p%1)*60)).padStart(2,'0') : '—';
  const fmtDate = s => new Date(s).toLocaleDateString('cs-CZ',{day:'numeric',month:'short',year:'numeric'});
  const fmtNum = (n,d=1) => Number.isFinite(n) ? n.toFixed(d).replace('.',',') : '—';
  const records = r => Array.isArray(r.records) ? r.records.filter(p => p && Number.isFinite(Number(p.d)) && Number.isFinite(Number(p.t) || Date.parse(p.t))) : [];
  const dist = p => Number(p.d) || 0;
  const time = p => { const n = typeof p.t === 'number' ? p.t : Date.parse(p.t); return Number.isFinite(n) ? n : null; };
  const allKm = runs => runs.reduce((n,r)=>n+km(r),0);
  const dayStart = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
  const lastDays = (runs,n) => { const start=dayStart(Date.now()-((n-1)*86400000)); return runs.filter(r=>Date.parse(r.dateIso)>=start.getTime()); };
  const weekdayNames = ['Ne','Po','Út','St','Čt','Pá','So'];
  function toast(msg) {
    let el=$('arsToast');
    if(!el){el=document.createElement('div');el.id='arsToast';el.className='ars-toast';document.body.appendChild(el);}
    el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2400);
  }
  function safeRunId(r){ return String(r.id || (r.dateIso+'_'+r.distanceMeters+'_'+r.durationSec)); }
  function elevation(r) {
    const pts=records(r); let gain=0, measured=0, estimate=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dm=dist(b)-dist(a),incl=b.i==null||b.i===''?NaN:Number(b.i);
      if(!(dm>0) || !Number.isFinite(incl)) continue;
      measured++;
      if(incl>0) gain += dm*incl/100;
      if(incl>0) estimate += dm*incl/100;
    }
    const explicit=Number(r.elevationMeters);
    if(measured) return {value:gain,source:'z průběžného sklonu',coverage:measured/Math.max(1,pts.length-1)};
    if(Number.isFinite(explicit) && explicit>0) return {value:explicit,source:'uložený souhrn',coverage:0};
    return {value:null,source:'nedostupné',coverage:0};
  }
  function splitRows(r) {
    const pts=records(r); if(pts.length<2) return [];
    const start=dist(pts[0]),end=dist(pts[pts.length-1]),rows=[];
    if(end-start<500) return [];
    let next=start+1000,segmentStart=pts[0],segmentStartD=start;
    for(let i=1;i<pts.length;i++){
      const p=pts[i],d=dist(p);
      if(d<next) continue;
      const t0=time(segmentStart),t1=time(p),ratio=(next-segmentStartD)/Math.max(1,d-segmentStartD);
      if(t0!=null&&t1!=null){
        const finish=t0+(t1-t0)*ratio;
        const seconds=(finish-t0)/1000;
        rows.push({km:rows.length+1,seconds,pace:seconds/60});
      }
      segmentStart=p;segmentStartD=d;next+=1000;
    }
    return rows;
  }
  function bestDistance(r,target) {
    const pts=records(r); if(pts.length<2) return null;
    let best=Infinity, left=0;
    for(let right=1;right<pts.length;right++){
      while(left<right && dist(pts[right])-dist(pts[left])>=target){
        const a=time(pts[left]),b=time(pts[right]),d=dist(pts[right])-dist(pts[left]);
        if(a!=null&&b!=null&&d>=target){
          const sec=(b-a)/1000*(target/d);
          if(sec>0&&sec<best)best=sec;
        }
        left++;
      }
    }
    return Number.isFinite(best)?best:null;
  }
  function loadMetrics(runs) {
    const now=Date.now(),w7=lastDays(runs,7),w28=lastDays(runs,28),prev28=runs.filter(r=>{const t=Date.parse(r.dateIso);return t>=now-56*86400000&&t<now-28*86400000;});
    const load7=w7.reduce((n,r)=>n+mins(r),0),load28=w28.reduce((n,r)=>n+mins(r),0);
    const chronic=prev28.reduce((n,r)=>n+mins(r),0)/4,acute=load7,ratio=chronic>0?acute/(chronic/4):null;
    const weekBuckets=Array.from({length:8},(_,i)=>({km:0,runs:0}));
    runs.forEach(r=>{const age=Math.floor((now-Date.parse(r.dateIso))/604800000);if(age>=0&&age<8){weekBuckets[7-age].km+=km(r);weekBuckets[7-age].runs++;}});
    const weekdays=Array(7).fill(0);runs.forEach(r=>weekdays[new Date(r.dateIso).getDay()]++);
    const bestDay=Math.max(...weekdays),day=weekdays.indexOf(bestDay);
    const gaps=runs.slice().sort((a,b)=>Date.parse(a.dateIso)-Date.parse(b.dateIso));
    let longestGap=0;for(let i=1;i<gaps.length;i++)longestGap=Math.max(longestGap,(Date.parse(gaps[i].dateIso)-Date.parse(gaps[i-1].dateIso))/86400000);
    const paces=runs.filter(r=>pace(r)>0).map(pace),mean= paces.length?paces.reduce((a,b)=>a+b,0)/paces.length:0;
    const variance=paces.length?paces.reduce((n,p)=>n+(p-mean)**2,0)/paces.length:0;
    const hr=runs.map(r=>Number(r.avgHR)).filter(n=>Number.isFinite(n)&&n>30&&n<240);
    const hill=runs.map(elevation).filter(e=>e.value!=null);
    const inclineMinutes=runs.reduce((n,r)=>n+records(r).filter(p=>Number(p.i)>0).length/60,0);
    return {load7,load28,chronic,ratio,weekBuckets,weekdays,bestDay,day,longestGap,meanPace:mean,paceStd:Math.sqrt(variance),avgHr:hr.length?hr.reduce((a,b)=>a+b,0)/hr.length:null,maxHr:hr.length?Math.max(...hr):null,elevation:hill.reduce((n,e)=>n+e.value,0),elevationRuns:hill.length,inclineMinutes};
  }
  function prediction(runs,distKm) {
    const candidates=runs.map(r=>({r,sec:bestDistance(r,distKm*1000)})).filter(x=>x.sec&&x.sec>0).sort((a,b)=>a.sec-b.sec);
    if(candidates.length)return {sec:candidates[0].sec,source:'nejlepší zaznamenaný úsek'};
    const base=runs.map(r=>({r,sec:bestDistance(r,1000)})).filter(x=>x.sec&&x.sec>0).sort((a,b)=>a.sec-b.sec)[0];
    if(base)return {sec:base.sec*Math.pow(distKm,1.06),source:'orientační přepočet z 1 km'};
    const full=runs.filter(r=>km(r)>=distKm&&mins(r)>0).map(r=>mins(r)*60*(distKm/km(r))).sort((a,b)=>a-b)[0];
    return full?{sec:full,source:'tempo celého delšího běhu'}:null;
  }
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
  function metric(label,value,sub){return '<article class="ars-metric"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><span>'+esc(sub||'')+'</span></article>';}
  function renderOverview(runs) {
    const m=loadMetrics(runs),recent=runs[0],wk=lastDays(runs,7),month=lastDays(runs,30);
    const goalPct=clamp(allKm(wk)/state.weeklyGoal*100,0,100);
    const pred=[5,10,21.0975,42.195].map(d=>{const p=prediction(runs,d);return '<div class="ars-pred"><span>'+d.toLocaleString('cs-CZ')+' km</span><b>'+(p?formatDuration(p.sec):'—')+'</b><small>'+(p?p.source:'málo dat')+'</small></div>';}).join('');
    const days=m.weekdays.map((n,i)=>'<div class="ars-weekday"><span>'+weekdayNames[i]+'</span><b>'+n+'</b></div>').join('');
    const bars=m.weekBuckets.map((b,i)=>'<div class="ars-weekbar"><i style="height:'+Math.max(3,Math.min(100,b.km/Math.max(1,...m.weekBuckets.map(x=>x.km))*100))+'%"></i><small>'+ (i+1)+'</small></div>').join('');
    const quality=runs.length?Math.round(runs.filter(r=>records(r).length>2).length/runs.length*100):0;
    const ratioText=m.ratio==null?'nedostatek dat':m.ratio>1.5?'rychlý nárůst zátěže':m.ratio<0.7?'nižší než obvykle':'podobná obvyklé';
    return '<div class="ars-grid ars-metrics">'+
      metric('Čas za 7 dní',Math.round(m.load7)+' min',wk.length+' tréninků')+
      metric('Vzdálenost za 30 dní',fmtNum(allKm(month),1)+' km',month.length+' tréninků')+
      metric('Průměrné tempo',m.meanPace?fmtPace(m.meanPace)+'/km':'—',m.paceStd?('kolísání '+fmtNum(m.paceStd,2)+' min/km'):'z dostupných běhů')+
      metric('Průměrný tep',m.avgHr?Math.round(m.avgHr)+' bpm':'—',m.maxHr?'max '+Math.round(m.maxHr)+' bpm':'bez tepu')+
      metric('Nastoupáno',m.elevationRuns?Math.round(m.elevation)+' m':'—',m.elevationRuns+' běhů s použitelnými daty')+
      metric('Čas do kopce',Math.round(m.inclineMinutes)+' min','součet kladného sklonu v záznamech')+
      metric('Nejdelší pauza',m.longestGap?Math.floor(m.longestGap)+' dní':'—','mezi dvěma uloženými běhy')+
      metric('Nejčastější den',m.bestDay?weekdayNames[m.day]:'—',m.bestDay+' tréninků v tento den')+
      '</div>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>OBJEM</small><h4>Osm týdnů v kostce</h4></div><span class="ars-chip">'+fmtNum(allKm(runs),1)+' km celkem</span></div><div class="ars-bars">'+bars+'</div><div class="ars-bars-labels"><span>8 týdnů zpět</span><span>tento týden</span></div></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>TÝDENNÍ CÍL</small><h4>'+fmtNum(allKm(wk),1)+' / '+state.weeklyGoal+' km</h4></div><b>'+Math.round(goalPct)+'%</b></div><div class="ars-progress"><i style="width:'+goalPct+'%"></i></div><div class="ars-inline-form"><label>Vlastní cíl km<input id="arsGoal" type="number" min="1" max="200" value="'+state.weeklyGoal+'"></label><button data-act="goal">Uložit</button></div></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>PRAVIDELNOST</small><h4>Rozložení podle dnů</h4></div></div><div class="ars-weekdays">'+days+'</div></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>ODHAD VÝKONU</small><h4>Orientační závodní časy</h4></div></div><div class="ars-pred-grid">'+pred+'</div><p class="ars-note">Odhady vycházejí z nejlepších zaznamenaných úseků nebo průměrného tempa. Nejsou zárukou výsledku.</p></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>TRÉNINKOVÁ ZÁTĚŽ</small><h4>Krátkodobě vs. předchozí období</h4></div><span class="ars-chip">'+(m.ratio==null?'—':fmtNum(m.ratio,2)+'×')+'</span></div><p class="ars-note">Posledních 7 dní: '+Math.round(m.load7)+' min. Předchozí 28denní průměr na týden: '+Math.round(m.chronic/4)+' min. '+ratioText+'. Jde o orientační trend, ne zdravotní doporučení.</p></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>KONTROLA ZÁZNAMŮ</small><h4>Kvalita historie</h4></div><span class="ars-chip">'+quality+'%</span></div><p class="ars-note">'+runs.length+' běhů celkem; '+runs.filter(r=>records(r).length>2).length+' obsahuje průběžné body. Běhy bez bodů zůstávají zachované a nejsou automaticky upravovány.</p></section>';
  }
  function formatDuration(sec){if(!Number.isFinite(sec)||sec<=0)return '—';const s=Math.round(sec),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;return h? h+':'+String(m).padStart(2,'0')+':'+String(r).padStart(2,'0'):m+':'+String(r).padStart(2,'0');}
  function renderTools(runs) {
    const options=runs.slice(0,20).map((r,i)=>'<option value="'+esc(safeRunId(r))+'">'+(i+1)+'. '+esc(fmtDate(r.dateIso)+' · '+fmtNum(km(r),2)+' km · '+esc(r.workoutName||'Běh'))+'</option>').join('');
    const recent=runs[0],splits=recent?splitRows(recent):[];
    const splitHtml=splits.length?splits.map(x=>'<div class="ars-split"><span>'+x.km+'. km</span><b>'+fmtPace(x.pace)+'/km</b><small>'+formatDuration(x.seconds)+'</small></div>').join(''):'<p class="ars-note">Pro mezičasy je potřeba běh s průběžnými záznamy alespoň po 1 km.</p>';
    const favs=runs.filter(r=>state.favorites.includes(safeRunId(r)));
    const favHtml=favs.length?favs.map(r=>'<div class="ars-list-row"><span>'+esc(fmtDate(r.dateIso))+' · '+fmtNum(km(r),2)+' km</span><button data-act="favorite" data-id="'+esc(safeRunId(r))+'">Odebrat</button></div>').join(''):'<p class="ars-note">Označ si oblíbené běhy v seznamu historie níže.</p>';
    const runRows=runs.slice(0,12).map(r=>'<div class="ars-list-row"><span><b>'+esc(r.workoutName||'Běh')+'</b><small>'+esc(fmtDate(r.dateIso))+' · '+fmtNum(km(r),2)+' km</small></span><button data-act="favorite" data-id="'+esc(safeRunId(r))+'">'+(state.favorites.includes(safeRunId(r))?'★':'☆')+'</button></div>').join('');
    const effortRows=runs.slice(0,8).map(r=>'<label class="ars-effort-row"><span>'+esc(fmtDate(r.dateIso))+' · '+fmtNum(km(r),1)+' km</span><select data-effort="'+esc(safeRunId(r))+'"><option value="">Pocitová náročnost</option>'+[1,2,3,4,5,6,7,8,9,10].map(n=>'<option value="'+n+'" '+(Number(state.effort[safeRunId(r)])===n?'selected':'')+'>'+n+'/10</option>').join('')+'</select></label>').join('');
    return '<div class="ars-tool-grid"><section class="ars-subcard"><div class="ars-section-head"><div><small>KALKULAČKA TEMPA</small><h4>Rychlost ↔ tempo</h4></div></div><div class="ars-inline-form"><label>Rychlost km/h<input id="arsSpeed" type="number" min="0.5" max="30" step="0.1" value="10"></label><label>Tempo min/km<input id="arsPace" type="text" value="6:00"></label></div><p id="arsPaceResult" class="ars-result">10 km/h = 6:00 min/km</p></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>PŘEVÝŠENÍ</small><h4>Výpočet nastoupaných metrů</h4></div></div><div class="ars-inline-form"><label>Vzdálenost km<input id="arsHillKm" type="number" min="0" max="100" step="0.1" value="5"></label><label>Průměrný sklon %<input id="arsHillPct" type="number" min="-30" max="30" step="0.1" value="3"></label></div><p id="arsHillResult" class="ars-result">Při stálém +3 % na 5 km: 150 m nahoru.</p><p class="ars-note">Matematický odhad při konstantním sklonu. Nenahrazuje měřená data.</p></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>MEZIČASY</small><h4>Poslední běh po kilometrech</h4></div></div>'+splitHtml+'</section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>POROVNÁNÍ</small><h4>Dva poslední tréninky</h4></div></div><div class="ars-inline-form"><label>První běh<select id="arsCompareA">'+options+'</select></label><label>Druhý běh<select id="arsCompareB">'+options+'</select></label></div><div id="arsCompareResult" class="ars-result">Vyber dva běhy pro porovnání.</div></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>POCITOVÁ NÁROČNOST</small><h4>RPE deník (1–10)</h4></div></div>'+effortRows+'<p class="ars-note">Hodnoty se ukládají odděleně od původní historie.</p></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>OBLÍBENÉ</small><h4>Uložené běhy</h4></div><span class="ars-chip">'+favs.length+'</span></div>'+favHtml+'<div class="ars-list">'+runRows+'</div></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>PLÁNOVÁNÍ</small><h4>Jednoduchý týdenní rozvrh</h4></div></div><div class="ars-schedule"><span>Po · lehký běh / volno</span><span>Út · svižnější trénink</span><span>St · regenerace</span><span>Čt · vytrvalost</span><span>Pá · volno</span><span>So · delší pohodový běh</span><span>Ne · volno / chůze</span></div><p class="ars-note">Obecná šablona. Přizpůsob si ji své kondici a odpočinku; aplikace ji sama nespouští.</p></section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>CHECKLIST</small><h4>Před během</h4></div></div>'+checklist('pre',['Voda připravená','Obuv a oblečení zkontrolované','Pás a bezpečnostní klip zkontrolovány','Rozcvičení hotové'])+'</section>'+
      '<section class="ars-subcard"><div class="ars-section-head"><div><small>CHECKLIST</small><h4>Po běhu</h4></div></div>'+checklist('post',['Postupné zklidnění','Lehké protažení podle pocitu','Zapsat náročnost a poznámku','Doplnit tekutiny'])+'</section></div>';
  }
  function checklist(key,items){return '<div class="ars-checklist">'+items.map((s,i)=>'<label><input type="checkbox" data-check="'+key+':'+i+'" '+(state.checks[key+':'+i]?'checked':'')+'><span>'+s+'</span></label>').join('')+'</div>';}
  function renderGear() {
    const rows=state.shoes.map((s,i)=>{const used=Number(s.used)||0,limit=Number(s.limit)||600,pct=clamp(used/limit*100,0,100);return '<article class="ars-gear-row"><div class="ars-section-head"><div><small>'+ (s.active?'AKTIVNÍ OBUV':'VÝBAVA')+'</small><h4>'+esc(s.name)+'</h4></div><b>'+fmtNum(used,0)+' / '+fmtNum(limit,0)+' km</b></div><div class="ars-progress"><i style="width:'+pct+'%"></i></div><div class="ars-gear-actions"><button data-act="shoe-add" data-index="'+i+'">+ Přičíst běh</button><button data-act="shoe-active" data-index="'+i+'">'+(s.active?'Aktivní':'Nastavit aktivní')+'</button><button data-act="shoe-delete" data-index="'+i+'">Smazat</button></div><small class="ars-note">'+(pct>=100?'Limit byl dosažen — zvaž kontrolu stavu obuvi.':pct>=85?'Blíží se nastavený kilometrový limit.':'Zbývá '+Math.max(0,limit-used).toFixed(0)+' km do limitu.')+'</small></article>';}).join('');
    return '<section class="ars-subcard"><div class="ars-section-head"><div><small>SPRÁVA VÝBAVY</small><h4>Běžecká obuv a její nájezd</h4></div><span class="ars-chip">'+state.shoes.length+' párů</span></div><form id="arsShoeForm" class="ars-inline-form"><label>Název obuvi<input name="name" maxlength="40" required placeholder="Např. Tréninkové boty"></label><label>Limit km<input name="limit" type="number" min="50" max="3000" value="600" required></label><button type="submit">Přidat obuv</button></form><p class="ars-note">Kilometry se přičítají ručně, aby se nesprávně nepřiřadily staré běhy k novému páru.</p>'+ (rows||'<p class="ars-note">Zatím nemáš uloženou žádnou obuv.</p>')+'</section>';
  }
  function render() {
    if(!root)return;
    const runs=getRuns();
    const tab=state.tab;
    root.innerHTML='<header class="ars-head"><div><small>TREADLY ARSENAL · WAVE 01</small><h2>Výkonnostní centrum</h2><p>Nové nástroje nad tvou historií. Původní běhy zůstávají nedotčené.</p></div><span class="ars-orb">✦</span></header>'+
      '<nav class="ars-tabs" aria-label="Výkonnostní centrum"><button data-act="tab" data-tab="overview" class="'+(tab==='overview'?'active':'')+'">Přehled</button><button data-act="tab" data-tab="tools" class="'+(tab==='tools'?'active':'')+'">Nástroje</button><button data-act="tab" data-tab="gear" class="'+(tab==='gear'?'active':'')+'">Výbava</button></nav>'+
      (tab==='overview'?(runs.length?renderOverview(runs):'<section class="ars-subcard ars-empty"><h3>Nejdřív dokonči první běh</h3><p>Jakmile bude v historii uložený trénink, objeví se zde statistiky a predikce.</p></section>'):tab==='tools'?renderTools(runs):renderGear())+
      '<footer class="ars-footer"><button data-act="export">Exportovat analytický report</button><span>'+runs.length+' uložených běhů · jen lokální nástroje</span></footer>';
  }
  function compare() {
    const runs=getRuns(),a=$('arsCompareA')?.value,b=$('arsCompareB')?.value;
    const ra=runs.find(r=>safeRunId(r)===a),rb=runs.find(r=>safeRunId(r)===b),el=$('arsCompareResult');
    if(!el||!ra||!rb){if(el)el.textContent='Vyber dva běhy pro porovnání.';return;}
    const delta=km(rb)-km(ra),paceDelta=pace(rb)-pace(ra),hrA=Number(ra.avgHR),hrB=Number(rb.avgHR);
    el.innerHTML='<b>'+esc(fmtDate(rb.dateIso))+' vs. '+esc(fmtDate(ra.dateIso))+'</b><br>Vzdálenost: '+fmtNum(km(ra),2)+' → '+fmtNum(km(rb),2)+' km ('+(delta>=0?'+':'')+fmtNum(delta,2)+' km)<br>Tempo: '+fmtPace(pace(ra))+' → '+fmtPace(pace(rb))+' min/km<br>Čas: '+formatDuration(mins(ra)*60)+' → '+formatDuration(mins(rb)*60)+'<br>Tep: '+(hrA?Math.round(hrA)+'':'—')+' → '+(hrB?Math.round(hrB)+'':'—')+' bpm<br><small>'+ (paceDelta<0?'Druhý běh měl rychlejší průměrné tempo.':paceDelta>0?'Druhý běh měl pomalejší průměrné tempo.':'Tempo bylo stejné.')+'</small>';
  }
  function updateConverters() {
    const s=Number($('arsSpeed')?.value),p=$('arsPace')?.value||'',out=$('arsPaceResult');
    if(out&&Number.isFinite(s)&&s>0)out.textContent=fmtNum(s,1)+' km/h = '+fmtPace(60/s)+' min/km';
    const [mm,ss]=p.split(':').map(Number),paceVal=mm+(Number.isFinite(ss)?ss/60:0),paceSpeed=$('arsPace');
    if(paceSpeed&&p.includes(':')&&Number.isFinite(paceVal)&&paceVal>0&&out)out.textContent=fmtPace(paceVal)+' min/km = '+fmtNum(60/paceVal,1)+' km/h';
    const d=Number($('arsHillKm')?.value),incl=Number($('arsHillPct')?.value),hill=$('arsHillResult');
    if(hill&&Number.isFinite(d)&&Number.isFinite(incl))hill.textContent='Při stálém '+(incl>=0?'+':'')+fmtNum(incl,1)+' % na '+fmtNum(d,1)+' km: '+Math.round(Math.max(0,d*1000*incl/100))+' m nahoru.';
  }
  function exportReport() {
    const runs=getRuns(),m=loadMetrics(runs),payload={app:'Treadly',reportVersion:1,createdAt:new Date().toISOString(),summary:{runs:runs.length,totalKm:allKm(runs),load7Minutes:m.load7,load28Minutes:m.load28,averagePaceMinKm:m.meanPace,averageHeartRate:m.avgHr,elevationMeters:m.elevation,elevationSourceRuns:m.elevationRuns},predictions:{'5k':prediction(runs,5),'10k':prediction(runs,10),half:prediction(runs,21.0975),marathon:prediction(runs,42.195)},weeklyGoalKm:state.weeklyGoal,shoes:state.shoes,effort:state.effort};
    download('treadly-report-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(payload,null,2),'application/json');toast('Analytický report je připraven.');
  }
  function onClick(e) {
    const b=e.target.closest('[data-act]');if(!b||!root.contains(b))return;
    const act=b.dataset.act;
    if(act==='tab'){state.tab=b.dataset.tab;save();render();}
    if(act==='goal'){const n=Number($('arsGoal')?.value);if(!Number.isFinite(n)||n<1||n>200){toast('Zadej cíl od 1 do 200 km.');return;}state.weeklyGoal=n;save();render();toast('Týdenní cíl uložen.');}
    if(act==='favorite'){const id=b.dataset.id;state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):state.favorites.concat(id);save();render();}
    if(act==='export')exportReport();
    if(act==='shoe-add'){const i=Number(b.dataset.index),s=state.shoes[i];if(s){const n=Number(prompt('Kolik kilometrů přičíst?', '5'));if(Number.isFinite(n)&&n>0&&n<=200){s.used=(Number(s.used)||0)+n;save();render();}}}
    if(act==='shoe-active'){const i=Number(b.dataset.index);state.shoes=state.shoes.map((s,j)=>({...s,active:j===i}));save();render();}
    if(act==='shoe-delete'){const i=Number(b.dataset.index);state.shoes.splice(i,1);save();render();}
  }
  function onChange(e) {
    if(e.target.matches('[data-effort]')){state.effort[e.target.dataset.effort]=Number(e.target.value)||null;save();toast('Náročnost uložena odděleně od historie.');}
    if(e.target.matches('[data-check]')){state.checks[e.target.dataset.check]=e.target.checked;save();}
    if(e.target.id==='arsCompareA'||e.target.id==='arsCompareB')compare();
  }
  function onInput(e){if(['arsSpeed','arsPace','arsHillKm','arsHillPct'].includes(e.target.id))updateConverters();}
  function onSubmit(e){if(e.target.id!=='arsShoeForm')return;e.preventDefault();const fd=new FormData(e.target),name=String(fd.get('name')||'').trim(),limit=Number(fd.get('limit'));if(!name||!Number.isFinite(limit)||limit<50||limit>3000)return;state.shoes.push({name,limit,used:0,active:state.shoes.length===0});save();render();toast('Obuv přidána.');}
  function init(){
    const tab=$('tab-performance');if(!tab)return;
    root=document.createElement('section');root.id='treadlyArsenalRoot';root.className='ars-root';tab.appendChild(root);
    root.addEventListener('click',onClick);root.addEventListener('change',onChange);root.addEventListener('input',onInput);root.addEventListener('submit',onSubmit);
    render();
  }
  const link=document.createElement('link');link.rel='stylesheet';link.href='./treadly-arsenal.css';document.head.appendChild(link);
  window.TreadlyArsenal={refresh:render,exportReport};
  window.addEventListener('treadly:history-updated',render);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();