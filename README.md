# RouteIQ Frontend

React + Vite UI for [RouteIQ](https://github.com/amitranjan9708/routeiq-backend).

## Local dev

```bash
npm install
cp .env.example .env   # optional; defaults to http://localhost:4000
npm run dev
```

## Deploy on Netlify

1. Import this repo: [routeiq-frontend](https://github.com/amitranjan9708/routeiq-frontend)
2. Build settings (or use `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. **Environment variables** → add:

   ```env
   VITE_API_URL=https://routeiq-backend-xuqj.onrender.com
   ```

4. Deploy. Redeploy after changing `VITE_API_URL` (Vite bakes env at build time).

## Backend

API repo: [routeiq-backend](https://github.com/amitranjan9708/routeiq-backend)
