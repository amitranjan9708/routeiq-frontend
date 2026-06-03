import React, { useMemo, useState } from 'react';
import { buildConfirmTktTrainUrl, getConfirmTktUrlForTrain } from '../utils/confirmTkt';
import { formatTravelDate, formatTravelDateLong } from '../utils/formatTravelDate';
import {
  displayTrainPrice,
  fareByClassRows,
  minFareFromClasses,
} from '../utils/trainFare';

const INITIAL_VISIBLE = 6;

const parseTime = (t) => {
  if (!t) return 9999;
  const m = String(t)
    .trim()
    .replace(/\./g, ':')
    .match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return 9999;
  let h = parseInt(m[1], 10);
  const mins = parseInt(m[2], 10);
  if (m[3]?.toUpperCase() === 'PM' && h < 12) h += 12;
  if (m[3]?.toUpperCase() === 'AM' && h === 12) h = 0;
  return h * 60 + mins;
};

const shortTrainName = (name) => {
  if (!name) return 'Train';
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 4) return name;
  const typeIdx = parts.findIndex((p) =>
    /^(EXPRESS|EXP|MAIL|SF|SUPERFAST|PASS|PASSENGER|SPL|SPECIAL|RAJDHANI|SHATABDI|DURONTO)$/i.test(p)
  );
  if (typeIdx >= 0) return parts.slice(Math.max(0, typeIdx - 1)).join(' ');
  return parts.slice(-3).join(' ');
};

const hasUsefulSeats = (seats) =>
  Array.isArray(seats) && seats.some((s) => s && !/no\s*data/i.test(s));

