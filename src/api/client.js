import { API_BASE } from './config';

export const fetchCalendarPrices = async ({ origin, destination, year, month }) => {
  const params = new URLSearchParams({
    origin,
    destination,
    year: String(year),
    month: String(month),
  });
  const response = await fetch(
    `${API_BASE}/api/calendar-prices?${params.toString()}`
  );
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load calendar prices');
  }
  return response.json();
};

export const searchRoutes = async (payload) => {
  const response = await fetch(`${API_BASE}/api/search`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error('Failed to fetch routes');
  return response.json();
};
