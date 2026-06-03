const CONFIRMTKT_BASE = 'https://www.confirmtkt.com/rbooking/trains';

/** ISO YYYY-MM-DD → ConfirmTkt path segment DD-MM-YYYY */
export function toConfirmTktDate(isoDate) {
  if (!isoDate) return null;
  const m = String(isoDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/**
 * @param {string} fromCode IRCTC station code (e.g. NDLS)
 * @param {string} toCode IRCTC station code (e.g. MMCT)
 * @param {string} [isoDate] travel date YYYY-MM-DD
 */
export function buildConfirmTktTrainUrl(fromCode, toCode, isoDate) {
  const from = String(fromCode || '').trim().toUpperCase();
  const to = String(toCode || '').trim().toUpperCase();
  const pathDate = toConfirmTktDate(isoDate);
  if (!from || !to || !pathDate) return null;
  return `${CONFIRMTKT_BASE}/from/${from}/to/${to}/${pathDate}`;
}

/** Prefer per-train codes from erail, then segment-level search endpoints. */
export function getConfirmTktUrlForTrain(seg, travelDate) {
  if (!seg) return null;
  const date = seg.travelDate || travelDate;
  const from = seg.originStationCode;
  const to = seg.destinationStationCode;
  return buildConfirmTktTrainUrl(from, to, date);
}
