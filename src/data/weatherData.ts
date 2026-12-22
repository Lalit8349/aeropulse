import { ASSETS } from './assets';
import type { NaqiCategory } from '../utils/naqi';

export type PageId = 'home' | 'weather' | 'map' | 'travel' | 'hub';
export type TempUnit = 'C' | 'F';
export type WindUnit = 'kmh' | 'mph';
export type WeatherConditionIcon = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rainy' | 'clear-night';
export type AqiCategory = NaqiCategory;

export interface HourlyEntry {
  time: string;
  tempC: number;
  icon: WeatherConditionIcon;
  condition: string;
  rainChance: number;
}

export interface HourlyDetail {
  time: string;
  isoTime: string;
  hour24: number;
  tempC: number;
  icon: WeatherConditionIcon;
  condition: string;
  rainChance: number;
  uvIndex: number;
  windKmh: number;
  pm25: number;
  pm10: number;
  naqi: number;
  naqiCategory: AqiCategory;
}

export interface AlertThresholds {
  naqiMax: number;
  uvMax: number;
  rainMax: number;
  tempMaxC: number;
  autoLocate: boolean;
}

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  naqiMax: 150,
  uvMax: 7,
  rainMax: 60,
  tempMaxC: 36,
  autoLocate: false,
};

export interface DailyEntry {
  day: string;
  icon: WeatherConditionIcon;
  condition: string;
  highC: number;
  lowC: number;
  rainChance: number;
  humidity: number;
  windKmh: number;
  uvIndex: number;
}

export interface PollutantItem {
  name: string;
  symbol: string;
  value: number;
  unit: string;
  level: string;
  category: AqiCategory;
  guideline: string;
}

export interface AqiTrendPoint {
  time: string;
  value: number;
}

export interface MonitoringStation {
  id: string;
  name: string;
  shortName: string;
  aqi: number;
  tempC: number;
  pm25: number;
  windKmh: number;
  windDir: string;
  windDeg: number;
  topPercent: number;
  leftPercent: number;
  lat: number;
  lon: number;
}

export interface AlertItem {
  id: string;
  title: string;
  body: string;
  time: string;
  severity: 'info' | 'good' | 'moderate' | 'critical';
  read: boolean;
}

export interface CalendarEvent {
  id: string;
  cityId: string;
  day: number;
  weekday: string;
  title: string;
  time: string;
  location: string;
  category: 'trail' | 'activity' | 'trip';
  thumb: string;
}

export interface TravelRecommendation {
  id: string;
  cityId: string;
  type: 'trail' | 'activity';
  title: string;
  location: string;
  distance: string;
  duration: string;
  bestWindow: string;
  summary: string;
  aqiFit: string;
  image: string;
  lat?: number;
  lon?: number;
  isIndoor?: boolean;
  idealSlot?: 'morning' | 'sunset' | 'midday' | 'any';
}

export interface CityWeatherData {
  id: string;
  name: string;
  countryCode: string;
  locationPinLabel: string;
  subtitle?: string;
  lat: number;
  lon: number;
  greeting: string;
  tempC: number;
  feelsLikeC: number;
  highC: number;
  lowC: number;
  condition: string;
  icon: WeatherConditionIcon;
  humidity: number;
  windKmh: number;
  windDir: string;
  uvIndex: number;
  uvLabel: string;
  pressureHpa: number;
  visibilityKm: number;
  rainChance: number;
  sunrise: string;
  sunset: string;
  aqi: number;
  naqiCategory?: NaqiCategory;
  dominantPollutant?: string;
  aqiMessage: string;
  aqiDescription: string;
  aqiUpdatedAt: string;
  outdoorExercise: string;
  ventilation: string;
  maskAdvisory: string;
  healthTip: string;
  trailsCount: number;
  activitiesCount: number;
  pollutants: PollutantItem[];
  aqiTrend: AqiTrendPoint[];
  hourly: HourlyEntry[];
  hourlyDetails?: HourlyDetail[];
  daily: DailyEntry[];
  stations: MonitoringStation[];
  alerts: AlertItem[];
  isLive?: boolean;
  thumb?: string;
}

export interface CalendarDaySlot {
  day: number;
  label: string;
  weekday: string;
  muted?: boolean;
}

