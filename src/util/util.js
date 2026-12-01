import { useRef, useEffect } from "react";
import { accountApi } from "./accountApi";

// Compatibility wrapper for existing Account-era callers. Authentication is
// provided only by the opaque in-memory Account session handle.
export async function apiRequest(path, method = "GET", data) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const apiPath = normalized.startsWith("/api/") ? normalized : `/api/${normalized.replace(/^\//, "")}`;
  try {
    const response = await accountApi(apiPath, data, method);
    return response.data !== undefined ? response.data : response;
  } catch (error) {
    throw new CustomError(error.code || "request_failed", error.message);
  }
}

// Make an API request to any external URL
export function apiRequestExternal(url, method = "GET", data) {
  return fetch(url, {
    method: method,
    headers: {
      accept: "application/json",
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  }).then((response) => response.json());
}

// Create an Error with custom message and code
export function CustomError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

// Hook that returns previous value of state
export function usePrevious(state) {
  const ref = useRef();
  useEffect(() => {
    ref.current = state;
  });
  return ref.current;
}
