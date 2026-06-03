import React, { useMemo, useState } from 'react';
import { buildConfirmTktTrainUrl, getConfirmTktUrlForTrain } from '../utils/confirmTkt';
import { formatTravelDate, formatTravelDateLong } from '../utils/formatTravelDate';
import {
  displayTrainPrice,
  fareByClassRows,
  minFareFromClasses,
} from '../utils/trainFare';

const INITIAL_VISIBLE = 3;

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
  if (parts.length <= 3) return name;
  const typeIdx = parts.findIndex((p) =>
    /^(EXPRESS|EXP|MAIL|SF|SUPERFAST|PASS|PASSENGER|SPL|SPECIAL|RAJDHANI|SHATABDI|DURONTO)$/i.test(p)
  );
  if (typeIdx >= 0) return parts.slice(Math.max(0, typeIdx - 1)).join(' ');
  return parts.slice(-2).join(' ');
};

const shortStation = (name) => {
  if (!name) return '—';
  return name.replace(/\s+Junction$/i, ' Jn').replace(/\s+\(.*\)/, '');
};

const hasUsefulSeats = (seats) =>
  Array.isArray(seats) && seats.some((s) => s && !/no\s*data/i.test(s));

function primaryBadge(opt, sortBy, sorted) {
  if (opt.isRecommended) return { key: 'rec', label: 'Best for flight' };
  if (opt.isPreviousDayTrain) return { key: 'night', label: 'Night before' };
  if (
    sortBy === 'price' &&
    (minFareFromClasses(opt.fareByClass) ?? opt.cost) ===
      Math.min(...sorted.map((t) => minFareFromClasses(t.fareByClass) ?? t.cost ?? 99999))
  ) {
    return { key: 'cheap', label: 'Lowest fare' };
  }
  if (
    sortBy === 'duration' &&
    opt.duration === Math.min(...sorted.map((t) => t.duration || 9999))
  ) {
    return { key: 'fast', label: 'Fastest' };
  }
  return null;
}

function TrainOptionCard({
  opt,
  isSelected,
  isExpanded,
  onSelect,
  onToggleExpand,
  formatDur,
  formatBuffer,
  connectionBufferMins,
  travelDate,
  dateLabel,
  fromStationCode,
  toStationCode,
  sortBy,
  sorted,
}) {
  const key = opt.trainNumber || opt.id;
  const price = displayTrainPrice(opt);
  const fareRows = fareByClassRows(opt.fareByClass);
  const badge = primaryBadge(opt, sortBy, sorted);
  const trainBookUrl = getConfirmTktUrlForTrain(
    {
      originStationCode: opt.originStationCode || fromStationCode,
      destinationStationCode: opt.destinationStationCode || toStationCode,
      travelDate: opt.travelDate || travelDate,
    },
    travelDate
  );
  const hubOk =
    opt.bufferBeforeFlightMins != null &&
    opt.bufferBeforeFlightMins >= connectionBufferMins &&
    opt.bufferBeforeFlightMins < 24 * 60;

  return (
    <article
      className={`train-card ${isSelected ? 'is-selected' : ''}`}
      onClick={() => onSelect(opt)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(opt)}
    >
      <div className="train-card-head">
        <span className={`train-card-radio ${isSelected ? 'on' : ''}`} aria-hidden />
        <div className="train-card-identity">
          <div className="train-card-title-row">
            <span className="train-card-no">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: -3 }}>
                <rect width="16" height="16" x="4" y="3" rx="2"/>
                <path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>
              </svg>
              {opt.trainNumber || '—'}
            </span>
            {badge && <span className={`train-card-badge train-card-badge--${badge.key}`}>{badge.label}</span>}
          </div>
          <p className="train-card-name">{shortTrainName(opt.trainName)}</p>
        </div>
        <div className="train-card-price-block">
          {price.amount ? (
            <>
              {price.from && <span className="train-card-price-from">from</span>}
              <span className="train-card-price">{price.amount}</span>
            </>
          ) : (
            <>
              <span className="train-card-price train-card-price--na">—</span>
              <span className="train-card-price-hint">Check IRCTC</span>
            </>
          )}
        </div>
      </div>

      <div className="train-card-timeline" onClick={(e) => e.stopPropagation()}>
        <div className="train-card-time">
          <span className="train-card-clock">{opt.departureTime || '--:--'}</span>
          <span className="train-card-stn">{shortStation(opt.originName)}</span>
        </div>
        <div className="train-card-mid">
          <span className="train-card-dur">{formatDur(opt.duration)}</span>
        </div>
        <div className="train-card-time train-card-time--end">
          <span className="train-card-clock">{opt.arrivalTime || '--:--'}</span>
          <span className="train-card-stn">{shortStation(opt.destinationName)}</span>
        </div>
      </div>

      {fareRows.length > 0 && (
        <div className="train-card-fares-scroll" onClick={(e) => e.stopPropagation()}>
          {fareRows.map((row) => (
            <span
              key={row.class}
              className={`train-card-fare-pill ${row.class === opt.fareClass ? 'is-default' : ''}`}
            >
              <span className="train-card-fare-cls">{row.class}</span>
              <span className="train-card-fare-amt">₹{row.fare.toLocaleString('en-IN')}</span>
            </span>
          ))}
        </div>
      )}

      <div className="train-card-foot">
        {hubOk && (
          <span className="train-card-hub-ok">✓ {formatBuffer(opt.bufferBeforeFlightMins)} at hub</span>
        )}
        <button
          type="button"
          className="train-card-more"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand();
          }}
        >
          {isExpanded ? 'Less' : 'Details'}
        </button>
      </div>

      {isExpanded && (
        <div className="train-card-drawer" onClick={(e) => e.stopPropagation()}>
          {dateLabel && (
            <p className="train-card-drawer-line">
              {opt.isPreviousDayTrain ? 'Board' : 'Travel'}:{' '}
              {formatTravelDate(opt.travelDate || travelDate)}
            </p>
          )}
          {(opt.fullRouteOrigin || opt.fullRouteDestination) && (
            <p className="train-card-drawer-line train-card-drawer-muted">
              Full route: {opt.fullRouteOrigin} → {opt.fullRouteDestination}
            </p>
          )}
          {opt.runsOn && (
            <p className="train-card-drawer-line train-card-drawer-muted">Runs {opt.runsOn}</p>
          )}
          {hasUsefulSeats(opt.seatAvailability) && (
            <div className="train-card-drawer-seats">
              {opt.seatAvailability.map((s, i) => (
                <span key={i} className="train-card-seat-tag">
                  {s}
                </span>
              ))}
            </div>
          )}
          {trainBookUrl ? (
            <a className="train-card-book" href={trainBookUrl} target="_blank" rel="noreferrer">
              Book on ConfirmTkt ↗
            </a>
          ) : null}
        </div>
      )}
    </article>
  );
}

