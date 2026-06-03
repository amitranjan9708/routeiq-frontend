import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { TrainOptionsPanel } from './TrainOptionsPanel';
import { formatTravelDate } from '../utils/formatTravelDate';
import { getFlightConnectionContext } from '../utils/routeConnection';
import { AirlineLogo } from './AirlineLogo';
import { CabSegmentBody } from './CabSegmentBody';
import { getConfirmTktUrlForTrain } from '../utils/confirmTkt';
import { formatFlightRouteLabel, formatFlightSubtitle } from '../utils/flightDisplay';
import { buildResolvedItinerary } from '../utils/buildItinerary';
import { exportItineraryPdf } from '../utils/exportItineraryPdf';
import { API_BASE } from '../api/config';
import { formatTrainPrice } from '../utils/trainFare';

const TYPE_ICON = {
  FLIGHT: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z"/></svg>,
  TRAIN: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>,
  BUS: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>,
  CAB: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>,
  METRO: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11h16"/><path d="M12 3v8"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><rect width="16" height="16" x="4" y="3" rx="2"/></svg>,
  WALKING: <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="6" r="2"/><path d="m14.5 13-1-3L11 9l-2 3c-.5 1-1.5 1.5-2.5 1.5M16 19l-3-4-2 4M13 15v6"/></svg>,
};

const hasUsefulSeats = (seats) =>
  Array.isArray(seats) && seats.some((s) => s && !/no\s*data/i.test(s));

