import React from 'react';
import { formatCabDistanceShort } from '../utils/formatDistance';

export const CabSegmentBody = ({ seg, typeIcon, formatDur }) => {
  const distance = formatCabDistanceShort(seg);
  const hasTimes = seg.departureTime && seg.arrivalTime;

  return (
    <div className="seg-cab-body">
      <div className="seg-cab-route">
        <div className="seg-cab-end">
          <div className="seg-cab-place">{seg.originName}</div>
          {hasTimes && <div className="seg-cab-time">{seg.departureTime}</div>}
        </div>

        <div className="seg-cab-mid">
          <div className="seg-cab-mid-icon">{typeIcon}</div>
          <div className="seg-cab-mid-dur">{formatDur(seg.duration)}</div>
          {distance && <div className="seg-cab-mid-dist">{distance}</div>}
        </div>

        <div className="seg-cab-end seg-cab-end-right">
          <div className="seg-cab-place">{seg.destinationName}</div>
          {hasTimes && <div className="seg-cab-time">{seg.arrivalTime}</div>}
        </div>
      </div>

      {!hasTimes && (
        <div className="seg-cab-hint">Times align when train/flight legs are scheduled</div>
      )}

      {seg.avgSpeedKmph > 0 && (
        <div className="seg-cab-meta">~{seg.avgSpeedKmph} km/h avg incl. traffic</div>
      )}

      <div className="seg-provider">via {seg.provider}</div>
    </div>
  );
};
