(function(){
'use strict';
const $=id=>document.getElementById(id);
const n=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function render(){
 const root=$('treadlyHomeOverview'),data=window.TreadlyData;
 if(!root||!data||typeof data.getHistory!=='function')return;
 const list=(data.getHistory()||[]).filter(x=>x&&x.dateIso&&Number.isFinite(Date.parse(x.dateIso))).sort((a,b)=>Date.parse(b.dateIso)-Date.parse(a.dateIso));
 const now=new Date(),monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 const week=list.filter(x=>new Date(x.dateIso)>=monday);
 const km=week.reduce((s,x)=>s+n(x.distanceMeters)/1000,0);
 const mins=week.reduce((s,x)=>s+n(x.durationSec)/60,0);
 const kcal=week.reduce((s,x)=>s+n(x.calories),0);
 const elev=week.reduce((s,x)=>s+n(x.elevationMeters),0);
 const days=['Po','Út','St','Čt','Pá','So','Ne'],today=(now.getDay()+6)%7;
 const dayKm=days.map((_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return list.filter(x=>dateKey(new Date(x.dateIso))===dateKey(d)).reduce((s,x)=>s+n(x.distanceMeters)/1000,0);});
 const max=Math.max(.15,...dayKm),target=5,pct=Math.min(100,Math.round(week.length/target*100));
 const bars=days.map((d,i)=>'<div class="pulse-week-day '+(i===today?'is-today':'')+'"><i style="height:'+Math.max(6,Math.round(dayKm[i]/max*52))+'px"></i><span>'+d+'</span></div>').join('');
 const last=list[0],lastMarkup=last?'<div class="pulse-last-run"><div class="pulse-run-art" aria-hidden="true">🏃</div><div><h4>'+esc(last.title||last.workoutName||'Poslední trénink')+'</h4><p>'+esc(new Date(last.dateIso).toLocaleDateString('cs-CZ',{weekday:'long',day:'numeric',month:'long'}))+'</p><div class="pulse-run-values"><div><small>Vzdálenost</small><strong>'+(n(last.distanceMeters)/1000).toFixed(2)+' km</strong></div><div><small>Čas</small><strong>'+Math.floor(n(last.durationSec)/60)+' min</strong></div><div><small>Průměrná rychlost</small><strong>'+(n(last.distanceMeters)/Math.max(1,n(last.durationSec))*3.6/1000).toFixed(1)+' km/h</strong></div><div><small>Převýšení</small><strong>'+Math.round(n(last.elevationMeters))+' m</strong></div></div></div></div>':'<div class="pulse-empty">Tady se objeví tvůj první dokončený běh.<br>Každý trénink se automaticky přidá do historie.</div>';
 root.innerHTML='<div class="pulse-dashboard">'+
 '<section class="pulse-welcome"><div class="pulse-eyebrow"><i></i> TVŮJ BĚŽECKÝ PŘEHLED</div><h2>Každý krok<br>je pokrok.</h2><p>Tvá aktivita za tento týden. Drž tempo a posouvej vlastní hranice.</p><div class="pulse-kpi-grid"><div class="pulse-kpi"><small>Vzdálenost týdne</small><strong>'+km.toFixed(1)+' <span>km</span></strong></div><div class="pulse-kpi"><small>Čas na pásu</small><strong>'+Math.floor(mins)+' <span>min</span></strong></div><div class="pulse-kpi"><small>Dokončené běhy</small><strong>'+week.length+' <span>/ '+target+'</span></strong></div><div class="pulse-kpi"><small>Spálená energie</small><strong>'+Math.round(kcal)+' <span>kcal</span></strong></div></div></section>'+
 '<section class="pulse-section"><div class="pulse-section-head"><div><small>TÝDENNÍ STATISTIKA</small><h3>Tvůj rytmus</h3></div><span class="pulse-eyebrow">'+pct+' % CÍLE</span></div><div class="pulse-week-layout"><div class="pulse-week-ring" style="--pct:'+pct+'%"><div><strong>'+pct+'%</strong><small>týdenní cíl</small></div></div><div class="pulse-week-metrics"><div class="pulse-week-metric"><span>🏃 Tréninky</span><strong>'+week.length+' / '+target+'</strong></div><div class="pulse-week-metric"><span>⏱️ Celkový čas</span><strong>'+Math.floor(mins)+' min</strong></div><div class="pulse-week-metric"><span>🔥 Energie</span><strong>'+Math.round(kcal)+' kcal</strong></div><div class="pulse-week-metric"><span>⛰️ Převýšení</span><strong>'+Math.round(elev)+' m</strong></div></div></div><div class="pulse-week-bars">'+bars+'</div></section>'+
 '<section class="pulse-section"><div class="pulse-section-head"><div><small>NAPOSLEDY NA PÁSU</small><h3>Poslední běh</h3></div><button type="button" onclick="switchTab(\'history\')">Celá historie ↗</button></div>'+lastMarkup+'</section>'+
 '<section class="pulse-section"><div class="pulse-section-head"><div><small>STAV ZAŘÍZENÍ</small><h3>Živá data</h3></div><span class="pulse-eyebrow" id="tlyLiveStatus">OFFLINE</span></div><div class="pulse-live-strip"><div class="pulse-live-cell"><small>Rychlost</small><strong id="tlyLiveSpeed">—</strong><span>km/h</span></div><div class="pulse-live-cell"><small>Tep</small><strong id="tlyLiveHR">—</strong><span>bpm</span></div><div class="pulse-live-cell"><small>Sklon</small><strong id="tlyLiveIncline">—</strong><span>%</span></div><div class="pulse-live-cell"><small>Vzdálenost</small><strong id="tlyLiveDistance">—</strong><span>km</span></div></div></section></div>';
 renderLive();
}
function renderLive(){
 const d=window.TreadlyData&&window.TreadlyData.getTelemetryDiagnostics?window.TreadlyData.getTelemetryDiagnostics():null;if(!d)return;
 const connected=!!(d.connected||d.demo),status=$('tlyLiveStatus'),speed=$('tlyLiveSpeed'),hr=$('tlyLiveHR'),incline=$('tlyLiveIncline'),distance=$('tlyLiveDistance');
 if(status)status.textContent=d.demo?'DEMO':(d.connected?'PŘIPOJENO':'OFFLINE');
 if(speed)speed.textContent=connected&&Number.isFinite(d.actualSpeed)?d.actualSpeed.toFixed(1):'—';
 if(hr)hr.textContent=connected&&Number.isFinite(d.heartRate)&&d.heartRate>0?Math.round(d.heartRate):'—';
 if(incline)incline.textContent=connected&&Number.isFinite(d.actualIncline)?d.actualIncline.toFixed(1):'—';
 const liveDist=$('liveDistance');if(distance)distance.textContent=liveDist?liveDist.textContent:'—';
}
function init(){
 const header=document.querySelector('header.safe-header');
 if(header){const logo=header.querySelector('.w-9.h-9');if(logo)logo.classList.add('pulse-brand-mark');}
 if(window.TreadlyHome){window.TreadlyHome.render=render;}
 render();
 window.addEventListener('treadly:history-updated',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderLive();});
}
window.TreadlyPulseUI={render,renderLive};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();