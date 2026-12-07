// Same pattern as bookApi.js, but for /api/discussions (JSON bodies)
import { getAuthHeader, makeApiError, makeAuthApiError } from "../user/userFunctions";

const API_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api/discussions";

async function request(url, options = {}, needsLogin = true) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
  });
  if (!response.ok) {
    throw needsLogin
      ? await makeAuthApiError(response, "Request failed.")
      : await makeApiError(response, "Request failed.");
  }
  return response.json().catch(function () { return {}; });
}

function post(url, body) { return request(url, { method: "POST", body: JSON.stringify(body || {}) }); }

// Posts (browsing is public)
export function fetchAllDiscussions() { return request(API_URL, {}, false); }
export function fetchMyDiscussions() { return request(API_URL + "/mine"); }
export function createDiscussion(values) { return post(API_URL, values); }
export function updateDiscussion(id, values) { return request(API_URL + "/" + id, { method: "PUT", body: JSON.stringify(values) }); }
export function deleteDiscussion(id) { return request(API_URL + "/" + id, { method: "DELETE" }); }
export function toggleDiscussionUpvote(id) { return post(API_URL + "/" + id + "/upvote"); }
export function reportDiscussion(id, reason) { return post(API_URL + "/" + id + "/report", { Reason: reason }); }

// Comments and replies
export function fetchComments(id) { return request(API_URL + "/" + id + "/comments", {}, false); }
export function addComment(id, content, parentId) { return post(API_URL + "/" + id + "/comments", { Content: content, Parent_id: parentId || null }); }
export function updateComment(commentId, content) { return request(API_URL + "/comments/" + commentId, { method: "PUT", body: JSON.stringify({ Content: content }) }); }
export function deleteComment(commentId) { return request(API_URL + "/comments/" + commentId, { method: "DELETE" }); }
export function toggleCommentUpvote(commentId) { return post(API_URL + "/comments/" + commentId + "/upvote"); }