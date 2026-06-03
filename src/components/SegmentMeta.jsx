import React from 'react';
import { formatCabDistance } from '../utils/formatDistance';

export const SegmentMeta = ({ seg, formatDur }) => {
  const distanceLabel =
    seg.type === 'CAB' ? formatCabDistance(seg) : seg.distanceKm ? `${seg.distanceKm} km` : null;

  if (!distanceLabel && !seg.avgSpeedKmph && seg.type !== 'CAB') return null;

  return (
    <div className="seg-meta-row">
      {distanceLabel && (
        <span className="seg-meta-chip seg-meta-distance" title="Estimated road distance">
          📍 {distanceLabel}
        </span>
      )}
      {seg.type === 'CAB' && seg.avgSpeedKmph > 0 && (
        <span className="seg-meta-chip">~{seg.avgSpeedKmph} km/h avg (incl. traffic)</span>
      )}
    </div>
  );
};