export const RouteDetail = ({ route, origin, destination, travelDate, onBack }) => {
  const journeyDate = travelDate || route.travelDate;
  const dateDisplay = formatTravelDate(journeyDate);
  const [liveSegments, setLiveSegments] = useState({});
  const [selectedTrainBySeg, setSelectedTrainBySeg] = useState({});
  const [loadingSegId, setLoadingSegId] = useState(null);
  const [totalTrainsBySeg, setTotalTrainsBySeg] = useState({});
  const [trainMetaBySeg, setTrainMetaBySeg] = useState({});
  const [exportingPdf, setExportingPdf] = useState(false);

  const formatDur = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const connectionCtx = useMemo(() => getFlightConnectionContext(route), [route]);

  const resolvedItinerary = useMemo(
    () =>
      buildResolvedItinerary(route, {
        liveSegments,
        selectedTrainBySeg,
        journeyDate,
      }),
    [route, liveSegments, selectedTrainBySeg, journeyDate]
  );

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await exportItineraryPdf({
        origin: origin || route.originName || 'Origin',
        destination: destination || 'Destination',
        ...resolvedItinerary,
      });
    } catch (e) {
      console.error(e);
      alert('Could not export PDF. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleFetchLiveTrain = useCallback(
    async (seg) => {
      const { flightSeg, cabToAirport } = getFlightConnectionContext(route);
      if (!flightSeg?.departureTime) {
        console.warn('No flight departure on this route; cannot filter trains.');
      }

      setLoadingSegId(seg.id);
      try {
        const res = await fetch(`${API_BASE}/api/live-trains`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originId: seg.originId,
            destId: seg.destinationId,
            flightDepartureTime: flightSeg?.departureTime,
            cabDuration: cabToAirport?.duration || 0,
            date: journeyDate || undefined,
          }),
        });
        const data = await res.json();
        if (data.segment) {
          const options =
            data.trainOptions?.length > 0 ? data.trainOptions : [data.segment];
          const recommended = options.find((o) => o.isRecommended) || options[0];
          const effectiveDate = data.travelDate || journeyDate;
          setLiveSegments((prev) => ({
            ...prev,
            [seg.id]: {
              ...recommended,
              trainOptions: options,
              travelDate: effectiveDate,
            },
          }));
          setTotalTrainsBySeg((prev) => ({
            ...prev,
            [seg.id]: data.totalTrainCount ?? options.length,
          }));
          setTrainMetaBySeg((prev) => ({
            ...prev,
            [seg.id]: {
              connectionBufferMins: data.connectionBufferMins ?? 120,
              cabToAirportMins: data.cabToAirportMins ?? cabToAirport?.duration ?? 0,
              usedPreviousDay: data.usedPreviousDay,
              flightDepartureTime: flightSeg?.departureTime,
              flightHubName: flightSeg?.originName,
            },
          }));
          setSelectedTrainBySeg((prev) => ({
            ...prev,
            [seg.id]: recommended.trainNumber || recommended.id,
          }));
        }
      } catch (e) {
        console.error(e);
      }
      setLoadingSegId(null);
    },
    [route, journeyDate]
  );

  useEffect(() => {
    setLiveSegments({});
    setSelectedTrainBySeg({});
    setTotalTrainsBySeg({});
    setTrainMetaBySeg({});

    const trainSeg = connectionCtx.trainSeg;
    if (trainSeg) {
      handleFetchLiveTrain(trainSeg);
    }
  }, [route.id, connectionCtx.trainSeg?.id, handleFetchLiveTrain]);

  return (
    <div className="detail-view">
      <div className="detail-header">
        <button className="detail-back" onClick={onBack}>
          ← Back to results
        </button>
        <div className="detail-route-title">
          {origin || 'Origin'} → {destination || 'Destination'}
        </div>
        <div className="detail-meta">
          <span>{route.segments.length} segment journey</span>
          {dateDisplay && (
            <>
              <span>•</span>
              <span>
                📅 <strong>{dateDisplay}</strong>
              </span>
            </>
          )}
          <span>•</span>
          <span>
            Total: <strong>{formatDur(route.totalDuration)}</strong>
          </span>
          <span>•</span>
          <span>Door-to-door</span>
        </div>
      </div>

      <div className="detail-body">
        {route.savingsReason && (
          <div className="insight-card">
            <div className="i-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.9 1.2 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
            </div>
            <div>
              <div className="i-title">RouteIQ Smart Insight</div>
              <div className="i-text">{route.savingsReason}</div>
            </div>
          </div>
        )}

        <div className="segments-list">
          <div className="segments-label">Journey Breakdown</div>

          {route.segments.map((baseSeg, segIndex) => {
            const seg = resolvedItinerary.segments[segIndex] || baseSeg;
            const liveBase = liveSegments[baseSeg.id] || baseSeg;
            const trainOptions =
              liveBase.trainOptions?.length > 0
                ? liveBase.trainOptions
                : liveBase.alternativeTrains?.length
                  ? [liveBase, ...liveBase.alternativeTrains]
                  : null;

            const selectedKey = selectedTrainBySeg[baseSeg.id];
            const isTrain = baseSeg.type === 'TRAIN';
            const isCab = baseSeg.type === 'CAB';
            const isLoading = loadingSegId === baseSeg.id;
            const trainMeta = trainMetaBySeg[baseSeg.id] || {};
            const { flightSeg, cabToAirport: cabToHub } = connectionCtx;

            return (
              <div key={baseSeg.id} className="segment-row">
                <div className="seg-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className={`seg-type-badge seg-type-${seg.type}`}>
                      {TYPE_ICON[seg.type]} {seg.type}
                    </span>
                    {seg.type === 'FLIGHT' && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12,
                          color: '#5f6368',
                          fontWeight: 500,
                        }}
                      >
                        <AirlineLogo airline={seg.airline} airlineCode={seg.airlineCode} size={20} />
                        <span>
                          {seg.airline || formatFlightRouteLabel(seg)}
                          {!seg.airline && formatFlightSubtitle(seg) ? (
                            <span style={{ color: '#80868b', fontWeight: 400 }}>
                              {' '}
                              · {formatFlightSubtitle(seg)}
                            </span>
                          ) : null}
                        </span>
                        {seg.flightSource ? (
                          <span className={`flight-source-badge flight-source-${seg.flightSource}`}>
                            {seg.flightSource === 'google'
                              ? 'Google Flights'
                              : seg.flightSource === 'skyscanner'
                                ? 'Skyscanner'
                                : 'Kiwi.com'}
                          </span>
                        ) : null}
                      </span>
                    )}
                    {isTrain && seg.trainNumber && (
                      <span style={{ fontSize: 12, color: '#1341b1', fontWeight: 600 }}>
                        {seg.trainNumber} • {seg.trainName?.split(' ').slice(-3).join(' ')}
                        {seg.fareClass ? ` · ${seg.fareClass}` : ''}
                      </span>
                    )}
                    {seg.risk > 0.1 && (
                      <span
                        style={{
                          fontSize: 11,
                          background: '#fff8e1',
                          color: '#f57c00',
                          padding: '2px 6px',
                          borderRadius: 3,
                          fontWeight: 600,
                        }}
                      >
                        ⚠ May be delayed
                      </span>
                    )}
                  </div>
                  <div className="seg-price">
                    {isTrain ? (
                      (() => {
                        const p = formatTrainPrice(seg);
                        return p.amount ? (
                          <>
                            {p.amount}
                            {p.fareClass && (
                              <span className="seg-price-class"> {p.fareClass}</span>
                            )}
                          </>
                        ) : (
                          '—'
                        );
                      })()
                    ) : (
                      `₹${seg.cost?.toLocaleString('en-IN')}`
                    )}
                  </div>
                </div>

                <div className="seg-body">
                  {isCab && (
                    <CabSegmentBody
                      seg={seg}
                      typeIcon={TYPE_ICON.CAB}
                      formatDur={formatDur}
                    />
                  )}

                  {!isTrain && !isCab && (
                    <>
                      <div className="seg-timing">
                        <div className="seg-timing-end">
                          <div className="seg-time">{seg.departureTime || '--:--'}</div>
                          <div className="seg-city">{seg.originName}</div>
                        </div>
                        <div className="seg-arrow">
                          <div className="seg-arrow-rail">
                            <span className="seg-arrow-icon">{TYPE_ICON[seg.type]}</span>
                          </div>
                          <div className="seg-arrow-dur">{formatDur(seg.duration)}</div>
                        </div>
                        <div className="seg-timing-end seg-timing-end-right">
                          <div className="seg-time">{seg.arrivalTime || '--:--'}</div>
                          <div className="seg-city">{seg.destinationName}</div>
                        </div>
                      </div>
                      <div className="seg-provider">via {seg.provider}</div>
                    </>
                  )}

                  {isTrain && (
                    <TrainOptionsPanel
                      options={trainOptions || (isLoading ? [] : [seg])}
                      totalCount={totalTrainsBySeg[baseSeg.id] ?? trainOptions?.length}
                      selectedKey={selectedKey || seg.trainNumber || seg.id}
                      onSelect={(opt) =>
                        setSelectedTrainBySeg((prev) => ({
                          ...prev,
                          [baseSeg.id]: opt.trainNumber || opt.id,
                        }))
                      }
                      formatDur={formatDur}
                      originName={seg.originName}
                      destName={seg.destinationName}
                      loading={isLoading && !trainOptions?.length}
                      onRefresh={() => handleFetchLiveTrain(baseSeg)}
                      travelDate={
                        trainOptions?.[0]?.travelDate || journeyDate
                      }
                      connectionBufferMins={trainMeta.connectionBufferMins ?? 120}
                      cabToAirportMins={
                        trainMeta.cabToAirportMins ?? cabToHub?.duration ?? 0
                      }
                      usedPreviousDay={trainMeta.usedPreviousDay}
                      flightDepartureTime={trainMeta.flightDepartureTime ?? flightSeg?.departureTime}
                      flightHubName={trainMeta.flightHubName ?? flightSeg?.originName}
                      fromStationCode={seg.originStationCode}
                      toStationCode={seg.destinationStationCode}
                    />
                  )}

                  {isTrain && (() => {
                    const trainBookUrl = getConfirmTktUrlForTrain(
                      seg,
                      trainOptions?.[0]?.travelDate || journeyDate
                    );
                    return trainBookUrl ? (
                      <a
                        href={trainBookUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="book-confirmtkt-btn"
                        onClick={(e) => e.stopPropagation()}
                      >
                        🚆 Book train on ConfirmTkt ↗
                      </a>
                    ) : null;
                  })()}

                  {!isTrain && hasUsefulSeats(seg.seatAvailability) && (
                    <div className="train-seats-inline">
                      {seg.seatAvailability.map((s, i) => (
                        <span key={i} className="train-seat-chip">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {seg.bookingUrl && (
                    <a
                      href={seg.bookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="book-kiwi-btn"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {seg.bookingUrl.includes('google.com/travel')
                        ? '🎫 Book on Google Flights ↗'
                        : seg.bookingUrl.includes('skyscanner')
                          ? '🎫 Book on Skyscanner ↗'
                          : '🎫 Book on Kiwi.com ↗'}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="detail-total-row">
          <div>
            <div className="total-label">Total Price</div>
            <div className="total-label">
              <strong>Includes all segments, taxes & fees</strong>
            </div>
          </div>
          <div className="total-price">
            ₹{resolvedItinerary.totalCost.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="detail-actions">
          <button
            className="btn-primary-blue"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Book This Journey
          </button>
          <button
            type="button"
            className="btn-export-pdf"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            title="Download timeline PDF"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {exportingPdf ? 'Exporting…' : 'Export PDF'}
          </button>
          <button className="btn-outline-gray" onClick={onBack}>
            ← Back
          </button>
        </div>
      </div>
    </div>
  );
};
