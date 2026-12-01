
interface CanvasMessageResponse {
  success: boolean;
  data?: unknown;
  error?: string;
}

type CanvasMessage = {
  type: "GET_COURSES";
} | {
  type: "FETCH_CANVAS_API";
  endpoint: string;
};

// INSTALLATION
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true,
  });
});

// CANVAS TAB HELPERS
function getCanvasTabs(): Promise<chrome.tabs.Tab[]> {
  return new Promise((resolve) => {
    chrome.tabs.query(
      { url: "https://*.instructure.com/*" },
      (tabs) => {
        chrome.tabs.query(
          {
            active: true,
            lastFocusedWindow: true,
            url: "https://*.instructure.com/*",
          },
          (activeCanvasTabs) => {
            const activeCanvasTab = activeCanvasTabs[0];

            const orderedTabs = activeCanvasTab
              ? [
                  activeCanvasTab,
                  ...tabs.filter(
                    (tab) => tab.id !== activeCanvasTab.id,
                  ),
                ]
              : tabs;

            resolve(orderedTabs);
          },
        );
      },
    );
  });
}

function sendMessageToTab(
  tabId: number,
  message: CanvasMessage,
): Promise<CanvasMessageResponse | null> {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(
      tabId,
      message,
      (response: CanvasMessageResponse | undefined) => {
        if (chrome.runtime.lastError) {
          resolve(null);
          return;
        }

        resolve(response ?? null);
      },
    );
  });
}

async function sendToCanvasWithFallback(
  message: CanvasMessage,
): Promise<CanvasMessageResponse> {
  const canvasTabs = await getCanvasTabs();

  if (canvasTabs.length === 0) {
    return {
      success: false,
      error: "No Canvas tab found. Please open Canvas first.",
    };
  }

  for (const canvasTab of canvasTabs) {
    if (!canvasTab.id) continue;

    const response = await sendMessageToTab(
      canvasTab.id,
      message,
    );

    if (response?.success) {
      return response;
    }
  }

  return {
    success: false,
    error:
      "Unable to communicate with Canvas. Reload Canvas and try again.",
  };
}

// URL VALIDATION
function isValidCanvasURL(url: unknown): url is string {
  if (typeof url !== "string") return false;

  try {
    const parsedURL = new URL(url);

    return (
      parsedURL.protocol === "https:" &&
      (
        parsedURL.hostname === "instructure.com" ||
        parsedURL.hostname.endsWith(".instructure.com")
      )
    );
  } catch {
    return false;
  }
}

// MESSAGE HANDLER
chrome.runtime.onMessage.addListener(
  (message, _sender, sendResponse) => {
    // GET COURSES
    if (message.type === "GET_COURSES") {
      sendToCanvasWithFallback({
        type: "GET_COURSES",
      }).then(sendResponse);

      return true;
    }

    // ==========================================
    // FETCH CANVAS API
    // ==========================================

    if (message.type === "FETCH_CANVAS_API") {
      if (
        typeof message.endpoint !== "string" ||
        !message.endpoint.startsWith("/api/v1/")
      ) {
        sendResponse({
          success: false,
          error: "Invalid Canvas API endpoint.",
        });

        return;
      }

      sendToCanvasWithFallback({
        type: "FETCH_CANVAS_API",
        endpoint: message.endpoint,
      }).then(sendResponse);

      return true;
    }

    // NAVIGATE CANVAS
    if (message.type === "NAVIGATE_CANVAS") {
      if (!isValidCanvasURL(message.url)) {
        sendResponse({
          success: false,
          error: "Invalid Canvas URL.",
        });

        return;
      }

      chrome.tabs.query(
        { active: true, currentWindow: true },
        (tabs) => {
          const activeTab = tabs[0];

          if (!activeTab?.id) {
            sendResponse({
              success: false,
              error: "Unable to find the active browser tab.",
            });

            return;
          }

          chrome.tabs.update(
            activeTab.id,
            { url: message.url },
            (updatedTab) => {
              if (chrome.runtime.lastError || !updatedTab?.id) {
                sendResponse({
                  success: false,
                  error:
                    chrome.runtime.lastError?.message ??
                    "Navigation failed.",
                });

                return;
              }

              sendResponse({
                success: true,
                tabId: updatedTab.id,
              });
            },
          );
        },
      );

      return true;
    }
  },
);

console.log("Canvas Switcher background service worker loaded");
