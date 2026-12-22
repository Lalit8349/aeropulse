export type NaqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

/**
 * Official CPCB India National Air Quality Index (NAQI) breakpoint tables.
 * Concentrations:
 * - PM2.5, PM10, NO2, SO2, O3: µg/m³
 * - CO: mg/m³
 */
const PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
];

const PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 430, cHigh: 600, iLow: 401, iHigh: 500 },
];

const NO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80, cHigh: 180, iLow: 101, iHigh: 200 },
  { cLow: 180, cHigh: 280, iLow: 201, iHigh: 300 },
  { cLow: 280, cHigh: 400, iLow: 301, iHigh: 400 },
  { cLow: 400, cHigh: 600, iLow: 401, iHigh: 500 },
];

const SO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80, cHigh: 380, iLow: 101, iHigh: 200 },
  { cLow: 380, cHigh: 800, iLow: 201, iHigh: 300 },
  { cLow: 800, cHigh: 1600, iLow: 301, iHigh: 400 },
  { cLow: 1600, cHigh: 2000, iLow: 401, iHigh: 500 },
];

const O3_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100, cHigh: 168, iLow: 101, iHigh: 200 },
  { cLow: 168, cHigh: 208, iLow: 201, iHigh: 300 },
  { cLow: 208, cHigh: 748, iLow: 301, iHigh: 400 },
  { cLow: 748, cHigh: 1000, iLow: 401, iHigh: 500 },
];

const CO_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
  { cLow: 1.0, cHigh: 2.0, iLow: 51, iHigh: 100 },
  { cLow: 2.0, cHigh: 10.0, iLow: 101, iHigh: 200 },
  { cLow: 10.0, cHigh: 17.0, iLow: 201, iHigh: 300 },
  { cLow: 17.0, cHigh: 34.0, iLow: 301, iHigh: 400 },
  { cLow: 34.0, cHigh: 50.0, iLow: 401, iHigh: 500 },
];

function computeSubIndex(value: number | null | undefined, table: Breakpoint[]): number {
  if (value === null || value === undefined || Number.isNaN(value) || value < 0) {
    return 0;
  }
  const c = Math.max(0, value);
  for (const bp of table) {
    if (c <= bp.cHigh) {
      const ratio = (c - bp.cLow) / (bp.cHigh - bp.cLow);
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }
  return 500;
}

export interface PollutantConcentrations {
  pm25?: number | null; // µg/m³
  pm10?: number | null; // µg/m³
  no2?: number | null; // µg/m³
  so2?: number | null; // µg/m³
  o3?: number | null; // µg/m³
  coMgM3?: number | null; // mg/m³
}

export interface NaqiResult {
  aqi: number;
  category: NaqiCategory;
  dominantPollutant: string;
  subIndices: {
    pm25: number;
    pm10: number;
    no2: number;
    so2: number;
    o3: number;
    co: number;
  };
  healthImpact: string;
  shortMessage: string;
  outdoorExercise: string;
  ventilation: string;
  maskAdvisory: string;
  healthTip: string;
}

export function getNaqiCategory(aqi: number): NaqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

export function getNaqiAdvice(category: NaqiCategory) {
  switch (category) {
    case 'Good':
      return {
        healthImpact: 'Minimal impact on health across all age groups.',
        shortMessage: 'Clean air — ideal for outdoor plans.',
        outdoorExercise: 'Recommended',
        ventilation: 'Open Windows',
        maskAdvisory: 'Not Required',
        healthTip: 'Air quality is good under NAQI standards. Enjoy outdoor walks, cycling, and fresh ventilation.',
      };
    case 'Satisfactory':
      return {
        healthImpact: 'Minor breathing discomfort possible for unusually sensitive people.',
        shortMessage: 'Comfortable for most outdoor activities.',
        outdoorExercise: 'Good for Most',
        ventilation: 'Safe to Open',
        maskAdvisory: 'Not Required',
        healthTip: 'Acceptable NAQI conditions. Sensitive individuals can pace intense outdoor workouts.',
      };
    case 'Moderate':
      return {
        healthImpact: 'Breathing discomfort to people with lungs, asthma, and heart diseases.',
        shortMessage: 'Moderate load — pace prolonged exertion.',
        outdoorExercise: 'Light to Moderate',
        ventilation: 'Limit Midday',
        maskAdvisory: 'Optional (Sensitive)',
        healthTip: 'Keep intense runs short or move them early in the morning when particulate counts dip.',
      };
    case 'Poor':
      return {
        healthImpact: 'Breathing discomfort to most people on prolonged exposure.',
        shortMessage: 'Poor air — reduce outdoor exposure.',
        outdoorExercise: 'Move Indoors',
        ventilation: 'Keep Closed',
        maskAdvisory: 'N95 Recommended',
        healthTip: 'Limit prolonged outdoor exposure and wear a well-fitted N95 mask near traffic or dust corridors.',
      };
    case 'Very Poor':
      return {
        healthImpact: 'Respiratory illness possible on prolonged exposure.',
        shortMessage: 'Very poor — avoid outdoor exercise.',
        outdoorExercise: 'Avoid Outdoors',
        ventilation: 'Use Purifier',
        maskAdvisory: 'N95 Required',
        healthTip: 'Stay indoors where possible, keep windows sealed, and run an air purifier if available.',
      };
    case 'Severe':
      return {
        healthImpact: 'Affects healthy people and seriously impacts those with existing diseases.',
        shortMessage: 'Severe alert — stay indoors.',
        outdoorExercise: 'Not Advised',
        ventilation: 'Seal & Filter',
        maskAdvisory: 'N95 Mandatory',
        healthTip: 'Severe NAQI alert. Avoid all outdoor activity and seek filtered indoor air.',
      };
  }
}

export function calculateNaqi(conc: PollutantConcentrations): NaqiResult {
  const subIndices = {
    pm25: computeSubIndex(conc.pm25, PM25_BREAKPOINTS),
    pm10: computeSubIndex(conc.pm10, PM10_BREAKPOINTS),
    no2: computeSubIndex(conc.no2, NO2_BREAKPOINTS),
    so2: computeSubIndex(conc.so2, SO2_BREAKPOINTS),
    o3: computeSubIndex(conc.o3, O3_BREAKPOINTS),
    co: computeSubIndex(conc.coMgM3, CO_BREAKPOINTS),
  };

  const entries: [string, number][] = [
    ['PM2.5', subIndices.pm25],
    ['PM10', subIndices.pm10],
    ['NO₂', subIndices.no2],
    ['SO₂', subIndices.so2],
    ['O₃', subIndices.o3],
    ['CO', subIndices.co],
  ];

  const dominant = entries.reduce((best, cur) => (cur[1] > best[1] ? cur : best), entries[0]);
  const aqi = Math.max(1, Math.min(500, dominant[1]));
  const category = getNaqiCategory(aqi);
  const advice = getNaqiAdvice(category);

  return {
    aqi,
    category,
    dominantPollutant: dominant[0],
    subIndices,
    ...advice,
  };
}
