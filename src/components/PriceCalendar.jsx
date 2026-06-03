import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchCalendarPrices } from '../api/client';
import { formatTravelDate } from '../utils/formatTravelDate';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatPrice = (n) => {
  if (n == null || n <= 0) return null;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
};

export const PriceCalendar = ({
  origin,
  destination,
  value,
  onChange,
}) => {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const initial = value ? new Date(value + 'T00:00:00') : new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth() + 1);
  const [prices, setPrices] = useState({});
  const [minPrice, setMinPrice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!origin?.trim() || !destination?.trim()) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchCalendarPrices({
      origin: origin.trim(),
      destination: destination.trim(),
      year: viewYear,
      month: viewMonth,
    })
      .then((data) => {
        if (cancelled) return;
        setPrices(data.prices || {});
        setMinPrice(data.minPrice ?? null);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [origin, destination, viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth - 1, 1);
    const startPad = first.getDay();
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const grid = [];

    for (let i = 0; i < startPad; i++) grid.push({ empty: true, key: `pad-${i}` });

    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(viewMonth).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const iso = `${viewYear}-${mm}-${dd}`;
      const price = prices[iso];
      const isPast = iso < today;
      const isSelected = value === iso;
      const isCheapest = minPrice != null && price === minPrice && price > 0;

      grid.push({
        key: iso,
        iso,
        day,
        price,
        isPast,
        isSelected,
        isCheapest,
        empty: false,
      });
    }
    return grid;
  }, [viewYear, viewMonth, prices, minPrice, today, value]);

  const shiftMonth = (delta) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
  };

  const canGoPrev =
    viewYear > new Date().getFullYear() ||
    (viewYear === new Date().getFullYear() && viewMonth > new Date().getMonth() + 1);

  return (
    <>
      <div className="price-calendar-header">
        <button
          type="button"
          className="price-cal-nav"
          onClick={() => shiftMonth(-1)}
          disabled={!canGoPrev}
          aria-label="Previous month"
        >
          ‹
        </button>
        <div className="price-calendar-title-wrap">
          <div className="price-calendar-title">{monthLabel}</div>
          <div className="price-calendar-sub">
            {origin} → {destination} · Kiwi fares
          </div>
        </div>
        <button
          type="button"
          className="price-cal-nav"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      {loading && <div className="price-calendar-status">Loading prices from Kiwi…</div>}
      {error && <div className="price-calendar-error">{error}</div>}

      <div className="price-calendar-weekdays">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="price-calendar-grid">
        {cells.map((cell) =>
          cell.empty ? (
            <div key={cell.key} className="price-cal-cell empty" />
          ) : (
            <button
              key={cell.key}
              type="button"
              disabled={cell.isPast}
              className={[
                'price-cal-cell',
                cell.isPast ? 'past' : '',
                cell.isSelected ? 'selected' : '',
                cell.isCheapest ? 'cheapest' : '',
                cell.price ? 'has-price' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onChange(cell.iso)}
            >
              <span className="price-cal-day">{cell.day}</span>
              {cell.price > 0 ? (
                <span className="price-cal-price">{formatPrice(cell.price)}</span>
              ) : (
                !cell.isPast && <span className="price-cal-dash">—</span>
              )}
            </button>
          )
        )}
      </div>

      <div className="price-calendar-legend">
        <span>
          <span className="legend-dot cheapest" /> Cheapest
        </span>
        <span className="legend-note">Direct flight from Kiwi · door-to-door total may vary</span>
      </div>
    </>
  );
};

const CALENDAR_WIDTH = 340;

export const PriceCalendarTrigger = ({ value, onChange, origin, destination }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const [anchor, setAnchor] = useState({ top: 0, left: 0 });

  const updateAnchor = useCallback(() => {
    if (!triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    let left = r.left;
    if (left + CALENDAR_WIDTH > window.innerWidth - 16) {
      left = window.innerWidth - CALENDAR_WIDTH - 16;
    }
    if (left < 16) left = 16;
    setAnchor({ top: r.bottom + 8, left });
  }, []);

  useEffect(() => {
    if (!open) return;
    updateAnchor();
    const onReposition = () => updateAnchor();
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);
    return () => {
      window.removeEventListener('scroll', onReposition, true);
      window.removeEventListener('resize', onReposition);
    };
  }, [open, updateAnchor]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        panelRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open) updateAnchor();
    setOpen((o) => !o);
  };

  return (
    <div className="price-calendar-field">
      <button
        ref={triggerRef}
        type="button"
        className="price-calendar-trigger"
        onClick={toggleOpen}
        aria-expanded={open}
      >
        <span className={value ? 'price-calendar-trigger-date' : 'price-calendar-trigger-placeholder'}>
          {value ? formatTravelDate(value) : 'Select date'}
        </span>
        <span className="price-calendar-trigger-icon">📅</span>
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            className="price-calendar-popover price-calendar-popover-fixed"
            style={{ top: anchor.top, left: anchor.left }}
          >
            <PriceCalendar
              origin={origin}
              destination={destination}
              value={value}
              onChange={(d) => {
                onChange(d);
                setOpen(false);
              }}
            />
          </div>,
          document.body
        )}
    </div>
  );
};
