(function(){
'use strict';
var KEY='treadly_hq_world_v1',rootId='treadlyHqRoot',mounted=false,observer=null;
var DEFAULT={stars:0,processed:[],claimed:[],mascot:'piko',outfit:'violet',area:'city',seasonClaims:[],seenRuns:[]};
function read(){try{var x=JSON.parse(localStorage.getItem(KEY)||'null');return Object.assign({},DEFAULT,x&&typeof x==='object'?x:{});}catch(e){return Object.assign({},DEFAULT);}}
var state=read();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function num(v){var n=Number(v);return Number.isFinite(n)?n:0;}
function dateKey(d){var x=new Date(d);if(!Number.isFinite(x.getTime()))return'';return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');}
function monday(d){var x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x;}
function weekKey(d){return dateKey(monday(d));}
function monthKey(d){var x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0');}
function runs(){try{return window.TreadlyData&&typeof window.TreadlyData.getHistory==='function'?window.TreadlyData.getHistory().filter(function(x){return x&&x.dateIso;}):[];}catch(e){return[];}}
function runId(w){return String(w.id||w.workoutId||[w.dateIso,w.distanceMeters,w.durationSec,w.workoutName].join('|'));}
function km(w){return Math.max(0,num(w.distanceMeters)/1000);}
function getStats(list){
 var totalKm=0,totalMin=0,best=0,days={},weeks={},monthKm=0,todayKm=0,weekKm=0,runCount=list.length;
 var today=dateKey(new Date()),wk=weekKey(new Date()),mo=monthKey(new Date()),now=Date.now();
 list.forEach(function(w){var d=dateKey(w.dateIso),k=km(w),mins=num(w.durationSec)/60;totalKm+=k;totalMin+=mins;best=Math.max(best,k);days[d]=true;weeks[weekKey(w.dateIso)]=(weeks[weekKey(w.dateIso)]||0)+k;if(d===today)todayKm+=k;if(weekKey(w.dateIso)===wk)weekKm+=k;if(monthKey(w.dateIso)===mo)monthKm+=k;});
 var recent28=list.filter(function(w){return now-new Date(w.dateIso).getTime()<=28*86400000;}).reduce(function(s,w){return s+km(w);},0);
 var activeDays=Object.keys(days).length;
 return{totalKm:totalKm,totalMin:totalMin,best:best,runCount:runCount,activeDays:activeDays,todayKm:todayKm,weekKm:weekKm,monthKm:monthKm,avgWeek:recent28/4,days:days,weeks:weeks};
}
function syncNewRuns(list){
 if(!state.initialized){state.processed=list.map(runId).slice(-500);state.initialized=true;save();return;}
 var fresh=list.filter(function(w){return state.processed.indexOf(runId(w))<0;});
 if(!fresh.length)return;
 fresh.forEach(function(w){var reward=Math.max(8,Math.round(km(w)*12)+10);state.stars+=reward;state.processed.push(runId(w));});
 state.processed=state.processed.slice(-500);save();
 if(fresh.length)celebrate('Nový běh uložen!', '+'+fresh.reduce(function(s,w){return s+Math.max(8,Math.round(km(w)*12)+10);},0)+' ✦');
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function pct(v,t){return t?clamp(v/t*100,0,100):0;}
function weekTarget(s){return clamp(Math.round((s.avgWeek||8)*1.12),6,28);}
function dayTarget(s){return clamp(Math.round((s.avgWeek||8)/7*1.35*2)/2,1.5,4.5);}
function league(s){var tiers=[['Začátečník',0,'🌱'],['Průzkumník',25,'🧭'],['Rychlík',75,'⚡'],['Vytrvalec',150,'🔥'],['Expert',300,'💎'],['Elita',500,'🏅'],['Legenda',1000,'🌟']];var i=0;tiers.forEach(function(t,k){if(s.totalKm>=t[1])i=k;});return{current:tiers[i],next:tiers[i+1]||null,p:pct(s.totalKm-tiers[i][1],tiers[i+1]?tiers[i+1][1]-tiers[i][1]:1)};}
var AREAS=[['city','Neonové město','🌆',0,'Světla města právě září.'],['river','Říční stezka','🌉',10,'Klidná trasa podél vody.'],['forest','Zelený okruh','🌲',30,'Stezka mezi stromy.'],['ridge','Horský hřeben','⛰️',60,'Výšlap pro vytrvalé.'],['coast','Fialové pobřeží','🌊',100,'Dlouhá trasa s výhledem.'],['aurora','Polární záře','🌌',180,'Noční běh pod září.'],['skyline','Skyline','✨',300,'Nejvyšší úroveň běžeckého světa.']];
var MASCOTS=[['piko','Piko','🟣','Veselý parťák'],['volt','Volt','🤖','Energický robot'],['mira','Mira','🦊','Rychlá liška'],['comet','Comet','🐱','Klidný průvodce']];
var OUTFITS=[['violet','Fialový start',0,'💜'],['mint','Mint sprint',60,'🟢'],['sunset','Sunset glow',150,'🌅'],['cosmic','Cosmic shine',300,'🌌'],['gold','Golden pace',600,'🌟']];
function missionCards(s){
 var d=dayTarget(s),w=weekTarget(s),dayId='daily-'+dateKey(new Date()),weekId='weekly-'+weekKey(new Date());
 var items=[{id:dayId,title:'Denní rytmus',desc:'Uběhni '+d.toFixed(1)+' km dnes',v:s.todayKm,t:d,reward:35,icon:'🎯'},{id:weekId,title:'Týdenní flow',desc:'Nasbírej '+w+' km tento týden',v:s.weekKm,t:w,reward:90,icon:'🗓️'},{id:'streak-'+weekKey(new Date()),title:'Tři aktivní dny',desc:'Běž alespoň ve 3 různých dnech tohoto týdne',v:Object.keys(s.days).filter(function(k){return weekKey(k+'T12:00:00')===weekKey(new Date());}).length,t:3,reward:70,icon:'🔥'}];
 return items.map(function(m){var done=m.v>=m.t,claimed=state.claimed.indexOf(m.id)>=0;return '<article class="thw-mission '+(done?'is-done':'')+'"><div class="thw-mission-top"><span>'+m.icon+'</span><b>'+esc(m.title)+'</b><strong>+'+m.reward+' ✦</strong></div><p>'+esc(m.desc)+'</p><div class="thw-progress"><i style="width:'+pct(m.v,m.t)+'%"></i></div><small>'+m.v.toFixed(1)+' / '+m.t+' · '+(claimed?'Odměna vyzvednuta':done?'Hotovo!':'Pokračuj svým tempem')+'</small>'+(done&&!claimed?'<button data-action="claim-mission" data-id="'+esc(m.id)+'" data-reward="'+m.reward+'">Vyzvednout</button>':'')+'</article>';}).join('');
}
function eventInfo(s){
 var m=new Date().getMonth(),events=[['Zimní světla','❄️','Rozběhej zimní energii'],['Jarní probuzení','🌷','Každý kilometr rozkvétá'],['Letní tempo','☀️','Nasbírej letní kilometry'],['Podzimní výzva','🍂','Udrž rytmus i na podzim']];
 return{title:events[Math.floor(m/3)][0],icon:events[Math.floor(m/3)][1],desc:events[Math.floor(m/3)][2],value:s.monthKm,target:25,key:monthKey(new Date())};
}
function trophies(s){
 var defs=[['first','První běh','Ulož svůj první trénink','🏁',s.runCount>=1],['ten','Desítka','Dokonči 10 běhů','👟',s.runCount>=10],['twentyfive','Pravidelnost','Dokonči 25 běhů','📆',s.runCount>=25],['fifty','Padesátka','Dokonči 50 běhů','🏅',s.runCount>=50],['tenkm','10 kilometrů','Uběhni celkem 10 km','🛣️',s.totalKm>=10],['fiftykm','50 kilometrů','Uběhni celkem 50 km','💜',s.totalKm>=50],['hundredkm','Stovka','Uběhni celkem 100 km','💯',s.totalKm>=100],['longrun','Dlouhá trať','Dokonči běh dlouhý alespoň 5 km','🏃',s.best>=5]];
 return defs.map(function(t){return '<article class="thw-trophy '+(t[4]?'earned':'locked')+'"><span>'+t[3]+'</span><b>'+t[1]+'</b><small>'+t[2]+'</small><em>'+(t[4]?'Získáno':'Zamčeno')+'</em></article>';}).join('');
}
function render(){
 var root=document.getElementById(rootId);if(!root)return;
 var shell=root.querySelector('.hq-ref-shell')||root;
 var mount=shell.querySelector('#thwExpansion');
 if(!mount){mount=document.createElement('section');mount.id='thwExpansion';mount.className='thw-expansion';shell.appendChild(mount);}
 var list=runs(),s=getStats(list);syncNewRuns(list);
 var l=league(s),event=eventInfo(s),bossTarget=clamp(Math.round((s.avgWeek||8)*1.4),10,35),bossPct=pct(s.weekKm,bossTarget);
 var mascot=MASCOTS.find(function(x){return x[0]===state.mascot;})||MASCOTS[0],outfit=OUTFITS.find(function(x){return x[0]===state.outfit;})||OUTFITS[0];
 var area=AREAS.find(function(x){return x[0]===state.area;})||AREAS[0];
 var areas=AREAS.map(function(a){var unlocked=s.totalKm>=a[3],selected=state.area===a[0];return '<button class="thw-area '+(unlocked?'unlocked':'locked')+' '+(selected?'selected':'')+'" data-action="area" data-id="'+a[0]+'" '+(!unlocked?'disabled':'')+'><span>'+a[2]+'</span><b>'+a[1]+'</b><small>'+(unlocked?'Odemčeno':a[3]+' km')+'</small></button>';}).join('');
 var costumes=OUTFITS.map(function(o){var unlocked=state.stars>=o[2],selected=state.outfit===o[0];return '<button class="thw-cosmetic '+(unlocked?'unlocked':'locked')+' '+(selected?'selected':'')+'" data-action="outfit" data-id="'+o[0]+'" '+(!unlocked?'disabled':'')+'><span>'+o[3]+'</span><b>'+o[1]+'</b><small>'+(unlocked?(selected?'Vybráno':'Vybrat'):'🔒 '+o[2]+' ✦')+'</small></button>';}).join('');
 var mascots=MASCOTS.map(function(x){return '<button class="thw-mascot-choice '+(state.mascot===x[0]?'selected':'')+'" data-action="mascot" data-id="'+x[0]+'"><span>'+x[2]+'</span><b>'+x[1]+'</b><small>'+x[3]+'</small></button>';}).join('');
 var recent=list.slice().sort(function(a,b){return new Date(b.dateIso)-new Date(a.dateIso);}).slice(0,3);
 var recentHtml=recent.map(function(w){return '<div class="thw-recent"><span>🏃</span><b>'+esc(w.workoutName||'Běh')+'</b><strong>'+km(w).toFixed(2)+' km</strong></div>';}).join('');
 var leagueNext=l.next?'<small>Další liga: '+l.next[0]+' při '+l.next[1]+' km</small>':'<small>Dosáhl jsi nejvyšší osobní ligy.</small>';
 var eventClaim='event-'+event.key, eventDone=event.value>=event.target, eventClaimed=state.seasonClaims.indexOf(eventClaim)>=0;
 mount.innerHTML=
 '<div class="thw-welcome"><div class="thw-mascot-scene thw-outfit-'+outfit[0]+'"><div class="thw-spark s1">✦</div><div class="thw-spark s2">✧</div><img src="./treadly-mascot.svg" alt="Maskot Treadly" class="thw-mascot-art '+(mascot[0]==="piko"?"":"thw-mascot-hidden")+'"><span class="thw-selected-mascot '+(mascot[0]==="piko"?"thw-selected-hidden":"")+'">'+mascot[2]+'</span></div><div class="thw-welcome-copy"><span class="thw-kicker">TVŮJ BĚŽECKÝ PARŤÁK</span><h2>Ahoj, běžče!</h2><p>'+mascot[1]+' je připravený na další dobrodružství. '+(s.totalKm>=100?'Už máš za sebou pořádný kus cesty!':'Každý běh odemyká nové zážitky.')+'</p><div class="thw-star-balance">✦ '+state.stars+' bodů</div></div></div>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">PROZKOUMEJ SVĚT</span><h3>Tvá běžecká mapa</h3><p>Odemkni nové trasy skutečně naběhanými kilometry.</p></div><span class="thw-section-icon">🗺️</span></div><div class="thw-map"><div class="thw-map-ribbon"></div><div class="thw-map-nodes">'+AREAS.map(function(a,i){var unlocked=s.totalKm>=a[3];return '<button class="thw-map-node '+(unlocked?'open':'closed')+' '+(state.area===a[0]?'active':'')+'" style="--node:'+i+'" data-action="area" data-id="'+a[0]+'" '+(!unlocked?'disabled':'')+'><span>'+a[2]+'</span><small>'+a[1]+'</small></button>';}).join('')+'</div><div class="thw-map-caption"><b>'+area[2]+' '+area[1]+'</b><span>'+area[4]+'</span></div></div><div class="thw-area-grid">'+areas+'</div></section>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">CHYTRÉ VÝZVY</span><h3>Mise pro tvé tempo</h3><p>Cíle se přizpůsobují tvé běžecké historii. Žádné tresty za odpočinek.</p></div><span class="thw-section-icon">🎯</span></div><div class="thw-mission-grid">'+missionCards(s)+'</div></section>'+
 '<section class="thw-card thw-boss-card"><div class="thw-section-head"><div><span class="thw-kicker">SPOLEČNÝ CÍL SÁM SE SEBOU</span><h3>Výzva týdne: Energetická vlna</h3><p>Každý uložený běh ubírá energii týdennímu bossovi.</p></div><span class="thw-boss-icon">⚡</span></div><div class="thw-boss-body"><div class="thw-boss-creature">👾</div><div class="thw-boss-info"><b>'+Math.max(0,Math.round(100-bossPct))+' % energie zbývá</b><div class="thw-progress boss"><i style="width:'+bossPct+'%"></i></div><small>'+s.weekKm.toFixed(1)+' / '+bossTarget+' km tento týden</small></div></div><div class="thw-boss-foot">'+(bossPct>=100?'Výzva poražena! Skvělá práce.':'Ještě '+Math.max(0,bossTarget-s.weekKm).toFixed(1)+' km a je hotovo.')+'</div></section>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">TVŮJ VZHLED</span><h3>Společník a výbava</h3><p>Vyber si parťáka a odemykej kosmetické doplňky. Herní vzhled nikdy neovlivní funkce aplikace.</p></div><span class="thw-section-icon">🎨</span></div><div class="thw-mascot-grid">'+mascots+'</div><div class="thw-cosmetic-grid">'+costumes+'</div></section>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">SEZÓNNÍ UDÁLOST</span><h3>'+event.icon+' '+event.title+'</h3><p>'+event.desc+'. Každý měsíc nová výzva.</p></div><span class="thw-event-tag">LIMITOVANÁ</span></div><div class="thw-event-progress"><div><b>'+event.value.toFixed(1)+' / '+event.target+' km</b><span>měsíční postup</span></div><div class="thw-progress"><i style="width:'+pct(event.value,event.target)+'%"></i></div><small>'+(eventClaimed?'Odměna vyzvednuta':eventDone?'Událost dokončena!':'Zbývá '+Math.max(0,event.target-event.value).toFixed(1)+' km')+'</small>'+(eventDone&&!eventClaimed?'<button data-action="claim-event" data-id="'+eventClaim+'" data-reward="120">Vyzvednout 120 ✦</button>':'')+'</div></section>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">OSOBNÍ LIGY</span><h3>'+l.current[2]+' '+l.current[0]+'</h3><p>Tvá úroveň podle celoživotní vzdálenosti. Žebříček tvých vlastních týdnů.</p></div><span class="thw-section-icon">🏆</span></div><div class="thw-league-row"><strong>'+s.totalKm.toFixed(1)+' km</strong><span>celkem naběháno</span></div><div class="thw-progress"><i style="width:'+l.p+'%"></i></div>'+leagueNext+'<div class="thw-week-leaderboard"><b>Nejlepší týdny</b>'+Object.keys(s.weeks).sort(function(a,b){return s.weeks[b]-s.weeks[a];}).slice(0,3).map(function(k,i){return '<div><span>'+['🥇','🥈','🥉'][i]+' '+esc(k)+'</span><strong>'+s.weeks[k].toFixed(1)+' km</strong></div>';}).join('')+'</div></section>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">SBÍRKA VZPOMÍNEK</span><h3>Muzeum trofejí</h3><p>Odznaky se odemykají podle uložených skutečných běhů.</p></div><span class="thw-section-icon">🏅</span></div><div class="thw-trophy-grid">'+trophies(s)+'</div></section>'+
 '<section class="thw-card"><div class="thw-section-head"><div><span class="thw-kicker">TVŮJ PŘÍBĚH</span><h3>Poslední kapitoly</h3><p>'+s.runCount+' uložených běhů · '+s.totalKm.toFixed(1)+' km · '+Math.round(s.totalMin)+' minut</p></div><button class="thw-text-button" data-action="history">Historie →</button></div>'+(recentHtml||'<p class="thw-empty">Až dokončíš první běh, objeví se tu tvůj příběh.</p>')+'</section>'+
 '<div class="thw-footer-note">Odměny jsou pouze kosmetické a bonusové. Žádná důležitá funkce Treadly není zamčená za XP ani body.</div>';
}
function celebrate(title,detail){
 var node=document.createElement('div');node.className='thw-celebration';node.innerHTML='<div class="thw-confetti">✦ ✧ ✦</div><strong>'+esc(title)+'</strong><span>'+esc(detail)+'</span>';document.body.appendChild(node);setTimeout(function(){node.classList.add('show');},20);setTimeout(function(){node.remove();},2600);
}
function action(e){
 var b=e.target.closest('[data-action]');if(!b)return;var a=b.getAttribute('data-action'),id=b.getAttribute('data-id');
 if(a==='claim-mission'||a==='claim-event'){if(state.claimed.indexOf(id)>=0||state.seasonClaims.indexOf(id)>=0)return;var reward=num(b.getAttribute('data-reward'));if(a==='claim-event')state.seasonClaims.push(id);else state.claimed.push(id);state.stars+=reward;save();celebrate('Odměna vyzvednuta!','+'+reward+' bodů');render();return;}
 if(a==='area'){var found=AREAS.find(function(x){return x[0]===id;});if(!found)return;var s=getStats(runs());if(s.totalKm<found[3])return;state.area=id;save();render();return;}
 if(a==='mascot'&&MASCOTS.some(function(x){return x[0]===id;})){state.mascot=id;save();render();return;}
 if(a==='outfit'){var o=OUTFITS.find(function(x){return x[0]===id;});if(!o||state.stars<o[2])return;state.outfit=id;save();render();return;}
 if(a==='history'&&typeof window.switchTab==='function')window.switchTab('history');
}
function init(){
 var root=document.getElementById(rootId);if(!root)return;
 if(!root.__thwBound){root.addEventListener('click',action);root.__thwBound=true;}
 if(observer)observer.disconnect();
 observer=new MutationObserver(function(){if(!root.querySelector('#thwExpansion'))render();});
 observer.observe(root,{childList:true});
 render();
}
window.TreadlyHQWorld={render:render,refresh:render};
window.addEventListener('treadly:history-updated',render);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();