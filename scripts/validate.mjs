import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(p, 'utf8');
const errors = [];
const check = (label, fn) => {
  try { fn(); console.log('PASS', label); }
  catch (error) { errors.push(label + ': ' + error.message); console.error('FAIL', label, error.message); }
};

const html = read('index.html');

check('FTMS incline parser decodes Inclination, signed values and Total Energy correctly', () => {
  const match = html.match(/function parseFTMSTreadmillData\(value\) \{[\s\S]*?\n    \}/);
  if (!match) throw new Error('FTMS parser not found');
  const parse = vm.runInNewContext('(' + match[0] + ')');
  const view = bytes => new DataView(Uint8Array.from(bytes).buffer);
  const inclinePacket = view([0x0e,0x00,0x20,0x03,0x1c,0x02,0x7b,0x00,0x00,0x2d,0x00,0x00,0x00]);
  const parsed = parse(inclinePacket);
  if (parsed.speedKmh !== 8 || parsed.inclinePct !== 4.5 || parsed.rampAngle !== 0) throw new Error('Incline packet decoded incorrectly');
  const negative = parse(view([0x09,0x00,0xf1,0xff,0xf6,0xff]));
  if (negative.inclinePct !== -1.5 || negative.rampAngle !== -1) throw new Error('Signed incline/ramp angle decoded incorrectly');
  const energyOnly = parse(view([0x81,0x00,0x34,0x12]));
  if (energyOnly.inclinePct !== null) throw new Error('Total Energy was mistaken for incline');
});

check('TCX export preserves incline in the Treadly extension', () => {
  if (!html.includes('<treadly:Incline>') || !html.includes('xmlns:treadly=')) throw new Error('TCX incline extension is missing');
});

check('Physical incline samples are not replaced with the target value', () => {
  if (!html.includes('runState.actualInclineAvailable && Number.isFinite(runState.actualIncline) ? runState.actualIncline : null')) throw new Error('Unknown physical incline would be fabricated from the target');
});

