import { hardCode, pairCode, softCode, type ChartCode } from './strategy';

/** Az osztó felfordított lapjai (2..10, Á). */
export const UPCARD_COLUMNS: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export interface StrategyRow {
  /** Sor-címke: pl. „12”, „A7”, „8,8”. */
  label: string;
  codes: ChartCode[];
}

export interface StrategyChart {
  hard: StrategyRow[];
  soft: StrategyRow[];
  pairs: StrategyRow[];
}

/** Kemény kéz sorai: 5–8 összevontan, majd 9..16, végül 17+. */
const HARD_ROWS: ReadonlyArray<{ label: string; total: number }> = [
  { label: '5–8', total: 8 },
  { label: '9', total: 9 },
  { label: '10', total: 10 },
  { label: '11', total: 11 },
  { label: '12', total: 12 },
  { label: '13', total: 13 },
  { label: '14', total: 14 },
  { label: '15', total: 15 },
  { label: '16', total: 16 },
  { label: '17+', total: 17 },
];

/** Puha kéz sorai: Á,2 (13) … Á,9 (20). */
const SOFT_ROWS: ReadonlyArray<{ label: string; total: number }> = [
  { label: 'A2', total: 13 },
  { label: 'A3', total: 14 },
  { label: 'A4', total: 15 },
  { label: 'A5', total: 16 },
  { label: 'A6', total: 17 },
  { label: 'A7', total: 18 },
  { label: 'A8', total: 19 },
  { label: 'A9', total: 20 },
];

/** Párok: 2,2 … Á,Á (5,5 kemény 10-ként játszandó). */
const PAIR_ROWS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '2,2', value: 2 },
  { label: '3,3', value: 3 },
  { label: '4,4', value: 4 },
  { label: '5,5', value: 5 },
  { label: '6,6', value: 6 },
  { label: '7,7', value: 7 },
  { label: '8,8', value: 8 },
  { label: '9,9', value: 9 },
  { label: '10,10', value: 10 },
  { label: 'A,A', value: 11 },
];

/**
 * A teljes basic-strategy tábla (6 pakli, S17, DAS) — ugyanabból a
 * chart-logikából, amit az edző is használ: a kártya és a coach sosem
 * mondhat ellent egymásnak. 5,5 pár a szabvány szerint kemény 10-ként
 * játszandó, ezért ott a hard-tábla 10-es sorát kapjuk.
 */
export function buildStrategyChart(): StrategyChart {
  return {
    hard: HARD_ROWS.map(({ label, total }) => ({
      label,
      codes: UPCARD_COLUMNS.map((up) => hardCode(total, up)),
    })),
    soft: SOFT_ROWS.map(({ label, total }) => ({
      label,
      codes: UPCARD_COLUMNS.map((up) => softCode(total, up)),
    })),
    pairs: PAIR_ROWS.map(({ label, value }) => ({
      label,
      codes: UPCARD_COLUMNS.map((up) =>
        value === 5 ? hardCode(10, up) : (pairCode(value, up) ?? 'H'),
      ),
    })),
  };
}

/** Oszlop-címke az osztó lapjához (Á = ász). */
export function upcardLabel(up: number): string {
  return up === 11 ? 'A' : String(up);
}
