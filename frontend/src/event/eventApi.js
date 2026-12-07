// Same pattern as bookApi.js, but for /api/events (poster upload via FormData)
import { getAuthHeader, makeApiError, makeAuthApiError } from "../user/userFunctions";

const API_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api/events";

// Do not set Content-Type here: the browser sets it for FormData
async function request(url, options = {}, needsLogin = true) {
  const response = await fetch(url, {
    ...options,
    headers: { ...getAuthHeader() },
  });
  if (!response.ok) {
    throw needsLogin
      ? await makeAuthApiError(response, "Request failed.")
      : await makeApiError(response, "Request failed.");
  }
  return response.json().catch(function () { return {}; });
}

export function fetchAllEvents() { return request(API_URL, {}, false); }
export function fetchMyEvents() { return request(API_URL + "/mine"); }
export function createEvent(formData) { return request(API_URL, { method: "POST", body: formData }); }
export function updateEvent(id, formData) { return request(API_URL + "/" + id, { method: "PUT", body: formData }); }
export function deleteEvent(id) { return request(API_URL + "/" + id, { method: "DELETE" }); }
export function toggleEventInterest(id) { return request(API_URL + "/" + id + "/interest", { method: "POST" }); }