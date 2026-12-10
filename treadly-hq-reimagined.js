(function(){
'use strict';
var ROOT='treadlyHqRoot',VIEW='home',observer=null;
var $=function(s,r){return (r||document).querySelector(s);};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var num=function(v){var n=Number(v);return Number.isFinite(n)?n:0;};
function history(){try{return window.TreadlyData&&window.TreadlyData.getHistory?window.TreadlyData.getHistory()||[]:[];}catch(e){return[];}}
function metrics(){
 var list=history(),km=0,week=0,runs=list.length,now=new Date(),monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 list.forEach(function(w){var d=num(w.distanceMeters)/1000;km+=d;if(new Date(w.dateIso)>=monday)week+=d;});
 var xp=0,s={};try{s=JSON.parse(localStorage.getItem('treadly_hq_v1')||'{}')||{};xp=num(s.xp);}catch(e){}
 return{list:list,km:km,week:week,runs:runs,xp:xp,level:Math.max(1,num(s.levelSeen)+1)};
}
function clone(selector){
 var el=$(selector,$('#'+ROOT));return el?el.outerHTML:'';
}
function contentFor(view){
 var pieces=[],add=function(s){var h=clone(s);if(h)pieces.push(h);};
 if(view==='map'){add('#thwExpansion .thw-card:nth-of-type(1)');}
 if(view==='missions'){add('.hq-ref-missions');add('#thwExpansion .thw-card:nth-of-type(2)');add('#thwExpansion .thw-card:nth-of-type(3)');add('#thwExpansion .thw-card:nth-of-type(5)');}
 if(view==='base'){add('#worldBasecamp');add('#thwExpansion .thw-card:nth-of-type(4)');add('#thwExpansion .thw-card:nth-of-type(6)');}
 if(view==='rewards'){add('.hq-ref-pass');add('#hqExtraDetails .hq-game-panel:nth-of-type(3)');add('.hq-game-pass');}
 if(view==='collection'){add('.hq-ref-bottom');add('#thwExpansion .thw-card:nth-of-type(7)');add('.hq-ref-extra .hq-game-panel:nth-of-type(1)');}
 if(!pieces.length)return '<div class="tly-empty-state"><span>✦</span><p>Tato část světa se právě připravuje.</p></div>';
 return pieces.join('');
}
function pageTitle(view){
 return ({map:['Mapa světa','Vyber oblast a pokračuj ve své cestě.'],missions:['Mise a výzvy','Malé cíle, které tě posouvají dál.'],base:['Moje základna','Tvoje místo, které roste s každým kilometrem.'],rewards:['Odměny','Bonusy za skutečně odběhané kilometry.'],collection:['Moje sbírka','Trofeje a úspěchy čekají tady.']})[view]||['Treadly World','Tvůj běžecký svět.'];
}
function mainHTML(m){
 var areas=[['Neonové město',0],['Říční stezka',10],['Zelený okruh',30],['Horský hřeben',60],['Fialové pobřeží',100],['Polární záře',180],['Skyline',300]],stage=0;
 areas.forEach(function(a,i){if(m.km>=a[1])stage=i;});
 var target=12,progress=Math.min(100,m.week/target*100),remaining=Math.max(0,target-m.week),nextArea=areas[stage+1],worldProgress=nextArea?Math.max(0,Math.min(100,(m.km-areas[stage][1])/(nextArea[1]-areas[stage][1])*100)):100;
 return '<div class="tly-hq-top"><div class="tly-brand"><span class="tly-brand-mark">✦</span><div><b>TREADLY WORLD</b><small>TVŮJ BĚŽECKÝ SVĚT</small></div></div><div class="tly-level"><span>ÚROVEŇ</span><b>'+m.level+'</b></div></div>'+
 '<section class="tly-world-scene"><div class="tly-scene-glow"></div><div class="tly-scene-copy"><span class="tly-eyebrow">KAŽDÝ KILOMETR OTEVÍRÁ NOVÝ SVĚT</span><h1>Tvoje další<br><em>výprava začíná.</em></h1><p>Objevuj nové oblasti, plň mise a buduj svůj vlastní běžecký svět.</p><button type="button" data-hq-view="map" class="tly-primary">Prozkoumat svět <span>↗</span></button></div><div class="tly-scene-caption"><span>✦ '+esc(areas[stage][0].toUpperCase())+'</span><span>'+String(stage+1).padStart(2,'0')+' / 07</span></div></section>'+
 '<section class="tly-progress-strip"><div class="tly-progress-head"><div><small>TVŮJ CELKOVÝ POSTUP</small><strong>'+m.km.toFixed(1)+' <i>km</i></strong></div><div class="tly-progress-meta"><b>'+m.runs+'</b><small>VÝPRAV</small></div></div><div class="tly-track"><i style="width:'+worldProgress+'%"></i></div><div class="tly-progress-foot"><span>Aktuální oblast</span><span>'+(nextArea?Math.max(0,nextArea[1]-m.km).toFixed(1)+' km do '+nextArea[0]:'Všechny oblasti odemčeny')+'</span></div></section>'+
 '<section class="tly-quest-teaser"><div class="tly-quest-icon">✧</div><div class="tly-quest-copy"><small>VÝZVA TOHOTO TÝDNE</small><b>'+remaining.toFixed(1)+' km do cíle</b><span>'+m.week.toFixed(1)+' / '+target+' km · postup podle tvého tempa</span><div class="tly-track"><i style="width:'+progress+'%"></i></div></div><button type="button" data-hq-view="missions" aria-label="Otevřít mise">›</button></section>'+
 '<div class="tly-section-label"><span>TVÉ SVĚTOVÉ CENTRUM</span><small>VYBER SI CESTU</small></div>'+
 '<section class="tly-portals">'+
 '<button type="button" class="tly-portal tly-portal-map" data-hq-view="map"><span class="tly-portal-art">⌖</span><b>Mapa světa</b><small>Oblasti a trasy</small><i>↗</i></button>'+
 '<button type="button" class="tly-portal tly-portal-missions" data-hq-view="missions"><span class="tly-portal-art">✧</span><b>Mise</b><small>Denní a týdenní cíle</small><i>↗</i></button>'+
 '<button type="button" class="tly-portal tly-portal-base" data-hq-view="base"><span class="tly-portal-art">⌂</span><b>Moje základna</b><small>Vlastní místo ve světě</small><i>↗</i></button>'+
 '<button type="button" class="tly-portal tly-portal-rewards" data-hq-view="rewards"><span class="tly-portal-art">◇</span><b>Odměny</b><small>Sezónní pas a bonusy</small><i>↗</i></button>'+
 '</section><button type="button" class="tly-collection-link" data-hq-view="collection"><span>🏆</span><span><b>Moje sbírka</b><small>Achievementy a trofeje jsou uložené stranou.</small></span><i>→</i></button>'+
 '<div class="tly-hq-footer"><span>BUĎ V POHYBU. SVĚT SE OTEVÍRÁ.</span><span>'+m.xp+' XP</span></div>';
}
function render(){
 var root=document.getElementById(ROOT);if(!root)return;
 var legacy=$('.hq-ref-shell',root);if(legacy)legacy.classList.add('tly-hq-legacy');
 var app=$('.tly-hq-new',root);
 if(!app){app=document.createElement('div');app.className='tly-hq-new';root.appendChild(app);}
 var m=metrics();
 if(VIEW==='home'){app.innerHTML=mainHTML(m);return;}
 var title=pageTitle(VIEW);
 app.innerHTML='<header class="tly-sub-header"><button type="button" data-hq-view="home" aria-label="Zpět">←</button><div><small>TREADLY WORLD</small><h2>'+esc(title[0])+'</h2><p>'+esc(title[1])+'</p></div></header><main class="tly-sub-content">'+contentFor(VIEW)+'</main>';
}
function navigate(view){VIEW=view;render();var app=$('.tly-hq-new');if(app)app.scrollIntoView({block:'start',behavior:'smooth'});}
function init(){
 var root=document.getElementById(ROOT);if(!root)return;
 if(!root.__tlyHqRedesign){root.addEventListener('click',function(e){var b=e.target.closest('[data-hq-view]');if(!b)return;e.preventDefault();navigate(b.getAttribute('data-hq-view'));});root.__tlyHqRedesign=true;}
 if(observer)observer.disconnect();
 observer=new MutationObserver(function(){if(!$('.tly-hq-new',root))render();});
 observer.observe(root,{childList:true});
 render();
}
window.addEventListener('treadly:history-updated',function(){render();});
window.addEventListener('pageshow',function(){render();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.TreadlyHQRedesign={render:render,open:navigate};
})();