export const TrainOptionsPanel = ({
  embedded = false,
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
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [expandedId, setExpandedId] = useState(null);
  const [noteOpen, setNoteOpen] = useState(false);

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

  const visible = sorted.slice(0, visibleCount);
  const total = totalCount ?? sorted.length;
  const hidden = Math.max(0, sorted.length - visible.length);

  if (!options?.length && !loading) return null;

  return (
    <div className={`train-panel${embedded ? ' train-panel--embedded' : ''}`}>
      <header className="train-panel-head">
        <div className="train-panel-head-text">
          <h3 className="train-panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: -3 }}>
              <rect width="16" height="16" x="4" y="3" rx="2"/>
              <path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>
            </svg>
            Choose train
          </h3>
          <p className="train-panel-sub">
            {originName} → {destName}
            {dateLabel && <span> · {dateLabel}</span>}
            {total > 0 && <span> · {total} found</span>}
          </p>
        </div>
        <div className="train-panel-actions">
          {onRefresh && (
            <button
              type="button"
              className="train-panel-btn"
              onClick={onRefresh}
              disabled={loading}
            >
              {loading ? '…' : 'Refresh'}
            </button>
          )}
          {panelBookUrl && (
            <a className="train-panel-btn train-panel-btn--green" href={panelBookUrl} target="_blank" rel="noreferrer">
              ConfirmTkt
            </a>
          )}
        </div>
      </header>

      {flightDepartureTime && (
        <div className="train-panel-note-wrap">
          <button
            type="button"
            className="train-panel-note-toggle"
            onClick={() => setNoteOpen((o) => !o)}
            aria-expanded={noteOpen}
          >
            Flight connection rules {noteOpen ? '▾' : '▸'}
          </button>
          {noteOpen && (
            <p className="train-panel-note">
              Hub arrival ≥ <strong>{formatBuffer(connectionBufferMins)}</strong> before flight at{' '}
              <strong>{flightDepartureTime}</strong>
              {flightHubName ? <> ({flightHubName})</> : null}
              {cabToAirportMins > 0 && <> · ~{formatBuffer(cabToAirportMins)} cab</>}.
              {usedPreviousDay && ' Overnight trains included.'}
            </p>
          )}
        </div>
      )}

      {options?.length === 0 && !loading && (
        <p className="train-panel-empty">No trains reach the hub in time for this flight.</p>
      )}

      <div className="train-panel-sort">
        {[
          { id: 'departure', label: 'Departure' },
          { id: 'duration', label: 'Fastest' },
          { id: 'price', label: 'Price' },
        ].map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`train-panel-sort-btn ${sortBy === id ? 'active' : ''}`}
            onClick={() => setSortBy(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="train-panel-loading">
          <div className="spinner" />
          <span>Loading trains…</span>
        </div>
      )}

      <div className="train-panel-list">
        {visible.map((opt) => {
          const key = opt.trainNumber || opt.id;
          return (
            <TrainOptionCard
              key={key}
              opt={opt}
              isSelected={key === selectedKey}
              isExpanded={expandedId === key}
              onSelect={onSelect}
              onToggleExpand={() => setExpandedId(expandedId === key ? null : key)}
              formatDur={formatDur}
              formatBuffer={formatBuffer}
              connectionBufferMins={connectionBufferMins}
              travelDate={travelDate}
              dateLabel={dateLabel}
              fromStationCode={fromStationCode}
              toStationCode={toStationCode}
              sortBy={sortBy}
              sorted={sorted}
            />
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        {hidden > 0 && (
          <button type="button" className="train-panel-more-trains" style={{ flex: 1 }} onClick={() => setVisibleCount(v => v + 3)}>
            Show {Math.min(3, hidden)} more
          </button>
        )}
        {visibleCount > INITIAL_VISIBLE && (
          <button type="button" className="train-panel-more-trains" style={{ flex: 1 }} onClick={() => setVisibleCount(INITIAL_VISIBLE)}>
            Show fewer
          </button>
        )}
      </div>
    </div>
  );
};
