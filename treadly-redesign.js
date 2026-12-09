/* Treadly Visual Evolution — mobile-first product layer */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var goalNames={starter:'Začít běhat',endurance:'Vytrvalost',race5k:'Příprava na 5 km',race10k:'Příprava na 10 km',speed:'Rychlost',hills_strength:'Síla a kopce',fitness:'Kondice',recovery_health:'Regenerace'};
var goalIcons={starter:'➜',endurance:'◉',race5k:'🏁',race10k:'🏅',speed:'↗',hills_strength:'△',fitness:'✳',recovery_health:'☼'};
var modeInfo=[
{id:'performance',icon:'◈',label:'Výkon',hint:'Živý výkon'},
{id:'challenge',icon:'✦',label:'Výzva',hint:'Mise a soupeření'},
{id:'simple',icon:'○',label:'Čistý',hint:'Jen podstatné'},
{id:'interval',icon:'⌁',label:'Intervaly',hint:'Úseky a pauzy'}
];
function profile(){try{return typeof userProfile!=='undefined'?userProfile:{goal:'endurance',preference:'balanced',targetDuration:'any'};}catch(e){return{goal:'endurance',preference:'balanced',targetDuration:'any'};}}

function enhanceSelects(root){
 (root||document).querySelectorAll('select:not([data-tlr-enhanced])').forEach(function(sel){
  if(!sel.parentNode)return;
  sel.dataset.tlrEnhanced='1';
  var wrap=document.createElement('div');wrap.className='tlr-select-shell';
  sel.parentNode.insertBefore(wrap,sel);wrap.appendChild(sel);sel.classList.add('tlr-native-select');sel.setAttribute('aria-hidden','true');
  var trigger=document.createElement('button');trigger.type='button';trigger.id=sel.id?sel.id+'-custom':'';trigger.className='tlr-select-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');sel.setAttribute('tabindex','-1');if(sel.id)document.querySelectorAll('label[for="'+sel.id+'"]').forEach(function(label){label.htmlFor=trigger.id;});
  trigger.innerHTML='<span class="tlr-select-value"></span><i aria-hidden="true">⌄</i>';
  var menu=document.createElement('div');menu.className='tlr-select-menu';menu.setAttribute('role','listbox');
  wrap.appendChild(trigger);wrap.appendChild(menu);
  function refresh(){
   var chosen=sel.options[sel.selectedIndex];var label=wrap.querySelector('.tlr-select-value');if(label)label.textContent=chosen?chosen.textContent.trim():'Vybrat…';
   menu.innerHTML='';
   Array.prototype.forEach.call(sel.options,function(opt){
    if(opt.hidden)return;
    var b=document.createElement('button');b.type='button';b.className='tlr-select-option'+(opt.value===sel.value?' is-selected':'');b.textContent=opt.textContent.trim();b.disabled=opt.disabled;b.setAttribute('role','option');b.setAttribute('aria-selected',String(opt.value===sel.value));
    b.addEventListener('click',function(){if(opt.disabled)return;sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}));refresh();close();});
    menu.appendChild(b);
   });
  }
  function close(){wrap.classList.remove('is-open');trigger.setAttribute('aria-expanded','false');}
  trigger.addEventListener('click',function(){document.querySelectorAll('.tlr-select-shell.is-open').forEach(function(x){if(x!==wrap){x.classList.remove('is-open');var t=x.querySelector('.tlr-select-trigger');if(t)t.setAttribute('aria-expanded','false');}});var open=wrap.classList.toggle('is-open');trigger.setAttribute('aria-expanded',String(open));if(open)refresh();});
  sel.addEventListener('change',refresh);
  refresh();
 });
}

