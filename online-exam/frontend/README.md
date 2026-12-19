# ExamPortal frontend

## Local development

Run `npm install`, then start the app with `npm run dev`. The Vite dev server
proxies `/api` requests to `http://localhost:5000`.

## Production deployment

Build the static site with `npm run build` and deploy the `dist` directory.
Client-side routes such as `/exams` and `/admin` need to fall back to
`index.html`; the included `public/_redirects` supports Netlify, and
`vercel.json` supports Vercel. For other hosts, add an equivalent SPA fallback.

The production API origin is set in `.env.production`; the frontend appends
`/api` automatically. If you change backend hosts, update that value before
building, or set `VITE_API_BASE_URL` in Render's frontend environment.

For a Render Static Site, open **Settings → Redirects/Rewrites** and add:

- Source: `/*`
- Action: `Rewrite`
- Destination: `/index.html`

This makes direct visits and refreshes on `/exams` and `/admin` load the React
app instead of Render's 404 page.
