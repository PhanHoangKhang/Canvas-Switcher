
console.log("Canvas Switcher content script loaded");

const COURSE_REQUEST_TIMEOUT_MS = 30_000;

const hostname = window.location.hostname;
const isCanvasPage = hostname.endsWith(".instructure.com");

if (isCanvasPage) {
  console.log("Canvas detected:", hostname);
}

async function fetchCanvasData(endpoint: string) {
  const controller = new AbortController();

  const timeoutId = setTimeout(
    () => controller.abort(),
    COURSE_REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(
      `${window.location.origin}${endpoint}`,
      {
        credentials: "include",
        signal: controller.signal,
      },
    );

    if (response.redirected) {
      throw new Error("UNAUTHENTICATED");
    }

    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }

    const contentType = response.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      throw new Error("INVALID_RESPONSE");
    }

    const data = await response.json();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error && error.name === "AbortError"
          ? "Request timed out. Canvas took too long to respond. Please try again."
          : error instanceof Error
            ? error.message
            : "FAILED_TO_FETCH",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

chrome.runtime.onMessage.addListener(
  (message, _sender, sendResponse) => {
    console.log(
      "Content script received:",
      message.type,
    );

    // ==========================================
    // PING
    // ==========================================
    if (message.type === "PING") {
      sendResponse({
        success: true,
        message: "Content script alive",
      });

      return;
    }

    if (message.type === "CHECK_CANVAS_SESSION") {
      void fetchCanvasData("/api/v1/users/self").then((result) => {
        if (result.success) {
          sendResponse({ authenticated: true });
          return;
        }

        const error = result.error ?? "";
        if (/UNAUTHENTICATED|HTTP_401|HTTP_403|HTTP_404/.test(error)) {
          sendResponse({ authenticated: false });
          return;
        }

        sendResponse({ authenticated: null });
      });

      return true;
    }

    // ==========================================
    // GET COURSES
    // ==========================================
    if (message.type === "GET_COURSES") {
      if (!isCanvasPage) {
        sendResponse({
          success: false,
          error: "Not a Canvas page.",
        });

        return;
      }

      const coursesEndpoint = message.includeCompleted
        ? "/api/v1/courses?state[]=available&state[]=completed&per_page=100"
        : "/api/v1/courses?per_page=100";

      fetchCanvasData(coursesEndpoint)
        .then((result) => {
          if (!result.success) {
            sendResponse(result);
            return;
          }

          if (!Array.isArray(result.data)) {
            sendResponse({
              success: false,
              error: "INVALID_RESPONSE",
            });

            return;
          }

          sendResponse(result);
        });

      return true;
    }

    // ==========================================
    // FETCH GENERIC CANVAS API
    // ==========================================
    if (message.type === "FETCH_CANVAS_API") {
      const endpoint = message.endpoint as string;

      if (!isCanvasPage) {
        sendResponse({
          success: false,
          error: "Not a Canvas page.",
        });

        return;
      }

      if (
        !endpoint ||
        !endpoint.startsWith("/api/v1/")
      ) {
        sendResponse({
          success: false,
          error: "Invalid Canvas API endpoint.",
        });

        return;
      }

      fetchCanvasData(endpoint).then(sendResponse);

      return true;
    }
  },
);
