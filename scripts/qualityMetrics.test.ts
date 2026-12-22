import { describe, expect, it } from 'vitest';
import {
  computeRunMetrics,
  computeTestMetrics,
  evaluate,
  type PlaywrightReport,
} from './qualityMetrics';

const report = (
  statuses: Array<'expected' | 'unexpected' | 'flaky' | 'skipped'>,
  durationMs = 60000,
): PlaywrightReport => ({
  // İç içe suite'ler gerçek rapordaki yapıyı taklit eder (dosya > describe > spec).
  suites: [{ suites: [{ specs: statuses.map((status) => ({ tests: [{ status }] })) }] }],
  stats: { duration: durationMs },
});

describe('computeTestMetrics', () => {
  it('flaky testi geçmiş sayar ama flaky oranına ekler', () => {
    const m = computeTestMetrics(report(['expected', 'expected', 'expected', 'flaky']));
    expect(m.passRate).toBe(1);
    expect(m.flakyRate).toBe(0.25);
  });

  it('başarısız testi geçme oranından düşer', () => {
    const m = computeTestMetrics(report(['expected', 'unexpected']));
    expect(m.passRate).toBe(0.5);
    expect(m.failed).toBe(1);
  });

  it('atlanan testi paydaya katmaz', () => {
    const m = computeTestMetrics(report(['expected', 'skipped']));
    expect(m.passRate).toBe(1);
    expect(m.skipped).toBe(1);
  });

  it('süreyi dakikaya çevirir', () => {
    expect(computeTestMetrics(report(['expected'], 150000)).durationMinutes).toBe(2.5);
  });
});

describe('computeRunMetrics', () => {
  const run = (conclusion: string | null, start: string, end: string) => ({
    conclusion,
    run_started_at: start,
    updated_at: end,
  });

  it('iptal ve devam eden koşuları sayıma katmaz', () => {
    const m = computeRunMetrics([
      run('success', '2026-12-20T10:00:00Z', '2026-12-20T10:02:00Z'),
      run('failure', '2026-12-20T11:00:00Z', '2026-12-20T11:04:00Z'),
      run('cancelled', '2026-12-20T12:00:00Z', '2026-12-20T12:30:00Z'),
      run(null, '2026-12-20T13:00:00Z', '2026-12-20T13:01:00Z'),
    ]);
    expect(m.runs).toBe(2);
    expect(m.successRate).toBe(0.5);
    expect(m.medianMinutes).toBe(2);
    expect(m.p95Minutes).toBe(4);
  });

  it('koşu yoksa sıfır döner', () => {
    expect(computeRunMetrics([])).toEqual({
      runs: 0,
      successRate: 0,
      medianMinutes: 0,
      p95Minutes: 0,
    });
  });
});

describe('evaluate', () => {
  it('hedefleri tutan raporda ihlal yok', () => {
    expect(evaluate(computeTestMetrics(report(Array(60).fill('expected'))))).toEqual([]);
  });

  it('hiç test çalışmadıysa ihlal verir', () => {
    expect(evaluate(computeTestMetrics(report([])))).toContain('Çalışan test yok');
  });

  it('5 dakikaya ulaşan süreyi ihlal sayar (sınır dahil)', () => {
    expect(evaluate(computeTestMetrics(report(['expected'], 5 * 60000))).join()).toContain('Süre');
  });

  it('flaky oranı %2 ve üzerini ihlal sayar', () => {
    const statuses = [...Array(49).fill('expected'), 'flaky'] as const;
    expect(evaluate(computeTestMetrics(report([...statuses]))).join()).toContain('Flaky');
  });
});
