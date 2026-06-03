import React, { useState } from 'react';
import { PriceCalendarTrigger } from './PriceCalendar';

const CITIES = [
  'Patna', 'Gaya', 'Bangalore', 'Delhi', 'Mumbai', 'Kolkata', 'Chennai',
  'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh',
  'Kochi', 'Goa', 'Indore', 'Guwahati', 'Bhubaneswar', 'Bhopal', 'Surat'
];

const CITY_CODE = {
  'Patna': 'PAT', 'Gaya': 'GAY', 'Bangalore': 'BLR', 'Delhi': 'DEL',
  'Mumbai': 'BOM', 'Kolkata': 'CCU', 'Chennai': 'MAA', 'Hyderabad': 'HYD',
  'Pune': 'PNQ', 'Ahmedabad': 'AMD', 'Jaipur': 'JAI', 'Lucknow': 'LKO',
  'Chandigarh': 'IXC', 'Kochi': 'COK', 'Goa': 'GOI', 'Indore': 'IDR',
  'Guwahati': 'GAU', 'Bhubaneswar': 'BBI', 'Bhopal': 'BHO', 'Surat': 'STV',
};

const formatDateDisplay = (isoDate) => {
  if (!isoDate) return 'Select date';
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

export const SearchForm = ({ onSearch, isLoading }) => {
  const [formData, setFormData] = useState({
    origin: 'Patna',
    destination: 'Bangalore',
    date: '',
    travellers: 1,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    let date = formData.date;
    if (!date) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      date = tomorrow.toISOString().slice(0, 10);
    }
    setFormData((f) => ({ ...f, date }));
    onSearch({ ...formData, date });
  };

  const swap = () => {
    setFormData(f => ({ ...f, origin: f.destination, destination: f.origin }));
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Mode tabs */}
      <div className="search-tabs">
        <button type="button" className="search-tab active">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z"/></svg>
          Flights
        </button>
        <button type="button" className="search-tab">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>
          Trains
        </button>
        <button type="button" className="search-tab">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>
          Buses
        </button>
        <button type="button" className="search-tab">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 22v-6.57"/><path d="M14 22v-6.57"/><path d="M14 15.43V7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8.43"/><path d="M10 15.43a2 2 0 0 1-4 0v-2.26"/><path d="M14 15.43a2 2 0 0 0 4 0v-2.26"/><path d="M22 22H2"/><path d="M6 13.17V5a3 3 0 0 1 6 0v8.17"/><path d="M18 13.17V5a3 3 0 0 0-6 0v8.17"/></svg>
          Hotels
        </button>
      </div>

      {/* All fields in one unified bar */}
      <div className="search-fields">

        {/* FROM */}
        <div className="field-group">
          <span className="field-label">From</span>
          <div className="field-input-wrap">
            <input
              id="origin-input"
              type="text"
              list="origin-cities"
              value={formData.origin}
              onChange={e => setFormData({ ...formData, origin: e.target.value })}
              placeholder="City or airport"
              required
            />
            <datalist id="origin-cities">
              {CITIES.map(c => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div className="field-sub">
            {CITY_CODE[formData.origin] ? `${CITY_CODE[formData.origin]} · All airports` : 'Enter city name'}
          </div>
        </div>

        {/* SWAP */}
        <button type="button" className="swap-btn" onClick={swap} title="Swap cities">⇄</button>

        {/* TO */}
        <div className="field-group">
          <span className="field-label">To</span>
          <div className="field-input-wrap">
            <input
              id="destination-input"
              type="text"
              list="dest-cities"
              value={formData.destination}
              onChange={e => setFormData({ ...formData, destination: e.target.value })}
              placeholder="City or airport"
              required
            />
            <datalist id="dest-cities">
              {CITIES.map(c => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div className="field-sub">
            {CITY_CODE[formData.destination] ? `${CITY_CODE[formData.destination]} · All airports` : 'Enter city name'}
          </div>
        </div>

        {/* DATE — Kiwi price calendar */}
        <div className="field-group narrow date-field-calendar">
          <span className="field-label">Departure</span>
          <PriceCalendarTrigger
            origin={formData.origin}
            destination={formData.destination}
            value={formData.date}
            onChange={(date) => setFormData((f) => ({ ...f, date }))}
          />
          <div className="field-sub">
            {formData.date ? formatDateDisplay(formData.date) : 'Pick a date · calendar from Kiwi'}
          </div>
        </div>

        {/* TRAVELLERS */}
        <div className="field-group narrow">
          <span className="field-label">Travellers & Class</span>
          <div className="field-input-wrap">
            <select
              value={formData.travellers}
              onChange={e => setFormData({ ...formData, travellers: parseInt(e.target.value) })}
            >
              {[1, 2, 3, 4, 5, 6].map(n => (
                <option key={n} value={n}>{n} Adult{n > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>
          <div className="field-sub">Economy Class</div>
        </div>

        {/* SEARCH BTN */}
        <button type="submit" className="btn-search-main" disabled={isLoading}>
          {isLoading
            ? <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            : <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                Search
              </>
          }
        </button>
      </div>
    </form>
  );
};
