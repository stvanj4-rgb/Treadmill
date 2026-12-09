/* Treadly Purple Navigation & HQ Experience
   Adds a compact tool directory without changing the FTMS/run engine or stored workouts. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let modal;
  const groups = [
    { title:'Trénink', note:'Plány, příprava a tréninkové cíle', icon:'↗', items:[
      ['Editor tréninkového plánu','Sestav si vlastní trénink','plan'],
      ['Týdenní plán','Rozvržení běhů a odpočinku','lab:planner'],
      ['Intervalový časovač','Intervaly, rozklus a odpočinek','lab:interval'],
      ['Denní připravenost','Jak se dnes cítíš před během','lab:readiness'],
      ['Vlastní výzvy','Vytvářej a sleduj své cíle','lab:challenge'],
      ['Tréninková laboratoř','Závodní cíle a generátor intervalů','lab:coach']
    ]},
    { title:'Výsledky a historie', note:'Výkony, trendy a uložené běhy', icon:'◈', items:[
      ['Přehled výkonu','Souhrny a dlouhodobé statistiky','performance'],
      ['Historie běhů','Detaily a export FIT / TCX','history'],
      ['Roční přehled','Vývoj a srovnání sezón','lab:season'],
      ['Tepová laboratoř','Tepové zóny a drift','lab:hr'],
      ['Tréninková zátěž','RPE a vývoj zátěže','lab:load'],
      ['Rychlostní zóny','Osobní rychlostní pásma','lab:pace'],
      ['Výkonnostní testy','Časovky a osobní rekordy','lab:benchmark'],
      ['Analýza intervalů','Rychlé a volné úseky běhu','lab:segments'],
      ['Běžecký deník','Poznámky a týdenní reflexe','lab:journal'],
      ['Přehrávání běhu','Prohlédni si uloženou telemetrii','lab:replay']
    ]},
    { title:'Pás a zařízení', note:'Připojení, měření a údržba', icon:'⌁', items:[
      ['Bluetooth diagnostika','FTMS data a stav připojení','lab:ftms'],
      ['Stabilita pásu','Odchylky rychlosti a sklonu','lab:stability'],
      ['Péče o běžecký pás','Servisní záznamy a připomínky','lab:maintenance'],
      ['Kalibrace vzdálenosti','Porovnání a oprava odhadu','lab:calibration'],
      ['Obnova převýšení','Zpětné dopočty a odhady','lab:elevation']
    ]},
    { title:'Správa a další', note:'Bezpečnost dat a nastavení aplikace', icon:'⚙', items:[
      ['Kontrola historie','Neúplné záznamy a duplicity','lab:quality'],
      ['Kompletní záloha','Záloha a bezpečná obnova','lab:backup'],
      ['Mobilní prostředí','Přístupnost a nastavení PWA','lab:mobile'],
      ['Nastavení aplikace','Vzhled a chování aplikace','settings']
    ]}
  ];
  const aliases = {
    planner:['Týdenní plánovač','Týdenní tréninkový plán'],
    interval:['Intervalový časovač'],
    readiness:['Denní připravenost'],
    challenge:['Vlastní běžecké výzvy','Vlastní výzvy'],
    coach:['Tréninková laboratoř'],
    season:['Roční přehled'],
    hr:['Tepová laboratoř'],
    load:['Tréninková zátěž'],
    pace:['Rychlostní zóny'],
    benchmark:['Výkonnostní testy'],
    segments:['Analýza intervalů'],
    journal:['Běžecký deník'],
    replay:['Přehrávání běhu'],
    ftms:['Bluetooth diagnostika'],
    stability:['Stabilita pásu'],
    maintenance:['Péče o běžecký pás','Péče o pás'],
    calibration:['Kalibrace vzdálenosti'],
    elevation:['Obnova převýšení'],
    quality:['Kontrola historie běhů','Kontrola dat'],
    backup:['Kompletní záloha'],
    mobile:['Mobilní prostředí']
  };
  const toolRoots = {
    planner:'treadlyWeeklyPlannerRoot', interval:'treadlyIntervalTimerRoot', readiness:'treadlyReadinessRoot',
    challenge:'treadlyChallengeStudioRoot', coach:'treadlyCoachLabRoot', season:'treadlySeasonRoot',
    hr:'treadlyHrLabRoot', load:'treadlyLoadLabRoot', pace:'treadlyPaceZonesRoot',
    benchmark:'treadlyBenchmarkLabRoot', segments:'treadlySegmentAnalyzerRoot', journal:'treadlyJournalRoot',
    replay:'treadlyRunReplayRoot', ftms:'treadlyFtmsDiagnosticsRoot', stability:'treadlyStabilityMonitorRoot',
    maintenance:'treadlyMaintenanceRoot', calibration:'treadlyCalibrationRoot',
    elevation:'treadlyElevationRecoveryRoot', quality:'treadlyDataQualityRoot',
    backup:'treadlyFullBackupRoot', mobile:'treadlyMobileSettingsRoot'
  };
  function findTool(key) {
    const id = toolRoots[key], root = id && $(id);
    if (!root) return false;
    const details = root.closest('details[data-lab-id]') || root.closest('details');
    if (details) details.open = true;
    const target = details || root;
    target.scrollIntoView({behavior:'smooth',block:'start'});
    target.classList.add('tly-tool-focus');
    window.setTimeout(() => target.classList.remove('tly-tool-focus'), 1500);
    return true;
  }
  function navigate(target) {
    close();
    if (target === 'settings') {
      const b = $('tlrSettingsButton');
      if (b) b.click();
      return;
    }
    if (target.startsWith('lab:')) {
      const key = target.slice(4);
      const parent = (key === 'planner' || key === 'interval' || key === 'readiness' || key === 'challenge' || key === 'coach') ? 'plan' : 'performance';
      if (typeof window.switchTab === 'function') window.switchTab(parent);
      window.setTimeout(() => {
        if (!findTool(key)) {
          const panel = document.getElementById('tab-' + parent);
          if (panel) panel.scrollIntoView({behavior:'smooth',block:'start'});
        }
      }, 180);
      return;
    }
    if (typeof window.switchTab === 'function') window.switchTab(target);
  }
  function build() {
    if ($('treadlyToolHub')) return;
    modal = document.createElement('div');
    modal.id = 'treadlyToolHub';
    modal.className = 'tly-hub';
    modal.innerHTML = '<div class="tly-hub-backdrop" data-close></div><section class="tly-hub-sheet" role="dialog" aria-modal="true" aria-label="Nástroje Treadly"><header class="tly-hub-head"><div><span class="tly-kicker">TREADLY • ROZCESTNÍK</span><h2>Kam chceš pokračovat?</h2><p>Všechny nástroje přehledně na jednom místě.</p></div><button type="button" class="tly-hub-close" data-close aria-label="Zavřít">×</button></header><div class="tly-hub-search"><span>⌕</span><input id="tlyHubSearch" type="search" placeholder="Hledat nástroj…" autocomplete="off"></div><div class="tly-hub-groups" id="tlyHubGroups"></div></section>';
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      const closeBtn = e.target.closest('[data-close]');
      if (closeBtn) close();
      const item = e.target.closest('[data-destination]');
      if (item) navigate(item.dataset.destination);
    });
    const search = $('tlyHubSearch');
    search.addEventListener('input', render);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    render();
    const brand = document.querySelector('.safe-header h1');
    if (brand && !$('tlyToolsLauncher')) {
      const launcher = document.createElement('button');
      launcher.id = 'tlyToolsLauncher';
      launcher.type = 'button';
      launcher.className = 'tly-tools-launcher';
      launcher.setAttribute('aria-label','Otevřít nástroje');
      launcher.title = 'Nástroje';
      launcher.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="8" cy="18" r="1.5"/></svg><span>Nástroje</span>';
      launcher.addEventListener('click', open);
      const host = brand.parentElement;
      if (host) host.appendChild(launcher);
    }
  }
  function render() {
    const root = $('tlyHubGroups'), query = ($('tlyHubSearch')?.value || '').trim().toLocaleLowerCase('cs');
    if (!root) return;
    root.innerHTML = groups.map(group => {
      const items = group.items.filter(item => !query || (item.join(' ') + ' ' + group.title).toLocaleLowerCase('cs').includes(query));
      if (!items.length) return '';
      return '<section class="tly-hub-group"><div class="tly-hub-group-head"><span class="tly-hub-icon">'+group.icon+'</span><div><h3>'+esc(group.title)+'</h3><p>'+esc(group.note)+'</p></div></div><div class="tly-hub-grid">'+items.map(item => '<button type="button" class="tly-hub-item" data-destination="'+esc(item[2])+'"><span><strong>'+esc(item[0])+'</strong><small>'+esc(item[1])+'</small></span><i>›</i></button>').join('')+'</div></section>';
    }).join('') || '<p class="tly-hub-empty">Nic jsme nenašli. Zkus jiné hledání.</p>';
  }
  function open(){ if (!modal) build(); modal.classList.add('is-open'); document.body.classList.add('tly-hub-open'); const input=$('tlyHubSearch'); if(input){input.value='';render();} }
  function close(){ if(modal){modal.classList.remove('is-open');document.body.classList.remove('tly-hub-open');} }
  function openSettings(){ const b=$('tlrSettingsButton'); if(b)b.click(); }
  function enhanceHQ() {
    const root = $('treadlyHqRoot');
    if (!root || root.dataset.tlyEnhanced) return;
    root.dataset.tlyEnhanced = '1';
    root.classList.add('tly-hq-enhanced');
  }
  window.TreadlyNavigation = {open,close,openSettings};
  document.addEventListener('DOMContentLoaded', () => { build(); enhanceHQ(); });
  if (document.readyState !== 'loading') { build(); enhanceHQ(); }
})();
