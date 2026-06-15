# Leaflet.LightningStrikes

A Leaflet plugin that displays lightning strike data from IPMA (Instituto Português do Mar e da Atmosfera) with an interactive time‑slider. It fetches the last 24 hours of strike data (GeoJSON) and groups them into user‑definable time intervals (e.g., 30 minutes). You can play through the intervals, adjust marker opacity, and use custom icons for cloud‑to‑cloud and cloud‑to‑ground strikes.

This plugin is based on the original [Leaflet.Rainviewer](https://github.com/mwasil/Leaflet.Rainviewer) by mwasil.

## Features

- Displays lightning strikes from the official IPMA API (`dea_last_24h.geojson`).
- Groups strikes into time slots (configurable step, default 30 minutes) over the last 24 hours.
- Provides a control panel with play/pause, previous/next, and a timeline slider.
- Adjustable marker opacity.
- Customisable icons for intra‑cloud (cloud‑to‑cloud) and cloud‑to‑ground strikes.
- Lightweight and easy to integrate.

## Dependencies

- [Leaflet](https://leafletjs.com/) (tested with 1.9.4)

### Direct download

Download `leaflet.lightningstrikes.js` and `leaflet.lightningstrikes.css` and include them in your HTML after Leaflet:

```html
<link rel="stylesheet" href="path/to/leaflet.lightningstrikes.css" />
<script src="path/to/leaflet.lightningstrikes.js"></script>
```

### Via CDN

Example using jsDelivr (replace `USER/REPO` with your GitHub username and repository name):

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/PedroVenancio/Leaflet.LightningStrikes/leaflet.lightningstrikes.css" />
<script src="https://cdn.jsdelivr.net/gh/PedroVenancio/Leaflet.LightningStrikes/leaflet.lightningstrikes.js"></script>
```

## Usage

Create a Leaflet map, then add the control with your custom icons (optional):

```javascript
var map = L.map('map').setView([39.5, -8.0], 6);

// Add a basemap (e.g., OpenStreetMap)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Add the lightning strikes control
L.control.lightningStrikes({
    position: 'bottomleft',
    iconIntraUrl: 'path/to/intra-cloud-icon.png',
    iconIntraSize: [12, 12],
    iconSoloUrl: 'path/to/cloud-ground-icon.png',
    iconSoloSize: [12, 12],
    timeStepMinutes: 30,
    maxHistoryHours: 24,
    markerOpacity: 0.9,
    buttonTitle: 'Show lightning strikes'
}).addTo(map);
```

If you don't provide custom icons, the default Leaflet blue marker will be used.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `position` | string | `'bottomleft'` | Leaflet control position (`'topleft'`, `'topright'`, `'bottomleft'`, `'bottomright'`). |
| `nextButtonText` | string | `'>'` | Text for the "next" button. |
| `playStopButtonText` | string | `'Play/Stop'` | Text for the play/stop button. |
| `prevButtonText` | string | `'<'` | Text for the "previous" button. |
| `positionSliderLabelText` | string | `'Interval:'` | Label for the timeline slider. |
| `opacitySliderLabelText` | string | `'Opacity:'` | Label for the opacity slider. |
| `animationInterval` | number | `500` | Time between frames in milliseconds. |
| `markerOpacity` | number | `0.9` | Opacity of the markers (0-1). |
| `apiUrl` | string | `'https://api.ipma.pt/public-data/dea/dea_last_24h.geojson'` | URL of the GeoJSON lightning data. |
| `timeStepMinutes` | number | `30` | Length of each time interval (in minutes). |
| `maxHistoryHours` | number | `24` | Total history length (in hours). Slots = `(maxHistoryHours * 60) / timeStepMinutes`. |
| `iconIntraUrl` | string | `null` | URL to the icon for intra‑cloud (cloud‑to‑cloud) strikes. |
| `iconIntraSize` | array | `[12,12]` | Size of the intra‑cloud icon `[width, height]`. |
| `iconIntraAnchor` | array | `[6,6]` | Anchor point of the intra‑cloud icon `[x, y]`. |
| `iconIntraPopupAnchor` | array | `[-3,-5]` | Popup anchor relative to the intra‑cloud icon. |
| `iconSoloUrl` | string | `null` | URL to the icon for cloud‑to‑ground strikes. |
| `iconSoloSize` | array | `[12,12]` | Size of the cloud‑to‑ground icon. |
| `iconSoloAnchor` | array | `[6,6]` | Anchor point of the cloud‑to‑ground icon. |
| `iconSoloPopupAnchor` | array | `[-3,-5]` | Popup anchor relative to the cloud‑to‑ground icon. |
| `attribution` | string | `'&copy; IPMA'` | Attribution text. |
| `buttonTitle` | string | `'Show lightning strikes'` | Tooltip for the control button. |

## How it works

1. When the button is clicked, the plugin fetches the GeoJSON data from the IPMA API (last 24 hours).
2. It generates time slots from `now - maxHistoryHours` up to `now`, rounded down to the nearest `timeStepMinutes` boundary.
3. The data is filtered for each slot (strikes whose timestamp falls inside the slot).
4. Markers are created using the provided icons (or default markers) and added to a `L.layerGroup`.
5. The timeline slider lets the user select a slot; the play button animates through slots.

All times are handled in **UTC** (the API returns times in UTC).

## Customization

- **Icons**: Provide your own PNG images via the `iconIntraUrl` and `iconSoloUrl` options.
- **Time range**: Modify `maxHistoryHours` and `timeStepMinutes` to suit your needs (e.g., 12 hours with 15‑minute steps).
- **Popup/tooltip content**: You can override the `bindPopup` and `bindTooltip` calls in the source code if you need different formatting.

## Credits

- Based on the [Leaflet.Rainviewer](https://github.com/mwasil/Leaflet.Rainviewer) plugin by mwasil.
- Lightning data provided by [IPMA](https://www.ipma.pt/).

## License

MIT License. See [LICENSE](LICENSE) file for details.