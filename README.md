# ThermoWatch - IoT Thermal Control Dashboard

A lightweight static dashboard for thermal monitoring and device control. Uses a light theme with navy and orange accents, a left-side navigation, trend charts, alerts, and simple mock data.

## Run locally

Open `index.html` in a browser, or serve the folder via any static server.

Example using Python:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Features

- Dashboard KPIs, device list, and device details
- Temperature and humidity trend charts (Chart.js)
- Alerts & notifications with filter and toast popups
- Device configuration form (threshold and sample rate)
- Asset management grouped by zone
- Responsive layout and basic accessibility

## Theme

- Primary: Navy `#2a6bb0` gradient family
- Accent: Orange `#f97316`/`#fb923c`
- Light backgrounds and clear borders for a clean, airy feel

## Notes

- Data is mocked in `app.js` and updates every second.
- Threshold breaches generate alerts and toasts.
