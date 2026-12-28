# Online English Classes — Frontend

Static site (plain HTML/CSS/JS, no build step) for booking one-to-one
online English classes: sign up, sign in, pick a 55-minute slot, pay €30
via Stripe Checkout, see your bookings.

## Configure

Set the backend address in `config.js` (`window.API_BASE_URL`) — that's the
only configuration. Locally it points at `http://127.0.0.1:8000`.

## Run locally

```bash
python3 -m http.server 8001
```

Then open http://127.0.0.1:8001 (with the backend running on port 8000).

## Deploy

Any static host works. GitHub Pages: repo Settings → Pages → deploy from
`main` branch, root folder. Then set `config.js` to the deployed backend
URL and set the backend's `FRONTEND_URL` env var to this site's URL so
Stripe returns users here after payment.
