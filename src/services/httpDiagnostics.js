import axios from "axios";

let diagnosticsInstalled = false;

function getSafeEndpoint(url, baseURL) {
  try {
    const parsedUrl = new URL(url, baseURL || window.location.origin);
    const safePath = parsedUrl.pathname
      .replace(/\/(?:[a-f\d]{24}|\d+)(?=\/|$)/gi, "/:id")
      .replace(/\/[^/]*@[^/]+(?=\/|$)/g, "/:value");
    return `${parsedUrl.origin}${safePath}`;
  } catch {
    return "unknown";
  }
}

export function sanitizeResponseMessage(value, fallback = "Request failed") {
  if (typeof value !== "string" || !value.trim()) {
    return fallback;
  }

  return value
    .replace(/\beyJ[\w-]*\.[\w-]+\.[\w-]+\b/g, "[redacted token]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(
      /\b(api[\s_-]?key|token|password|authorization)\b\s*[:=]\s*\S+/gi,
      "$1=[redacted]"
    )
    .replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      "[redacted email]"
    )
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[redacted phone]")
    .slice(0, 200);
}

export function logHttpFailure({ method, url, baseURL, status, responseMessage }) {
  console.error("Eventora HTTP request failed:", {
    method: String(method || "GET").toUpperCase(),
    endpoint: getSafeEndpoint(url, baseURL),
    status: Number.isInteger(status) ? status : null,
    responseMessage: sanitizeResponseMessage(
      responseMessage,
      status ? `HTTP ${status}` : "Network request failed"
    ),
  });
}

export function installHttpDiagnostics() {
  if (diagnosticsInstalled) {
    return;
  }
  diagnosticsInstalled = true;

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const request = error?.config;
      if (request && error.code !== "ERR_CANCELED") {
        const responseMessage =
          error.response?.data?.message ||
          error.response?.statusText ||
          error.message;
        logHttpFailure({
          method: request.method,
          url: request.url,
          baseURL: request.baseURL,
          status: error.response?.status,
          responseMessage,
        });
      }

      return Promise.reject(error);
    }
  );

  window.addEventListener(
    "error",
    (event) => {
      const resource = event.target;
      if (
        !(resource instanceof HTMLImageElement) &&
        !(resource instanceof HTMLScriptElement) &&
        !(resource instanceof HTMLLinkElement)
      ) {
        return;
      }

      const url =
        resource.currentSrc ||
        resource.src ||
        resource.href ||
        "";
      logHttpFailure({
        method: "GET",
        url,
        status: null,
        responseMessage:
          "Browser resource load failed; inspect Network for the HTTP status.",
      });
    },
    true
  );
}
