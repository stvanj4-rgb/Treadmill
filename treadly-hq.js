(function(){
'use strict';
var KEY='treadly_hq_v1',LEVELS=[['Nováček',0],['Rozběhaný',100],['Pravidelný běžec',250],['Vytrvalec',450],['Tempový běžec',700],['Intervalový jezdec',1000],['Běžec kopců',1400],['Dálkový běžec',1900],['Maratonská mysl',2500],['Výkonnostní běžec',3300],['Legenda pásu',4300],['Treadly Master',5500]];
var BADGES=[
['first','První krok','Dokonči první běh','🏁',function(m){return m.runs>=1;}],['five','Rozběhnutý','Dokonči 5 běhů','👟',function(m){return m.runs>=5;}],['ten','Pravidelnost','Dokonči 10 běhů','🔟',function(m){return m.runs>=10;}],['twentyfive','Běžecký návyk','Dokonči 25 běhů','📅',function(m){return m.runs>=25;}],['fifty','Padesátka','Dokonči 50 běhů','🏅',function(m){return m.runs>=50;}],['hundred','Stovka','Dokonči 100 běhů','💯',function(m){return m.runs>=100;}],
['km1','První kilometr','Uběhni celkem 1 km','🌱',function(m){return m.km>=1;}],['km10','Desítka','Uběhni celkem 10 km','🛣️',function(m){return m.km>=10;}],['km25','Čtvrtmaraton','Uběhni celkem 25 km','🥉',function(m){return m.km>=25;}],['km50','Padesát kilometrů','Uběhni celkem 50 km','🥈',function(m){return m.km>=50;}],['km100','Stovka kilometrů','Uběhni celkem 100 km','🥇',function(m){return m.km>=100;}],['km250','Dálkový běžec','Uběhni celkem 250 km','🗺️',function(m){return m.km>=250;}],['km500','Půl tisícovky','Uběhni celkem 500 km','🌌',function(m){return m.km>=500;}],
['long5','Pět kilometrů v kuse','Uběhni 5 km v jednom běhu','🎯',function(m){return m.longest>=5;}],['long10','Desítková výzva','Uběhni 10 km v jednom běhu','🏆',function(m){return m.longest>=10;}],['long15','Patnáctka','Uběhni 15 km v jednom běhu','🚀',function(m){return m.longest>=15;}],['hour','Hodina pohybu','Běž alespoň 60 minut','⏱️',function(m){return m.longestMin>=60;}],['twohour','Dlouhá trať','Běž alespoň 120 minut','⌛',function(m){return m.longestMin>=120;}],
['streak3','Třídenní série','Běhej 3 dny po sobě','🔥',function(m){return m.bestStreak>=3;}],['streak7','Týden v pohybu','Běhej 7 dní po sobě','🔥',function(m){return m.bestStreak>=7;}],['streak14','Dva týdny','Běhej 14 dní po sobě','🌠',function(m){return m.bestStreak>=14;}],['streak30','Měsíční rytmus','Běhej 30 dní po sobě','👑',function(m){return m.bestStreak>=30;}],
['speed10','Desítka za hodinu','Průměrná rychlost 10 km/h','⚡',function(m){return m.bestSpeed>=10;}],['speed12','Rychlostní běžec','Průměrná rychlost 12 km/h','💨',function(m){return m.bestSpeed>=12;}],['speed15','Sprintér','Průměrná rychlost 15 km/h','⚡',function(m){return m.bestSpeed>=15;}],['elev100','První převýšení','Nasbírej 100 výškových metrů','⛰️',function(m){return m.elev>=100;}],['elev500','Horská výzva','Nasbírej 500 výškových metrů','🏔️',function(m){return m.elev>=500;}],['rated','Sebereflexe','Ohodnoť 5 dokončených běhů','📝',function(m){return m.rated>=5;}],['week3','Tři v týdnu','Dokonči 3 běhy za týden','🗓️',function(m){return m.bestWeek>=3;}],['early','Ranní běžec','Dokonči běh před 8. hodinou','🌅',function(m){return m.early;}]
];
var $=function(id){return document.getElementById(id);}, n=function(v){return Number.isFinite(Number(v))?Number(v):0;}, esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
function day(v){var d=new Date(v);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function week(v){var d=new Date(v);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d);}
function month(v){var d=new Date(v);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function getRuns(){return window.TreadlyData&&window.TreadlyData.getHistory?window.TreadlyData.getHistory():[];}
var state;
function load(){try{var x=JSON.parse(localStorage.getItem(KEY)||'null');if(x)return{xp:n(x.xp),enabled:x.enabled!==false,gentle:!!x.gentle,awarded:Array.isArray(x.awarded)?x.awarded:[],badges:Array.isArray(x.badges)?x.badges:[],claimed:Array.isArray(x.claimed)?x.claimed:[],passClaimed:Array.isArray(x.passClaimed)?x.passClaimed:[],chests:Array.isArray(x.chests)?x.chests:[],levelSeen:Number.isFinite(x.levelSeen)?x.levelSeen:0};}catch(e){}return{xp:0,enabled:true,gentle:false,awarded:[],badges:[],claimed:[],passClaimed:[],chests:[],levelSeen:0};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function stats(list){var km=0,mins=0,days=[],weeks={},bestStreak=0,streak=0,prev=null,bestSpeed=0,longest=0,longestMin=0,elev=0,rated=0,early=false;
list.forEach(function(w){km+=n(w.distanceMeters)/1000;mins+=n(w.durationSec)/60;var d=day(w.dateIso);if(days.indexOf(d)<0)days.push(d);var wk=week(w.dateIso);weeks[wk]=(weeks[wk]||0)+1;var sec=Math.max(1,n(w.durationSec)),dist=n(w.distanceMeters)/1000;bestSpeed=Math.max(bestSpeed,dist/(sec/3600));longest=Math.max(longest,dist);longestMin=Math.max(longestMin,n(w.durationSec)/60);elev+=n(w.elevationMeters);if(n(w.rating)>0)rated++;if(new Date(w.dateIso).getHours()<8)early=true;});
days.sort().forEach(function(d){var serial=Math.floor(new Date(d+'T12:00:00').getTime()/86400000);streak=prev!==null&&serial===prev+1?streak+1:1;bestStreak=Math.max(bestStreak,streak);prev=serial;});
var today=day(Date.now()),yesterday=day(Date.now()-86400000),current=0;if(days.indexOf(today)>=0||days.indexOf(yesterday)>=0){var cur=new Date((days.indexOf(today)>=0?today:yesterday)+'T12:00:00'),set={};days.forEach(function(d){set[d]=1;});while(set[day(cur)]){current++;cur.setDate(cur.getDate()-1);}}
return{runs:list.length,km:km,mins:mins,bestStreak:bestStreak,current:current,bestSpeed:bestSpeed,longest:longest,longestMin:longestMin,elev:elev,rated:rated,bestWeek:Math.max.apply(null,[0].concat(Object.keys(weeks).map(function(k){return weeks[k];}))),early:early};}
function grant(key,xp){if(state.claimed.indexOf(key)>=0)return;state.claimed.push(key);state.xp+=xp;}
function level(){var i=0;LEVELS.forEach(function(x,k){if(state.xp>=x[1])i=k;});var a=LEVELS[i],b=LEVELS[i+1];return{i:i,name:a[0],next:b,pct:b?Math.min(100,(state.xp-a[1])/(b[1]-a[1])*100):100,left:b?b[1]-state.xp:0};}
function period(list){var f=state.gentle ? 0.7 : 1,d=day(Date.now()),w=week(Date.now()),mo=month(Date.now()),daily=list.filter(function(x){return day(x.dateIso)===d;}),weekly=list.filter(function(x){return week(x.dateIso)===w;}),monthly=list.filter(function(x){return month(x.dateIso)===mo;}),sum=function(a,k){return a.reduce(function(s,x){return s+n(x[k]);},0);};
return{f:f,d:d,w:w,mo:mo,daily:daily,weekly:weekly,monthly:monthly,wb:sum(weekly,'distanceMeters')/1000,mb:sum(monthly,'distanceMeters')/1000,missions:[
{key:'d-'+d,label:'Dnešní běžecký impuls',desc:(2*f).toFixed(1)+' km nebo '+Math.round(15*f)+' min',v:Math.max(sum(daily,'distanceMeters')/1000/(2*f),sum(daily,'durationSec')/60/(15*f)),t:1,xp:35,period:'Dnes'},
{key:'wr-'+w,label:'Tři tréninky',desc:Math.max(1,Math.round(3*f))+' dokončené běhy',v:weekly.length,t:Math.max(1,Math.round(3*f)),xp:75,period:'Týden'},
{key:'wk-'+w,label:'Týdenní objem',desc:(10*f).toFixed(1)+' km',v:sum(weekly,'distanceMeters')/1000,t:10*f,xp:65,period:'Týden'},
{key:'wt-'+w,label:'Čas v pohybu',desc:Math.round(60*f)+' minut',v:sum(weekly,'durationSec')/60,t:60*f,xp:55,period:'Týden'},
{key:'mk-'+mo,label:'Měsíční výprava',desc:Math.round(30*f)+' km',v:sum(monthly,'distanceMeters')/1000,t:30*f,xp:180,period:'Měsíc'}]};}
function seasonPass(list){
var now=new Date(),q=Math.floor(now.getMonth()/3),start=new Date(now.getFullYear(),q*3,1),end=new Date(now.getFullYear(),q*3+3,1),key=now.getFullYear()+'-Q'+(q+1);
var km=list.filter(function(w){var d=new Date(w.dateIso);return d>=start&&d<end;}).reduce(function(s,w){return s+n(w.distanceMeters)/1000;},0);
var steps=[2,5,10,20,35,50,75,100],rewards=[30,40,55,70,90,120,150,200];
return{key:key,km:km,steps:steps,rewards:rewards,claimed:state.passClaimed||[]};
}
function claimPass(index){
var p=seasonPass(getRuns()),i=Number(index),id=p.key+'-'+i;
if(!Number.isInteger(i)||i<0||i>=p.steps.length||p.km<p.steps[i]||p.claimed.indexOf(id)>=0)return;
state.passClaimed.push(id);state.xp+=p.rewards[i];save();render();
}
function sync(){var list=getRuns(),m=stats(list);if(state.enabled){var seen={};state.awarded.forEach(function(x){seen[x]=1;});list.forEach(function(w){var id=String(w.id||w.dateIso+'-'+w.distanceMeters);if(seen[id])return;var km=n(w.distanceMeters)/1000,mins=n(w.durationSec)/60;state.xp+=Math.max(10,Math.round((35+km*10+mins*.5)*(1+Math.min(10,m.bestStreak)*.025)));seen[id]=1;});state.awarded=Object.keys(seen);var p=period(list);p.missions.forEach(function(x){if(x.v>=x.t)grant(x.key,x.xp);});if(p.wb>=20*p.f)grant('boss-w-'+p.w,180);if(p.mb>=80*p.f)grant('boss-m-'+p.mo,450);var unlocked={};state.badges.forEach(function(x){unlocked[x]=1;});BADGES.forEach(function(x){if(x[4](m)&&!unlocked[x[0]]){unlocked[x[0]]=1;state.xp+=40;}});state.badges=Object.keys(unlocked);var reached=level().i;if(reached>state.levelSeen){for(var li=state.levelSeen+1;li<=reached;li++){var chestId='lvl-'+li;if(!state.chests.some(function(c){return c.id===chestId;}))state.chests.push({id:chestId,level:li,opened:false});}state.levelSeen=reached;}}save();render();}
function openChest(id){var chest=state.chests.find(function(c){return c.id===id;});if(!chest||chest.opened)return;chest.opened=true;state.xp+=35+chest.level*15;save();sync();}
function bar(v,t){return Math.max(0,Math.min(100,t?100*v/t:0));}
function render(){
var root=$('treadlyHqRoot');if(!root)return;
var list=getRuns(),m=stats(list),lv=level(),p=period(list),earned=state.badges.length;
var recent=list.slice().sort(function(a,b){return new Date(b.dateIso)-new Date(a.dateIso);}).slice(0,3);
var fmt=function(x){return n(x).toFixed(1);};
var completed=p.missions.filter(function(x){return x.v>=x.t;}).length;
var missions='';
p.missions.forEach(function(x,i){
var done=x.v>=x.t,pct=bar(x.v,x.t);
missions+='<article class="hq-game-mission '+(done?'is-done':'')+'"><div class="hq-game-mission-icon">'+(['🎯','👟','🗺️','⏱️','🌟'][i])+'</div><div class="hq-game-mission-body"><div class="hq-game-mission-meta"><span>'+x.period+'</span><b>+'+x.xp+' XP</b></div><strong>'+esc(x.label)+'</strong><small>'+esc(x.desc)+'</small><div class="hq-game-track"><i style="width:'+pct+'%"></i></div><div class="hq-game-mission-foot"><span>'+(done?'Výzva splněna ✓':(x.v>=10?x.v.toFixed(1):x.v.toFixed(1))+' / '+x.t.toFixed(1))+'</span><span>'+(done?'Odměna připsána':'')+'</span></div></div></article>';
});
var pass=seasonPass(list),passCards='';
pass.steps.forEach(function(goal,i){
var id=pass.key+'-'+i,claimed=pass.claimed.indexOf(id)>=0,ready=pass.km>=goal;
passCards+='<article class="hq-game-reward '+(claimed?'is-claimed':ready?'is-ready':'is-locked')+'"><div class="hq-game-reward-icon">'+(['🌱','👟','⚡','🧭','🏅','🔥','💎','👑'][i])+'</div><small>MILNÍK '+(i+1)+'</small><strong>'+goal+' km</strong><span>+'+pass.rewards[i]+' XP</span>'+(claimed?'<b>Vyzvednuto ✓</b>':ready?'<button type="button" onclick="TreadlyHQ.claimPass('+i+')">Vyzvednout</button>':'<b>Ještě zamčeno</b>')+'</article>';
});
var badges='';
BADGES.forEach(function(x){
var ok=state.badges.indexOf(x[0])>=0;
badges+='<article class="hq-game-badge '+(ok?'is-unlocked':'is-locked')+'"><span>'+(ok?x[3]:'🔒')+'</span><strong>'+esc(x[1])+'</strong><small>'+esc(x[2])+'</small></article>';
});
var chests='';
state.chests.slice().reverse().forEach(function(c){
chests+='<article class="hq-game-chest '+(c.opened?'is-opened':'')+'"><span>'+(c.opened?'🎁':'🧰')+'</span><div><strong>Truhla úrovně '+(c.level+1)+'</strong><small>'+(c.opened?'Odměna vyzvednuta':'Bonusová odměna • '+(35+c.level*15)+' XP')+'</small></div>'+(c.opened?'<b>Otevřeno ✓</b>':'<button onclick="TreadlyHQ.openChest(&quot;'+c.id+'&quot;)">Otevřít</button>')+'</article>';
});
var latest='';
recent.forEach(function(w){
latest+='<article class="hq-game-recent-row"><span>'+esc(new Date(w.dateIso).toLocaleDateString('cs-CZ',{day:'numeric',month:'short'}))+'</span><strong>'+esc(w.workoutName||'Běh')+'</strong><b>'+(n(w.distanceMeters)/1000).toFixed(2)+' km</b></article>';
});
var streakLabel=m.current?m.current+' dní':'Začni sérii';
root.innerHTML=
'<section class="hq-game-hero">'+
'<div class="hq-game-sky"><div class="hq-game-sun"></div><div class="hq-game-mountain hq-game-mountain-back"></div><div class="hq-game-mountain hq-game-mountain-mid"></div><div class="hq-game-mountain hq-game-mountain-front"></div><div class="hq-game-trail"></div><div class="hq-game-runner" aria-hidden="true">🏃</div><div class="hq-game-stars">✦　·　✧　　 ·　✦</div></div>'+
'<div class="hq-game-hero-content"><div class="hq-game-topline"><span class="hq-game-kicker">TREADLY ADVENTURE CLUB</span><span class="hq-game-season">SEZÓNA '+(Math.floor(new Date().getMonth()/3)+1)+'</span></div><div class="hq-game-title-row"><div><h2>Tvoje další výprava začíná.</h2><p>Každý běh tě posune o kus dál. Sbírej XP, plň mise a odemykej odznaky.</p></div><div class="hq-game-level"><small>ÚROVEŇ</small><strong>'+(lv.i+1)+'</strong></div></div>'+
'<div class="hq-game-xp"><div><span>'+esc(lv.name)+'</span><b>'+Math.floor(state.xp).toLocaleString('cs-CZ')+' XP</b></div><div class="hq-game-track"><i style="width:'+lv.pct+'%"></i></div><small>'+(lv.next?lv.left+' XP do úrovně '+(lv.i+2):'Dosáhl jsi nejvyšší úrovně')+'</small></div></div></section>'+
'<section class="hq-game-quickstats"><article><span>🔥</span><small>Série</small><strong>'+streakLabel+'</strong><em>Nejlepší '+m.bestStreak+' dní</em></article><article><span>🏃</span><small>Uběhnuto</small><strong>'+fmt(m.km)+' km</strong><em>'+m.runs+' dokončených běhů</em></article><article><span>🏆</span><small>Sbírka</small><strong>'+earned+'/30</strong><em>Odemčené odznaky</em></article></section>'+
'<section class="hq-game-panel"><div class="hq-game-section-head"><div><span class="hq-game-kicker">TVŮJ DALŠÍ KROK</span><h3>Mise a výpravy</h3><p>Malé cíle, které tě posouvají dál.</p></div><span class="hq-game-pill">'+completed+'/5 hotovo</span></div><div class="hq-game-missions">'+missions+'</div></section>'+
'<section class="hq-game-panel hq-game-pass"><div class="hq-game-section-head"><div><span class="hq-game-kicker">SEZÓNNÍ DOBRODRUŽSTVÍ</span><h3>Běžecký pas</h3><p>Osm milníků. Osm bonusových odměn. Tvůj postup zůstává navždy tvůj.</p></div><span class="hq-game-pill">'+pass.km.toFixed(1)+' / 100 km</span></div><div class="hq-game-pass-progress"><div class="hq-game-track"><i style="width:'+bar(pass.km,100)+'%"></i></div><small>Postup v tomto čtvrtletí</small></div><div class="hq-game-rewards">'+passCards+'</div><p class="hq-game-note">Všechny odměny jsou bonusové. Žádné důležité funkce aplikace nejsou zamčené.</p></section>'+
'<section class="hq-game-panel"><div class="hq-game-section-head"><div><span class="hq-game-kicker">TVÁ SBÍRKA</span><h3>Odznaky a trofeje</h3><p>Odemkni je svými skutečnými běhy.</p></div><span class="hq-game-pill">'+earned+' / '+BADGES.length+'</span></div><div class="hq-game-badges">'+badges+'</div></section>'+
'<section class="hq-game-panel"><div class="hq-game-section-head"><div><span class="hq-game-kicker">VELKÉ VÝPRAVY</span><h3>Výzvy sezóny</h3><p>Dlouhodobé cíle bez tlaku a trestů.</p></div></div><div class="hq-game-bosses"><article><span>⚔️ TÝDENNÍ VÝPRAVA</span><strong>Strážce kilometrů</strong><b>'+fmt(p.wb)+' <small>/ '+(20*p.f).toFixed(0)+' km</small></b><div class="hq-game-track"><i style="width:'+bar(p.wb,20*p.f)+'%"></i></div><p>'+(p.wb>=20*p.f?'Výprava dokončena! +180 XP získáno.':'Nasbírej kilometry během tohoto týdne.')+'</p></article><article><span>🏔️ MĚSÍČNÍ VÝPRAVA</span><strong>Král vytrvalosti</strong><b>'+fmt(p.mb)+' <small>/ '+(80*p.f).toFixed(0)+' km</small></b><div class="hq-game-track"><i style="width:'+bar(p.mb,80*p.f)+'%"></i></div><p>'+(p.mb>=80*p.f?'Výprava dokončena! +450 XP získáno.':'Dlouhodobá cesta, kterou zvládneš vlastním tempem.')+'</p></article></div></section>'+
(chests?'<section class="hq-game-panel"><div class="hq-game-section-head"><div><span class="hq-game-kicker">BONUSY ZA POSTUP</span><h3>Odměnové truhly</h3></div><span class="hq-game-pill">'+state.chests.filter(function(c){return !c.opened;}).length+' čeká</span></div><div class="hq-game-chests">'+chests+'</div></section>':'')+
'<section class="hq-game-panel"><div class="hq-game-section-head"><div><span class="hq-game-kicker">TVŮJ PŘÍBĚH</span><h3>Nejlepší výkony</h3></div></div><div class="hq-game-records"><article><small>Nejdelší běh</small><strong>'+fmt(m.longest)+' km</strong></article><article><small>Nejvyšší průměr</small><strong>'+fmt(m.bestSpeed)+' km/h</strong></article><article><small>Nejdelší trénink</small><strong>'+Math.floor(m.longestMin)+' min</strong></article><article><small>Převýšení</small><strong>'+Math.round(m.elev)+' m</strong></article></div></section>'+
'<section class="hq-game-panel"><div class="hq-game-section-head"><div><span class="hq-game-kicker">POSLEDNÍ KAPITOLA</span><h3>Nedávné běhy</h3></div><button class="hq-game-link" onclick="switchTab(\'history\')">Historie →</button></div>'+(latest?'<div class="hq-game-recent">'+latest+'</div>':'<p class="hq-game-empty">Tady se objeví tvé první běžecké dobrodružství. Stačí dokončit první běh.</p>')+'</section>'+
'<section class="hq-game-settings"><label><input id="hqEnabled" type="checkbox" '+(state.enabled?'checked':'')+'><span>Herní odměny</span></label><label><input id="hqGentle" type="checkbox" '+(state.gentle?'checked':'')+'><span>Klidnější mise</span></label><p>Odpočinek není prohra. Za vynechaný den se žádné XP neodečítají.</p></section>';
$('hqEnabled').addEventListener('change',function(e){state.enabled=e.target.checked;save();render();});
$('hqGentle').addEventListener('change',function(e){state.gentle=e.target.checked;sync();});
}
$('hqEnabled').addEventListener('change',function(e){state.enabled=e.target.checked;save();render();});$('hqGentle').addEventListener('change',function(e){state.gentle=e.target.checked;sync();});
}
window.TreadlyHQ={render:render,sync:sync,openChest:openChest,claimPass:claimPass};state=load();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();