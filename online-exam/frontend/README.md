# ExamPortal frontend

## Local development

Run `npm install`, then start the app with `npm run dev`. The Vite dev server
proxies `/api` requests to `http://localhost:5000`.

## Production deployment

Build the static site with `npm run build` and deploy the `dist` directory.
Client-side routes such as `/exams` and `/admin` need to fall back to
`index.html`; the included `public/_redirects` supports Netlify, and
`vercel.json` supports Vercel. For other hosts, add an equivalent SPA fallback.

Set `VITE_API_BASE_URL` in the frontend build environment to the backend's
public origin, for example `https://api.example.com`. The frontend appends
`/api` automatically if it is not already present. If the frontend and backend
share an origin and the host proxies `/api` to the backend, the default `/api`
base can be used.
