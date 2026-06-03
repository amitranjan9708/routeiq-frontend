export function formatDistanceKm(km) {
  if (km == null || Number.isNaN(km)) return null;
  const n = Number(km);
  if (n < 1) return `${Math.round(n * 1000)} m`;
  if (n < 100) return `${n % 1 === 0 ? n : n.toFixed(1)} km`;
  return `${Math.round(n)} km`;
}

export function formatCabDistance(seg) {
  if (!seg?.distanceKm) return null;
  const road = formatDistanceKm(seg.distanceKm);
  if (seg.straightLineKm && seg.straightLineKm < seg.distanceKm - 0.5) {
    return `${road} road (${formatDistanceKm(seg.straightLineKm)} direct)`;
  }
  return road;
}

/** Compact label for route cards (avoids stretching chips). */
export function formatCabDistanceShort(seg) {
  if (!seg?.distanceKm) return null;
  return formatDistanceKm(seg.distanceKm);
}
