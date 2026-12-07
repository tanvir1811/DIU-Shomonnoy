// Same pattern as noteApi.js, but for /api/cgpa (JSON bodies, login always required)
import { getAuthHeader, makeAuthApiError } from "../user/userFunctions";

const API_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api/cgpa";

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
  });
  if (!response.ok) {
    throw await makeAuthApiError(response, "Request failed.");
  }
  return response.json();
}

// Every call answers with { records: [...], summary: { cgpa, method, semesters, totalCredits } }
export function fetchMyCgpa() { return request(API_URL); }
export function addSgpa(values) { return request(API_URL, { method: "POST", body: JSON.stringify(values) }); }
export function updateSgpa(id, values) { return request(API_URL + "/" + id, { method: "PUT", body: JSON.stringify(values) }); }
export function deleteSgpa(id) { return request(API_URL + "/" + id, { method: "DELETE" }); }