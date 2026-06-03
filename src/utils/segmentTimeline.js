const parseMins = (t) => {
  if (!t) return 0;
  const m = String(t)
    .trim()
    .replace(/\./g, ':')
    .match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return 0;
  let h = parseInt(m[1], 10);
  const mins = parseInt(m[2], 10);
  if (m[3]?.toUpperCase() === 'PM' && h < 12) h += 12;
  if (m[3]?.toUpperCase() === 'AM' && h === 12) h = 0;
  return h * 60 + mins;
};

const addMins = (timeStr, minutes) => {
  const total = parseMins(timeStr) + minutes;
  const wrapped = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const has12h = /AM|PM/i.test(timeStr);
  if (has12h) {
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }
  return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/** Chain times across segments for display (e.g. after train selection). */
export function applySegmentTimeline(segments) {
  const out = [];
  let prevArrival;

  for (const seg of segments) {
    const next = { ...seg };
    if (prevArrival && parseMins(prevArrival) > 0) {
      if (!next.departureTime) next.departureTime = prevArrival;
      if (next.departureTime && next.duration && !next.arrivalTime) {
        next.arrivalTime = addMins(next.departureTime, next.duration);
      }
    }
    if (next.arrivalTime && parseMins(next.arrivalTime) > 0) {
      prevArrival = next.arrivalTime;
    } else if (next.departureTime && next.duration) {
      prevArrival = addMins(next.departureTime, next.duration);
      if (!next.arrivalTime) next.arrivalTime = prevArrival;
    } else {
      prevArrival = undefined;
    }
    out.push(next);
  }
  return out;
}
