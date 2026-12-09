(function(){
'use strict';
var rootId='treadlyHomeOverview';
var $=function(id){return document.getElementById(id);};
var num=function(v){var n=Number(v);return Number.isFinite(n)?n:0;};
var dateKey=function(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
function render(){
 var root=$(rootId),data=window.TreadlyData;if(!root||!data||typeof data.getHistory!=='function')return;
 var list=(data.getHistory()||[]).filter(function(x){return x&&x.dateIso&&Number.isFinite(Date.parse(x.dateIso));});
 var now=new Date(),monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 var week=list.filter(function(x){return new Date(x.dateIso)>=monday;});
 var km=week.reduce(function(s,x){return s+num(x.distanceMeters)/1000;},0),mins=week.reduce(function(s,x){return s+num(x.durationSec)/60;},0);
 var kcal=week.reduce(function(s,x){return s+num(x.calories);},0),elev=week.reduce(function(s,x){return s+num(x.elevationMeters);},0);
 var days=['Po','Út','St','Čt','Pá','So','Ne'],todayIndex=(now.getDay()+6)%7,dayKm=days.map(function(_,i){var d=new Date(monday);d.setDate(d.getDate()+i);var key=dateKey(d);return list.filter(function(x){return dateKey(new Date(x.dateIso))===key;}).reduce(function(s,x){return s+num(x.distanceMeters)/1000;},0);});
 var target=5,pct=Math.min(100,Math.round(week.length/target*100));
 var maxDay=Math.max(1,...dayKm);
 var dayBars=days.map(function(label,i){return '<div class="tly-day '+(dayKm[i]>0?'is-active':'')+'"><i style="height:'+Math.max(8,Math.round(dayKm[i]/maxDay*27))+'px"></i><span>'+label+'</span></div>';}).join('');
 var last=list.slice().sort(function(a,b){return Date.parse(b.dateIso)-Date.parse(a.dateIso);})[0];
 var lastHtml=last?'<div class="tly-last-run"><div class="tly-run-art" aria-hidden="true">🏃</div><div><div class="tly-home-head" style="margin-bottom:8px"><strong>Poslední běh</strong><span>'+esc(new Date(last.dateIso).toLocaleDateString('cs-CZ',{day:'numeric',month:'short'}))+'</span></div><div class="tly-run-data"><div><small>Vzdálenost</small><strong>'+(num(last.distanceMeters)/1000).toFixed(2)+' km</strong></div><div><small>Čas</small><strong>'+Math.floor(num(last.durationSec)/60)+' min</strong></div><div><small>Průměrná rychlost</small><strong>'+(num(last.distanceMeters)/Math.max(1,num(last.durationSec))*3.6/1000).toFixed(1)+' km/h</strong></div><div><small>Převýšení</small><strong>'+Math.round(num(last.elevationMeters))+' m</strong></div></div></div></div>':'<p class="tly-home-empty">Zatím tu není žádný uložený běh. Až dokončíš první trénink, objeví se tady jeho přehled.</p>';
 root.innerHTML='<section class="tly-home-card"><div class="tly-home-head"><strong>📈 Týdenní pokrok</strong><span>Cíl: '+target+' běhů</span></div><div class="tly-week-wrap"><div class="tly-ring" style="--progress:'+pct+'%"><strong>'+pct+'%</strong><small>týdenní cíl</small></div><div class="tly-week-stats"><div class="tly-week-stat"><span>🏃 Běhy</span><strong>'+week.length+' / '+target+'</strong></div><div class="tly-week-stat"><span>🛣️ Vzdálenost</span><strong>'+km.toFixed(1)+' km</strong></div><div class="tly-week-stat"><span>⏱️ Čas</span><strong>'+Math.floor(mins)+' min</strong></div><div class="tly-week-stat"><span>🔥 Energie</span><strong>'+Math.round(kcal)+' kcal</strong></div></div></div><div class="tly-week-days">'+dayBars+'</div></section><section class="tly-home-card"><div class="tly-home-head"><strong>🏅 Poslední běh</strong><button class="tly-home-link" type="button" onclick="switchTab(\'history\')">Historie →</button></div>'+lastHtml+'</section><section class="tly-home-card"><div class="tly-home-head"><strong>⚡ Připraven pokračovat?</strong><span>'+Math.round(elev)+' m převýšení tento týden</span></div><div class="tly-week-stat"><span>Dokončené tréninky tento týden</span><strong>'+week.length+'</strong></div><div class="tly-week-stat" style="margin-top:8px"><span>Celková vzdálenost</span><strong>'+km.toFixed(1)+' km</strong></div></section>';
}
window.TreadlyHome={render:render};
window.addEventListener('treadly:history-updated',render);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();