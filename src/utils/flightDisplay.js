/** Flight row label — Kiwi MCP does not return airline names. */
export function formatFlightRouteLabel(seg) {
  if (seg?.flyFrom && seg?.flyTo) {
    return `${seg.flyFrom} → ${seg.flyTo}`;
  }
  if (seg?.cityFrom && seg?.cityTo) {
    return `${seg.cityFrom} → ${seg.cityTo}`;
  }
  return 'Flight';
}

export function formatFlightStops(seg) {
  const n = seg?.stopCount ?? 0;
  if (n <= 0) return 'Non-stop';
  if (n === 1) return '1 stop';
  return `${n} stops`;
}

export function formatFlightVia(seg) {
  const cities = seg?.layoverCities;
  if (!cities?.length) return null;
  return `via ${cities.join(', ')}`;
}

export function formatFlightSubtitle(seg) {
  const via = formatFlightVia(seg);
  const stops = formatFlightStops(seg);
  if (via) return via;
  return stops;
}
