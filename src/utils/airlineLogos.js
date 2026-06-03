/** IATA code → display name (Indian carriers + common international) */
export const AIRLINE_NAMES = {
  '6E': 'IndiGo',
  AI: 'Air India',
  IX: 'Air India Express',
  SG: 'SpiceJet',
  QP: 'Akasa Air',
  UK: 'Vistara',
  G8: 'Go First',
  I5: 'AirAsia India',
  '9I': 'Alliance Air',
  '2T': 'TruJet',
  S5: 'Star Air',
  S9: 'FlyBig',
  '9W': 'Jet Airways',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  EY: 'Etihad',
  SQ: 'Singapore Airlines',
  TG: 'Thai Airways',
  MH: 'Malaysia Airlines',
};

/** Normalized name / alias → IATA */
const NAME_TO_IATA = {
  indigo: '6E',
  'air india': 'AI',
  'air india express': 'IX',
  'airindia express': 'IX',
  spicejet: 'SG',
  'akasa air': 'QP',
  akasa: 'QP',
  vistara: 'UK',
  'go first': 'G8',
  goair: 'G8',
  'go air': 'G8',
  'airasia india': 'I5',
  'alliance air': '9I',
  trujet: '2T',
  'star air': 'S5',
  flybig: 'S9',
  'jet airways': '9W',
  emirates: 'EK',
  'qatar airways': 'QR',
  etihad: 'EY',
  'singapore airlines': 'SQ',
  'thai airways': 'TG',
  'malaysia airlines': 'MH',
};

const LOGO_CDN = 'https://images.kiwi.com/airlines/64';

const normalizeKey = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/** Resolve IATA from airline name or 2-letter code */
export function resolveAirlineIata(nameOrCode) {
  if (!nameOrCode) return null;
  const raw = String(nameOrCode).trim();
  if (/^[A-Za-z0-9]{2}$/.test(raw)) return raw.toUpperCase();
  return NAME_TO_IATA[normalizeKey(raw)] || null;
}

/** Public CDN logo URL (Kiwi airline image CDN) */
export function getAirlineLogoUrl(nameOrCode) {
  const iata = resolveAirlineIata(nameOrCode);
  if (!iata) return null;
  return `${LOGO_CDN}/${iata}.png`;
}

export function getAirlineDisplayName(nameOrCode) {
  const iata = resolveAirlineIata(nameOrCode);
  if (iata && AIRLINE_NAMES[iata]) return AIRLINE_NAMES[iata];
  return nameOrCode ? String(nameOrCode).trim() : null;
}

/** Placeholder flight label when Kiwi does not return a flight number */
export function formatPlaceholderFlightNumber(airlineName, rank = 0) {
  const iata = resolveAirlineIata(airlineName);
  if (!iata) return null;
  const n = 100 + (rank % 900);
  const seeds = { '6E': 600, AI: 200, IX: 150, SG: 700, QP: 100, UK: 800, G8: 400 };
  const base = seeds[iata] ?? n;
  return `${iata} ${base + rank * 11}`;
}
