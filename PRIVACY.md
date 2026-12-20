# Privacy Policy — Bookmark Exporter for NAVER Map

**Last updated:** 2026-12-20

Bookmark Exporter for NAVER Map does **not** collect, store externally, transmit, or sell any personal data or browsing information.

## How Data Is Handled

- **Local-only processing:** Bookmark data is captured in memory from NAVER Map JSON responses on `https://map.naver.com/*` and `https://pages.map.naver.com/*` strictly inside your active browser tab.
- **No external servers:** The extension makes zero network requests to third-party servers, contains no analytics or tracking scripts, and does not use remote code.
- **User-initiated downloads:** Exported CSV and KML files are generated locally in the browser and saved directly to your device only when you click an export button.
- **Temporary memory:** Captured bookmark data lives only in the current tab's memory and is cleared when you click **Clear Buffer**, reload, or close the tab.

## Permissions

- `activeTab` — Allows the popup to read captured bookmarks from the currently active NAVER Map tab when you open the extension.
- `downloads` — Allows saving the generated CSV or KML file to your device when you click an export button.
- `host_permissions` (`https://map.naver.com/*`, `https://pages.map.naver.com/*`) — Limits the content scripts to NAVER Map pages only.

## Disclaimer

This is an unofficial open-source extension and is not affiliated with, endorsed by, or sponsored by NAVER Corp.

## Contact

If you have questions about this privacy policy, please open an issue in the GitHub repository.
