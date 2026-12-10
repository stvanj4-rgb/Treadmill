(function(){
'use strict';
const $=id=>document.getElementById(id);
const groups=[
 {title:'Trénink',note:'Spuštění běhu a příprava tréninku',icon:'↗',items:[
  {title:'Spustit běh',note:'Otevřít výběr tréninku',icon:'▶',target:'launcher'},
  {title:'Rychlý start',note:'Začít bez výběru šablony',icon:'⚡',target:'quick'},
  {title:'Tréninkový plán',note:'Upravit úseky a cíle',icon:'⌁',target:'plan'}]},
 {title:'Pokrok',note:'Výsledky, motivace a uložené běhy',icon:'◈',items:[
  {title:'Týdenní přehled',note:'Souhrn a poslední aktivita',icon:'▥',target:'home'},
  {title:'Treadly HQ',note:'Mise, odměny a úspěchy',icon:'✦',target:'hq'},
  {title:'Historie běhů',note:'Detaily a export FIT / TCX',icon:'◷',target:'history'}]},
 {title:'Zařízení',note:'Připojení a živé měření',icon:'⌁',items:[
  {title:'Připojit běžecký pás',note:'Bluetooth FTMS připojení',icon:'▤',target:'treadmill'},
  {title:'Připojit snímač tepu',note:'Bluetooth měření tepu',icon:'♡',target:'heart'}]}
];
let modal=null,returnFocus=null;
const iconSearch='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>';
function render(query=''){
 const root=$('tvrGroups');if(!root)return;
 const q=query.trim().toLocaleLowerCase('cs');
 let visible=0;
 root.innerHTML=groups.map(g=>{
  const items=g.items.filter(it=>(it.title+' '+it.note+' '+g.title).toLocaleLowerCase('cs').includes(q));
  visible+=items.length;
  return '<section class="tvr-group" '+(items.length?'':'hidden')+'><header class="tvr-group-head"><span class="tvr-group-icon" aria-hidden="true">'+g.icon+'</span><span><strong>'+g.title+'</strong><small>'+g.note+'</small></span></header><div class="tvr-items">'+items.map(it=>'<button type="button" class="tvr-item" data-target="'+it.target+'" aria-label="'+it.title+'"><span class="tvr-item-icon" aria-hidden="true">'+it.icon+'</span><span class="tvr-item-copy"><strong>'+it.title+'</strong><small>'+it.note+'</small></span></button>').join('')+'</div></section>';
 }).join('');
 const empty=$('tvrEmpty');if(empty)empty.classList.toggle('is-visible',visible===0);
}
function open(){
 if(!modal)return;
 returnFocus=document.activeElement;
 modal.classList.add('is-open');document.body.classList.add('tvr-hub-open');
 const input=$('tvrSearchInput');if(input){input.value='';render();window.setTimeout(()=>input.focus(),80);}
}
function close(){
 if(!modal)return;
 modal.classList.remove('is-open');document.body.classList.remove('tvr-hub-open');
 if(returnFocus&&typeof returnFocus.focus==='function')returnFocus.focus();
}
function navigate(target){
 close();
 if(target==='treadmill'){if(typeof window.toggleTreadmillConnection==='function')window.toggleTreadmillConnection();return;}
 if(target==='heart'){if(typeof window.toggleHRMConnection==='function')window.toggleHRMConnection();return;}
 if(target==='launcher'){if(typeof window.switchTab==='function')window.switchTab('run');if(typeof window.openWorkoutLauncherModal==='function')window.openWorkoutLauncherModal();return;}
 if(target==='quick'){if(typeof window.switchTab==='function')window.switchTab('run');if(typeof window.startWorkout==='function')window.startWorkout();return;}
 if(target==='home'){if(typeof window.switchTab==='function')window.switchTab('run');const el=$('treadlyHomeOverview');if(el)el.scrollIntoView({behavior:'smooth',block:'start'});return;}
 if(['plan','hq','history'].includes(target)&&typeof window.switchTab==='function')window.switchTab(target);
}
function init(){
 const header=document.querySelector('header.safe-header .flex.items-center.justify-between');
 const actions=header&&header.querySelector('.shrink-0');
 if(actions&&!$('tvrToolsButton')){
  const button=document.createElement('button');button.id='tvrToolsButton';button.type='button';button.title='Nástroje';button.setAttribute('aria-label','Otevřít přehled nástrojů');
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.7"></rect><rect x="13.5" y="3.5" width="7" height="7" rx="1.7"></rect><rect x="3.5" y="13.5" width="7" height="7" rx="1.7"></rect><rect x="13.5" y="13.5" width="7" height="7" rx="1.7"></rect></svg>';
  button.addEventListener('click',open);actions.insertBefore(button,actions.firstChild);
 }
 const home=$('treadlyHomeOverview'),launcher=$('idleLauncherSection');
 if(home&&launcher&&home.parentNode===launcher.parentNode){launcher.parentNode.insertBefore(home,launcher);home.classList.add('tvr-dashboard-first');}
 modal=document.createElement('div');modal.id='tvrToolHub';modal.className='tvr-hub';
 modal.innerHTML='<div class="tvr-hub-backdrop" data-close></div><section class="tvr-hub-sheet" role="dialog" aria-modal="true" aria-labelledby="tvrHubTitle"><header class="tvr-hub-head"><div><span class="tvr-kicker">TREADLY • ROZCESTNÍK</span><h2 id="tvrHubTitle">Kam chceš pokračovat?</h2><p>Všechny hlavní části aplikace na jednom místě.</p></div><button type="button" class="tvr-hub-close" data-close aria-label="Zavřít">×</button></header><label class="tvr-search">'+iconSearch+'<input id="tvrSearchInput" type="search" placeholder="Hledat v nástrojích…" autocomplete="off"></label><div class="tvr-groups" id="tvrGroups"></div><div class="tvr-empty" id="tvrEmpty">Nic jsme nenašli. Zkus jiné slovo.</div></section>';
 document.body.appendChild(modal);
 modal.addEventListener('click',e=>{if(e.target.closest('[data-close]')){close();return;}const item=e.target.closest('[data-target]');if(item)navigate(item.dataset.target);});
 const input=$('tvrSearchInput');if(input)input.addEventListener('input',()=>render(input.value));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('is-open'))close();});
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();