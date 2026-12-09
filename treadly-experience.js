/* Treadly Experience Update — presentation and coaching layer.
   Intentionally separate from the FTMS/run engine: modes never send treadmill commands. */
(function () {
  'use strict';
  const KEY = 'treadly_experience_v1';
  const MODES = [
    { id: 'performance', name: 'Performance', icon: '◈', desc: 'Velké živé metriky a soustředění na výkon.' },
    { id: 'challenge', name: 'Challenge', icon: '✦', desc: 'Výzvy, postup, milníky a virtuální soupeř.' },
    { id: 'simple', name: 'Simple', icon: '○', desc: 'Čisté rozhraní s nejdůležitějšími údaji.' },
    { id: 'interval', name: 'Interval', icon: '↗', desc: 'Přehled úseků a odpočinku v intervalovém tréninku.' }
  ];
  let settings = { mode: 'performance', metrics: { speed: true, incline: true, hr: true, elapsed: true, distance: true, elevation: true } };
  try { settings = Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  if (!MODES.some(m => m.id === settings.mode)) settings.mode = 'performance';
  settings.metrics = Object.assign({ speed:true, incline:true, hr:true, elapsed:true, distance:true, elevation:true }, settings.metrics || {});
  const $ = id => document.getElementById(id);
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const runs = () => (typeof workoutHistory !== 'undefined' && Array.isArray(workoutHistory)) ? workoutHistory.slice().filter(x => x && x.dateIso) : [];
  const km = w => Math.max(0, Number(w.distanceMeters) || 0) / 1000;
  const mins = w => Math.max(0, Number(w.durationSec) || 0) / 60;
  const fmt = n => Number(n || 0).toLocaleString('cs-CZ', { maximumFractionDigits: 1 });
  const dateKey = d => { const x = new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
  const sameMonth = (a,b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth();
  function persist(){ try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {} }
  function card(title, eyebrow, body, extra=''){ return '<section class="tlx-card '+extra+'"><div class="tlx-card-head"><div><span class="tlx-eyebrow">'+eyebrow+'</span><h3>'+title+'</h3></div></div>'+body+'</section>'; }

  function buildModeUI(){
    const idle = $('idleLauncherSection');
    if (idle && !$('tlxModePanel')) {
      const section = document.createElement('section');
      section.id='tlxModePanel'; section.className='tlx-card tlx-mode-panel';
      section.innerHTML='<div class="tlx-card-head"><div><span class="tlx-eyebrow">PŘIZPŮSOB SI BĚH</span><h3>Režim aplikace</h3><p>Režim mění pouze zobrazení. Ovládání pásu a ukládání běhu zůstává stejné.</p></div></div><div class="tlx-mode-grid">'+MODES.map(m=>'<button type="button" class="tlx-mode-btn" data-mode="'+m.id+'" aria-pressed="false"><span>'+m.icon+'</span><strong>'+m.name+'</strong><small>'+m.desc+'</small></button>').join('')+'</div>';
      idle.insertAdjacentElement('afterend',section);
      section.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>setMode(btn.dataset.mode)));
    }
    const weekly = $('weeklyOverviewContainer');
    const performance = $('tab-performance');
    if (weekly && performance && !$('tlxInsights')) {
      const anchor=weekly.closest('section') || weekly;
      const wrap=document.createElement('div'); wrap.id='tlxInsights'; wrap.className='tlx-insights';
      wrap.innerHTML='<div id="tlxCoach"></div><div id="tlxCalendar"></div><div id="tlxLoad"></div><div id="tlxSeason"></div><div id="tlxRoute"></div><div id="tlxWrapped"></div><div id="tlxMetrics"></div>';
      anchor.insertAdjacentElement('afterend',wrap);
    }
    const history = $('historyContainer');
    if(history && !$('tlxCompare')){
      const compare=document.createElement('section'); compare.id='tlxCompare'; compare.className='tlx-card tlx-compare';
      compare.innerHTML='<div class="tlx-card-head"><div><span class="tlx-eyebrow">ANALÝZA TRÉNINKŮ</span><h3>Porovnat dva běhy</h3></div></div><div class="tlx-compare-controls"><select id="tlxCompareA" aria-label="První běh"></select><select id="tlxCompareB" aria-label="Druhý běh"></select></div><div id="tlxCompareResult" class="tlx-compare-result"></div>';
      history.parentNode.insertBefore(compare,history);
    }
    const run = $('activeRunSection');
    if(run && !$('tlxRunAssist')){
      const assist=document.createElement('section'); assist.id='tlxRunAssist'; assist.className='tlx-run-assist';
      assist.innerHTML='<div class="tlx-active-mode-switcher" aria-label="Přepnout režim">'+MODES.map(m=>'<button type="button" data-mode="'+m.id+'">'+m.icon+' '+m.name+'</button>').join('')+'</div><div id="tlxPaceCoach"></div><div id="tlxGhost"></div><div id="tlxInterval"></div><div id="tlxChallenge"></div>'; assist.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>setMode(btn.dataset.mode)));
      run.insertBefore(assist,run.firstChild.nextSibling);
    }
    const statIds={speed:'liveSpeed',incline:'liveIncline',hr:'liveHR',elapsed:'liveElapsed',distance:'liveDistance',elevation:'liveElevation'};
    Object.keys(statIds).forEach(key=>{const el=$(statIds[key]);const parent=el&&el.closest('.stat-tile');if(parent)parent.dataset.tlxMetric=key;});
    applyMetricVisibility();
    setMode(settings.mode);
  }

  function setMode(id){
    if(!MODES.some(m=>m.id===id)) return;
    settings.mode=id; persist();
    document.documentElement.dataset.treadlyMode=id;
    document.querySelectorAll('.tlx-mode-btn,.tlx-active-mode-switcher [data-mode]').forEach(btn=>{
      const active=btn.dataset.mode===id; btn.classList.toggle('is-active',active); btn.setAttribute('aria-pressed',String(active));
    });
    const badge=$('workoutBadge');
    if(badge && typeof runState!=='undefined' && runState.status!=='idle') badge.dataset.mode=id;
    renderAll();
  }

  function applyMetricVisibility(){
    document.querySelectorAll('[data-tlx-metric]').forEach(el=>{
      const key=el.dataset.tlxMetric;
      el.classList.toggle('tlx-metric-hidden', settings.metrics[key]===false);
    });
    const box=$('tlxMetrics');
    if(box) box.innerHTML=card('Zobrazení statistik','PŘIZPŮSOBENÍ','<div class="tlx-metric-toggles">'+Object.entries({speed:'Rychlost',incline:'Sklon',hr:'Tep',elapsed:'Čas',distance:'Vzdálenost',elevation:'Převýšení'}).map(([k,v])=>'<label><input type="checkbox" data-metric="'+k+'" '+(settings.metrics[k]?'checked':'')+'> '+v+'</label>').join('')+'</div>');
    if(box) box.querySelectorAll('[data-metric]').forEach(input=>input.addEventListener('change',()=>{settings.metrics[input.dataset.metric]=input.checked;persist();applyMetricVisibility();}));
  }

  function renderInsights(){
    const list=runs().sort((a,b)=>new Date(a.dateIso)-new Date(b.dateIso));
    const now=new Date(), month=list.filter(w=>sameMonth(new Date(w.dateIso),now));
    const weekStart=new Date(now); weekStart.setHours(0,0,0,0); weekStart.setDate(now.getDate()-((now.getDay()+6)%7));
    const week=list.filter(w=>new Date(w.dateIso)>=weekStart);
    const totalKm=list.reduce((s,w)=>s+km(w),0), monthKm=month.reduce((s,w)=>s+km(w),0);
    const last=list[list.length-1], prior=last?list.slice(0,-1).reverse().find(w=>w.workoutName===last.workoutName):null;
    const daysSince=last?Math.max(0,Math.floor((Date.now()-new Date(last.dateIso).getTime())/86400000)):null;
    const load=week.reduce((s,w)=>s+mins(w)*(Number(w.rating)||7)/7,0);
    const coach=$('tlxCoach');
    if(coach){
      let headline='Začni postupně a drž pravidelnost.', advice='První krok je vytvořit si udržitelný rytmus tréninků.';
      if(list.length>=2 && week.length===0){headline='Tento týden zatím bez běhu.';advice='Zvaž lehký návratový trénink podle toho, jak se cítíš.';}
      else if(week.length>=4){headline='Máš za sebou aktivní týden.';advice='Dopřej si lehčí den nebo odpočinek. Další trénink přizpůsob pocitu a únavě.';}
      else if(last && daysSince===0){headline='Dnešní trénink je hotový.';advice='Zapiš si, jak ses cítil, a dej tělu čas na regeneraci.';}
      else if(last && daysSince>=2){headline='Je čas na klidný návrat.';advice='Pokud se cítíš dobře, zvol lehký běh bez honění rychlosti.';}
      else if(week.length>0){headline='Dobrá práce, pokračuj v rytmu.';advice='Střídej náročnější a lehčí tréninky. Zvyšuj objem postupně.';}
      coach.innerHTML=card('Trenérský přehled','TREADLY COACH','<div class="tlx-coach-message"><strong>'+headline+'</strong><p>'+advice+'</p><small>Automatická doporučení vycházejí pouze z uložené historie, nejsou zdravotním posouzením.</small></div><div class="tlx-mini-stats"><span><b>'+week.length+'</b> běhů tento týden</span><span><b>'+fmt(week.reduce((s,w)=>s+km(w),0))+' km</b> tento týden</span></div>');
    }
    const cal=$('tlxCalendar');
    if(cal){
      const start=new Date(now.getFullYear(),now.getMonth(),1), days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(), offset=(start.getDay()+6)%7;
      const counts={}; list.forEach(w=>{const k=dateKey(w.dateIso);counts[k]=(counts[k]||0)+1;});
      const cells=Array.from({length:offset},()=>'<span class="tlx-day empty"></span>');
      for(let d=1;d<=days;d++){const key=dateKey(new Date(now.getFullYear(),now.getMonth(),d));cells.push('<span class="tlx-day '+(counts[key]?'has-run':'')+'" title="'+d+'. '+(counts[key]||0)+' běhů">'+d+(counts[key]?'<i>'+counts[key]+'</i>':'')+'</span>');}
      cal.innerHTML=card('Tréninkový kalendář','KALENDÁŘ','<div class="tlx-calendar-title">'+now.toLocaleDateString('cs-CZ',{month:'long',year:'numeric'})+'</div><div class="tlx-calendar-grid">'+['Po','Út','St','Čt','Pá','So','Ne'].map(x=>'<b>'+x+'</b>').join('')+cells.join('')+'</div><p class="tlx-muted">Zvýrazněné dny obsahují uložený běh.</p>');
    }
    const loadBox=$('tlxLoad');
    if(loadBox){
      const recovery=daysSince===null?'Zatím bez záznamu':daysSince===0?'Běžel/a jsi dnes':daysSince===1?'Poslední běh byl včera':'Od posledního běhu: '+daysSince+' dní';
      loadBox.innerHTML=card('Zátěž a regenerace','ORIENTAČNÍ PŘEHLED','<div class="tlx-load-grid"><div><strong>'+Math.round(load)+'</strong><span>orientační body zátěže za 7 dní</span></div><div><strong>'+recovery+'</strong><span>podle data posledního záznamu</span></div></div><p class="tlx-muted">Zátěž je jednoduchý součet minut upravený podle hodnocení běhu, nikoli zdravotní nebo fyziologický ukazatel.</p>');
    }
    const season=$('tlxSeason');
    if(season){
      const goal=30, done=monthKm, reward=done>=goal?'🏆 Měsíční trofej odemčena':'🎯 Měsíční výzva';
      season.innerHTML=card('Sezónní výzva','TENTO MĚSÍC','<div class="tlx-route-top"><strong>'+fmt(done)+' / '+goal+' km</strong><span>'+reward+'</span></div><div class="tlx-route-track"><span style="width:'+Math.min(100,done/goal*100)+'%"></span></div><p class="tlx-muted">Měsíční cíl se počítá z uložených běhů. Výzva je motivační a lze ji plnit vlastním tempem.</p>');
    }
    const route=$('tlxRoute');
    if(route){
      const next=Math.floor(totalKm/10)*10+10, pct=Math.min(100,(totalKm%10)/10*100);
      route.innerHTML=card('Virtuální běžecká trasa','CESTA POKROKU','<div class="tlx-route-top"><strong>'+fmt(totalKm)+' km</strong><span>Další milník: '+next+' km</span></div><div class="tlx-route-track"><span style="width:'+pct+'%"></span><i style="left:'+pct+'%"></i></div><div class="tlx-milestone-row"><span>🏁 Start</span><span>🏅 '+next+' km</span></div><p class="tlx-muted">Každých dalších 10 km odemyká nový milník. Celkový postup se počítá z uložených běhů.</p>');
    }
    const wrapped=$('tlxWrapped');
    if(wrapped){
      const year=list.filter(w=>new Date(w.dateIso).getFullYear()===now.getFullYear());
      const ykm=year.reduce((s,w)=>s+km(w),0), ymins=year.reduce((s,w)=>s+mins(w),0);
      wrapped.innerHTML=card('Treadly Wrapped · '+now.getFullYear(),'ROČNÍ PŘEHLED','<div class="tlx-mini-stats"><span><b>'+year.length+'</b> tréninků</span><span><b>'+fmt(ykm)+' km</b> naběháno</span><span><b>'+Math.round(ymins/60)+' h</b> v pohybu</span></div><p class="tlx-muted">Souhrn se aktualizuje automaticky podle historie. Export a záloha historie zůstávají dostupné v sekci Historie.</p>');
    }
    const cmpA=$('tlxCompareA'), cmpB=$('tlxCompareB');
    if(cmpA && cmpB){
      const options=list.slice().reverse().map(w=>'<option value="'+esc(w.id)+'">'+new Date(w.dateIso).toLocaleDateString('cs-CZ')+' · '+esc(w.workoutName||'Běh')+' · '+km(w).toFixed(2)+' km</option>').join('');
      const oldA=cmpA.value,oldB=cmpB.value; cmpA.innerHTML=options;cmpB.innerHTML=options;
      if(oldA && [...cmpA.options].some(o=>o.value===oldA))cmpA.value=oldA;
      if(oldB && [...cmpB.options].some(o=>o.value===oldB))cmpB.value=oldB;
      if(!cmpA.value && cmpA.options.length)cmpA.selectedIndex=0;
      if(!cmpB.value && cmpB.options.length>1)cmpB.selectedIndex=1;
      const update=()=>renderCompare(list);
      cmpA.onchange=update;cmpB.onchange=update;renderCompare(list);
    }
  }

  function renderCompare(list){
    const a=$('tlxCompareA'),b=$('tlxCompareB'),out=$('tlxCompareResult');if(!a||!b||!out)return;
    const x=list.find(w=>String(w.id)===a.value),y=list.find(w=>String(w.id)===b.value);
    if(!x||!y){out.textContent='Pro porovnání ulož alespoň dva běhy.';return;}
    const pace=w=>w.distanceMeters>0&&w.durationSec>0?Math.round(w.durationSec/(w.distanceMeters/1000)):0;
    const p=w=>{const v=pace(w);return v?Math.floor(v/60)+':'+String(v%60).padStart(2,'0'):'—';};
    out.innerHTML='<div><span>Vzdálenost</span><b>'+km(x).toFixed(2)+' km</b><b>'+km(y).toFixed(2)+' km</b></div><div><span>Čas</span><b>'+Math.round(mins(x))+' min</b><b>'+Math.round(mins(y))+' min</b></div><div><span>Tempo</span><b>'+p(x)+'/km</b><b>'+p(y)+'/km</b></div><div><span>Hodnocení</span><b>'+(x.rating||7)+'/10</b><b>'+(y.rating||7)+'/10</b></div>';
  }

  function renderRunAssist(){
    const ghost=$('tlxGhost'),interval=$('tlxInterval'),challenge=$('tlxChallenge'),pace=$('tlxPaceCoach');
    if(typeof runState==='undefined'||runState.status==='idle'){
      if(ghost)ghost.innerHTML='';if(interval)interval.innerHTML='';if(challenge)challenge.innerHTML='';if(pace)pace.innerHTML='';return;
    }
    const list=runs(), prior=list.slice().reverse().find(w=>w.workoutName===runState.workoutName);
    if(pace){const actual=Number(runState.actualSpeed)||0,target=Number(runState.targetSpeed)||0,diff=actual-target;pace.innerHTML='<div class="tlx-assist-box"><span class="tlx-eyebrow">PACE COACH</span><strong>'+fmt(actual)+' / '+fmt(target)+' km/h</strong><p>'+(Math.abs(diff)<0.3?'Držíš cílové tempo.':diff>0.3?'Jsi rychlejší než plán. Zvaž, jestli je tempo stále pohodlné.':'Zaostáváš za cílem. Zrychluj jen pokud se cítíš dobře.')+'</p></div>';}
    if(ghost){
      if(prior && km(prior)>0 && mins(prior)>0){
        const expected=km(prior)*(Math.max(0,Number(runState.totalElapsedSec)||0)/Math.max(1,Number(prior.durationSec)||1));
        const diff=(Number(runState.distanceMeters)||0)/1000-expected;
        ghost.innerHTML='<div class="tlx-assist-box"><span class="tlx-eyebrow">GHOST RUNNER</span><strong>Virtuální soupeř</strong><p>Proti poslednímu běhu tohoto tréninku jsi '+(diff>=0?'vpředu o ':'pozadu o ')+Math.abs(diff).toFixed(2)+' km.</p></div>';
      } else ghost.innerHTML='<div class="tlx-assist-box"><span class="tlx-eyebrow">GHOST RUNNER</span><strong>Soupeř se připravuje</strong><p>Dokonči tento trénink a příště se můžeš porovnat se svým minulým výkonem.</p></div>';
    }
    if(interval){
      const step=runState.expandedSteps&&runState.expandedSteps[runState.currentStepIndex];
      const next=runState.expandedSteps&&runState.expandedSteps[runState.currentStepIndex+1];
      interval.innerHTML='<div class="tlx-assist-box"><span class="tlx-eyebrow">INTERVAL COACH</span><strong>'+esc(step&&step.name||'Aktuální úsek')+'</strong><p>Úsek '+(Number(runState.currentStepIndex||0)+1)+' / '+(runState.expandedSteps||[]).length+' · Cíl '+fmt(runState.targetSpeed)+' km/h · Sklon '+fmt(runState.targetIncline)+' %</p><small>Další: '+esc(next&&next.name||'Závěrečný úsek')+'</small></div>';
    }
    if(challenge){
      const today=runs().filter(w=>dateKey(w.dateIso)===dateKey(new Date())).reduce((s,w)=>s+km(w),0)+(Number(runState.distanceMeters)||0)/1000;
      const target=3;
      challenge.innerHTML='<div class="tlx-assist-box"><span class="tlx-eyebrow">DNEŠNÍ VÝZVA</span><strong>'+today.toFixed(2)+' / '+target+' km</strong><div class="tlx-route-track"><span style="width:'+Math.min(100,today/target*100)+'%"></span></div><small>'+ (today>=target?'Výzva splněna. Skvělá práce!':'Každý kilometr tě přibližuje k cíli.')+'</small></div>';
    }
  }

  function renderAll(){ renderInsights(); renderRunAssist(); }
  function init(){
    buildModeUI();
    const modePanel=$('tlxModePanel');
    if(modePanel) modePanel.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();btn.click();}}));
    const originalSave=window.saveHistory;
    if(typeof originalSave==='function'&&!window.__tlxBackupWrapped){
      window.saveHistory=function(){const result=originalSave.apply(this,arguments);try{localStorage.setItem('treadly_auto_history_backup_v1',JSON.stringify({savedAt:new Date().toISOString(),history:workoutHistory||[]}));}catch(_){}return result;};
      window.__tlxBackupWrapped=true;
    }
    try{if(typeof workoutHistory!=='undefined')localStorage.setItem('treadly_auto_history_backup_v1',JSON.stringify({savedAt:new Date().toISOString(),history:workoutHistory||[]}));}catch(_){}
    const originalSwitch=window.switchTab;
    if(typeof originalSwitch==='function' && !window.__tlxSwitchWrapped){
      window.switchTab=function(tab){const result=originalSwitch.apply(this,arguments);if(tab==='performance'||tab==='history'||tab==='run')renderAll();return result;};
      window.__tlxSwitchWrapped=true;
    }
    const originalTick=window.tickSecond;
    if(typeof originalTick==='function'&&!window.__tlxTickWrapped){
      window.tickSecond=function(){const result=originalTick.apply(this,arguments);renderRunAssist();return result;};
      window.__tlxTickWrapped=true;
    }
    renderAll();
    window.TreadlyExperience={setMode,render:renderAll};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();