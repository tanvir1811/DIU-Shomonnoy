// Everything that talks to the discussion tables
const pool = require("../config/database");

// viewerId is the logged-in student's id ("" for visitors) so we can tell if THEY upvoted
const DISCUSSION_SELECT = `
  SELECT d.*, u.Name AS Author_name,
    (SELECT COUNT(*) FROM discussion_upvotes v WHERE v.discussion_id = d.discussion_id) AS Upvote_count,
    (SELECT COUNT(*) FROM discussion_comments c WHERE c.discussion_id = d.discussion_id) AS Comment_count,
    (SELECT COUNT(*) FROM discussion_reports r WHERE r.discussion_id = d.discussion_id) AS Report_count,
    (SELECT COUNT(*) FROM discussion_upvotes m WHERE m.discussion_id = d.discussion_id AND m.student_id = ?) AS Upvoted_by_me
  FROM discussions d
  JOIN users u ON u.student_id = d.Posted_by`;

async function getAllDiscussions(viewerId) {
  const [rows] = await pool.query(DISCUSSION_SELECT + " ORDER BY d.created_at DESC, d.discussion_id DESC", [viewerId]);
  return rows;
}

async function getDiscussionsByUser(userId) {
  const [rows] = await pool.query(
    DISCUSSION_SELECT + " WHERE d.Posted_by = ? ORDER BY d.created_at DESC, d.discussion_id DESC",
    [userId, userId]
  );
  return rows;
}

async function getDiscussionById(discussionId, viewerId) {
  const [rows] = await pool.query(DISCUSSION_SELECT + " WHERE d.discussion_id = ?", [viewerId, discussionId]);
  return rows[0] || null;
}

async function createDiscussion(d) {
  const [result] = await pool.query(
    "INSERT INTO discussions (Title, Content, Tags, Posted_by) VALUES (?, ?, ?, ?)",
    [d.Title, d.Content, d.Tags, d.Posted_by]
  );
  return result.insertId;
}

async function updateDiscussion(discussionId, d) {
  await pool.query("UPDATE discussions SET Title = ?, Content = ?, Tags = ? WHERE discussion_id = ?", [d.Title, d.Content, d.Tags, discussionId]);
}

async function deleteDiscussion(discussionId) {
  await pool.query("DELETE FROM discussions WHERE discussion_id = ?", [discussionId]);
}

// ---------- post upvotes ----------
async function hasUpvoted(discussionId, studentId) {
  const [rows] = await pool.query("SELECT 1 FROM discussion_upvotes WHERE discussion_id = ? AND student_id = ?", [discussionId, studentId]);
  return rows.length > 0;
}
async function addUpvote(discussionId, studentId) {
  await pool.query("INSERT IGNORE INTO discussion_upvotes (discussion_id, student_id) VALUES (?, ?)", [discussionId, studentId]);
}
async function removeUpvote(discussionId, studentId) {
  await pool.query("DELETE FROM discussion_upvotes WHERE discussion_id = ? AND student_id = ?", [discussionId, studentId]);
}

// ---------- reports ----------
async function addReport(discussionId, studentId, reason) {
  await pool.query(
    "INSERT IGNORE INTO discussion_reports (discussion_id, Reported_by, Reason) VALUES (?, ?, ?)",
    [discussionId, studentId, reason]
  );
}

// ---------- comments ----------
const COMMENT_SELECT = `
  SELECT c.*, u.Name AS Author_name,
    (SELECT COUNT(*) FROM comment_upvotes v WHERE v.Comment_id = c.Comment_id) AS Upvote_count,
    (SELECT COUNT(*) FROM comment_upvotes m WHERE m.Comment_id = c.Comment_id AND m.student_id = ?) AS Upvoted_by_me
  FROM discussion_comments c
  JOIN users u ON u.student_id = c.Commented_by`;

async function getComments(discussionId, viewerId) {
  const [rows] = await pool.query(
    COMMENT_SELECT + " WHERE c.discussion_id = ? ORDER BY c.created_at ASC, c.Comment_id ASC",
    [viewerId, discussionId]
  );
  return rows;
}

async function getCommentById(commentId, viewerId) {
  const [rows] = await pool.query(COMMENT_SELECT + " WHERE c.Comment_id = ?", [viewerId, commentId]);
  return rows[0] || null;
}

async function createComment(c) {
  const [result] = await pool.query(
    "INSERT INTO discussion_comments (discussion_id, Parent_id, Content, Commented_by) VALUES (?, ?, ?, ?)",
    [c.discussion_id, c.Parent_id, c.Content, c.Commented_by]
  );
  return result.insertId;
}

async function updateComment(commentId, content) {
  await pool.query("UPDATE discussion_comments SET Content = ? WHERE Comment_id = ?", [content, commentId]);
}

async function deleteComment(commentId) {
  await pool.query("DELETE FROM discussion_comments WHERE Comment_id = ?", [commentId]);
}

async function hasUpvotedComment(commentId, studentId) {
  const [rows] = await pool.query("SELECT 1 FROM comment_upvotes WHERE Comment_id = ? AND student_id = ?", [commentId, studentId]);
  return rows.length > 0;
}
async function addCommentUpvote(commentId, studentId) {
  await pool.query("INSERT IGNORE INTO comment_upvotes (Comment_id, student_id) VALUES (?, ?)", [commentId, studentId]);
}
async function removeCommentUpvote(commentId, studentId) {
  await pool.query("DELETE FROM comment_upvotes WHERE Comment_id = ? AND student_id = ?", [commentId, studentId]);
}

module.exports = {
  getAllDiscussions, getDiscussionsByUser, getDiscussionById, createDiscussion, updateDiscussion, deleteDiscussion,
  hasUpvoted, addUpvote, removeUpvote, addReport,
  getComments, getCommentById, createComment, updateComment, deleteComment,
  hasUpvotedComment, addCommentUpvote, removeCommentUpvote,
};