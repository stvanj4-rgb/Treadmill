/* Treadly NEXT — adaptive training intelligence and mobile-first extras.
   This layer is deliberately separate from the FTMS control engine. */
(function () {
  'use strict';
  const KEY = 'treadly_next_v1';
  const $ = id => document.getElementById(id);
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const load = () => { try { const x=JSON.parse(localStorage.getItem(KEY)||'{}'); return {weeklyGoal:Math.max(5,Math.min(100,Number(x.weeklyGoal)||15)),journal:x.journal&&typeof x.journal==='object'?x.journal:{}}; } catch (_) { return {weeklyGoal:15,journal:{}}; } };
  let state = load();
  const save = () => { try { localStorage.setItem(KEY,JSON.stringify(state)); } catch (_) {} };
  const allRuns = () => (window.TreadlyData && typeof window.TreadlyData.getHistory==='function' ? window.TreadlyData.getHistory() : []).filter(x=>x&&x.dateIso).slice().sort((a,b)=>new Date(a.dateIso)-new Date(b.dateIso));
  const km = w => Math.max(0,Number(w.distanceMeters)||0)/1000;
  const minutes = w => Math.max(0,Number(w.durationSec)||0)/60;
  const dayKey = date => { const d=new Date(date); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const daysAgo = n => { const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-n); return d; };
  const since = (runs, days) => runs.filter(r=>new Date(r.dateIso)>=daysAgo(days));
  const sum = (list, fn) => list.reduce((s,x)=>s+fn(x),0);
  function advice(runs) {
    const week=since(runs,7), fortnight=since(runs,14), recent=runs[runs.length-1];
    const weekKm=sum(week,km), previousKm=sum(fortnight.filter(r=>new Date(r.dateIso)<daysAgo(7)),km);
    if(!runs.length) return {title:'První kapitola začíná',body:'Začni krátkým, pohodlným tréninkem. Cílem je pravidelnost, ne rychlost.',kind:'start',next:'Lehký běh 15–20 min'};
    const gap=Math.floor((Date.now()-new Date(recent.dateIso).getTime())/86400000);
    if(week.length>=5 || (previousKm>0 && weekKm>previousKm*1.65)) return {title:'Dnes dej prostor regeneraci',body:'V posledních dnech se nahromadilo více tréninků. Zvaž odpočinek nebo velmi lehký pohyb.',kind:'recovery',next:'Volno nebo lehká chůze'};
    if(gap===0) return {title:'Dnešní trénink máš za sebou',body:'Zapiš si pocity a nech tělo vstřebat dnešní práci. Další běh nemusí být hned zítra.',kind:'done',next:'Regenerace po tréninku'};
    if(gap>=3) return {title:'Vrať se postupně',body:'Po pauze začni volně a zkrať trénink. Tempo přizpůsob tomu, jak se cítíš.',kind:'easy',next:'Lehký běh 20–25 min'};
    if(week.length<=1) return {title:'Buduj pravidelnost',body:'Jeden až dva klidné tréninky týdně jsou dobrý základ. Přidávej postupně.',kind:'build',next:'Vytrvalost 25–30 min'};
    return {title:'Držíš dobrý rytmus',body:'Střídej lehčí a svižnější dny. Když se cítíš unaveně, uber místo dohánění plánu.',kind:'steady',next:'Lehký běh nebo krátké intervaly'};
  }
  const milestones=[5,10,25,50,75,100,150,200,300,500,750,1000];
  function render() {
    const root=$('treadlyNextRoot'); if(!root) return;
    const runs=allRuns(), week=since(runs,7), month=since(runs,30), total=sum(runs,km), weekTotal=sum(week,km), monthTotal=sum(month,km);
    const coach=advice(runs), next=milestones.find(v=>v>total)||1000, prev=milestones.filter(v=>v<=total).slice(-1)[0]||0;
    const progress=Math.max(0,Math.min(100,(total-prev)/Math.max(1,next-prev)*100));
    const calendar=Array.from({length:28},(_,i)=>{const d=daysAgo(27-i),key=dayKey(d),count=runs.filter(r=>dayKey(r.dateIso)===key).length;return '<span class="tln-day '+(count?'is-active':'')+'" title="'+key+': '+count+' běhů"><i></i></span>';}).join('');
    const recent=runs.slice(-3).reverse();
    const journal=recent.length?recent.map(r=>{const id=String(r.id||r.dateIso),note=state.journal[id]||'';return '<article class="tln-note"><div><strong>'+esc(r.workoutName||'Běh')+'</strong><small>'+new Date(r.dateIso).toLocaleDateString('cs-CZ',{day:'numeric',month:'short'})+' · '+km(r).toFixed(2)+' km</small></div><textarea data-journal="'+esc(id)+'" rows="2" maxlength="240" placeholder="Jak ses cítil? Co se povedlo?">'+esc(note)+'</textarea><button type="button" class="tln-save-note" data-save-note="'+esc(id)+'">Uložit poznámku</button></article>';}).join(''):'<p class="tln-empty">Po prvním běhu se zde objeví tréninkový deník.</p>';
    const weekPct=Math.max(0,Math.min(100,weekTotal/state.weeklyGoal*100));
    root.innerHTML =
      '<div class="tln-head"><div><span class="tln-kicker">TREADLY NEXT</span><h2>Tréninková inteligence</h2><p>Chytřejší přehled, cíle a motivace. Ovládání pásu zůstává oddělené.</p></div><span class="tln-orb">✦</span></div>'+
      '<section class="tln-card tln-coach tone-'+coach.kind+'"><div class="tln-card-top"><span class="tln-kicker">ADAPTIVNÍ TRENÉR</span><span class="tln-pill">Doporučení</span></div><h3>'+esc(coach.title)+'</h3><p>'+esc(coach.body)+'</p><div class="tln-next-session"><span>Další vhodný krok</span><strong>'+esc(coach.next)+'</strong></div><small class="tln-disclaimer">Doporučení vychází pouze z uložené historie. Není to zdravotní posouzení.</small></section>'+
      '<div class="tln-grid"><section class="tln-card"><span class="tln-kicker">TÝDENNÍ CÍL</span><div class="tln-big">'+weekTotal.toFixed(1)+' <small>/ '+state.weeklyGoal+' km</small></div><div class="tln-track"><i style="width:'+weekPct+'%"></i></div><label class="tln-goal-label">Cíl v kilometrech <input id="tlnGoalInput" type="number" min="5" max="100" step="1" value="'+state.weeklyGoal+'"></label><button type="button" id="tlnGoalSave" class="tln-button">Uložit cíl</button></section>'+
      '<section class="tln-card"><span class="tln-kicker">VIRTUÁLNÍ EXPEDICE</span><div class="tln-big">'+total.toFixed(1)+' <small>km celkem</small></div><div class="tln-track"><i style="width:'+progress+'%"></i></div><div class="tln-meta"><span>'+prev+' km</span><strong>'+(total>=1000?'Cíl 1 000 km dosažen':next+' km · další milník')+'</strong></div><p class="tln-sub">'+monthTotal.toFixed(1)+' km za posledních 30 dní</p></section></div>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">KONZISTENCE</span><h3>Posledních 28 dní</h3></div><strong>'+week.length+' běhů tento týden</strong></div><div class="tln-calendar">'+calendar+'</div><div class="tln-legend"><span><i></i> Den s během</span><span>'+runs.length+' uložených tréninků celkem</span></div></section>'+
      '<section class="tln-card"><div class="tln-card-top"><div><span class="tln-kicker">TRÉNINKOVÝ DENÍK</span><h3>Poznámky k běhům</h3></div></div><div class="tln-notes">'+journal+'</div></section>'+
      '<section class="tln-card tln-safety"><div><span class="tln-kicker">TVOJE DATA</span><h3>Záloha historie</h3><p>Stáhni si uložené běhy a poznámky do jednoho souboru JSON.</p></div><button type="button" id="tlnExport" class="tln-button">Exportovat zálohu</button></section>';
    const goalSave=$('tlnGoalSave');
    if(goalSave) goalSave.addEventListener('click',()=>{const v=Number($('tlnGoalInput').value);if(!Number.isFinite(v)||v<5||v>100){$('tlnGoalInput').value=state.weeklyGoal;return;}state.weeklyGoal=Math.round(v);save();render();});
    root.querySelectorAll('[data-save-note]').forEach(btn=>btn.addEventListener('click',()=>{const id=btn.dataset.saveNote,field=root.querySelector('[data-journal="'+CSS.escape(id)+'"]');if(!field)return;state.journal[id]=field.value.trim();save();btn.textContent='Uloženo ✓';}));
    const exportBtn=$('tlnExport');
    if(exportBtn) exportBtn.addEventListener('click',()=>{
      const payload={app:'Treadly',formatVersion:1,exportedAt:new Date().toISOString(),history:runs,journal:state.journal,weeklyGoalKm:state.weeklyGoal};
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='treadly-next-zaloha-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
    });
  }
  function init() {
    if(!$('treadlyNextRoot')) {
      const tab=$('tab-performance')||$('tab-history')||document.querySelector('main');
      if(!tab)return;
      const root=document.createElement('section');root.id='treadlyNextRoot';root.className='tln-root';
      tab.appendChild(root);
    }
    render();
  }
  const link=document.createElement('link');link.rel='stylesheet';link.href='./treadly-next.css';document.head.appendChild(link);
  window.TreadlyNext={render,refresh:render};
  window.addEventListener('treadly:history-updated',render);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();