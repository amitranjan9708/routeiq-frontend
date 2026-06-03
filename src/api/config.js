/** Backend base URL — set VITE_API_URL in Netlify (or Render static) env. */
export const API_BASE =
  (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
