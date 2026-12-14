import fs from 'node:fs';
import vm from 'node:vm';
const read = (path) => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const errors = [];
function check(name, fn) { try { fn(); console.log('✓ ' + name); } catch (error) { errors.push(name + ': ' + error.message); console.error('✗ ' + name + ': ' + error.message); } }
const html = read('index.html');
const sw = read('sw.js');
check('Core inline JavaScript parses', () => {
  const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  let count = 0;
  for (const [, attrs, source] of blocks) {
    if (/\bsrc\s*=/.test(attrs) || !source.trim()) continue;
    if (/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(attrs)) continue;
    new vm.Script(source, {filename:'index.html:inline-' + (++count)});
  }
  if (!count) throw new Error('No inline script was checked');
});
check('Only essential runtime modules are loaded', () => {
  const scripts = [...html.matchAll(/<script src="(\.\/[^"]+)"/g)].map(m => m[1]);
  if (scripts.length !== 6 || scripts[0] !== './treadly-hq.js' || scripts[1] !== './treadly-hq-world.js' || scripts[2] !== './treadly-home.js' || scripts[3] !== './treadly-pulse-redesign.js' || scripts[4] !== './treadly-world-experience.js' || scripts[5] !== './treadly-hq-reimagined.js') throw new Error('Unexpected runtime scripts: ' + scripts.join(', '));
  if (html.includes('treadly-redesign.js') || html.includes('treadly-navigation.js')) throw new Error('Unreviewed legacy UI modules are still referenced');
  if (!html.includes('./treadly-pulse-redesign.css')) throw new Error('Pulse redesign stylesheet is not loaded');
  if (!html.includes('./treadly-world-experience.css')) throw new Error('Treadly World stylesheet is not loaded');
  if (html.includes('treadly-visual-refresh.js') || html.includes('treadly-visual-refresh.css')) throw new Error('Previous incomplete visual layer is still loaded');
});
check('Only the three core sections plus run history remain in navigation', () => {
  if (!html.includes('id="treadlyHomeOverview"')) throw new Error('Home dashboard mount is missing');
  if (!html.includes("const TAB_ORDER = ['run', 'plan', 'hq', 'history'];")) throw new Error('Core tab order is incorrect');
  if (html.includes('data-tab="performance"')) throw new Error('Advanced tools navigation remains');
  for (const id of ['tab-run','tab-plan','tab-hq','tab-history']) if (!html.includes('id="' + id + '"')) throw new Error('Missing ' + id);
  if (html.includes('id="tab-performance"')) throw new Error('Advanced tools panel remains');
});
check('Live workouts open in an isolated full-screen view', () => {
  if (!html.includes("document.body.classList.add('treadly-live-run')")) throw new Error('Starting/restoring a run does not enter live mode');
  if (!html.includes("document.body.classList.remove('treadly-live-run')")) throw new Error('Finishing a run does not leave live mode');
  if (!html.includes("if (runState.status !== 'idle' && tabName !== 'run') return;")) throw new Error('Navigation can leave an active workout');
  for (const token of ['body.treadly-live-run #activeRunSection','body.treadly-live-run #treadlyHomeOverview','body.treadly-live-run>.safe-bottom-nav']) if (!read('treadly-world-ui.css').includes(token)) throw new Error('Missing isolated live screen style: ' + token);
});
check('Core HQ, home and Pulse redesign JavaScript parse', () => { new vm.Script(read('treadly-hq.js'), {filename:'treadly-hq.js'}); new vm.Script(read('treadly-home.js'), {filename:'treadly-home.js'}); new vm.Script(read('treadly-pulse-redesign.js'), {filename:'treadly-pulse-redesign.js'}); new vm.Script(read('treadly-world-experience.js'), {filename:'treadly-world-experience.js'}); new vm.Script(read('treadly-hq-reimagined.js'), {filename:'treadly-hq-reimagined.js'}); });
check('Pulse redesign rebuilds the home dashboard and preserves live telemetry hooks', () => { const ui=read('treadly-pulse-redesign.js'); for (const token of ['pulse-dashboard','pulse-welcome','pulse-week-layout','pulse-last-run','tlyLiveSpeed','tlyLiveHR','tlyLiveIncline','tlyLiveDistance','treadly:history-updated']) if(!ui.includes(token)) throw new Error('Missing dashboard component or live data hook: '+token); });
check('Core stylesheets have balanced braces', () => {
  for (const path of ['treadly-hq.css','treadly-world-ui.css','treadly-hq-world.css','treadly-pulse-redesign.css','treadly-world-experience.css','treadly-hq-reimagined.css']) {
    const css = read(path).replace(/\/\*[\s\S]*?\*\//g,'').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'');
    let depth=0; for (const ch of css) { if(ch==='{') depth++; if(ch==='}' && --depth<0) throw new Error(path + ' has an unexpected closing brace'); }
    if(depth!==0) throw new Error(path + ' has unclosed CSS blocks');
  }
});
check('HQ reference rebuild contains the full dashboard layout', () => { const hq = read('treadly-hq.js'); const css = read('treadly-world-ui.css'); for (const token of ['Treadly HQ','Tvůj pokrok','Sezónní běžecký pas','Moje úspěchy','Osobní rekordy','hq-ref-missions','hq-ref-world']) if (!hq.includes(token)) throw new Error('Missing HQ element: ' + token); for (const token of ['.hq-ref-world{','.hq-ref-missions{','.hq-ref-pass{','.hq-ref-bottom{','body:has(#tab-hq:not(.hidden))>header']) if (!css.includes(token)) throw new Error('Missing HQ reference style: ' + token); });
check('HQ running-world artwork is included in the offline cache', () => {
  if (!sw.includes("treadly-pwa-v48")) throw new Error('Cache version is not v48');
  if (!sw.includes('./treadly-hq-world.svg') || !sw.includes('./treadly-hq-world.css') || !sw.includes('./treadly-hq-world.js') || !sw.includes('./treadly-mascot.svg')) throw new Error('HQ scene is missing from precache');
  for (const asset of ['./index.html','./manifest.json','./treadly-hq.js','./treadly-hq.css','./treadly-world-ui.css','./treadly-home.js','./treadly-world.svg','./treadly-home-scene.svg']) if (!sw.includes(asset)) throw new Error('Missing essential asset ' + asset);
  if (sw.includes('treadly-arsenal.js') || sw.includes('treadly-redesign.js')) throw new Error('Optional legacy tools remain in precache');
  if (!sw.includes('./treadly-pulse-redesign.css') || !sw.includes('./treadly-pulse-redesign.js') || !sw.includes('treadly-pwa-v48')) throw new Error('Pulse redesign is missing from the new offline cache');
  for (const asset of ['./treadly-world-experience.css','./treadly-world-experience.js','./treadly-world-landscape.svg','./treadly-hq-reimagined.css','./treadly-hq-reimagined.js']) if (!sw.includes(asset)) throw new Error('Treadly World asset missing from offline cache: '+asset);
});
check('HQ World expansion module parses and includes all requested game systems', () => { const world = read('treadly-hq-world.js'); new vm.Script(world, {filename:'treadly-hq-world.js'}); for (const token of ['Tvá běžecká mapa','Mise pro tvé tempo','Energetická vlna','Společník a výbava','Muzeum trofejí','OSOBNÍ LIGY','SEZÓNNÍ UDÁLOST']) if (!world.includes(token)) throw new Error('Missing HQ feature: ' + token); });
check('HQ World mascot artwork is included in the offline cache', () => { const mascot = read('treadly-mascot.svg'); if (!mascot.includes('<svg') || !mascot.includes('Piko')) throw new Error('Mascot artwork is missing'); });
check('Treadly World experience builds illustrated dashboard and basecamp from saved run data', () => { const ui=read('treadly-world-experience.js'); for (const token of ['tw-world-hero','tw-week-card','tw-next-world','tw-plan-hero','tw-history-hero','worldBasecamp','getHistory','getTelemetryDiagnostics']) if(!ui.includes(token)) throw new Error('Missing World experience feature: '+token); const art=read('treadly-world-landscape.svg'); if(!art.includes('<svg')||!art.includes('Treadly World')) throw new Error('World landscape artwork is missing'); });
check('FIT export includes incline, per-record altitude and total ascent', () => {
  const html=read('index.html');
  for (const token of ['num:2,size:2,baseType:0x84','num:78,size:4,baseType:0x86','num:22,size:2,baseType:0x84','totalAscentM','altitudeRaw','enhancedAltitudeRaw','lp.elevationMeters']) if(!html.includes(token)) throw new Error('FIT elevation field is missing: '+token);
  const a=html.indexOf('const FIT_EPOCH_MS'),b=html.indexOf('function buildTcxFromRunRecord',a);
  if(a<0||b<0) throw new Error('FIT builder block is missing');
  new vm.Script('(function(){'+html.slice(a,b)+'})()', {filename:'FIT export block'});
});
check('FTMS pause, resume and manual treadmill controls are synchronized', () => {
  const html=read('index.html');
  for (const token of ['getCharacteristic(0x2ACF)','handleTreadmillStatus','writeTreadmillControlPoint(0x00)','writeTreadmillControlPoint(0x07)','writeTreadmillControlPoint(0x08, [0x01])','status === 0x02','status === 0x03','status === 0x04','status === 0x05','status === 0x06','resumeWorkout(true)','treadmillCommandQueue']) if(!html.includes(token)) throw new Error('FTMS recovery hook is missing: '+token);
  const pause=html.slice(html.indexOf('function pauseWorkout('),html.indexOf('function requestFinishWorkout'));
  if(pause.includes('sendTreadmillTargets(ftmsLimits.minSpeedKmh, 0)')) throw new Error('Pause overwrites the active workout targets');
  if(!pause.includes('writeTreadmillControlPoint(0x08, [0x01])')) throw new Error('Pause does not use FTMS Stop/Pause');
});
check('Manifest remains valid', () => { const m=JSON.parse(read('manifest.json')); if(!m.name||!m.start_url||!m.icons?.length) throw new Error('Required PWA manifest fields are missing'); });
if (errors.length) process.exit(1);
console.log('All core Treadly validation checks passed.');