export const TrainOptionsPanel = ({
  options,
  totalCount,
  selectedKey,
  onSelect,
  formatDur,
  originName,
  destName,
  loading,
  onRefresh,
  travelDate,
  connectionBufferMins = 120,
  cabToAirportMins = 0,
  usedPreviousDay,
  flightDepartureTime,
  flightHubName,
  fromStationCode,
  toStationCode,
}) => {
  const dateLabel = formatTravelDate(travelDate);
  const dateLabelLong = formatTravelDateLong(travelDate);

  const panelBookUrl = buildConfirmTktTrainUrl(
    fromStationCode,
    toStationCode,
    travelDate
  );

  const formatBuffer = (mins) => {
    if (mins == null || mins < 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  };
  const [sortBy, setSortBy] = useState('departure');
  const [showAll, setShowAll] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const sorted = useMemo(() => {
    const list = [...(options || [])];
    if (sortBy === 'departure') {
      list.sort((a, b) => parseTime(a.departureTime) - parseTime(b.departureTime));
    } else if (sortBy === 'duration') {
      list.sort((a, b) => (a.duration || 0) - (b.duration || 0));
    } else if (sortBy === 'price') {
      const priceKey = (t) => minFareFromClasses(t.fareByClass) ?? t.cost ?? 99999;
      list.sort((a, b) => priceKey(a) - priceKey(b));
    }
    const rec = list.find((t) => t.isRecommended);
    if (rec) {
      const rest = list.filter((t) => !t.isRecommended);
      return [rec, ...rest];
    }
    return list;
  }, [options, sortBy]);

  const visible = showAll ? sorted : sorted.slice(0, INITIAL_VISIBLE);
  const total = totalCount ?? sorted.length;
  const hidden = sorted.length - visible.length;

  if (!options?.length && !loading) return null;

  return (
    <div className="train-options-panel">
      <div className="train-options-header">
        <div>
          <h3 className="train-options-title">Choose your train</h3>
          <p className="train-options-sub">
            {originName} → {destName}
            {dateLabel && (
              <span className="train-options-date" title={dateLabelLong || undefined}>
                {' '}
                · 📅 {dateLabel}
              </span>
            )}
            {total > sorted.length && (
              <span className="train-options-count">
                {' '}
                · Showing {sorted.length} of {total} trains
              </span>
            )}
            {total <= sorted.length && total > 0 && (
              <span className="train-options-count"> · {total} trains found</span>
            )}
          </p>
        </div>
        <div className="train-options-header-actions">
          {panelBookUrl && (
            <a
              className="train-confirmtkt-btn"
              href={panelBookUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              Book on ConfirmTkt ↗
            </a>
          )}
          {onRefresh && (
            <button type="button" className="train-options-refresh" onClick={onRefresh} disabled={loading}>
              {loading ? 'Updating…' : 'Refresh'}
            </button>
          )}
        </div>
      </div>

      <div className="train-connection-note">
        {flightDepartureTime ? (
          <>
            Matched to <strong>this option&apos;s flight</strong>
            {flightHubName ? <> from {flightHubName}</> : null} departing at{' '}
            <strong>{flightDepartureTime}</strong>.{' '}
          </>
        ) : null}
        Only trains that reach the hub at least{' '}
        <strong>{formatBuffer(connectionBufferMins)}</strong> before that departure
        {cabToAirportMins > 0 && (
          <> (after ~{formatBuffer(cabToAirportMins)} cab to airport)</>
        )}
        . {usedPreviousDay && 'Including overnight trains from the previous day.'}
      </div>

      {options?.length === 0 && !loading && (
        <div className="train-options-empty">
          No trains arrive in time for this flight. Try an earlier flight or a different hub.
        </div>
      )}

      <div className="train-sort-row">
        <span className="train-sort-label">Sort by</span>
        {[
          { id: 'departure', label: 'Departure' },
          { id: 'duration', label: 'Fastest' },
          { id: 'price', label: 'Price' },
        ].map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`train-sort-pill ${sortBy === id ? 'active' : ''}`}
            onClick={() => setSortBy(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="train-options-loading">
          <div className="spinner" />
          <span>Loading trains from Indian Railways…</span>
        </div>
      )}

      <div className="train-options-list">
        {visible.map((opt) => {
          const key = opt.trainNumber || opt.id;
          const isSelected = key === selectedKey;
          const isExpanded = expandedId === key;
          const trainBookUrl = getConfirmTktUrlForTrain(
            {
              originStationCode: opt.originStationCode || fromStationCode,
              destinationStationCode: opt.destinationStationCode || toStationCode,
              travelDate: opt.travelDate || travelDate,
            },
            travelDate
          );

          return (
            <div
              key={key}
              className={`train-option-card ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(opt)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(opt)}
            >
              <div className="train-option-main">
                <div className="train-option-select">
                  <span className={`train-radio ${isSelected ? 'on' : ''}`} aria-hidden />
                </div>

                <div className="train-option-info">
                  <div className="train-option-top">
                    <span className="train-option-number">{opt.trainNumber || '—'}</span>
                    {opt.isRecommended && <span className="train-badge rec">Best for flight</span>}
                    {opt.isPreviousDayTrain && (
                      <span className="train-badge night">Night before</span>
                    )}
                    {sortBy === 'duration' &&
                      opt.duration === Math.min(...sorted.map((t) => t.duration || 9999)) && (
                        <span className="train-badge fast">Fastest</span>
                      )}
                    {sortBy === 'price' &&
                      (minFareFromClasses(opt.fareByClass) ?? opt.cost) ===
                        Math.min(
                          ...sorted.map((t) => minFareFromClasses(t.fareByClass) ?? t.cost ?? 99999)
                        ) && (
                        <span className="train-badge cheap">Lowest fare</span>
                      )}
                  </div>
                  <div className="train-option-name">{shortTrainName(opt.trainName)}</div>
                  {(opt.fullRouteOrigin || opt.fullRouteDestination) && (
                    <div className="train-option-route">
                      {opt.fullRouteOrigin} → {opt.fullRouteDestination}
                    </div>
                  )}
                </div>

                <div className="train-option-times">
                  <div className="train-time-block">
                    <span className="train-time-val">{opt.departureTime || '--:--'}</span>
                    <span className="train-time-stn">{opt.originName}</span>
                  </div>
                  <div className="train-time-mid">
                    <span className="train-time-dur">{formatDur(opt.duration)}</span>
                    <span className="train-time-line" />
                  </div>
                  <div className="train-time-block align-right">
                    <span className="train-time-val">{opt.arrivalTime || '--:--'}</span>
                    <span className="train-time-stn">{opt.destinationName}</span>
                  </div>
                </div>

                <div className="train-option-price">
                  {(() => {
                    const p = displayTrainPrice(opt);
                    return p.amount ? (
                      <>
                        {p.from && <span className="train-price-from">from</span>}
                        <span className="train-price-val">{p.amount}</span>
                        <span className="train-price-note">{p.note}</span>
                      </>
                    ) : (
                      <>
                        <span className="train-price-val train-price-unknown">Fare —</span>
                        {p.missingReason && (
                          <span className="train-price-note" title={p.missingReason}>
                            Not on erail
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {fareByClassRows(opt.fareByClass).length > 0 && (
                <div className="train-fares-inline" onClick={(e) => e.stopPropagation()}>
                  <span className="train-fares-inline-label">By class</span>
                  {fareByClassRows(opt.fareByClass).map((row) => (
                    <span
                      key={row.class}
                      className={`train-fare-chip ${row.class === opt.fareClass ? 'highlight' : ''}`}
                      title={`${row.class} General quota (erail.in)`}
                    >
                      <span className="train-fare-chip-cls">{row.class}</span>
                      <span className="train-fare-chip-amt">₹{row.fare.toLocaleString('en-IN')}</span>
                    </span>
                  ))}
                </div>
              )}

              {(opt.runsOn ||
                hasUsefulSeats(opt.seatAvailability) ||
                fareByClassRows(opt.fareByClass).length > 0) && (
                <div className="train-option-meta">
                  {dateLabel && (
                    <span className="train-travel-date-chip">
                      {opt.isPreviousDayTrain ? 'Board: ' : 'Travel: '}
                      {formatTravelDate(opt.travelDate || travelDate)}
                    </span>
                  )}
                  {opt.bufferBeforeFlightMins != null &&
                    opt.bufferBeforeFlightMins >= connectionBufferMins &&
                    opt.bufferBeforeFlightMins < 24 * 60 && (
                    <span className="train-buffer-chip" title="Time at hub after train + cab, before flight">
                      ✓ {formatBuffer(opt.bufferBeforeFlightMins)} at hub before flight
                    </span>
                  )}
                  {opt.runsOn && (
                    <span className="train-runs-on" title="Weekly schedule">
                      Runs {opt.runsOn}
                    </span>
                  )}
                  <button
                    type="button"
                    className="train-details-toggle"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedId(isExpanded ? null : key);
                    }}
                  >
                    {isExpanded ? 'Less detail' : 'More detail'}
                  </button>
                </div>
              )}

              {isExpanded && (
                <div className="train-option-expanded" onClick={(e) => e.stopPropagation()}>
                  {fareByClassRows(opt.fareByClass).length > 0 && (
                    <div className="train-fares-grid">
                      <div className="train-fares-title">Fares by class (erail · General quota)</div>
                      {fareByClassRows(opt.fareByClass).map((row) => (
                        <div
                          key={row.class}
                          className={`train-fare-row ${row.class === opt.fareClass ? 'selected' : ''}`}
                        >
                          <span className="train-fare-class">{row.class}</span>
                          <span className="train-fare-amt">₹{row.fare.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {hasUsefulSeats(opt.seatAvailability) ? (
                    <div className="train-seats-grid">
                      <div className="train-fares-title">Availability</div>
                      {opt.seatAvailability.map((s, i) => (
                        <span key={i} className="train-seat-chip">
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="train-no-seats">Seat availability not listed — check ConfirmTkt when booking.</p>
                  )}
                  {trainBookUrl ? (
                    <a
                      className="train-confirmtkt-link"
                      href={trainBookUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Book on ConfirmTkt ↗
                    </a>
                  ) : (
                    <p className="train-no-seats">Station codes unavailable for ConfirmTkt link.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {hidden > 0 && (
        <button type="button" className="train-show-more" onClick={() => setShowAll(true)}>
          Show {hidden} more train{hidden > 1 ? 's' : ''}
        </button>
      )}
      {showAll && sorted.length > INITIAL_VISIBLE && (
        <button type="button" className="train-show-more" onClick={() => setShowAll(false)}>
          Show fewer
        </button>
      )}
    </div>
  );
};
