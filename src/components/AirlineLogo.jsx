import React, { useState } from 'react';
import { getAirlineLogoUrl } from '../utils/airlineLogos';

const PLANE_FALLBACK = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5f6368" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-3.5 3.5L3 15l-1.5 1.5c-.3.3-.3.8 0 1.1l3.4 3.4c.3.3.8.3 1.1 0L7.5 19.5 7 17l3.5-3.5 4 6c.4.6 1 .5 1.6 0l1.2-1.2c.5-.4.5-.9 0-1.2Z" />
  </svg>
);

export const AirlineLogo = ({ airline, airlineCode, className = '', size = 32 }) => {
  const [failed, setFailed] = useState(false);
  const src = getAirlineLogoUrl(airlineCode || airline);
  const label = airline || airlineCode || 'Airline';

  if (!src || failed) {
    return (
      <span className={`airline-logo airline-logo-fallback ${className}`} title={label}>
        {PLANE_FALLBACK}
      </span>
    );
  }

  return (
    <span className={`airline-logo ${className}`}>
      <img
        src={src}
        alt={`${label} logo`}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </span>
  );
};
