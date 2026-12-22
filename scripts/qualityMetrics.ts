import { readFileSync } from 'node:fs';

/** Hedefler docs/test-strategy.md §6 ile aynı olmalı. */
export const THRESHOLDS = {
  minPassRate: 0.98,
  maxFlakyRate: 0.02,
  maxPipelineMinutes: 5,
};

// --- Playwright JSON raporu (reporter: 'json') ---------------------------

type PwTest = { status: 'expected' | 'unexpected' | 'flaky' | 'skipped' };
type PwSpec = { tests: PwTest[] };
type PwSuite = { specs?: PwSpec[]; suites?: PwSuite[] };
export type PlaywrightReport = { suites: PwSuite[]; stats?: { duration?: number } };

export type TestMetrics = {
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  /** (geçen + flaky) / (atlanmayan). Atlanan test yoksa total ile aynı. */
  passRate: number;
  flakyRate: number;
  durationMinutes: number;
};

function collectTests(suites: PwSuite[]): PwTest[] {
  return suites.flatMap((s) => [
    ...(s.specs ?? []).flatMap((spec) => spec.tests),
    ...collectTests(s.suites ?? []),
  ]);
}

export function computeTestMetrics(report: PlaywrightReport): TestMetrics {
  const tests = collectTests(report.suites);
  const count = (status: PwTest['status']) => tests.filter((t) => t.status === status).length;
  const passed = count('expected');
  const flaky = count('flaky');
  const failed = count('unexpected');
  const skipped = count('skipped');
  const executed = tests.length - skipped;

  return {
    total: tests.length,
    passed,
    failed,
    flaky,
    skipped,
    // Çalışan test yoksa %100 demek yanıltıcı olur; 0 döner ve evaluate() bunu yakalar.
    passRate: executed === 0 ? 0 : (passed + flaky) / executed,
    flakyRate: executed === 0 ? 0 : flaky / executed,
    durationMinutes: (report.stats?.duration ?? 0) / 60000,
  };
}

// --- GitHub Actions koşuları (gh api .../actions/runs) -------------------

export type ActionsRun = {
  conclusion: string | null;
  run_started_at: string;
  updated_at: string;
};

export type RunMetrics = {
  runs: number;
  successRate: number;
  medianMinutes: number;
  p95Minutes: number;
};

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

export function computeRunMetrics(runs: ActionsRun[]): RunMetrics {
  // İptal edilen ve henüz bitmeyen koşular süreyi/oranı bozar.
  const finished = runs.filter((r) => r.conclusion === 'success' || r.conclusion === 'failure');
  const minutes = finished
    .map((r) => (Date.parse(r.updated_at) - Date.parse(r.run_started_at)) / 60000)
    .sort((a, b) => a - b);

  return {
    runs: finished.length,
    successRate:
      finished.length === 0
        ? 0
        : finished.filter((r) => r.conclusion === 'success').length / finished.length,
    medianMinutes: percentile(minutes, 0.5),
    p95Minutes: percentile(minutes, 0.95),
  };
}

// --- Eşik kontrolü --------------------------------------------------------

export function evaluate(m: TestMetrics, t = THRESHOLDS): string[] {
  const violations: string[] = [];
  if (m.total - m.skipped === 0) violations.push('Çalışan test yok');
  if (m.passRate < t.minPassRate)
    violations.push(`Geçme oranı %${(m.passRate * 100).toFixed(1)} < %${t.minPassRate * 100}`);
  if (m.flakyRate >= t.maxFlakyRate)
    violations.push(`Flaky oranı %${(m.flakyRate * 100).toFixed(1)} ≥ %${t.maxFlakyRate * 100}`);
  if (m.durationMinutes >= t.maxPipelineMinutes)
    violations.push(`Süre ${m.durationMinutes.toFixed(1)} dk ≥ ${t.maxPipelineMinutes} dk`);
  return violations;
}

// --- CLI ------------------------------------------------------------------
// npx tsx scripts/qualityMetrics.ts [results.json] [--runs runs.json]

function main(argv: string[]): number {
  const runsIdx = argv.indexOf('--runs');
  const runsFile = runsIdx >= 0 ? argv[runsIdx + 1] : undefined;
  const reportFile =
    argv.find((a, i) => !a.startsWith('--') && i !== runsIdx + 1) ?? 'test-results/results.json';

  const metrics = computeTestMetrics(JSON.parse(readFileSync(reportFile, 'utf8')));
  console.log(
    `Test: ${metrics.total} (geçen ${metrics.passed}, flaky ${metrics.flaky}, başarısız ${metrics.failed}, atlanan ${metrics.skipped})`,
  );
  console.log(`Geçme oranı: %${(metrics.passRate * 100).toFixed(1)}`);
  console.log(`Flaky oranı: %${(metrics.flakyRate * 100).toFixed(1)}`);
  console.log(`Süre: ${metrics.durationMinutes.toFixed(1)} dk`);

  if (runsFile) {
    const rm = computeRunMetrics(JSON.parse(readFileSync(runsFile, 'utf8')));
    console.log(
      `Actions (${rm.runs} koşu): başarı %${(rm.successRate * 100).toFixed(1)}, medyan ${rm.medianMinutes.toFixed(1)} dk, p95 ${rm.p95Minutes.toFixed(1)} dk`,
    );
  }

  const violations = evaluate(metrics);
  violations.forEach((v) => console.error(`EŞİK AŞILDI: ${v}`));
  return violations.length === 0 ? 0 : 1;
}

// require.main / import.meta ESM ve CJS arasında uyumsuz; dosya adı kontrolü ikisinde de çalışır.
if (process.argv[1]?.endsWith('qualityMetrics.ts')) process.exit(main(process.argv.slice(2)));
