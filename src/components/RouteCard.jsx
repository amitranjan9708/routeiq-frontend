import React from 'react';
import { AirlineLogo } from './AirlineLogo';
import {
  formatFlightRouteLabel,
  formatFlightStops,
  formatFlightSubtitle,
} from '../utils/flightDisplay';
import { formatCabDistanceShort } from '../utils/formatDistance';

const TYPE_ICON = {
  FLIGHT: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z"/></svg>,
  TRAIN: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>,
  BUS: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>,
  CAB: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>,
  METRO: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11h16"/><path d="M12 3v8"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><rect width="16" height="16" x="4" y="3" rx="2"/></svg>,
  WALKING: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="6" r="2"/><path d="m14.5 13-1-3L11 9l-2 3c-.5 1-1.5 1.5-2.5 1.5M16 19l-3-4-2 4M13 15v6"/></svg>,
};

export const RouteCard = ({ route, onClick, rank }) => {
  const formatDur = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const flightSeg = route.segments.find((s) => s.type === 'FLIGHT');
  const stopLabel = flightSeg ? formatFlightStops(flightSeg) : null;
  const hasLayover = (flightSeg?.stopCount ?? 0) > 0;
  const isCheapest = rank === 0;
  const flightTitle = flightSeg?.airline || formatFlightRouteLabel(flightSeg);
  const flightSubtitle = flightSeg?.airline
    ? flightSeg.flightNumber || formatFlightSubtitle(flightSeg)
    : formatFlightSubtitle(flightSeg);

  return (
    <div className="flight-card" onClick={onClick}>
      <div className="flight-card-top">
        <div className="airline-col">
          <AirlineLogo
            airline={flightSeg?.airline}
            airlineCode={flightSeg?.airlineCode}
          />
          <div className="airline-name">{flightTitle}</div>
          {flightSubtitle ? (
            <div className="airline-flight">{flightSubtitle}</div>
          ) : null}
          {flightSeg?.flightSource ? (
            <div
              className={`flight-source-badge flight-source-${flightSeg.flightSource}`}
              title={
                flightSeg.flightSource === 'google'
                  ? 'Fare from Google Flights'
                  : flightSeg.flightSource === 'skyscanner'
                    ? 'Fare from Skyscanner'
                    : 'Fare from Kiwi.com'
              }
            >
              {flightSeg.flightSource === 'google'
                ? 'Google Flights'
                : flightSeg.flightSource === 'skyscanner'
                  ? 'Skyscanner'
                  : 'Kiwi.com'}
            </div>
          ) : null}
        </div>

        <div className="timing-col">
          {flightSeg ? (
            <>
              <div className="time-block">
                <div className="time-big">{flightSeg.departureTime || '--:--'}</div>
                <div className="time-city">{flightSeg.originName?.split(' ')[0] || 'DEP'}</div>
                {route.hubName && (
                  <div style={{ fontSize: 10, color: '#1a56db', fontWeight: 600, marginTop: 4 }}>
                    from {route.hubName}
                  </div>
                )}
              </div>

              <div className="flight-line">
                <div className="flight-line-bar" />
                <div className="flight-duration">{formatDur(flightSeg.duration)}</div>
                <div className="flight-stops">
                  {hasLayover ? (
                    <span className="stops-badge layover">{stopLabel}</span>
                  ) : (
                    <span className="stops-badge">{stopLabel}</span>
                  )}
                </div>
              </div>

              <div className="time-block">
                <div className="time-big">{flightSeg.arrivalTime || '--:--'}</div>
                <div className="time-city">{flightSeg.destinationName?.split(' ')[0] || 'ARR'}</div>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, paddingLeft: 8 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#5f6368',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {route.segments.map((s, idx) => (
                  <React.Fragment key={idx}>
                    {TYPE_ICON[s.type]} {idx < route.segments.length - 1 && '→'}
                  </React.Fragment>
                ))}
              </div>
              <div style={{ fontSize: 12, color: '#80868b', marginTop: 4 }}>
                {route.segments.map((s) => s.provider?.split(' ')[0]).join(' + ')}
              </div>
            </div>
          )}

          <div style={{ marginLeft: 'auto', textAlign: 'right', paddingLeft: 12 }}>
            <div style={{ fontSize: 12, color: '#80868b' }}>Total</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#3c4043' }}>
              {formatDur(route.totalDuration)}
            </div>
          </div>
        </div>

        <div className="price-col">
          {isCheapest && <div className="cheapest-tag">CHEAPEST</div>}
          <div className="price-amount">₹{route.totalCost.toLocaleString('en-IN')}</div>
          <div className="price-per">per person • door-to-door</div>
          <div className="btn-book">View Details</div>
          {route.worthItScore > 0 && (
            <div className="savings-tag">Save ₹{route.worthItScore}+</div>
          )}
        </div>
      </div>

      <div className="flight-card-segments">
        {route.segments.map((seg) => (
          <div key={seg.id} className="seg-chip">
            <span className="seg-icon">{TYPE_ICON[seg.type]}</span>
            <span>
              {seg.originName?.split(' ')[0]} → {seg.destinationName?.split(' ')[0]}
            </span>
            {seg.type === 'CAB' && formatCabDistanceShort(seg) && (
              <span className="seg-chip-distance">{formatCabDistanceShort(seg)}</span>
            )}
            <span style={{ color: '#80868b' }}>₹{seg.cost.toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
