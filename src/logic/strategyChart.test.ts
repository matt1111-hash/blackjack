import { describe, expect, it } from 'vitest';
import { buildStrategyChart, upcardLabel, UPCARD_COLUMNS } from './strategyChart';
import { hardCode, pairCode, softCode } from './strategy';

describe('buildStrategyChart', () => {
  const chart = buildStrategyChart();

  it('minden sor pontosan annyi kódot tartalmaz, ahány osztó-lap van', () => {
    for (const row of [...chart.hard, ...chart.soft, ...chart.pairs]) {
      expect(row.codes).toHaveLength(UPCARD_COLUMNS.length);
    }
  });

  it('a cellák a coach chart-függvényeivel azonosak (kon-zisztencia)', () => {
    const hard12 = chart.hard.find((row) => row.label === '12');
    expect(hard12?.codes).toEqual(UPCARD_COLUMNS.map((up) => hardCode(12, up)));
    const soft18 = chart.soft.find((row) => row.label === 'A7');
    expect(soft18?.codes).toEqual(UPCARD_COLUMNS.map((up) => softCode(18, up)));
    const aces = chart.pairs.find((row) => row.label === 'A,A');
    expect(aces?.codes).toEqual(UPCARD_COLUMNS.map((up) => pairCode(11, up)));
  });

  it('ismert chart-helyek helyesen olvashatók ki', () => {
    const up = (column: number) => UPCARD_COLUMNS.indexOf(column);
    // Kemény 16 ellen 10-et: hit; ellen 6-ot: stand.
    expect(chart.hard.find((r) => r.label === '16')?.codes[up(10)]).toBe('H');
    expect(chart.hard.find((r) => r.label === '16')?.codes[up(6)]).toBe('S');
    // Puha 18 ellen 3-6: double (különben stand).
    expect(chart.soft.find((r) => r.label === 'A7')?.codes[up(4)]).toBe('X');
    // 11 ellen ász: hit (S17-pakli szabvány), ellen minden más: double.
    expect(chart.hard.find((r) => r.label === '11')?.codes[up(11)]).toBe('H');
    expect(chart.hard.find((r) => r.label === '11')?.codes[up(5)]).toBe('D');
    // Párok: 8,8 és Á,Á mindig split; 5,5 kemény 10-ként double 2-9 ellen.
    expect(chart.pairs.find((r) => r.label === '8,8')?.codes[up(6)]).toBe('P');
    expect(chart.pairs.find((r) => r.label === 'A,A')?.codes[up(10)]).toBe('P');
    expect(chart.pairs.find((r) => r.label === '5,5')?.codes[up(6)]).toBe('D');
  });

  it('determinisztikus: kétszer ugyanaz a tábla épül', () => {
    expect(buildStrategyChart()).toEqual(buildStrategyChart());
  });
});

describe('upcardLabel', () => {
  it('számok és ász címkézése', () => {
    expect(upcardLabel(2)).toBe('2');
    expect(upcardLabel(10)).toBe('10');
    expect(upcardLabel(11)).toBe('A');
  });
});