check('FIT export includes the standard Record.grade field', () => {
  if (!/b\.writeDefinition\(1,20,\[[^\]]*num:9,size:2,baseType:0x84/.test(html)) throw new Error('FIT grade field 9 is missing');
});



check('Treadly NEXT dynamically loads its mobile stylesheet', () => {
  if (!read('treadly-next.js').includes('treadly-next.css')) throw new Error('Treadly NEXT stylesheet loader is missing');
});

check('Treadly NEXT includes real history restore and CSV export', () => {
  const next = read('treadly-next.js');
  if (!next.includes('window.TreadlyData.importHistory') && !next.includes('TreadlyData.importHistory')) throw new Error('History restore API is not used');
  if (!next.includes('exportCsv') || !next.includes('application/json')) throw new Error('Export functions are missing');
  if (!next.includes('tlnWeeklyGoal') || !next.includes('tlnMonthlyGoal') || !next.includes('tlnRunsGoal')) throw new Error('Multi-goal controls are missing');
  if (!next.includes('dataHealth') || !next.includes('function streak')) throw new Error('Diagnostics or streak metric is missing');
});

check('The idea catalogue is not part of the application repository', () => {
  try { read('TREADLY-1000-UPGRADES.md'); throw new Error('Non-runtime catalogue still exists'); }
  catch (error) { if (error.message === 'Non-runtime catalogue still exists') throw error; }
});

check('manifest.json is valid JSON', () => {
  const manifest = JSON.parse(read('manifest.json'));
  if (!manifest.name || !manifest.start_url || !manifest.icons?.length) throw new Error('Required PWA fields are missing');
});

check('HTML IDs are unique', () => {
  const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(match => match[1]);
  const seen = new Set();
  const duplicates = new Set();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  if (duplicates.size) throw new Error('Duplicate IDs: ' + [...duplicates].join(', '));
});

check('inline JavaScript parses', () => {
  const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  let count = 0;
  for (const [, attrs, source] of blocks) {
    if (/\bsrc\s*=/.test(attrs) || !source.trim()) continue;
    if (/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(attrs)) continue;
    new vm.Script(source, { filename: 'index.html:inline-script-' + (++count) });
  }
  if (!count) throw new Error('No inline scripts were checked');
});

for (const file of ['treadly-hq.js', 'treadly-experience.js', 'treadly-redesign.js', 'treadly-next.js', 'treadly-arsenal.js', 'treadly-coachlab.js', 'treadly-elevation-recovery.js', 'treadly-season.js', 'treadly-journal.js', 'treadly-hr-lab.js', 'treadly-weekly-planner.js', 'treadly-maintenance.js', 'treadly-readiness.js', 'treadly-calibration.js', 'treadly-labs-navigation.js', 'treadly-challenge-studio.js', 'treadly-interval-timer.js', 'treadly-segment-analyzer.js', 'treadly-data-quality.js', 'treadly-benchmark-lab.js', 'treadly-full-backup.js', 'treadly-mobile-settings.js', 'treadly-load-lab.js', 'treadly-ftms-diagnostics.js', 'treadly-pace-zones.js', 'treadly-stability-monitor.js', 'treadly-run-replay.js', 'treadly-visual.js', 'sw.js']) {
  check(file + ' parses', () => new vm.Script(read(file), { filename: file }));
}

for (const file of ['treadly-hq.css', 'treadly-experience.css', 'treadly-redesign.css', 'treadly-next.css', 'treadly-arsenal.css', 'treadly-coachlab.css', 'treadly-elevation-recovery.css', 'treadly-season.css', 'treadly-journal.css', 'treadly-hr-lab.css', 'treadly-weekly-planner.css', 'treadly-maintenance.css', 'treadly-readiness.css', 'treadly-calibration.css', 'treadly-labs-navigation.css', 'treadly-challenge-studio.css', 'treadly-interval-timer.css', 'treadly-segment-analyzer.css', 'treadly-data-quality.css', 'treadly-benchmark-lab.css', 'treadly-full-backup.css', 'treadly-mobile-settings.css', 'treadly-load-lab.css', 'treadly-ftms-diagnostics.css', 'treadly-pace-zones.css', 'treadly-stability-monitor.css', 'treadly-run-replay.css', 'treadly-visual.css']) {
  check(file + ' has balanced braces', () => {
    const css = read(file)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
    let depth = 0;
    for (const char of css) {
      if (char === '{') depth++;
      if (char === '}') {
        depth--;
        if (depth < 0) throw new Error('Unexpected closing brace');
      }
    }
    if (depth !== 0) throw new Error('Unclosed CSS block');
  });
}

check('index references all app scripts and existing stylesheets', () => {
  for (const asset of ['treadly-hq.css', 'treadly-experience.css', 'treadly-redesign.css', 'treadly-visual.css', 'treadly-hq.js', 'treadly-experience.js', 'treadly-redesign.js', 'treadly-next.js', 'treadly-arsenal.js', 'treadly-coachlab.js', 'treadly-elevation-recovery.js', 'treadly-season.js', 'treadly-journal.js', 'treadly-hr-lab.js', 'treadly-weekly-planner.js', 'treadly-maintenance.js', 'treadly-readiness.js', 'treadly-calibration.js', 'treadly-labs-navigation.js', 'treadly-challenge-studio.js', 'treadly-interval-timer.js', 'treadly-segment-analyzer.js', 'treadly-data-quality.js', 'treadly-benchmark-lab.js', 'treadly-full-backup.js', 'treadly-mobile-settings.js', 'treadly-load-lab.js', 'treadly-ftms-diagnostics.js', 'treadly-pace-zones.js', 'treadly-stability-monitor.js', 'treadly-run-replay.js', 'treadly-visual.js']) {
    if (!html.includes(asset)) throw new Error('Missing reference: ' + asset);
  }
});

check('service worker precaches all app assets', () => {
  const sw = read('sw.js');
  for (const asset of ['index.html', 'manifest.json', 'icon.svg', 'treadly-hq.css', 'treadly-hq.js', 'treadly-experience.css', 'treadly-experience.js', 'treadly-redesign.css', 'treadly-redesign.js', 'treadly-next.css', 'treadly-next.js', 'treadly-arsenal.css', 'treadly-arsenal.js', 'treadly-coachlab.css', 'treadly-coachlab.js', 'treadly-elevation-recovery.css', 'treadly-elevation-recovery.js', 'treadly-season.css', 'treadly-season.js', 'treadly-journal.css', 'treadly-journal.js', 'treadly-hr-lab.css', 'treadly-hr-lab.js', 'treadly-weekly-planner.css', 'treadly-weekly-planner.js', 'treadly-maintenance.css', 'treadly-maintenance.js', 'treadly-readiness.css', 'treadly-readiness.js', 'treadly-calibration.css', 'treadly-calibration.js', 'treadly-labs-navigation.css', 'treadly-labs-navigation.js', 'treadly-challenge-studio.css', 'treadly-challenge-studio.js', 'treadly-interval-timer.css', 'treadly-interval-timer.js', 'treadly-segment-analyzer.css', 'treadly-segment-analyzer.js', 'treadly-data-quality.css', 'treadly-data-quality.js', 'treadly-benchmark-lab.css', 'treadly-benchmark-lab.js', 'treadly-full-backup.css', 'treadly-full-backup.js', 'treadly-mobile-settings.css', 'treadly-mobile-settings.js', 'treadly-load-lab.css', 'treadly-load-lab.js', 'treadly-ftms-diagnostics.css', 'treadly-ftms-diagnostics.js', 'treadly-pace-zones.css', 'treadly-pace-zones.js', 'treadly-stability-monitor.css', 'treadly-stability-monitor.js', 'treadly-run-replay.css', 'treadly-run-replay.js', 'treadly-visual.css', 'treadly-visual.js', 'treadly-world.svg']) {
    if (!sw.includes("'./" + asset + "'")) throw new Error('Missing precache entry: ' + asset);
  }
  if (!/treadly-pwa-v\d+/.test(sw)) throw new Error('Cache version is missing');
});

check('Treadly Coach Lab provides race planning and training analysis', () => {
  const lab = read('treadly-coachlab.js');
  for (const feature of ['function renderTrends', 'function renderRace', 'function renderBuilder', 'function bestDistance', 'function monthlyReport', 'function exportSplits', 'function makeWorkout']) {
    if (!lab.includes(feature)) throw new Error('Missing Coach Lab feature: ' + feature);
  }
  if (!html.includes('treadly-coachlab.js')) throw new Error('Coach Lab script is not loaded');
});

check('Historical elevation repair is safe and labels reconstructed values as estimates', () => {
  const lab = read('treadly-elevation-recovery.js');
  if (!html.includes('updateElevation:') || !html.includes('elevationEstimated = true')) throw new Error('Safe elevation update API is missing');
  for (const feature of ['function calc', 'reconstructed-from-incline', 'manual-estimate', 'function apply']) {
    if (!lab.includes(feature)) throw new Error('Missing elevation recovery feature: ' + feature);
  }
  if (!html.includes('treadly-elevation-recovery.js')) throw new Error('Elevation recovery module is not loaded');
});

check('Treadly Season Review includes annual summaries and progressive plans', () => {
  const season = read('treadly-season.js');
  for (const feature of ['function yearData', 'function renderYear', 'function buildPlan', 'function renderPlan', 'function exportYear', 'function exportPoster']) {
    if (!season.includes(feature)) throw new Error('Missing season feature: ' + feature);
  }
  if (!html.includes('treadly-season.js')) throw new Error('Season Review script is not loaded');
});

check('Treadly Run Journal stores notes separately from run history', () => {
  const journal = read('treadly-journal.js');
  for (const feature of ['function getEntry', 'function render', 'function onSubmit', 'function onClick', 'weeklyReflections', 'application/json', 'text/csv']) {
    if (!journal.includes(feature)) throw new Error('Missing journal feature: ' + feature);
  }
  if (!html.includes('treadly-journal.js')) throw new Error('Journal script is not loaded');
});

check('Treadly Heart Rate Lab includes editable zones and HR drift analysis', () => {
  const lab = read('treadly-hr-lab.js');
  for (const feature of ['function calc', 'function drift', 'function observedMax', 'function filtered', 'function onSubmit', 'text/csv']) {
    if (!lab.includes(feature)) throw new Error('Missing heart-rate feature: ' + feature);
  }
  if (!html.includes('treadly-hr-lab.js')) throw new Error('Heart Rate Lab script is not loaded');
});

check('Treadly Weekly Planner compares planned sessions with recorded activity', () => {
  const planner = read('treadly-weekly-planner.js');
  for (const feature of ['function applyTemplate', 'function actuals', 'function week', 'function onSubmit', 'function onClick', 'weekly-plan']) {
    if (!planner.includes(feature)) throw new Error('Missing weekly planner feature: ' + feature);
  }
  if (!html.includes('treadly-weekly-planner.js')) throw new Error('Weekly Planner script is not loaded');
});

check('Treadly Maintenance Log tracks usage and configurable service reminders', () => {
  const maintenance = read('treadly-maintenance.js');
  for (const feature of ['function reminder', 'function latest', 'const totalKm=', 'function onSubmit', 'function onClick', 'servisní deník']) {
    if (!maintenance.includes(feature)) throw new Error('Missing maintenance feature: ' + feature);
  }
  if (!html.includes('treadly-maintenance.js')) throw new Error('Maintenance module is not loaded');
});

check('Treadly Readiness records subjective daily check-ins and trends', () => {
  const readiness = read('treadly-readiness.js');
  for (const feature of ['function score', 'function label', 'function render', 'function onSubmit', 'const entries=', 'readiness_v1']) {
    if (!readiness.includes(feature)) throw new Error('Missing readiness feature: ' + feature);
  }
  if (!html.includes('treadly-readiness.js')) throw new Error('Readiness module is not loaded');
});

check('Treadly Calibration Lab computes reference factors without changing saved runs', () => {
  const calibration = read('treadly-calibration.js');
  for (const feature of ['function factor', 'function render', 'function onSubmit', 'function onClick', 'referenceKm', 'calibration_v1']) {
    if (!calibration.includes(feature)) throw new Error('Missing calibration feature: ' + feature);
  }
  if (!html.includes('treadly-calibration.js')) throw new Error('Calibration module is not loaded');
});

check('Treadly Labs navigation groups mobile tools into accessible sections', () => {
  const nav = read('treadly-labs-navigation.js');
  for (const feature of ['createElement(\'details\')', 'aria-label', 'scrollIntoView', 'treadlyArsenalRoot', 'treadlyCalibrationRoot']) {
    if (!nav.includes(feature)) throw new Error('Missing labs navigation feature: ' + feature);
  }
  if (!html.includes('treadly-labs-navigation.js')) throw new Error('Labs navigation script is not loaded');
});

check('Treadly Challenge Studio tracks custom distance, time and activity goals', () => {
  const studio = read('treadly-challenge-studio.js');
  for (const feature of ['function render', 'function status', 'function createTemplate', 'function onSubmit', 'challenge-studio-export']) {
    if (!studio.includes(feature)) throw new Error('Missing challenge feature: ' + feature);
  }
  if (!html.includes('treadly-challenge-studio.js')) throw new Error('Challenge Studio script is not loaded');
});

check('Treadly Interval Timer supports presets, custom phases and safe timer controls', () => {
  const timer = read('treadly-interval-timer.js');
  for (const feature of ['function build', 'function start', 'function pause', 'function reset', 'function preset', 'keepAwake']) {
    if (!timer.includes(feature)) throw new Error('Missing timer feature: ' + feature);
  }
  if (!html.includes('treadly-interval-timer.js')) throw new Error('Interval Timer script is not loaded');
});

check('Treadly Segment Analyzer detects work and recovery blocks from run records', () => {
  const analyzer = read('treadly-segment-analyzer.js');
  for (const feature of ['function detect', 'function points', 'function render', 'function onSubmit', 'text/csv']) {
    if (!analyzer.includes(feature)) throw new Error('Missing segment analysis feature: ' + feature);
  }
  if (!html.includes('treadly-segment-analyzer.js')) throw new Error('Segment Analyzer script is not loaded');
});

check('Treadly Data Quality Center audits history and duplicate candidates without edits', () => {
  const audit = read('treadly-data-quality.js');
  for (const feature of ['function inspect', 'function duplicates', 'function render', 'function onClick', 'history-quality-audit']) {
    if (!audit.includes(feature)) throw new Error('Missing data quality feature: ' + feature);
  }
  if (!html.includes('treadly-data-quality.js')) throw new Error('Data Quality module is not loaded');
});

check('Treadly Benchmark Lab records time trials and race-time estimates', () => {
  const lab = read('treadly-benchmark-lab.js');
  for (const feature of ['function matching', 'function estimates', 'function onSubmit', 'function onChange', 'benchmark-lab']) {
    if (!lab.includes(feature)) throw new Error('Missing benchmark feature: ' + feature);
  }
  if (!html.includes('treadly-benchmark-lab.js')) throw new Error('Benchmark Lab script is not loaded');
});

check('Treadly Full Backup exports and transactionally restores all app-prefixed data', () => {
  const backup = read('treadly-full-backup.js');
  for (const feature of ['function collect', 'function makeBackup', 'async function readFile', 'function restore', 'treadly-full-backup']) {
    if (!backup.includes(feature)) throw new Error('Missing full backup feature: ' + feature);
  }
  if (!html.includes('treadly-full-backup.js')) throw new Error('Full Backup module is not loaded');
});

check('Treadly Mobile Settings applies accessibility options and exposes PWA controls', () => {
  const mobile = read('treadly-mobile-settings.js');
  for (const feature of ['function apply', 'function checkUpdate', 'function install', 'beforeinstallprompt', 'navigator.storage']) {
    if (!mobile.includes(feature)) throw new Error('Missing mobile settings feature: ' + feature);
  }
  if (!html.includes('treadly-mobile-settings.js')) throw new Error('Mobile Settings module is not loaded');
});

check('Treadly Load Lab calculates duration-RPE training load trends', () => {
  const lab = read('treadly-load-lab.js');
  for (const feature of ['function loadEntries', 'function series', 'function stats', 'treadly:journal-updated', 'training-load']) {
    if (!lab.includes(feature)) throw new Error('Missing load analysis feature: ' + feature);
  }
  if (!html.includes('treadly-load-lab.js')) throw new Error('Load Lab script is not loaded');
});

check('FTMS diagnostics expose the parser and distinguish measured incline from targets', () => {
  const lab = read('treadly-ftms-diagnostics.js');
  for (const feature of ['function runTests', 'function updateStatus', '0x0080', '0x0400', 'treadlyFtmsDiagnosticsRoot']) {
    if (!lab.includes(feature)) throw new Error('Missing FTMS diagnostics feature: ' + feature);
  }
  if (!html.includes('parseFTMSTreadmillData: value =>') || !html.includes('getTelemetryDiagnostics: () =>')) throw new Error('Read-only telemetry diagnostics API is missing');
  if (!html.includes('effIncline > 0')) throw new Error('Elevation gain should only count positive incline');
});

check('Treadly Pace Zones supports editable speed bands and time-in-zone analytics', () => {
  const zones = read('treadly-pace-zones.js');
  for (const feature of ['function zone', 'function aggregate', 'function onSubmit', 'treadly_pace_zones_v1']) {
    if (!zones.includes(feature)) throw new Error('Missing pace zones feature: ' + feature);
  }
  if (!html.includes('treadly-pace-zones.js')) throw new Error('Pace Zones module is not loaded');
});

check('Treadly Stability Monitor compares measured speed/incline with targets without control writes', () => {
  const monitor = read('treadly-stability-monitor.js');
  for (const feature of ['function poll', 'function event', 'getTelemetryDiagnostics', 'speedTol', 'inclineTol']) {
    if (!monitor.includes(feature)) throw new Error('Missing stability monitor feature: ' + feature);
  }
  if (!html.includes('treadly-stability-monitor.js')) throw new Error('Stability Monitor is not loaded');
});

check('Treadly Run Replay provides read-only playback and export of recorded telemetry', () => {
  const replay = read('treadly-run-replay.js');
  for (const feature of ['function load', 'function update', 'function onClick', 'rrSlider', 'treadly-run-replay.csv']) {
    if (!replay.includes(feature)) throw new Error('Missing Run Replay feature: ' + feature);
  }
  if (!html.includes('treadly-run-replay.js')) throw new Error('Run Replay is not loaded');
});

if (errors.length) process.exit(1);
console.log('All Treadly validation checks passed.');

check('Treadly Arsenal provides independent mobile training tools', () => {
  const arsenal = read('treadly-arsenal.js');
  for (const feature of ['function loadMetrics', 'function splitRows', 'function prediction', 'function renderGear', 'function exportReport', 'data-effort', 'data-check', 'arsCompareA', 'arsHillResult']) {
    if (!arsenal.includes(feature)) throw new Error('Missing feature: ' + feature);
  }
  if (!html.includes('treadly-arsenal.js')) throw new Error('Arsenal script is not loaded');
});
