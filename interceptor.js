(() => {
  const TARGET_SUBSTRINGS = ["bookmark", "folder", "share", "myplace"];
  const MESSAGE_TYPE = "NAVER_BOOKMARKS_DATA";

  function shouldCapture(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl) {
      return false;
    }
    const lowerUrl = rawUrl.toLowerCase();
    return TARGET_SUBSTRINGS.some((substring) => lowerUrl.includes(substring));
  }

  function emitCapture(url, data) {
    if (data === null || data === undefined || typeof data !== "object") {
      return;
    }
    window.postMessage(
      {
        type: MESSAGE_TYPE,
        url,
        data
      },
      window.location.origin
    );
  }

  function resolveFetchUrl(input) {
    if (typeof input === "string") {
      return input;
    }
    if (input instanceof URL) {
      return input.href;
    }
    if (input && typeof input.url === "string") {
      return input.url;
    }
    return "";
  }

  if (typeof window.fetch === "function") {
    const originalFetch = window.fetch;

    window.fetch = function (...args) {
      const url = resolveFetchUrl(args[0]);
      const responsePromise = originalFetch.apply(this, args);

      if (shouldCapture(url)) {
        responsePromise
          .then((response) => {
            try {
              if (!response || typeof response.clone !== "function") {
                return;
              }
              response
                .clone()
                .json()
                .then((data) => {
                  try {
                    emitCapture(url, data);
                  } catch {
                    // Ignore postMessage failures
                  }
                })
                .catch(() => {
                  // Ignore non-JSON or unreadable bodies
                });
            } catch {
              // Never interfere with the original response
            }
          })
          .catch(() => {
            // Leave network errors to the original caller
          });
      }

      return responsePromise;
    };
  }

  if (typeof window.XMLHttpRequest === "function") {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      try {
        this.__naverBookmarksUrl =
          typeof url === "string" ? url : url instanceof URL ? url.href : "";
      } catch {
        this.__naverBookmarksUrl = "";
      }
      return originalOpen.call(this, method, url, ...rest);
    };

    XMLHttpRequest.prototype.send = function (...args) {
      try {
        const url = this.__naverBookmarksUrl || "";
        if (shouldCapture(url)) {
          this.addEventListener(
            "load",
            function () {
              try {
                if (this.status < 200 || this.status >= 300) {
                  return;
                }
                if (this.responseType === "json") {
                  emitCapture(url, this.response);
                } else if (this.responseType === "" || this.responseType === "text") {
                  if (typeof this.responseText === "string" && this.responseText.trim()) {
                    const parsed = JSON.parse(this.responseText);
                    emitCapture(url, parsed);
                  }
                }
              } catch {
                // Ignore non-JSON responses or parsing errors
              }
            },
            { once: true }
          );
        }
      } catch {
        // Never break XHR sending
      }
      return originalSend.apply(this, args);
    };
  }
})();
