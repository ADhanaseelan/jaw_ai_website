# Jaw AI website

Web dashboard for Jaw AI (Nithil Innovations): plants, machines, production, runtime, alerts, reports and camera.
Built with **React 18, Vite and Tailwind CSS**. Works on phones, tablets, laptops and large monitors, in a light theme
(yellow and white) and a dark theme (black and yellow).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production files in dist/
```

With no settings the site runs in **demo mode** with sample data (any username and password works).

## Show real data

It uses the same backend as the mobile app (`jaw-ai-app/backend`). Copy `.env.example` to `.env.local` and set the address:

```
VITE_API_URL=https://your-server
```

Then `npm run dev` or `npm run build` again. Login, live values (WebSocket), camera picture, reports and the limits form
use the server. The server in this project describes one plant with one machine, so the plants, users and machine
registry pages show that one machine in live mode; adding plants and users from the website needs new server endpoints.
The server must allow this website's address in `CORS_ORIGINS` in its `.env`.

## Screens

Login, Dashboard, Plants, Plant detail, Machine details (with camera), Reports (chart, table, CSV, Download PDF
through the print dialog), Alerts (search and filters), Plants & machines, Users, Settings (theme, limits).

## Responsive design

- Phones: menu drawer, single column, big touch targets, chart redrawn at the real width so text stays readable.
- Tablets and laptops: two-column grids, fixed sidebar from 1024 px.
- Monitors: content is centred with a maximum width and all sizes scale up at 1920 px, 2560 px and 3400 px.

Check it yourself with `python3 tools/shots.py out_dir` (needs `pip install playwright && playwright install chromium`
and a built `dist/`): it takes screenshots at 375, 768, 1280, 1920 and 2560 px and reports sideways scrolling.

## Publish

Push to `main`: the workflow in `.github/workflows/pages.yml` builds and deploys to GitHub Pages
(Settings, Pages, Source: GitHub Actions). Set the repository variable `VITE_API_URL` for live data.
Any static host works too, just upload `dist/`. The site uses hash links (`#/plants`), so no server rewrite rules are needed.

## Safety

The website only reads data. It never sends commands to a crusher, feeder or VFD.