export const CALENDAR_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const CALENDAR_DAYS: CalendarDaySlot[] = [
  { day: 18, label: '18', weekday: 'Sun', muted: true },
  { day: 19, label: '19', weekday: 'Mon' },
  { day: 20, label: '20', weekday: 'Tue' },
  { day: 21, label: '21', weekday: 'Wed' },
  { day: 22, label: '22', weekday: 'Thu' },
  { day: 23, label: '23', weekday: 'Fri' },
  { day: 24, label: '24', weekday: 'Sat' },
  { day: 25, label: '25', weekday: 'Sun' },
  { day: 26, label: '26', weekday: 'Mon' },
  { day: 27, label: '27', weekday: 'Tue' },
  { day: 28, label: '28', weekday: 'Wed' },
  { day: 29, label: '29', weekday: 'Thu' },
  { day: 30, label: '30', weekday: 'Fri' },
  { day: 1, label: '01', weekday: 'Sat', muted: true },
];

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-1',
    cityId: 'bhopal',
    day: 20,
    weekday: 'Tue',
    title: 'Upper Lake Sunrise Walk',
    time: '6:30 AM',
    location: 'VIP Road Promenade',
    category: 'trail',
    thumb: ASSETS.bhopal.upperLake,
  },
  {
    id: 'evt-2',
    cityId: 'bhopal',
    day: 20,
    weekday: 'Tue',
    title: 'Van Vihar Wildlife & Cycling Loop',
    time: '7:45 AM',
    location: 'Van Vihar Gate 1',
    category: 'activity',
    thumb: ASSETS.bhopal.vanViharPark,
  },
  {
    id: 'evt-3',
    cityId: 'bhopal',
    day: 22,
    weekday: 'Thu',
    title: 'Sunset Ridge Photography',
    time: '5:30 PM',
    location: 'Manuabhan Tekri',
    category: 'trip',
    thumb: ASSETS.bhopal.manuabhanTekri,
  },
  {
    id: 'evt-4',
    cityId: 'bhopal',
    day: 22,
    weekday: 'Thu',
    title: 'Boat Club Evening Lights',
    time: '7:00 PM',
    location: 'Bhopal Boat Club',
    category: 'activity',
    thumb: ASSETS.bhopal.boatClub,
  },
  {
    id: 'evt-5',
    cityId: 'bhopal',
    day: 26,
    weekday: 'Mon',
    title: 'Bhojpur & Betwa Heritage Drive',
    time: '9:00 AM',
    location: 'Bhojeshwar Temple',
    category: 'trail',
    thumb: ASSETS.bhopal.bhojpurTemple,
  },
  {
    id: 'evt-6',
    cityId: 'bhopal',
    day: 29,
    weekday: 'Thu',
    title: 'Lower Lake Rowing & Kayaking',
    time: '4:45 PM',
    location: 'Lower Lake Pier',
    category: 'activity',
    thumb: ASSETS.bhopal.lowerLake,
  },
  {
    id: 'evt-7',
    cityId: 'bhopal',
    day: 29,
    weekday: 'Thu',
    title: 'Sair Sapata Bridge Walk',
    time: '6:15 PM',
    location: 'Bhadbhada Road',
    category: 'trail',
    thumb: ASSETS.bhopal.sairSapata,
  },
  {
    id: 'evt-8',
    cityId: 'indore',
    day: 20,
    weekday: 'Tue',
    title: 'Ralamandal Ridge Hike',
    time: '6:15 AM',
    location: 'Ralamandal Sanctuary',
    category: 'trail',
    thumb: ASSETS.mountainLake,
  },
  {
    id: 'evt-9',
    cityId: 'indore',
    day: 22,
    weekday: 'Thu',
    title: 'Patalpani Overlook Drive',
    time: '4:00 PM',
    location: 'Mhow Valley Road',
    category: 'trip',
    thumb: ASSETS.heroClouds,
  },
  {
    id: 'evt-10',
    cityId: 'jaipur',
    day: 20,
    weekday: 'Tue',
    title: 'Nahargarh Sunrise Walk',
    time: '6:00 AM',
    location: 'Nahargarh Fort Trail',
    category: 'trail',
    thumb: ASSETS.heroClouds,
  },
  {
    id: 'evt-11',
    cityId: 'jaipur',
    day: 26,
    weekday: 'Mon',
    title: 'Central Park Morning Jog',
    time: '7:00 AM',
    location: 'Rambagh Circle',
    category: 'activity',
    thumb: ASSETS.parkOutdoorTip,
  },
];

