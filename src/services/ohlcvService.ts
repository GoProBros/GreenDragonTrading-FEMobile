/**
 * OHLCV Service
 * Fetches historical candlestick data from the backend REST API.
 * Endpoint: GET /api/Ohlcv/{ticker}?timeframe=D1&fromDate=...&toDate=...
 *
 * Price unit from backend: full VND (e.g. 75000 = 75k)
 * Divide by 1000 before displaying to user.
 */

const OHLCV_BASE_URL = 'https://chung-khoan-api.techleaf.pro';

export type OhlcvTimeframe = 'M1' | 'M5' | 'M15' | 'M30' | 'H1' | 'H4' | 'D1' | 'W1' | 'MN1';

/** One candlestick data point (as returned by the backend). */
export interface OhlcvDataPoint {
  time: number;   // Unix timestamp milliseconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** Live candle pushed via SignalR ReceiveOhlcvUpdate (PascalCase → camelCase normalised). */
export interface OhlcvCandle {
  ticker: string;
  timeframe: string;
  startTime: string;       // ISO 8601
  lastUpdateTime: string;  // ISO 8601
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  totalValue: number;
  isComplete: boolean;
}

function getDateRange(timeframe: OhlcvTimeframe): { fromDate: string; toDate: string } {
  const today = new Date();
  const toDate = new Date(today);
  toDate.setDate(toDate.getDate() + 1);

  const fromDate = new Date(today);
  if (timeframe === 'D1' || timeframe === 'W1' || timeframe === 'MN1') {
    fromDate.setFullYear(fromDate.getFullYear() - 5);
  } else if (timeframe === 'M1') {
    fromDate.setMonth(fromDate.getMonth() - 1);
  } else if (timeframe === 'M5') {
    fromDate.setMonth(fromDate.getMonth() - 3);
  } else if (timeframe === 'M15') {
    fromDate.setMonth(fromDate.getMonth() - 2);
  } else if (timeframe === 'M30' || timeframe === 'H1') {
    fromDate.setDate(fromDate.getDate() - 30);
  } else if (timeframe === 'H4') {
    fromDate.setDate(fromDate.getDate() - 60);
  } else {
    fromDate.setMonth(fromDate.getMonth() - 6);
  }

  return {
    fromDate: fromDate.toISOString().split('T')[0],
    toDate: toDate.toISOString().split('T')[0],
  };
}

/** Normalise PascalCase backend payload to camelCase OhlcvCandle. */
export function parseOhlcvCandle(raw: Record<string, unknown>): OhlcvCandle {
  const toCamel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(raw)) {
    out[toCamel(key)] = raw[key];
  }
  return out as unknown as OhlcvCandle;
}

async function fetchOhlcv(
  ticker: string,
  timeframe: OhlcvTimeframe,
): Promise<OhlcvDataPoint[]> {
  const { fromDate, toDate } = getDateRange(timeframe);
  const params = new URLSearchParams({ timeframe, fromDate, toDate, useCache: 'true' });
  const url = `${OHLCV_BASE_URL}/api/Ohlcv/${ticker.toUpperCase()}?${params}`;

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      console.error(`[OhlcvService] HTTP ${response.status} for ${ticker} ${timeframe}`);
      return [];
    }

    const json = await response.json();
    if (!json?.isSuccess || !Array.isArray(json?.data?.data)) {
      console.warn('[OhlcvService] Unexpected response shape', json);
      return [];
    }

    return json.data.data as OhlcvDataPoint[];
  } catch (error) {
    console.error('[OhlcvService] Fetch error:', error);
    return [];
  }
}

const ohlcvService = { fetchOhlcv, getDateRange, parseOhlcvCandle };
export default ohlcvService;
