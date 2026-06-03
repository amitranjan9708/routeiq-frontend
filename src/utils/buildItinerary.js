import { applySegmentTimeline } from './segmentTimeline';

/** Resolve route segments with live train selections (same logic as RouteDetail). */
export function buildResolvedItinerary(route, { liveSegments = {}, selectedTrainBySeg = {}, journeyDate } = {}) {
  const segments = route.segments.map((baseSeg) => {
    const liveBase = liveSegments[baseSeg.id] || baseSeg;
    const trainOptions =
      liveBase.trainOptions?.length > 0
        ? liveBase.trainOptions
        : liveBase.alternativeTrains?.length
          ? [liveBase, ...liveBase.alternativeTrains]
          : null;

    const selectedKey = selectedTrainBySeg[baseSeg.id];
    const activeOption = trainOptions?.find(
      (o) => (o.trainNumber || o.id) === selectedKey
    );

    const seg = activeOption
      ? { ...liveBase, ...activeOption, trainOptions: liveBase.trainOptions || trainOptions }
      : liveBase;

    return {
      ...seg,
      type: baseSeg.type,
      segmentDate: seg.travelDate || journeyDate || route.travelDate,
    };
  });

  const totalCost = segments.reduce((sum, s) => sum + (s.cost || 0), 0);
  const totalDuration = segments.reduce((sum, s) => sum + (s.duration || 0), 0);

  const timed = applySegmentTimeline(segments);

  return {
    segments: timed,
    totalCost,
    totalDuration,
    travelDate: journeyDate || route.travelDate,
    savingsReason: route.savingsReason,
    hubName: route.hubName,
  };
}

export function formatDuration(mins) {
  if (mins == null || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatClock(timeStr) {
  if (!timeStr) return '—';
  return String(timeStr).trim().replace(/\./g, ':');
}
