/* Treadly Purple Navigation & HQ Experience
   Adds a compact tool directory without changing the FTMS/run engine or stored workouts. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let modal;
  const groups = [
    { title:'Trénink', note:'Připrav si další běh', icon:'↗', items:[
      ['Tréninkové plány','Vytváření a úprava tréninků','plan'],
      ['Intervaly a časovač','Intervalové tréninky a jejich měření','lab:interval'],
      ['Týdenní plán','Rozvržení běhů a odpočinku','lab:planner'],
      ['Tréninkové cíle','Cíle, výzvy a osobní rekordy','lab:challenge']
    ]},
    { title:'Výsledky a historie', note:'Sleduj, jak se zlepšuješ', icon:'◈', items:[
      ['Přehled výkonu','Souhrny, trendy a statistiky','performance'],
      ['Historie běhů','Detaily, porovnání a export FIT / TCX','history'],
      ['Přehrávání běhu','Prohlédni si průběh uloženého tréninku','lab:replay'],
      ['Tréninkový deník','Poznámky a hodnocení běhů','lab:journal']
    ]},
    { title:'Pás a zařízení', note:'Vše pro správný provoz', icon:'⌁', items:[
      ['Diagnostika Bluetooth','Kontrola FTMS dat a připojení','lab:ftms'],
      ['Servisní deník pásu','Údržba a servisní připomínky','lab:maintenance'],
      ['Kalibrace vzdálenosti','Porovnání a korekce měření','lab:calibration'],
      ['Stabilita pásu','Kontrola rozdílů mezi cílem a měřením','lab:stability']
    ]},
    { title:'Správa a další nástroje', note:'Nastavení a bezpečnost dat', icon:'✦', items:[
      ['Záloha a obnovení','Bezpečná záloha běhů a nastavení','lab:backup'],
      ['Kvalita historie','Kontrola úplnosti uložených dat','lab:quality'],
      ['Nastavení aplikace','Vzhled, přístupnost a chování','settings'],
      ['Treadly HQ','Mise, úrovně, odměny a úspěchy','hq']
    ]}
  ];
  const aliases = {
    interval:['intervalový časovač','interval timer','intervaly'],
    planner:['týdenní plánovač','týdenní plán'],
    challenge:['studio výzev','vlastní výzvy'],
    replay:['přehrávání běhů','přehrávání telemetrie'],
    journal:['běžecký deník','tréninkový deník'],
    ftms:['diagnostika ftms','diagnostika pásu'],
    maintenance:['servisní deník','údržba pásu'],
    calibration:['kalibrace vzdálenosti','kalibrace'],
    stability:['monitor stability','stabilita pásu'],
    backup:['záloha a obnovení','zálohování'],
    quality:['kvalita historie','kontrola kvality']
  };
  function findTool(key) {
    const terms = aliases[key] || [];
    const nodes = Array.from(document.querySelectorAll('summary,h2,h3,h4,[data-tool-title]'));
    const hit = nodes.find(el => {
      const t = (el.innerText || el.textContent || '').toLocaleLowerCase('cs');
      return terms.some(term => t.includes(term));
    });
    if (!hit) return false;
    const details = hit.closest('details');
    if (details) details.open = true;
    const target = details || hit.closest('section,article,.glass-panel') || hit;
    target.scrollIntoView({behavior:'smooth',block:'center'});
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
      const parent = (key === 'interval' || key === 'planner' || key === 'challenge') ? 'plan'
        : (key === 'replay' || key === 'journal' || key === 'quality' || key === 'backup') ? 'history'
        : 'performance';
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
    document.querySelectorAll('.violet-icon-nav-btn[data-tab="plan"],.desktop-nav-btn[data-tab="plan"]').forEach(btn => {
      btn.dataset.tab = 'tools';
      btn.setAttribute('aria-label','Nástroje');
      btn.title = 'Nástroje';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h8M8 13h5M8 17h3"/><path d="M17 13v4m-2-2h4"/></svg>' + (btn.classList.contains('desktop-nav-btn') ? '<span>Nástroje</span>' : '');
      btn.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); open(); }, true);
    });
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