function injectSettings(){
 var header=document.querySelector('.safe-header .flex.items-center.justify-between');
 if(!header||$('tlrSettingsButton'))return;
 var actions=header.querySelector('.shrink-0');if(!actions)return;
 var b=document.createElement('button');b.id='tlrSettingsButton';b.type='button';b.className='tlr-icon-button';b.setAttribute('aria-label','Nastavení');b.title='Nastavení';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.1l-.2.1h-3.3l-.1-.2a1.7 1.7 0 0 0-1.5-1.1h-.2l-2.9-1.7.1-.2a1.7 1.7 0 0 0-.1-1.8l-.1-.2v-3.3l.2-.1a1.7 1.7 0 0 0 1.1-1.5v-.2l1.7-2.9.2.1a1.7 1.7 0 0 0 1.8-.1l.2-.1h3.3l.1.2a1.7 1.7 0 0 0 1.5 1.1h.2l2.9 1.7-.1.2a1.7 1.7 0 0 0 .1 1.8l.1.2v3.3z"></path></svg>';
 b.addEventListener('click',openSettings);actions.insertBefore(b,actions.firstChild);
 var modal=document.createElement('div');modal.id='tlrSettingsModal';modal.className='tlr-modal';modal.innerHTML='<div class="tlr-modal-backdrop" data-close></div><section class="tlr-modal-sheet" role="dialog" aria-modal="true" aria-label="Nastavení"><header><div><span class="tlr-kicker">TREADLY</span><h2>Nastavení</h2></div><button type="button" class="tlr-close" data-close aria-label="Zavřít">×</button></header><div class="tlr-settings-content" id="tlrSettingsContent"><div class="tlr-loading">Načítám nastavení…</div></div></section>';
 document.body.appendChild(modal);
 modal.addEventListener('click',function(e){if(e.target.hasAttribute('data-close'))closeSettings();});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')closeSettings();});
 var sections=[];
 var goal=$('profAgeInput');if(goal){var profileSection=goal.closest('section');if(profileSection)sections.push(profileSection);}
 var style=$('appStyleCardsContainer');if(style){var styleSection=style.closest('section');if(styleSection&&sections.indexOf(styleSection)<0)sections.push(styleSection);}
 var target=$('tlrSettingsContent');sections.forEach(function(s){s.classList.add('tlr-settings-section');target.appendChild(s);});
 var info=document.createElement('div');info.className='tlr-settings-foot';info.innerHTML='Nastavení cíle pomáhá vybírat vhodnější tréninky. Úpravy se ukládají automaticky.';target.appendChild(info);
}
function openSettings(){var m=$('tlrSettingsModal');if(!m)return;m.classList.add('is-open');document.body.classList.add('tlr-modal-open');}
function closeSettings(){var m=$('tlrSettingsModal');if(!m)return;m.classList.remove('is-open');document.body.classList.remove('tlr-modal-open');}
function buildModePicker(){
 var panel=$('tlxModePanel');if(!panel)return;
 panel.classList.add('tlr-mode-dock');
 var head=panel.querySelector('.tlx-card-head');if(head)head.remove();
 var grid=panel.querySelector('.tlx-mode-grid');if(!grid)return;
 grid.innerHTML=modeInfo.map(function(m){return '<button type="button" class="tlx-mode-btn tlr-mode-icon" data-mode="'+m.id+'" title="'+m.label+'" aria-label="'+m.label+'" aria-pressed="false"><span>'+m.icon+'</span><small>'+m.label+'</small></button>';}).join('');
 var activeMode=document.documentElement.dataset.treadlyMode||'performance';grid.querySelectorAll('[data-mode]').forEach(function(btn){var on=btn.dataset.mode===activeMode;btn.classList.toggle('is-active',on);btn.setAttribute('aria-pressed',String(on));btn.addEventListener('click',function(){if(window.TreadlyExperience)window.TreadlyExperience.setMode(btn.dataset.mode);});});
 var active=$('tlxRunAssist');if(active){var sw=active.querySelector('.tlx-active-mode-switcher');if(sw){sw.innerHTML=modeInfo.map(function(m){return '<button type="button" data-mode="'+m.id+'" title="'+m.label+'" aria-label="'+m.label+'">'+m.icon+'</button>';}).join('');var activeMode=document.documentElement.dataset.treadlyMode||'performance';sw.querySelectorAll('[data-mode]').forEach(function(btn){btn.classList.toggle('is-active',btn.dataset.mode===activeMode);btn.addEventListener('click',function(){if(window.TreadlyExperience)window.TreadlyExperience.setMode(btn.dataset.mode);});});}}
}
function buildGoalHub(){
 var idle=$('idleLauncherSection');if(!idle||$('tlrGoalHub'))return;
 var strip=$('recommendedWorkoutsStrip');
 var hub=document.createElement('section');hub.id='tlrGoalHub';hub.className='tlr-goal-hub';
 var p=profile(),g=p.goal||'endurance';
 hub.innerHTML='<div class="tlr-goal-top"><div class="tlr-goal-icon">'+(goalIcons[g]||'◉')+'</div><div class="tlr-goal-copy"><span class="tlr-kicker">TVŮJ SMĚR</span><strong id="tlrGoalName">'+(goalNames[g]||'Vytrvalost')+'</strong><small id="tlrGoalHint">Tréninky vybrané podle tvého cíle</small></div><button type="button" class="tlr-goal-edit" id="tlrGoalEdit" aria-label="Upravit cíl" title="Upravit cíl">✎</button></div><div id="tlrGoalRecommendations"></div>';
 idle.insertBefore(hub,idle.firstChild);
 if(strip){$('tlrGoalRecommendations').appendChild(strip);}
 $('tlrGoalEdit').addEventListener('click',openSettings);
 refreshGoalHub();
}
function refreshGoalHub(){
 var p=profile(),g=p.goal||'endurance';
 var n=$('tlrGoalName'),h=$('tlrGoalHint'),icon=document.querySelector('#tlrGoalHub .tlr-goal-icon');
 if(n)n.textContent=goalNames[g]||'Vytrvalost';if(icon)icon.textContent=goalIcons[g]||'◉';
 if(h){var d={short:'Krátké tréninky',medium:'Středně dlouhé tréninky',long:'Delší tréninky',any:'Doporučení podle cíle a historie'};h.textContent=d[p.targetDuration]||d.any;}
}
function improvePerformance(){
 var box=$('tlxPaceCoach');if(!box||typeof runState==='undefined'||runState.status==='idle')return;
 var actual=Number(runState.actualSpeed)||0,target=Number(runState.targetSpeed)||0,diff=actual-target;
 var label='Držíš plán',detail='Pokračuj přirozeným tempem.',tone='good',pct=50;
 if(!target){label='Připraveno';detail='Až začne úsek, ukážeme ti, jak si vedeš.';tone='neutral';}
 else if(actual<=0.1){label='Čekáme na data';detail='Zkontroluj připojení pásu. Běh může pokračovat i bez živého údaje rychlosti.';tone='neutral';}
 else if(diff>1.0){label='Nad plánem';detail='Jsi výrazně rychlejší než nastavený cíl. Zvaž pohodlnější tempo.';tone='warm';}
 else if(diff>0.25){label='Mírně nad cílem';detail='Dobré tempo. Udržuj kontrolu a nepřepal začátek.';tone='good';}
 else if(diff< -1.0){label='Zvolni tlak';detail='Tempo je pod cílem. Nezrychluj násilím; řiď se tím, jak se cítíš.';tone='warm';}
 else if(diff< -0.25){label='Blízko cíle';detail='Jsi kousek pod plánem. Plynule se vrať k pohodlnému rytmu.';tone='good';}
 pct=target?Math.max(0,Math.min(100,(actual/target)*100)):50;
 box.innerHTML='<div class="tlr-performance-card tone-'+tone+'"><div class="tlr-performance-top"><span class="tlr-kicker">LIVE PACE COACH</span><span class="tlr-live-dot"></span></div><div class="tlr-performance-main"><div><strong>'+label+'</strong><p>'+detail+'</p></div><div class="tlr-speed-readout"><b>'+actual.toFixed(1)+'</b><small>km/h</small></div></div><div class="tlr-performance-track"><i style="width:'+pct+'%"></i><span style="left:'+pct+'%"></span></div><div class="tlr-performance-foot"><span>Cíl '+target.toFixed(1)+' km/h</span><span>'+(target?(diff>=0?'+':'')+diff.toFixed(1)+' km/h':'—')+'</span></div></div>';
}
var categories=[
{key:'runs',name:'Startovní čára',icon:'🏁',unit:'běhů',values:[1,3,5,10,15,25,40,60,80,100],get:function(s){return s.runs;}},
{key:'distance',name:'Kilometrovník',icon:'🛣️',unit:'km celkem',values:[1,5,10,25,50,100,250,500,750,1000],get:function(s){return s.km;}},
{key:'longest',name:'Dlouhá trať',icon:'🌄',unit:'km v jednom běhu',values:[1,2,3,5,7.5,10,12.5,15,20,25],get:function(s){return s.longest;}},
{key:'time',name:'Čas v pohybu',icon:'⌛',unit:'hodin celkem',values:[1,5,10,25,50,100,200,350,500,750],get:function(s){return s.hours;}},
{key:'streak',name:'Nezlomná série',icon:'🔥',unit:'dní v řadě',values:[2,3,5,7,10,14,21,30,45,60],get:function(s){return s.streak;}},
{key:'week',name:'Týdenní rytmus',icon:'📆',unit:'běhů za týden',values:[2,3,4,5,6,7,8,9,10,12],get:function(s){return s.bestWeek;}},
{key:'speed',name:'Rychlostní liga',icon:'⚡',unit:'km/h průměrně',values:[6,7,8,9,10,11,12,13,14,15],get:function(s){return s.bestSpeed;}},
{key:'climb',name:'Horská cesta',icon:'⛰️',unit:'výškových metrů',values:[25,50,100,250,500,1000,2000,3500,5000,10000],get:function(s){return s.elevation;}},
{key:'reflection',name:'Vlastní trenér',icon:'🧠',unit:'ohodnocených běhů',values:[1,3,5,10,20,35,50,75,100,150],get:function(s){return s.rated;}},
{key:'variety',name:'Objevitel',icon:'🧭',unit:'různých tréninků',values:[1,2,3,4,5,7,9,12,16,20],get:function(s){return s.variety;}}
];
function getRuns(){try{if(window.TreadlyData&&window.TreadlyData.getHistory)return window.TreadlyData.getHistory()||[];if(typeof workoutHistory!=='undefined')return workoutHistory||[];}catch(e){}return [];}
function calcStats(){
 var list=getRuns(),s={runs:list.length,km:0,longest:0,hours:0,streak:0,bestWeek:0,bestSpeed:0,elevation:0,rated:0,variety:0};
 var days={},weeks={},names={};
 list.forEach(function(w){var dist=Math.max(0,Number(w.distanceMeters)||0)/1000,sec=Math.max(0,Number(w.durationSec)||0),date=new Date(w.dateIso||w.date||Date.now());s.km+=dist;s.longest=Math.max(s.longest,dist);s.hours+=sec/3600;s.bestSpeed=Math.max(s.bestSpeed,sec?dist/(sec/3600):0);s.elevation+=Math.max(0,Number(w.elevationMeters)||0);if(Number(w.rating)>0)s.rated++;days[date.toISOString().slice(0,10)]=1;var d=new Date(date);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));var wk=d.toISOString().slice(0,10);weeks[wk]=(weeks[wk]||0)+1;if(w.workoutName)names[w.workoutName]=1;});
 var ordered=Object.keys(days).sort(),run=0,prev=null;ordered.forEach(function(day){var t=Date.parse(day+'T12:00:00Z')/86400000;run=prev!==null&&t===prev+1?run+1:1;s.streak=Math.max(s.streak,run);prev=t;});
 Object.keys(weeks).forEach(function(k){s.bestWeek=Math.max(s.bestWeek,weeks[k]);});s.variety=Object.keys(names).length;return s;
}
function renderHundred(){
 var root=$('treadlyHqRoot');if(!root)return;
 var old=$('tlrHundred');if(old)old.remove();
 var s=calcStats(),unlocked=0,totalXP=0,html='';
 categories.forEach(function(c,ci){
 var val=c.get(s),groupCards='',groupUnlocked=0;
 c.values.forEach(function(target,i){var ok=val>=target;if(ok){unlocked++;groupUnlocked++;}var xp=25+(i*10);if(ok)totalXP+=xp;var progress=Math.max(0,Math.min(100,val/target*100));var shown=Number.isInteger(target)?target:target.toLocaleString('cs-CZ');
 groupCards+='<article class="tlr-trophy '+(ok?'is-unlocked':'is-locked')+'"><div class="tlr-trophy-icon">'+(ok?c.icon:'🔒')+'</div><div class="tlr-trophy-copy"><strong>'+c.name+' <small>#'+(i+1)+'</small></strong><span>'+shown+' '+c.unit+'</span><div class="tlr-trophy-bar"><i style="width:'+progress+'%"></i></div></div><b class="tlr-trophy-xp">'+(ok?'+'+xp:'+'+xp+' XP')+'</b></article>';
 });
 html+='<details class="tlr-trophy-category" '+(ci===0?'open':'')+'><summary><span class="tlr-category-icon">'+c.icon+'</span><strong>'+c.name+'</strong><small>'+groupUnlocked+'/10</small><i>⌄</i></summary><div class="tlr-trophy-grid">'+groupCards+'</div></details>';
 });
 var level=Math.floor(totalXP/300)+1,levelProgress=(totalXP%300)/3;
 var panel=document.createElement('section');panel.id='tlrHundred';panel.className='tlr-hundred-panel';
 panel.innerHTML='<div class="tlr-hundred-hero"><div><span class="tlr-kicker">TREADLY QUEST · SEZÓNA 01</span><h3>100 důvodů pokračovat</h3><p>Každý běh odemyká další trofeje. Bez trestů za odpočinek.</p></div><div class="tlr-hundred-count"><strong>'+unlocked+'</strong><span>/ 100</span></div></div><div class="tlr-season-progress"><div><span>Sezónní úroveň '+level+'</span><b>'+totalXP.toLocaleString('cs-CZ')+' XP</b></div><div class="tlr-trophy-bar"><i style="width:'+levelProgress+'%"></i></div></div><div class="tlr-trophy-summary"><span>🏆 '+unlocked+' odemčeno</span><span>✨ '+(100-unlocked)+' čeká</span><span>+ '+totalXP+' XP</span></div><div class="tlr-trophy-categories">'+html+'</div><p class="tlr-hundred-note">Výzvy se vyhodnocují automaticky z uložené historie. Výkonnostní cíle jsou motivační, ne zdravotní doporučení.</p>';
 root.appendChild(panel);
}
function decorateHQ(){
 var root=$('treadlyHqRoot');if(!root)return;
 root.classList.add('tlr-hq-redesign');
 var hero=root.querySelector('.hq-hero');if(hero)hero.classList.add('tlr-hq-hero');
 renderHundred();
}
function installHQ(){
 if(!window.TreadlyHQ||window.__tlrHQWrapped)return;
 var oldRender=window.TreadlyHQ.render,oldSync=window.TreadlyHQ.sync;
 window.TreadlyHQ.render=function(){var r=oldRender.apply(this,arguments);decorateHQ();return r;};
 window.TreadlyHQ.sync=function(){var r=oldSync.apply(this,arguments);decorateHQ();return r;};
 window.__tlrHQWrapped=true;decorateHQ();
}
function init(){
 injectSettings();buildModePicker();buildGoalHub();refreshGoalHub();installHQ();improvePerformance();enhanceSelects(document);document.addEventListener('click',function(e){if(!e.target.closest('.tlr-select-shell'))document.querySelectorAll('.tlr-select-shell.is-open').forEach(function(x){x.classList.remove('is-open');var b=x.querySelector('.tlr-select-trigger');if(b)b.setAttribute('aria-expanded','false');});});var selectObserver=new MutationObserver(function(mutations){mutations.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){if(n.matches&&n.matches('select'))enhanceSelects(n.parentNode);else if(n.querySelectorAll)enhanceSelects(n);}});});});selectObserver.observe(document.body,{childList:true,subtree:true});
 if(window.TreadlyExperience&&window.TreadlyExperience.setMode&&!window.__tlrModeWrapped){
 var oldMode=window.TreadlyExperience.setMode;window.TreadlyExperience.setMode=function(id){var r=oldMode.apply(this,arguments);buildModePicker();return r;};window.__tlrModeWrapped=true;
 }
 if(typeof window.tickSecond==='function'&&!window.__tlrTickWrapped){var tick=window.tickSecond;window.tickSecond=function(){var r=tick.apply(this,arguments);improvePerformance();return r;};window.__tlrTickWrapped=true;}
 var hq=$('tab-hq');if(hq){hq.addEventListener('click',function(){setTimeout(decorateHQ,40);});}
 var perf=$('tab-performance');if(perf){var pSection=$('tlxInsights');if(pSection)pSection.classList.add('tlr-analytics');}
 var recommend=$('recommendedWorkoutsList');if(recommend){var observer=new MutationObserver(refreshGoalHub);observer.observe(recommend,{childList:true,subtree:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
