# JAW AI – Factory Live Website

React 18 + Vite + Tailwind CSS frontend for Nithil Innovations' live multi-plant
monitoring service. Light/yellow and dark/yellow themes. Source branch: main.

## Live only

Demo plants, sample alerts, mock charts and passwordless demo login were removed.
An actual AWS backend account is required to sign in. The site uses the existing
FastAPI jaw-ai-live backend, rather than creating another backend.

### Data and endpoints

- POST /api/auth/login: real login; no fake-password acceptance.
- /ws/app: authenticated 2-second multi-plant snapshots, online status, alerts.
- GET /api/live: current day/hour and week telemetry.
- GET /api/reports?start=YYYY-MM-DD&end=YYYY-MM-DD: historical readings.
- /ws/camera/{plantId}/{machineId}: selected camera stream.
- /api/admin/users, /api/admin/plants: admin list and supported registrations.

No front-end control commands are sent to machines. Offline and missing data
remain visibly unavailable, not replaced with fabricated values.

## Run on Windows CMD

    git clone https://github.com/ADhanaseelan/jaw_ai_website.git
    cd jaw_ai_website
    copy .env.example .env.local
    npm ci
    npm test
    npm run build
    npm run dev

Default API origin is https://13.204.243.60; set VITE_API_URL in .env.local
to the current browser-trusted HTTPS origin when DNS changes. Keep credentials,
keys and tokens out of Git.

## Publishing

Pushing to main runs tests and builds the site using GitHub Actions.
In Settings -> Pages, enable GitHub Actions as the publishing source.
Set repository variable VITE_API_URL to the AWS HTTPS origin.
The backend must explicitly allow the GitHub Pages Origin in LIVE_CORS_ORIGINS;
otherwise browser login and WebSocket calls will fail even if the build passes.

See docs/LIVE_BACKEND_SETUP.md for required AWS-side CORS, TLS and Pages setup.

## Known backend capability boundaries

The current production API supports registering plants/machines and managing
users. Existing plant/machine edit or deletion, photo upload and alert resolution
are not available as API operations. The frontend must not claim they succeeded.

## Production verification

Use browser DevTools -> Network -> WS -> /ws/app to confirm genuine snapshots;
ensure machine lastSeen is current. Connected server != online machines.
