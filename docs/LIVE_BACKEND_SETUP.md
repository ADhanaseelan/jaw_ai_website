# Live AWS integration and deployment

This repository is the React frontend. It reuses the existing production FastAPI
service jaw-ai-live; no new backend is required or deployed by this repo.

## Data sources

- Login: POST /api/auth/login, returning token, user, role.
- Live telemetry: authenticated /ws/app snapshots, approximately every 2 seconds.
- Current reports: GET /api/live; history: GET /api/reports with start and end.
- Machine camera: /ws/camera/{plantId}/{machineId}.
- Admin: GET /api/admin/users, POST /api/admin/plants,
  POST /api/admin/plants/{pid}/machines, PATCH /api/admin/users/{username}.
- No fake sample data or simulated sensor values are used. Missing data is null.
- This site never sends commands to crushers, feeders or VFDs.

## Website configuration

Set the Vite environment variable VITE_API_URL to the browser-reachable
HTTPS API origin (no /api suffix). Example: https://13.204.243.60.
That IP is a temporary fallback in source; use a proper DNS name and
trusted TLS certificate in production. Do not disable HTTPS verification.

GitHub Pages repository variable:
Settings -> Secrets and variables -> Actions -> Variables -> VITE_API_URL.

## Allow the new website in the AWS backend

The FastAPI server reads LIVE_CORS_ORIGINS (exact comma-separated origins).
For the GitHub Pages address:
  https://adhanaseelan.github.io/jaw_ai_website/
add this ORIGIN to the AWS service configuration:
  https://adhanaseelan.github.io

Keep all existing allowed origins; do not replace origins for the other apps.
Never use wildcard *. Update the effective systemd service environment and
restart jaw-ai-live after backing up its configuration.

Check from a terminal:
  curl -i -X OPTIONS https://YOUR_BACKEND_HOST/api/auth/login \
    -H 'Origin: https://adhanaseelan.github.io' \
    -H 'Access-Control-Request-Method: POST' \
    -H 'Access-Control-Request-Headers: content-type'

Expect a successful preflight containing:
  access-control-allow-origin: https://adhanaseelan.github.io

HTTP 400 Disallowed CORS origin is a SERVER configuration problem.
TLS/certificate browser errors must be fixed with valid DNS/HTTPS.

## GitHub Pages

Repository Settings -> Pages -> Build and deployment -> GitHub Actions.
The workflow runs npm ci, npm test and npm run build before deployment.
Without enabling Pages, the build may pass but deployment fails with HTTP 404.

## Known API limits

The current AWS API does not expose machine/plant edit and delete endpoints,
plant photo upload or alert acknowledgement state. The UI must not simulate
these operations or claim unresolved alerts without such data.

## Verification

Confirm the page signs in with a REAL backend account.
Browser DevTools -> Network -> WS -> /ws/app -> Messages must show
new snapshot messages. Check state and lastSeen for each machine.
The server can be connected while all machines are offline.
