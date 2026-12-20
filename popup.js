(() => {
  const statusEl = document.getElementById("status");
  const exportCsvBtn = document.getElementById("export-csv");
  const exportKmlBtn = document.getElementById("export-kml");
  const clearBufferBtn = document.getElementById("clear-buffer");

  let activeTabId = null;
  let capturedPlaces = [];

  function setStatus(message, variant = "") {
    statusEl.textContent = message;
    statusEl.className = variant ? `status ${variant}` : "status";
  }

  function updateButtons(hasPlaces, hasCaptures) {
    exportCsvBtn.disabled = !hasPlaces;
    exportKmlBtn.disabled = !hasPlaces;
    clearBufferBtn.disabled = !hasCaptures;
  }

  function parseCoordinate(value) {
    if (typeof value === "number") {
      return Number.isFinite(value) ? value : Number.NaN;
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) {
        return Number.NaN;
      }
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : Number.NaN;
    }
    return Number.NaN;
  }

  function normalizeText(value) {
    if (typeof value === "string") {
      return value.trim();
    }
    return "";
  }

  function isValidWgs84(lat, lng) {
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }

  function extractPlacesFromCaptures(captures) {
    const placesByKey = new Map();
    const visited = new WeakSet();

    function visit(node) {
      if (!node || typeof node !== "object") {
        return;
      }
      if (visited.has(node)) {
        return;
      }
      visited.add(node);

      if (Array.isArray(node)) {
        for (const item of node) {
          visit(item);
        }
        return;
      }

      const rawLat = node.py ?? node.lat ?? node.latitude;
      const rawLng = node.px ?? node.lng ?? node.longitude;
      const rawName = node.name ?? node.title ?? node.displayName;

      if (rawLat !== undefined && rawLng !== undefined && rawName !== undefined) {
        const lat = parseCoordinate(rawLat);
        const lng = parseCoordinate(rawLng);
        const name = normalizeText(rawName);

        if (name && isValidWgs84(lat, lng)) {
          const address = normalizeText(node.address ?? node.roadAddress ?? "");
          const memo = normalizeText(node.memo ?? node.description ?? "");
          const key = `${name}|${lat.toFixed(6)}|${lng.toFixed(6)}`;

          if (!placesByKey.has(key)) {
            placesByKey.set(key, { name, address, lat, lng, memo });
          } else {
            const existing = placesByKey.get(key);
            if (!existing.address && address) {
              existing.address = address;
            }
            if (!existing.memo && memo) {
              existing.memo = memo;
            }
          }
        }
      }

      for (const value of Object.values(node)) {
        if (value && typeof value === "object") {
          visit(value);
        }
      }
    }

    for (const capture of captures) {
      if (capture && typeof capture === "object" && "data" in capture) {
        visit(capture.data);
      } else {
        visit(capture);
      }
    }

    return Array.from(placesByKey.values());
  }

  function escapeCsvField(value) {
    const str = String(value ?? "");
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function buildCsv(places) {
    const header = ["Name", "Address", "Latitude", "Longitude", "Memo"].join(",");
    const rows = places.map((place) =>
      [place.name, place.address, place.lat, place.lng, place.memo]
        .map(escapeCsvField)
        .join(",")
    );
    return `\uFEFF${[header, ...rows].join("\r\n")}`;
  }

  function escapeXml(value) {
    return String(value ?? "")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
      .replace(/\r\n?/g, "\n")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function formatCoord(value) {
    return value.toFixed(7).replace(/\.?0+$/, "");
  }

  function buildKml(places) {
    const placemarks = places
      .map((place) => {
        const descriptionParts = [];
        if (place.address) {
          descriptionParts.push(place.address);
        }
        if (place.memo) {
          descriptionParts.push(place.memo);
        }
        const description = descriptionParts.join("\n");

        return [
          "    <Placemark>",
          `      <name>${escapeXml(place.name)}</name>`,
          description ? `      <description>${escapeXml(description)}</description>` : "",
          "      <Point>",
          `        <coordinates>${formatCoord(place.lng)},${formatCoord(place.lat)},0</coordinates>`,
          "      </Point>",
          "    </Placemark>"
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n");

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<kml xmlns="http://www.opengis.net/kml/2.2">',
      "  <Document>",
      "    <name>NAVER Map Bookmarks</name>",
      placemarks,
      "  </Document>",
      "</kml>"
    ].join("\n");
  }

  function triggerDownload(content, mimeType, filename) {
    const blob = new Blob([content], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);

    chrome.downloads.download(
      {
        url: objectUrl,
        filename,
        saveAs: true
      },
      () => {
        if (chrome.runtime.lastError) {
          setStatus(`Download failed: ${chrome.runtime.lastError.message}`, "error");
        }
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    );
  }

  function loadBookmarks() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== "number") {
        setStatus("No active tab found.", "error");
        updateButtons(false, false);
        return;
      }

      activeTabId = tab.id;
      const url = tab.url || "";
      const isNaverMap =
        url.startsWith("https://map.naver.com/") ||
        url.startsWith("https://pages.map.naver.com/");

      if (!isNaverMap) {
        setStatus("Open a NAVER Map bookmark list and refresh the page.");
        updateButtons(false, false);
        return;
      }

      chrome.tabs.sendMessage(activeTabId, { type: "GET_BOOKMARKS" }, (response) => {
        if (chrome.runtime.lastError) {
          setStatus("Refresh the NAVER Map page once to start capturing bookmarks.");
          updateButtons(false, false);
          return;
        }

        const captures = Array.isArray(response?.captures) ? response.captures : [];
        capturedPlaces = extractPlacesFromCaptures(captures);

        if (capturedPlaces.length > 0) {
          const label = capturedPlaces.length === 1 ? "place" : "places";
          setStatus(`Captured ${capturedPlaces.length} unique ${label}. Ready to export.`, "ready");
          updateButtons(true, captures.length > 0);
        } else if (captures.length > 0) {
          setStatus(
            `Captured ${captures.length} response(s), but 0 valid places matched.`
          );
          updateButtons(false, true);
        } else {
          setStatus("No bookmarks captured yet. Open a list and refresh the page.");
          updateButtons(false, false);
        }
      });
    });
  }

  exportCsvBtn.addEventListener("click", () => {
    if (capturedPlaces.length === 0) {
      return;
    }
    const csv = buildCsv(capturedPlaces);
    triggerDownload(csv, "text/csv;charset=utf-8", "naver-map-bookmarks.csv");
  });

  exportKmlBtn.addEventListener("click", () => {
    if (capturedPlaces.length === 0) {
      return;
    }
    const kml = buildKml(capturedPlaces);
    triggerDownload(
      kml,
      "application/vnd.google-earth.kml+xml;charset=utf-8",
      "naver-map-bookmarks.kml"
    );
  });

  clearBufferBtn.addEventListener("click", () => {
    if (activeTabId === null) {
      return;
    }
    chrome.tabs.sendMessage(activeTabId, { type: "CLEAR_BOOKMARKS" }, () => {
      if (chrome.runtime.lastError) {
        setStatus("Could not clear buffer. Refresh the page and try again.", "error");
        return;
      }
      capturedPlaces = [];
      setStatus("Buffer cleared. Open a bookmark list and refresh or scroll.");
      updateButtons(false, false);
    });
  });

  loadBookmarks();
})();
