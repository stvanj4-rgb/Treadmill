/* Treadly Mobile Labs Navigation — collapses the expanded tool stack into accessible sections. */
(function(){
 'use strict';
 const labs=[
  ['treadlyArsenalRoot','Výkonnostní centrum','Souhrny, mezičasy, obuv a rychlé nástroje'],
  ['treadlyCoachLabRoot','Tréninková laboratoř','Závodní cíle a generátor intervalů'],
  ['treadlyElevationRecoveryRoot','Obnova převýšení','Zpětné dopočty a ruční odhady'],
  ['treadlySeasonRoot','Roční přehled','Sezónní statistiky a dlouhodobý plán'],
  ['treadlyJournalRoot','Běžecký deník','Poznámky a týdenní reflexe'],
  ['treadlyHrLabRoot','Tepová laboratoř','Tepové zóny a drift'],
  ['treadlyWeeklyPlannerRoot','Týdenní plánovač','Rozvrh a skutečný postup'],
  ['treadlyMaintenanceRoot','Péče o pás','Počítadlo a servisní deník'],
  ['treadlyReadinessRoot','Denní připravenost','Subjektivní check-iny'],
  ['treadlyCalibrationRoot','Kalibrace vzdálenosti','Referenční měření a opravený odhad'],
  ['treadlyChallengeStudioRoot','Vlastní výzvy','Automaticky sledované cíle'],
  ['treadlyIntervalTimerRoot','Intervalový časovač','Intervaly, rozklus a odpočinek'],
  ['treadlySegmentAnalyzerRoot','Analýza intervalů','Automatické hledání rychlých úseků'],
  ['treadlyDataQualityRoot','Kontrola dat','Neúplné záznamy a možné duplicity'],
  ['treadlyBenchmarkLabRoot','Výkonnostní testy','Časovky, cíle a odhady závodních časů'],
  ['treadlyFullBackupRoot','Kompletní záloha','Záloha a bezpečná obnova dat aplikace'],
  ['treadlyMobileSettingsRoot','Mobilní prostředí','Přístupnost, instalace a stav aplikace'],
  ['treadlyLoadLabRoot','Tréninková zátěž','Objem, monotónnost a RPE analýza'],
  ['treadlyFtmsDiagnosticsRoot','Bluetooth diagnostika','FTMS parser a skutečná telemetrie'],
  ['treadlyPaceZonesRoot','Rychlostní zóny','Osobní rychlostní pásma a rozložení tréninku'],
  ['treadlyStabilityMonitorRoot','Stabilita pásu','Odchylky skutečné rychlosti a sklonu'],
  ['treadlyRunReplayRoot','Přehrávání běhu','Záznam rychlosti, sklonu a tepu v čase']
 ];
 function init(){const tab=document.getElementById('tab-performance');if(!tab)return;const found=labs.map(x=>({id:x[0],name:x[1],desc:x[2],root:document.getElementById(x[0])})).filter(x=>x.root&&tab.contains(x.root));if(!found.length)return;
 const nav=document.createElement('nav');nav.className='tl-labs-nav';nav.setAttribute('aria-label','Rozšířené nástroje Treadly');const heading=document.createElement('div');heading.className='tl-labs-nav-heading';heading.innerHTML='<small>TREADLY LABS</small><b>Vyber si nástroj</b>';const chips=document.createElement('div');chips.className='tl-labs-nav-chips';nav.append(heading,chips);
 found.forEach((lab,index)=>{let details=lab.root.closest('details[data-lab-id]');if(!details){details=document.createElement('details');details.className='tl-lab-section';details.dataset.labId=lab.id;const summary=document.createElement('summary');summary.innerHTML='<span class="tl-lab-chevron">⌄</span><span class="tl-lab-summary-text"><b>'+lab.name+'</b><small>'+lab.desc+'</small></span><span class="tl-lab-tag">NÁSTROJ</span>';lab.root.parentNode.insertBefore(details,lab.root);details.append(summary,lab.root);}details.open=index===0;const button=document.createElement('button');button.type='button';button.textContent=lab.name;button.dataset.lab=lab.id;chips.appendChild(button);});
 const first=found[0].root.closest('details[data-lab-id]');tab.insertBefore(nav,first);
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-lab]');if(!b)return;const details=tab.querySelector('details[data-lab-id="'+b.dataset.lab+'"]');if(!details)return;details.open=true;details.scrollIntoView({behavior:'smooth',block:'start'});});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();