export const TRAVEL_RECOMMENDATIONS: TravelRecommendation[] = [
  {
    id: 'tr-bpl-1',
    cityId: 'bhopal',
    type: 'trail',
    title: 'Van Vihar Wildlife & Forest Loop',
    location: 'Van Vihar National Park',
    distance: '5.2 km',
    duration: '1h 30m',
    bestWindow: '6:30 AM – 9:00 AM',
    summary: 'Open-air sanctuary trail along Upper Lake where spotted deer, sambar, and waterfowl roam under thick canopy.',
    aqiFit: 'Clean Sanctuary Air',
    image: ASSETS.bhopal.vanViharPark,
    lat: 23.2324,
    lon: 77.3627,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-2',
    cityId: 'bhopal',
    type: 'trail',
    title: 'Upper Lake (Bhojtal) Promenade',
    location: 'VIP Road & Takia Island View',
    distance: '4.8 km',
    duration: '1h 10m',
    bestWindow: '6:00 AM – 8:30 AM',
    summary: 'Panoramic waterfront walk overlooking Bhojtal’s wide expanse, moored boats, and the island shrine.',
    aqiFit: 'Good · Lake Breeze',
    image: ASSETS.bhopal.upperLake,
    lat: 23.2572,
    lon: 77.3818,
    idealSlot: 'sunset',
  },
  {
    id: 'tr-bpl-3',
    cityId: 'bhopal',
    type: 'trail',
    title: 'Manuabhan Tekri Sunset Climb',
    location: 'Lalghati Ridge',
    distance: '3.4 km',
    duration: '55m',
    bestWindow: '4:45 PM – 6:30 PM',
    summary: 'Stepped hill ascent or ropeway ride leading to sweeping golden-hour views over Bhopal and Upper Lake.',
    aqiFit: 'Clear Ridge Outlook',
    image: ASSETS.bhopal.manuabhanTekri,
    lat: 23.2757,
    lon: 77.3688,
    idealSlot: 'sunset',
  },
  {
    id: 'tr-bpl-4',
    cityId: 'bhopal',
    type: 'trail',
    title: 'Kolar Reservoir Ridge Trail',
    location: 'Kolar Dam',
    distance: '6.5 km',
    duration: '2h 00m',
    bestWindow: '7:00 AM – 10:00 AM',
    summary: 'Scenic hill-and-water drive and ridge walk overlooking the winding blue inlets of the Kolar Reservoir.',
    aqiFit: 'Fresh Hill Air',
    image: ASSETS.bhopal.kolarDam,
    lat: 22.9614,
    lon: 77.3389,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-5',
    cityId: 'bhopal',
    type: 'trail',
    title: 'Bhimbetka Sandstone Cave Walk',
    location: 'Bhimbetka (UNESCO Site)',
    distance: '45 km drive · 2.5 km walk',
    duration: '3h 00m',
    bestWindow: '7:30 AM – 11:00 AM',
    summary: 'Forest footpath winding among towering prehistoric sandstone rock shelters and ancient cave art.',
    aqiFit: 'Ideal · Cool Morning',
    image: ASSETS.bhopal.bhimbetka,
    lat: 22.9395,
    lon: 77.6124,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-6',
    cityId: 'bhopal',
    type: 'trail',
    title: 'Upper Lake South Shoreline Path',
    location: 'Kerwa & Van Vihar South Bank',
    distance: '6.2 km',
    duration: '1h 45m',
    bestWindow: '6:30 AM – 9:00 AM',
    summary: 'Quiet paved lakeside path lined with palm groves and shaded viewing decks facing west across Bhojtal.',
    aqiFit: 'Low Dust Shoreline',
    image: ASSETS.bhopal.vanViharLake,
    lat: 23.2225,
    lon: 77.3672,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-7',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Boat Club Evening Cruise',
    location: 'Bhopal Boat Club, Shyamla Hills',
    distance: '2.2 km',
    duration: '1h 00m',
    bestWindow: '5:00 PM – 8:00 PM',
    summary: 'Speed boats, paddle boats, and cruise rides beneath illuminated waterfront promenades and cool lake air.',
    aqiFit: 'Evening Lake Breeze',
    image: ASSETS.bhopal.boatClub,
    lat: 23.2414,
    lon: 77.3767,
    idealSlot: 'sunset',
  },
  {
    id: 'tr-bpl-8',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Rowing & Kayaking Session',
    location: 'Lower Lake (Chhota Talaab)',
    distance: '2.0 km',
    duration: '1h 00m',
    bestWindow: '6:30 AM – 8:30 AM',
    summary: 'Calm sheltered waters ideal for rowing crews, kayaking practice, and sunrise photography along the arches.',
    aqiFit: 'Low Wind Chop',
    image: ASSETS.bhopal.lowerLake,
    lat: 23.2498,
    lon: 77.4046,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-9',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Sair Sapata Suspension Bridge',
    location: 'Bhadbhada Road',
    distance: '1.8 km',
    duration: '1h 15m',
    bestWindow: '4:30 PM – 7:00 PM',
    summary: 'Iconic lakeside leisure park featuring the pedestrian suspension bridge, toy train, and twilight fountains.',
    aqiFit: 'Family Friendly',
    image: ASSETS.bhopal.sairSapata,
    lat: 23.2141,
    lon: 77.3736,
    idealSlot: 'sunset',
  },
  {
    id: 'tr-bpl-10',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Bharat Bhavan Arts & Terraces',
    location: 'Shyamla Hills Lakefront',
    distance: '1.0 km',
    duration: '1h 30m',
    bestWindow: '2:00 PM – 6:30 PM',
    summary: 'Charles Correa’s terraced multi-arts complex offering galleries, amphitheatre shows, and Upper Lake views.',
    aqiFit: 'Indoor & Open Courtyard',
    image: ASSETS.bhopal.bharatBhavan,
    lat: 23.2468,
    lon: 77.3863,
    isIndoor: true,
    idealSlot: 'any',
  },
  {
    id: 'tr-bpl-11',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Madhya Pradesh Tribal Museum',
    location: 'Shyamla Hills',
    distance: '1.2 km',
    duration: '1h 45m',
    bestWindow: '12:00 PM – 5:00 PM',
    summary: 'Immersive contemporary galleries showcasing Gond, Bhil, Korku, and Baiga architecture, craft, and storytelling.',
    aqiFit: 'Indoor · Any AQI',
    image: ASSETS.bhopal.tribalMuseum,
    lat: 23.2377,
    lon: 77.3854,
    isIndoor: true,
    idealSlot: 'midday',
  },
  {
    id: 'tr-bpl-12',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Birla Mandir Hilltop Visit',
    location: 'Arera Hills',
    distance: '1.4 km',
    duration: '50m',
    bestWindow: '7:00 AM – 10:00 AM',
    summary: 'Sandstone Lakshmi Narayan temple and museum perched on Arera Hills with manicured gardens over both lakes.',
    aqiFit: 'Elevated Hill Breeze',
    image: ASSETS.bhopal.birlaMandir,
    lat: 23.2323,
    lon: 77.4163,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-13',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Bhojeshwar Shiva Temple Trip',
    location: 'Bhojpur, Betwa River',
    distance: '28 km drive',
    duration: '2h 15m',
    bestWindow: '8:00 AM – 11:30 AM',
    summary: 'Monumental 11th-century unfinished temple housing one of India’s tallest single-stone lingams on a rocky ridge.',
    aqiFit: 'Open Countryside Air',
    image: ASSETS.bhopal.bhojpurTemple,
    lat: 23.1011,
    lon: 77.5797,
    idealSlot: 'morning',
  },
  {
    id: 'tr-bpl-14',
    cityId: 'bhopal',
    type: 'activity',
    title: 'Great Stupa at Sanchi Excursion',
    location: 'Sanchi Hilltop (UNESCO Site)',
    distance: '46 km drive',
    duration: '3h 30m',
    bestWindow: '3:30 PM – 6:15 PM',
    summary: 'Ancient sandstone stupa and carved torana gateways glowing under dramatic amber sunsets above the plains.',
    aqiFit: 'Golden Hour Classic',
    image: ASSETS.bhopal.sanchiStupa,
    lat: 23.4793,
    lon: 77.7398,
    idealSlot: 'sunset',
  },
  {
    id: 'tr-ind-1',
    cityId: 'indore',
    type: 'trail',
    title: 'Ralamandal Wildlife Summit',
    location: 'Ralamandal Sanctuary',
    distance: '5.5 km',
    duration: '1h 35m',
    bestWindow: '6:00 AM – 8:00 AM',
    summary: 'Breezy hilltop ascent offering clear morning views before UV climbs past noon.',
    aqiFit: 'Satisfactory · Early Hours',
    image: ASSETS.parkOutdoorTip,
  },
  {
    id: 'tr-ind-2',
    cityId: 'indore',
    type: 'activity',
    title: 'Patalpani Valley Lookout',
    location: 'Mhow Ridge',
    distance: '34 km',
    duration: '2h 30m',
    bestWindow: '4:00 PM – 6:30 PM',
    summary: 'Scenic amber sunset vantage point above the forested gorge with crisp western breezes.',
    aqiFit: 'Clear Visibility',
    image: ASSETS.heroClouds,
  },
  {
    id: 'tr-jai-1',
    cityId: 'jaipur',
    type: 'trail',
    title: 'Nahargarh Fort Ridge Track',
    location: 'Aravalli Crest',
    distance: '4.1 km',
    duration: '1h 20m',
    bestWindow: '5:45 AM – 7:45 AM',
    summary: 'Iconic stone ridge trail overlooking the valley before afternoon haze lifts dust.',
    aqiFit: 'Best Before 8 AM',
    image: ASSETS.heroClouds,
  },
  {
    id: 'tr-jai-2',
    cityId: 'jaipur',
    type: 'activity',
    title: 'Rambagh Botanical Loop',
    location: 'Central Park',
    distance: '3.6 km',
    duration: '50m',
    bestWindow: '6:30 AM – 8:15 AM',
    summary: 'Well-shaded perimeter track with cool dawn temperatures and fresh canopy air.',
    aqiFit: 'Low Traffic Hours',
    image: ASSETS.parkOutdoorTip,
  },
];

