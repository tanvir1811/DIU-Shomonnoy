// Same pattern as bookApi.js, but for /api/alumni (photo upload via FormData)
import { getAuthHeader, makeAuthApiError } from "../user/userFunctions";

const API_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api/alumni";

// Every alumni route needs a login. Do not set Content-Type: the browser sets it for FormData.
async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...getAuthHeader() },
  });
  if (!response.ok) {
    throw await makeAuthApiError(response, "Request failed.");
  }
  return response.json().catch(function () { return {}; });
}

export function fetchAllAlumni() { return request(API_URL); }
export function fetchMyAlumniCard() { return request(API_URL + "/mine"); } // a card, or null
export function createAlumniCard(formData) { return request(API_URL, { method: "POST", body: formData }); }
export function updateAlumniCard(id, formData) { return request(API_URL + "/" + id, { method: "PUT", body: formData }); }
export function deleteAlumniCard(id) { return request(API_URL + "/" + id, { method: "DELETE" }); }