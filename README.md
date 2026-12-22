<p align="center">
  <img src="icons/logo.png" alt="NAVER Map Bookmark Exporter mascot" width="180" />
</p>

<h1 align="center">NAVER Map Bookmark Exporter</h1>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/bookmark-exporter-for-nav/kjekgombdcgbflojbfcckedkhknhoajk">
    <img src="https://img.shields.io/badge/Chrome%20Web%20Store-Install%20Extension-1a73e8?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Get it on the Chrome Web Store" />
  </a>
</p>

A lightweight Manifest V3 Chrome extension that exports saved locations from NAVER Map bookmark lists (including private lists when signed in and shared `naver.me` links) to **CSV** (UTF-8 with BOM for Google My Maps / Excel) or **KML** (for Google Earth / OsmAnd / Organic Maps).

Instead of scraping the DOM, the extension passively intercepts NAVER Map's JSON API responses (`fetch` and `XMLHttpRequest`) and extracts, validates, and deduplicates places from the captured payloads.

<p align="center">
  <img src=".assets/demo.png" alt="NAVER Map Bookmark Exporter demo" width="720" />
</p>

## Features

- Works on `https://map.naver.com/*` and `https://pages.map.naver.com/*`
- Passive JSON interception via a `MAIN`-world script (`interceptor.js`) and isolated-world bridge (`content.js`)
- Deduplicates saved places and validates WGS84 coordinates
- Exports **CSV** with UTF-8 BOM (preserving Hangul in Excel and Google My Maps)
- Exports **KML 2.2** with proper XML escaping and `longitude,latitude,0` coordinate order
- Includes a **Clear Buffer** button for switching between multiple lists without refreshing

## Browser Compatibility

This is a **Manifest V3** extension using `content_scripts` with `world: "MAIN"`:

| Browser | Supported | Notes |
| --- | --- | --- |
| **Google Chrome** | ✅ Yes | Recommended (tested) |
| **Microsoft Edge** | ✅ Yes | Load unpacked via `edge://extensions` |
| **Brave** | ✅ Yes | Load unpacked via `brave://extensions` |
| **Vivaldi / Opera / Arc** | ✅ Yes | Chromium-based; load unpacked via extensions page |
| **Firefox** | ⚠️ Not tested | Requires Firefox 128+ (`world: "MAIN"`) and minor manifest adjustments |
| **Safari** | ❌ No | Requires conversion via Xcode (`safari-web-extension-converter`) |

## Installation

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this repository folder.

## Usage

1. Open a NAVER Map bookmark list (or a `naver.me` link), refresh once so `document_start` hooks capture initial requests, and click the extension icon.
2. Verify the count of captured unique places. (For long lists, scroll down so paginated responses are also captured.)
3. Click **Export CSV** or **Export KML** to save the file.
4. Click **Clear Buffer** before switching to another list if you want a fresh export without reloading.

## Import into Google Maps

Google Maps doesn't import CSV/KML directly into standard saved lists, so use **Google My Maps**:

1. Open [Google My Maps](https://www.google.com/maps/d/) and click **Create a new map**.
2. In the left panel under **Untitled layer**, click **Import**.
3. Upload the exported `.csv` or `.kml` file:
   - **CSV:** When prompted to position your placemarks, select **Latitude** and **Longitude**. For marker titles, select **Name**.
   - **KML:** Pins, names, addresses, and memos import automatically.
4. Rename the map and layer if desired.
5. **View in Google Maps app/web:** Open Google Maps → **Saved** → **Maps** and select your imported map to view all pins.

## Troubleshooting

If **0 places** are detected:

1. Open DevTools (`F12` → **Network** → **Fetch/XHR**) on the bookmark list page.
2. Find the request returning the bookmark items and add a matching URL substring to `TARGET_SUBSTRINGS` in [interceptor.js](interceptor.js).
3. Inspect the response JSON keys and update the mapping in [popup.js](popup.js) if NAVER uses different field names than `px`/`py`/`name`.

## Privacy & Disclaimer

All processing happens locally in your browser—no data is collected, transmitted, or sold. See [PRIVACY.md](PRIVACY.md) for details.

This is an unofficial extension and is not affiliated with or endorsed by NAVER Corp.

## License

MIT