export const INITIAL_CITIES: CityWeatherData[] = [
  {
    id: 'bhopal',
    name: 'Bhopal',
    countryCode: 'IN',
    locationPinLabel: 'TT Nagar, Bhopal',
    subtitle: 'Madhya Pradesh, India',
    lat: 23.2599,
    lon: 77.4126,
    greeting: 'Good Morning!',
    tempC: 24,
    feelsLikeC: 25,
    highC: 28,
    lowC: 17,
    condition: 'Partly cloudy',
    icon: 'partly-cloudy',
    humidity: 72,
    windKmh: 12,
    windDir: 'NW',
    uvIndex: 6,
    uvLabel: 'High',
    pressureHpa: 1014,
    visibilityKm: 10,
    rainChance: 10,
    sunrise: '6:14 AM',
    sunset: '6:42 PM',
    aqi: 42,
    naqiCategory: 'Good',
    dominantPollutant: 'PM2.5',
    aqiMessage: 'Clean air — ideal for outdoor plans.',
    aqiDescription: 'Minimal impact on health across all age groups.',
    aqiUpdatedAt: 'Loading live NAQI…',
    outdoorExercise: 'Recommended',
    ventilation: 'Open Windows',
    maskAdvisory: 'Not Required',
    healthTip: 'Air quality is good under NAQI standards. Enjoy outdoor walks and cycling.',
    trailsCount: 6,
    activitiesCount: 8,
    pollutants: [
      { name: 'PM2.5', symbol: 'PM2.5', value: 18, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 30 · Good ≤ 30' },
      { name: 'PM10', symbol: 'PM10', value: 34, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 34 · Good ≤ 50' },
      { name: 'Ozone (O₃)', symbol: 'O₃', value: 41, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 41 · Good ≤ 50' },
      { name: 'NO₂', symbol: 'NO₂', value: 14, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 18 · Good ≤ 40' },
      { name: 'SO₂', symbol: 'SO₂', value: 6, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 8 · Good ≤ 40' },
      { name: 'CO', symbol: 'CO', value: 0.4, unit: 'mg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 20 · Good ≤ 1.0' },
    ],
    aqiTrend: [
      { time: '6 AM', value: 36 },
      { time: '9 AM', value: 42 },
      { time: '12 PM', value: 46 },
      { time: '3 PM', value: 39 },
      { time: '6 PM', value: 48 },
      { time: '9 PM', value: 54 },
    ],
    hourly: [
      { time: 'Now', tempC: 24, icon: 'partly-cloudy', condition: 'Partly cloudy', rainChance: 10 },
      { time: '11 AM', tempC: 26, icon: 'sunny', condition: 'Sunny', rainChance: 5 },
      { time: '12 PM', tempC: 27, icon: 'partly-cloudy', condition: 'Partly cloudy', rainChance: 10 },
      { time: '1 PM', tempC: 28, icon: 'cloudy', condition: 'Cloudy', rainChance: 15 },
      { time: '2 PM', tempC: 28, icon: 'sunny', condition: 'Sunny', rainChance: 10 },
    ],
    daily: [
      { day: 'Today', icon: 'partly-cloudy', condition: 'Partly cloudy', highC: 28, lowC: 17, rainChance: 10, humidity: 72, windKmh: 12, uvIndex: 6 },
      { day: 'Tue', icon: 'sunny', condition: 'Clear & sunny', highC: 29, lowC: 18, rainChance: 5, humidity: 64, windKmh: 10, uvIndex: 7 },
      { day: 'Wed', icon: 'cloudy', condition: 'Overcast', highC: 27, lowC: 16, rainChance: 25, humidity: 78, windKmh: 14, uvIndex: 4 },
      { day: 'Thu', icon: 'sunny', condition: 'Sunny', highC: 28, lowC: 17, rainChance: 5, humidity: 62, windKmh: 11, uvIndex: 7 },
      { day: 'Fri', icon: 'rainy', condition: 'Light rain', highC: 26, lowC: 15, rainChance: 65, humidity: 86, windKmh: 18, uvIndex: 3 },
      { day: 'Sat', icon: 'partly-cloudy', condition: 'Partly cloudy', highC: 27, lowC: 16, rainChance: 20, humidity: 70, windKmh: 13, uvIndex: 5 },
      { day: 'Sun', icon: 'sunny', condition: 'Clear sky', highC: 29, lowC: 17, rainChance: 0, humidity: 58, windKmh: 9, uvIndex: 7 },
    ],
    stations: [
      { id: 'tt-nagar', name: 'TT Nagar', shortName: 'TT Nagar', aqi: 42, tempC: 24, pm25: 18, windKmh: 12, windDir: 'NW', windDeg: 315, topPercent: 38, leftPercent: 42, lat: 23.2313, lon: 77.3999 },
      { id: 'arera', name: 'Arera Colony', shortName: 'Arera', aqi: 38, tempC: 23, pm25: 15, windKmh: 10, windDir: 'NW', windDeg: 310, topPercent: 58, leftPercent: 56, lat: 23.2167, lon: 77.4333 },
      { id: 'bairagarh', name: 'Bairagarh', shortName: 'Bairagarh', aqi: 56, tempC: 25, pm25: 24, windKmh: 14, windDir: 'W', windDeg: 270, topPercent: 28, leftPercent: 22, lat: 23.2722, lon: 77.3389 },
      { id: 'habibganj', name: 'Habibganj', shortName: 'Habibganj', aqi: 49, tempC: 24, pm25: 20, windKmh: 11, windDir: 'NW', windDeg: 320, topPercent: 64, leftPercent: 34, lat: 23.2297, lon: 77.4384 },
    ],
    alerts: [
      { id: 'bpl-1', title: 'NAQI Sync Ready', body: 'Fetching live CPCB NAQI and weather readings for Bhopal.', time: 'Now', severity: 'good', read: false },
    ],
  },
  {
    id: 'indore',
    name: 'Indore',
    countryCode: 'IN',
    locationPinLabel: 'Vijay Nagar, Indore',
    subtitle: 'Madhya Pradesh, India',
    lat: 22.7196,
    lon: 75.8577,
    greeting: 'Good Morning!',
    tempC: 26,
    feelsLikeC: 27,
    highC: 31,
    lowC: 19,
    condition: 'Clear sky',
    icon: 'sunny',
    humidity: 58,
    windKmh: 15,
    windDir: 'W',
    uvIndex: 7,
    uvLabel: 'High',
    pressureHpa: 1012,
    visibilityKm: 9,
    rainChance: 5,
    sunrise: '6:19 AM',
    sunset: '6:48 PM',
    aqi: 62,
    naqiCategory: 'Satisfactory',
    dominantPollutant: 'PM10',
    aqiMessage: 'Comfortable for most outdoor activities.',
    aqiDescription: 'Minor breathing discomfort possible for unusually sensitive people.',
    aqiUpdatedAt: 'Loading live NAQI…',
    outdoorExercise: 'Good for Most',
    ventilation: 'Safe to Open',
    maskAdvisory: 'Not Required',
    healthTip: 'Acceptable NAQI conditions. Sensitive individuals can pace intense outdoor workouts.',
    trailsCount: 1,
    activitiesCount: 1,
    pollutants: [
      { name: 'PM2.5', symbol: 'PM2.5', value: 22, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 37 · Good ≤ 30' },
      { name: 'PM10', symbol: 'PM10', value: 48, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 48 · Good ≤ 50' },
      { name: 'Ozone (O₃)', symbol: 'O₃', value: 49, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 49 · Good ≤ 50' },
      { name: 'NO₂', symbol: 'NO₂', value: 19, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 24 · Good ≤ 40' },
      { name: 'SO₂', symbol: 'SO₂', value: 8, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 10 · Good ≤ 40' },
      { name: 'CO', symbol: 'CO', value: 0.6, unit: 'mg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 30 · Good ≤ 1.0' },
    ],
    aqiTrend: [
      { time: '6 AM', value: 44 },
      { time: '9 AM', value: 51 },
      { time: '12 PM', value: 58 },
      { time: '3 PM', value: 49 },
      { time: '6 PM', value: 62 },
      { time: '9 PM', value: 66 },
    ],
    hourly: [
      { time: 'Now', tempC: 26, icon: 'sunny', condition: 'Clear', rainChance: 0 },
      { time: '11 AM', tempC: 28, icon: 'sunny', condition: 'Clear', rainChance: 0 },
      { time: '12 PM', tempC: 30, icon: 'sunny', condition: 'Sunny', rainChance: 5 },
      { time: '1 PM', tempC: 31, icon: 'partly-cloudy', condition: 'Partly cloudy', rainChance: 5 },
      { time: '2 PM', tempC: 31, icon: 'partly-cloudy', condition: 'Partly cloudy', rainChance: 10 },
    ],
    daily: [
      { day: 'Today', icon: 'sunny', condition: 'Clear sky', highC: 31, lowC: 19, rainChance: 5, humidity: 58, windKmh: 15, uvIndex: 7 },
      { day: 'Tue', icon: 'sunny', condition: 'Sunny', highC: 32, lowC: 20, rainChance: 0, humidity: 52, windKmh: 14, uvIndex: 8 },
      { day: 'Wed', icon: 'partly-cloudy', condition: 'Partly cloudy', highC: 30, lowC: 18, rainChance: 10, humidity: 60, windKmh: 16, uvIndex: 6 },
      { day: 'Thu', icon: 'cloudy', condition: 'Breezy clouds', highC: 29, lowC: 18, rainChance: 20, humidity: 66, windKmh: 19, uvIndex: 5 },
      { day: 'Fri', icon: 'partly-cloudy', condition: 'Partly cloudy', highC: 28, lowC: 17, rainChance: 15, humidity: 65, windKmh: 14, uvIndex: 6 },
      { day: 'Sat', icon: 'sunny', condition: 'Clear sky', highC: 30, lowC: 18, rainChance: 5, humidity: 56, windKmh: 12, uvIndex: 7 },
      { day: 'Sun', icon: 'sunny', condition: 'Sunny', highC: 31, lowC: 19, rainChance: 0, humidity: 50, windKmh: 11, uvIndex: 8 },
    ],
    stations: [
      { id: 'vijay-nagar', name: 'Vijay Nagar', shortName: 'Vijay Ngr', aqi: 51, tempC: 26, pm25: 22, windKmh: 15, windDir: 'W', windDeg: 270, topPercent: 34, leftPercent: 52, lat: 22.7533, lon: 75.8937 },
      { id: 'rajwada', name: 'Rajwada', shortName: 'Rajwada', aqi: 63, tempC: 27, pm25: 28, windKmh: 13, windDir: 'WNW', windDeg: 295, topPercent: 55, leftPercent: 38, lat: 22.7185, lon: 75.8548 },
      { id: 'bhawarkua', name: 'Bhawarkua', shortName: 'Bhawarkua', aqi: 47, tempC: 25, pm25: 19, windKmh: 16, windDir: 'W', windDeg: 265, topPercent: 68, leftPercent: 58, lat: 22.6926, lon: 75.8676 },
      { id: 'rau', name: 'Rau Circle', shortName: 'Rau', aqi: 42, tempC: 25, pm25: 17, windKmh: 17, windDir: 'SW', windDeg: 235, topPercent: 30, leftPercent: 25, lat: 22.6331, lon: 75.8054 },
    ],
    alerts: [
      { id: 'ind-1', title: 'NAQI Sync Ready', body: 'Fetching live CPCB NAQI and weather readings for Indore.', time: 'Now', severity: 'info', read: false },
    ],
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    countryCode: 'IN',
    locationPinLabel: 'Malviya Nagar, Jaipur',
    subtitle: 'Rajasthan, India',
    lat: 26.9124,
    lon: 75.7873,
    greeting: 'Good Morning!',
    tempC: 29,
    feelsLikeC: 30,
    highC: 34,
    lowC: 21,
    condition: 'Sunny',
    icon: 'sunny',
    humidity: 44,
    windKmh: 16,
    windDir: 'WNW',
    uvIndex: 8,
    uvLabel: 'Very High',
    pressureHpa: 1011,
    visibilityKm: 8,
    rainChance: 0,
    sunrise: '6:16 AM',
    sunset: '6:49 PM',
    aqi: 84,
    naqiCategory: 'Satisfactory',
    dominantPollutant: 'PM10',
    aqiMessage: 'Comfortable for most outdoor activities.',
    aqiDescription: 'Dry afternoon breezes may lift coarse dust particles near main roads.',
    aqiUpdatedAt: 'Loading live NAQI…',
    outdoorExercise: 'Early Morning Only',
    ventilation: 'Safe to Open',
    maskAdvisory: 'Optional Outdoors',
    healthTip: 'Low humidity and high UV today. Wear sunscreen and carry water on outdoor errands.',
    trailsCount: 1,
    activitiesCount: 1,
    pollutants: [
      { name: 'PM2.5', symbol: 'PM2.5', value: 29, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 48 · Good ≤ 30' },
      { name: 'PM10', symbol: 'PM10', value: 64, unit: 'µg/m³', level: 'Satisfactory', category: 'Satisfactory', guideline: 'NAQI sub-index: 64 · Good ≤ 50' },
      { name: 'Ozone (O₃)', symbol: 'O₃', value: 55, unit: 'µg/m³', level: 'Satisfactory', category: 'Satisfactory', guideline: 'NAQI sub-index: 55 · Good ≤ 50' },
      { name: 'NO₂', symbol: 'NO₂', value: 22, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 28 · Good ≤ 40' },
      { name: 'SO₂', symbol: 'SO₂', value: 9, unit: 'µg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 11 · Good ≤ 40' },
      { name: 'CO', symbol: 'CO', value: 0.7, unit: 'mg/m³', level: 'Good', category: 'Good', guideline: 'NAQI sub-index: 35 · Good ≤ 1.0' },
    ],
    aqiTrend: [
      { time: '6 AM', value: 52 },
      { time: '9 AM', value: 64 },
      { time: '12 PM', value: 71 },
      { time: '3 PM', value: 68 },
      { time: '6 PM', value: 78 },
      { time: '9 PM', value: 74 },
    ],
    hourly: [
      { time: 'Now', tempC: 29, icon: 'sunny', condition: 'Sunny', rainChance: 0 },
      { time: '11 AM', tempC: 32, icon: 'sunny', condition: 'Sunny', rainChance: 0 },
      { time: '12 PM', tempC: 33, icon: 'sunny', condition: 'Sunny', rainChance: 0 },
      { time: '1 PM', tempC: 34, icon: 'sunny', condition: 'Hot & bright', rainChance: 0 },
      { time: '2 PM', tempC: 34, icon: 'partly-cloudy', condition: 'Hazy sun', rainChance: 0 },
    ],
    daily: [
      { day: 'Today', icon: 'sunny', condition: 'Sunny', highC: 34, lowC: 21, rainChance: 0, humidity: 44, windKmh: 16, uvIndex: 8 },
      { day: 'Tue', icon: 'sunny', condition: 'Bright sun', highC: 35, lowC: 22, rainChance: 0, humidity: 40, windKmh: 18, uvIndex: 9 },
      { day: 'Wed', icon: 'partly-cloudy', condition: 'Hazy clouds', highC: 33, lowC: 20, rainChance: 5, humidity: 46, windKmh: 15, uvIndex: 8 },
      { day: 'Thu', icon: 'sunny', condition: 'Sunny', highC: 33, lowC: 20, rainChance: 0, humidity: 42, windKmh: 14, uvIndex: 8 },
      { day: 'Fri', icon: 'partly-cloudy', condition: 'Partly cloudy', highC: 31, lowC: 19, rainChance: 10, humidity: 50, windKmh: 17, uvIndex: 7 },
      { day: 'Sat', icon: 'sunny', condition: 'Clear sky', highC: 32, lowC: 20, rainChance: 0, humidity: 43, windKmh: 13, uvIndex: 8 },
      { day: 'Sun', icon: 'sunny', condition: 'Sunny', highC: 34, lowC: 21, rainChance: 0, humidity: 41, windKmh: 12, uvIndex: 8 },
    ],
    stations: [
      { id: 'malviya', name: 'Malviya Nagar', shortName: 'Malviya', aqi: 64, tempC: 29, pm25: 29, windKmh: 16, windDir: 'WNW', windDeg: 295, topPercent: 56, leftPercent: 54, lat: 26.8549, lon: 75.8141 },
      { id: 'adarsh', name: 'Adarsh Nagar', shortName: 'Adarsh', aqi: 72, tempC: 30, pm25: 34, windKmh: 14, windDir: 'W', windDeg: 270, topPercent: 40, leftPercent: 46, lat: 26.9012, lon: 75.8339 },
      { id: 'shastri', name: 'Shastri Nagar', shortName: 'Shastri', aqi: 58, tempC: 28, pm25: 26, windKmh: 18, windDir: 'NW', windDeg: 315, topPercent: 27, leftPercent: 28, lat: 26.9424, lon: 75.7929 },
      { id: 'mansarovar', name: 'Mansarovar', shortName: 'Mansarovar', aqi: 61, tempC: 29, pm25: 27, windKmh: 15, windDir: 'W', windDeg: 280, topPercent: 66, leftPercent: 32, lat: 26.8505, lon: 75.7629 },
    ],
    alerts: [
      { id: 'jai-1', title: 'NAQI Sync Ready', body: 'Fetching live CPCB NAQI and weather readings for Jaipur.', time: 'Now', severity: 'info', read: false },
    ],
  },
];
