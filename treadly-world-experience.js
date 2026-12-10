(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var num=function(v){var n=Number(v);return Number.isFinite(n)?n:0;};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var validRuns=function(){try{return window.TreadlyData&&typeof window.TreadlyData.getHistory==='function'?(window.TreadlyData.getHistory()||[]).filter(function(x){return x&&x.dateIso&&Number.isFinite(Date.parse(x.dateIso));}):[];}catch(e){return[];}};
var km=function(x){return Math.max(0,num(x.distanceMeters)/1000);};
var dayKey=function(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
var monday=function(d){var x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x;};
var fmtTime=function(sec){sec=Math.max(0,Math.floor(num(sec)));var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);return h? h+' h '+String(m).padStart(2,'0')+' min':m+' min';};
var WORLD_STAGES=[{name:'Neonové město',icon:'🌆',km:0,desc:'Začátek tvé výpravy.'},{name:'Říční stezka',icon:'🌉',km:10,desc:'Klidná cesta podél vody.'},{name:'Zelený okruh',icon:'🌲',km:30,desc:'Cesta mezi stromy.'},{name:'Horský hřeben',icon:'⛰️',km:60,desc:'Výzva pro vytrvalé.'},{name:'Fialové pobřeží',icon:'🌊',km:100,desc:'Nové obzory.'},{name:'Polární záře',icon:'🌌',km:180,desc:'Noční výprava.'},{name:'Skyline',icon:'✨',km:300,desc:'Vrchol běžeckého světa.'}];
function totals(list){return list.reduce(function(a,w){a.km+=km(w);a.min+=num(w.durationSec)/60;a.kcal+=num(w.calories);a.elev+=num(w.elevationMeters);return a;},{km:0,min:0,kcal:0,elev:0});}
function renderHome(){
 var root=$('treadlyHomeOverview'),data=window.TreadlyData;if(!root||!data||typeof data.getHistory!=='function')return;
 var list=validRuns().sort(function(a,b){return Date.parse(b.dateIso)-Date.parse(a.dateIso);}),now=new Date(),start=monday(now),week=list.filter(function(w){return new Date(w.dateIso)>=start;}),w=totals(week),all=totals(list),prev=list.filter(function(x){var d=new Date(x.dateIso);return d>=new Date(start.getTime()-28*86400000)&&d<start;}),prevKm=totals(prev).km/4,pace=prevKm>0?Math.min(150,Math.round(w.km/prevKm*100)):0;
 var days=['Po','Út','St','Čt','Pá','So','Ne'],today=(now.getDay()+6)%7,dayValues=days.map(function(_,i){var d=new Date(start);d.setDate(d.getDate()+i);var key=dayKey(d);return week.filter(function(x){return dayKey(new Date(x.dateIso))===key;}).reduce(function(s,x){return s+km(x);},0);}),max=Math.max(.1,...dayValues);
 var bars=dayValues.map(function(v,i){return'<div class="tw-day '+(i===today?'is-today':'')+'"><i style="height:'+Math.max(7,Math.round(v/max*52))+'px"></i><small>'+days[i]+'</small></div>';}).join('');
 var stage=0;WORLD_STAGES.forEach(function(s,i){if(all.km>=s.km)stage=i;});var current=WORLD_STAGES[stage],next=WORLD_STAGES[stage+1],progress=next?Math.max(0,Math.min(100,(all.km-current.km)/(next.km-current.km)*100)):100;
 var last=list[0],lastHtml=last?'<div class="tw-last-run"><div class="tw-last-art">🏃</div><div class="tw-last-copy"><small>'+esc(new Date(last.dateIso).toLocaleDateString('cs-CZ',{weekday:'long',day:'numeric',month:'long'}))+'</small><strong>'+esc(last.title||last.workoutName||'Běh')+'</strong><div class="tw-last-metrics"><span><b>'+(km(last)).toFixed(2)+'</b> km</span><span><b>'+fmtTime(last.durationSec)+'</b></span><span><b>'+(num(last.distanceMeters)/Math.max(1,num(last.durationSec))*3.6).toFixed(1)+'</b> km/h</span></div></div></div>':'<div class="tw-empty">Tvoje první výprava teprve čeká. Až dokončíš běh, objeví se tady jeho záznam.</div>';
 var diagnostics=window.TreadlyData&&window.TreadlyData.getTelemetryDiagnostics?window.TreadlyData.getTelemetryDiagnostics():null,connected=!!(diagnostics&&(diagnostics.connected||diagnostics.demo));
 var selected=$('activeWorkoutTitleDisplay'),planName=selected&&selected.textContent&&selected.textContent!=='Načítám…'?selected.textContent:'Vyber si svůj další trénink';
 root.innerHTML='<div class="tw-home">'+
 '<section class="tw-world-hero"><div class="tw-hero-top"><span class="tw-world-tag"><i></i> TREADLY WORLD</span><span class="tw-world-chip">'+current.icon+' '+esc(current.name)+'</span></div><div class="tw-hero-copy"><small>TVÁ BĚŽECKÁ VÝPRAVA</small><h2>Každý kilometr<br>otevírá nový svět.</h2><p>'+esc(current.desc)+' Tvoje cesta se mění s každým uloženým během.</p><div class="tw-hero-stats"><div><b>'+all.km.toFixed(1)+'</b><small>CELKEM KM</small></div><div><b>'+list.length+'</b><small>VÝPRAV</small></div><div><b>'+Math.round(all.min)+'</b><small>MINUT</small></div></div></div><div class="tw-route-dots"><span class="done">✦</span><i></i><span class="'+(stage>=1?'done':'')+'">✦</span><i></i><span class="'+(stage>=3?'done':'')+'">✦</span><i></i><span class="'+(stage>=5?'done':'')+'">✦</span></div></section>'+
 '<section class="tw-card tw-week-card"><div class="tw-card-head"><div><small>TVŮJ TÝDEN</small><h3>Rytmus výpravy</h3></div><span class="tw-week-pill">'+week.length+' běhů</span></div><div class="tw-week-summary"><div><strong>'+w.km.toFixed(1)+' <small>km</small></strong><span>uběhnuto tento týden</span></div><div class="tw-week-mini"><b>'+fmtTime(w.min)+'</b><span>čas na pásu</span></div></div><div class="tw-week-bars">'+bars+'</div><div class="tw-week-foot"><span>🔥 '+Math.round(w.kcal)+' kcal</span><span>⛰️ '+Math.round(w.elev)+' m převýšení</span><span>'+(prevKm>0?' '+pace+' % předchozího průměru':'Začni tvořit svůj rytmus')+'</span></div></section>'+
 '<section class="tw-card tw-next-world"><div class="tw-next-art"><span>'+ (next?next.icon:'🏆') +'</span><i></i></div><div class="tw-next-copy"><small>DALŠÍ OBLAST</small><h3>'+(next?esc(next.name):'Svět dokončen!')+'</h3><p>'+(next?'Do odemčení zbývá '+Math.max(0,next.km-all.km).toFixed(1)+' km.':'Dosáhl jsi poslední oblasti.')+'</p><div class="tw-progress"><i style="width:'+progress+'%"></i></div><small class="tw-progress-label">'+all.km.toFixed(1)+' / '+(next?next.km:all.km)+' km</small></div><button type="button" onclick="switchTab(\'hq\')">Otevřít svět ↗</button></section>'+
 '<section class="tw-card tw-run-card"><div class="tw-card-head"><div><small>NAPOSLEDY NA PÁSU</small><h3>Poslední výprava</h3></div><button type="button" class="tw-link" onclick="switchTab(\'history\')">Historie ↗</button></div>'+lastHtml+'</section>'+
 '<section class="tw-card tw-plan-card"><div class="tw-plan-icon">🧭</div><div class="tw-plan-copy"><small>PŘIPRAVEN NA DALŠÍ KROK?</small><h3>'+esc(planName)+'</h3><p>Otevři svůj tréninkový plán nebo si vyber novou výpravu.</p></div><button type="button" onclick="switchTab(\'plan\')">Tréninkové plány ↗</button></section>'+
 '<section class="tw-card tw-device-card"><div class="tw-card-head"><div><small>PROPOJENÍ</small><h3>Stav běžeckého vybavení</h3></div><span class="tw-status '+(connected?'online':'')+'">'+(connected?(diagnostics.demo?'DEMO':'PŘIPOJENO'):'OFFLINE')+'</span></div><div class="tw-device-grid"><div><small>Rychlost</small><b>'+(connected&&Number.isFinite(diagnostics.actualSpeed)?diagnostics.actualSpeed.toFixed(1)+' km/h':'—')+'</b></div><div><small>Tep</small><b>'+(connected&&num(diagnostics.heartRate)>0?Math.round(diagnostics.heartRate)+' bpm':'—')+'</b></div><div><small>Sklon</small><b>'+(connected&&Number.isFinite(diagnostics.actualIncline)?diagnostics.actualIncline.toFixed(1)+' %':'—')+'</b></div></div></section></div>';
 if(window.TreadlyHome&&typeof window.TreadlyHome.renderLive==='function')window.TreadlyHome.renderLive();
}
function renderPlanBanner(){
 var tab=$('tab-plan');if(!tab||$('worldPlanHero'))return;
 var section=tab.querySelector('.glass-panel');if(!section)return;
 var hero=document.createElement('section');hero.id='worldPlanHero';hero.className='tw-plan-hero';hero.innerHTML='<div><small>TVŮJ TRÉNINKOVÝ ATLAS</small><h2>Naplánuj další výpravu.</h2><p>Sestav si trasu, uprav intervaly a připrav běh přesně podle svého tempa.</p></div><span>🗺️</span>';
 tab.insertBefore(hero,section);
}
function renderHistoryBanner(){
 var tab=$('tab-history');if(!tab||$('worldHistoryHero'))return;
 var section=tab.querySelector('.glass-panel');if(!section)return;
 var list=validRuns(),now=Date.now(),recent=list.filter(function(x){return now-Date.parse(x.dateIso)<=30*86400000;}),s=totals(recent);
 var hero=document.createElement('section');hero.id='worldHistoryHero';hero.className='tw-history-hero';hero.innerHTML='<div class="tw-history-scene"><span>📜</span></div><div><small>TVŮJ CESTOVNÍ DENÍK</small><h2>Každá výprava má svůj příběh.</h2><p>Posledních 30 dní · '+recent.length+' běhů · '+s.km.toFixed(1)+' km · '+Math.round(s.min)+' minut.</p></div>';
 tab.insertBefore(hero,section);
}
var BASES=[{name:'Tábor u stezky',km:0,icon:'⛺',desc:'První místo, kam se po běhu vracíš.'},{name:'Odpočinková chata',km:10,icon:'🏡',desc:'Malé útočiště pro první kilometry.'},{name:'Lesní základna',km:30,icon:'🌲',desc:'Zázemí uprostřed zelené stezky.'},{name:'Horská stanice',km:60,icon:'🏔️',desc:'Výhled na další vrcholy.'},{name:'Skyline observatoř',km:100,icon:'🌌',desc:'Tvoje vlastní základna nad městem.'}];
function renderBasecamp(){
 var root=$('treadlyHqRoot'),shell=root&&root.querySelector('.hq-ref-shell');if(!shell)return;
 var mount=shell.querySelector('#worldBasecamp');if(!mount){mount=document.createElement('section');mount.id='worldBasecamp';mount.className='tw-basecamp';shell.appendChild(mount);}
 var list=validRuns(),all=totals(list),level=0;BASES.forEach(function(b,i){if(all.km>=b.km)level=i;});var current=BASES[level],next=BASES[level+1],pct=next?Math.max(0,Math.min(100,(all.km-current.km)/(next.km-current.km)*100)):100;
 mount.innerHTML='<div class="tw-base-top"><div><small>TVÉ VLASTNÍ ZÁZEMÍ</small><h3>Běžecká základna</h3><p>Místo, které roste spolu s každým kilometrem.</p></div><span class="tw-base-level">LV. '+(level+1)+'</span></div><div class="tw-base-scene"><div class="tw-base-moon"></div><div class="tw-base-hill hill-a"></div><div class="tw-base-hill hill-b"></div><div class="tw-base-building">'+current.icon+'</div><div class="tw-base-path"></div><span class="tw-base-star star-a">✦</span><span class="tw-base-star star-b">✧</span></div><div class="tw-base-details"><div><small>AKTUÁLNÍ ZÁKLADNA</small><strong>'+esc(current.name)+'</strong><p>'+esc(current.desc)+'</p></div><div class="tw-base-next"><span>'+(next?'DALŠÍ VYLEPŠENÍ':'MAXIMÁLNÍ ÚROVEŇ')+'</span><b>'+(next?esc(next.name):'Skyline')+'</b><small>'+(next?Math.max(0,next.km-all.km).toFixed(1)+' km zbývá':'Všechna vylepšení odemčena')+'</small></div></div><div class="tw-progress"><i style="width:'+pct+'%"></i></div><div class="tw-base-foot">'+all.km.toFixed(1)+' / '+(next?next.km:all.km)+' km do další podoby základny</div>';
}
function init(){
 if(window.TreadlyHome)window.TreadlyHome.render=renderHome;
 renderHome();renderPlanBanner();renderHistoryBanner();
 var root=$('treadlyHqRoot');
 if(root){var observer=new MutationObserver(function(){if(!root.querySelector('#worldBasecamp'))renderBasecamp();});observer.observe(root,{childList:true,subtree:true});}
 renderBasecamp();
 window.addEventListener('treadly:history-updated',function(){renderHome();renderHistoryBanner();renderBasecamp();});
 document.addEventListener('visibilitychange',function(){if(!document.hidden){renderHome();renderBasecamp();}});
}
window.TreadlyWorldExperience={render:renderHome,renderBasecamp:renderBasecamp};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();