(() => {
  const MESSAGE_TYPE = "NAVER_BOOKMARKS_DATA";

  if (!Array.isArray(window.__naverBookmarks)) {
    window.__naverBookmarks = [];
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window) {
      return;
    }
    if (event.data?.type !== MESSAGE_TYPE) {
      return;
    }
    window.__naverBookmarks.push(event.data);
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== "object") {
      return false;
    }

    if (message.type === "GET_BOOKMARKS") {
      sendResponse({ captures: window.__naverBookmarks });
      return false;
    }

    if (message.type === "CLEAR_BOOKMARKS") {
      window.__naverBookmarks = [];
      sendResponse({ ok: true, count: 0 });
      return false;
    }

    return false;
  });
})();
