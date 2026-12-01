// Logic for discussion posts, comments, replies, upvotes and reports
const discussionDatabase = require("./discussionDatabase");

// The logged-in student's id, or "" for visitors and admins (matches no one)
function viewerIdOf(req) {
  return req.auth && req.auth.role === "student" ? String(req.auth.id) : "";
}

// True only when the logged-in student owns the thing
function isOwner(req, ownerId) {
  return req.auth.role === "student" && String(ownerId) === String(req.auth.id);
}

function toPublicDiscussion(d) {
  return {
    discussion_id: d.discussion_id,
    Title: d.Title,
    Content: d.Content,
    Tags: d.Tags || "",
    Posted_by: d.Posted_by,
    Author_name: d.Author_name,
    Upvote_count: Number(d.Upvote_count),
    Comment_count: Number(d.Comment_count),
    Report_count: Number(d.Report_count),
    Upvoted_by_me: Number(d.Upvoted_by_me) > 0,
    created_at: String(d.created_at).slice(0, 16),
  };
}

function toPublicComment(c) {
  return {
    Comment_id: c.Comment_id,
    discussion_id: c.discussion_id,
    Parent_id: c.Parent_id,
    Content: c.Content,
    Commented_by: c.Commented_by,
    Author_name: c.Author_name,
    Upvote_count: Number(c.Upvote_count),
    Upvoted_by_me: Number(c.Upvoted_by_me) > 0,
    created_at: String(c.created_at).slice(0, 16),
  };
}

// "exam, CSE221 , help" -> "exam, CSE221, help" (max 5 tags, 30 characters each)
function cleanTags(text) {
  const tags = String(text || "").split(",").map(function (tag) { return tag.trim().slice(0, 30); }).filter(function (tag) { return tag !== ""; });
  return Array.from(new Set(tags)).slice(0, 5).join(", ");
}

function readDiscussionBody(body) {
  const Title = String(body.Title || "").trim();
  const Content = String(body.Content || "").trim();
  if (!Title || !Content) return { error: "Title and content are required." };
  if (Title.length > 200) return { error: "Title is too long (200 characters max)." };
  return { data: { Title, Content, Tags: cleanTags(body.Tags) } };
}

function onlyStudents(req, res, message) {
  if (req.auth.role !== "student") {
    res.status(403).json({ message });
    return false;
  }
  return true;
}

async function getAllDiscussions(req, res) {
  try {
    const rows = await discussionDatabase.getAllDiscussions(viewerIdOf(req));
    res.json(rows.map(toPublicDiscussion));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load discussions." });
  }
}

async function getMyDiscussions(req, res) {
  try {
    if (req.auth.role !== "student") return res.json([]);
    const rows = await discussionDatabase.getDiscussionsByUser(req.auth.id);
    res.json(rows.map(toPublicDiscussion));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load your discussions." });
  }
}

async function createDiscussion(req, res) {
  try {
    if (!onlyStudents(req, res, "Only students can post in the discussion.")) return;
    const { error, data } = readDiscussionBody(req.body);
    if (error) return res.status(400).json({ message: error });
    const id = await discussionDatabase.createDiscussion({ ...data, Posted_by: req.auth.id });
    res.status(201).json(toPublicDiscussion(await discussionDatabase.getDiscussionById(id, req.auth.id)));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not create the post." });
  }
}

async function updateDiscussion(req, res) {
  try {
    const discussion = await discussionDatabase.getDiscussionById(req.params.id, "");
    if (!discussion) return res.status(404).json({ message: "Post not found." });
    if (!isOwner(req, discussion.Posted_by)) return res.status(403).json({ message: "Only the owner can edit this post." });
    const { error, data } = readDiscussionBody(req.body);
    if (error) return res.status(400).json({ message: error });
    await discussionDatabase.updateDiscussion(req.params.id, data);
    res.json(toPublicDiscussion(await discussionDatabase.getDiscussionById(req.params.id, req.auth.id)));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update the post." });
  }
}

// Delete: owner or admin
async function deleteDiscussion(req, res) {
  try {
    const discussion = await discussionDatabase.getDiscussionById(req.params.id, "");
    if (!discussion) return res.status(404).json({ message: "Post not found." });
    if (req.auth.role !== "admin" && !isOwner(req, discussion.Posted_by)) {
      return res.status(403).json({ message: "Only the owner or an admin can delete this post." });
    }
    await discussionDatabase.deleteDiscussion(req.params.id); // comments, votes and reports go with it
    res.json({ message: "Post deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete the post." });
  }
}

// Upvote on, upvote off
async function toggleUpvote(req, res) {
  try {
    if (!onlyStudents(req, res, "Only students can upvote.")) return;
    const discussion = await discussionDatabase.getDiscussionById(req.params.id, "");
    if (!discussion) return res.status(404).json({ message: "Post not found." });
    if (await discussionDatabase.hasUpvoted(req.params.id, req.auth.id)) {
      await discussionDatabase.removeUpvote(req.params.id, req.auth.id);
    } else {
      await discussionDatabase.addUpvote(req.params.id, req.auth.id);
    }
    res.json(toPublicDiscussion(await discussionDatabase.getDiscussionById(req.params.id, req.auth.id)));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not save your upvote." });
  }
}

// Report an inappropriate post (one report per student per post)
async function reportDiscussion(req, res) {
  try {
    if (!onlyStudents(req, res, "Only students can report posts.")) return;
    const discussion = await discussionDatabase.getDiscussionById(req.params.id, "");
    if (!discussion) return res.status(404).json({ message: "Post not found." });
    if (isOwner(req, discussion.Posted_by)) return res.status(400).json({ message: "You cannot report your own post." });
    const reason = String(req.body.Reason || "").trim().slice(0, 255);
    await discussionDatabase.addReport(req.params.id, req.auth.id, reason);
    res.json({ message: "Thanks, an admin will review this post." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not send the report." });
  }
}

// ---------- comments and replies ----------

async function getComments(req, res) {
  try {
    const rows = await discussionDatabase.getComments(req.params.id, viewerIdOf(req));
    res.json(rows.map(toPublicComment));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load comments." });
  }
}

async function addComment(req, res) {
  try {
    if (!onlyStudents(req, res, "Only students can comment.")) return;
    const discussion = await discussionDatabase.getDiscussionById(req.params.id, "");
    if (!discussion) return res.status(404).json({ message: "Post not found." });
    const Content = String(req.body.Content || "").trim();
    if (!Content) return res.status(400).json({ message: "Write something first." });

    let parentId = null;
    if (req.body.Parent_id) {
      const parent = await discussionDatabase.getCommentById(req.body.Parent_id, "");
      if (!parent || String(parent.discussion_id) !== String(req.params.id)) {
        return res.status(400).json({ message: "The comment you are replying to was not found." });
      }
      parentId = parent.Comment_id;
    }
    await discussionDatabase.createComment({ discussion_id: req.params.id, Parent_id: parentId, Content, Commented_by: req.auth.id });
    res.status(201).json({ message: "Comment added." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not add the comment." });
  }
}

async function updateComment(req, res) {
  try {
    const comment = await discussionDatabase.getCommentById(req.params.commentId, "");
    if (!comment) return res.status(404).json({ message: "Comment not found." });
    if (!isOwner(req, comment.Commented_by)) return res.status(403).json({ message: "Only the owner can edit this comment." });
    const Content = String(req.body.Content || "").trim();
    if (!Content) return res.status(400).json({ message: "Comment cannot be empty." });
    await discussionDatabase.updateComment(req.params.commentId, Content);
    res.json({ message: "Comment updated." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update the comment." });
  }
}

// Delete: owner or admin (replies under it are removed too)
async function deleteComment(req, res) {
  try {
    const comment = await discussionDatabase.getCommentById(req.params.commentId, "");
    if (!comment) return res.status(404).json({ message: "Comment not found." });
    if (req.auth.role !== "admin" && !isOwner(req, comment.Commented_by)) {
      return res.status(403).json({ message: "Only the owner or an admin can delete this comment." });
    }
    await discussionDatabase.deleteComment(req.params.commentId);
    res.json({ message: "Comment deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete the comment." });
  }
}

async function toggleCommentUpvote(req, res) {
  try {
    if (!onlyStudents(req, res, "Only students can upvote.")) return;
    const comment = await discussionDatabase.getCommentById(req.params.commentId, "");
    if (!comment) return res.status(404).json({ message: "Comment not found." });
    if (await discussionDatabase.hasUpvotedComment(req.params.commentId, req.auth.id)) {
      await discussionDatabase.removeCommentUpvote(req.params.commentId, req.auth.id);
    } else {
      await discussionDatabase.addCommentUpvote(req.params.commentId, req.auth.id);
    }
    res.json({ message: "Saved." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not save your upvote." });
  }
}

module.exports = {
  getAllDiscussions, getMyDiscussions, createDiscussion, updateDiscussion, deleteDiscussion,
  toggleUpvote, reportDiscussion,
  getComments, addComment, updateComment, deleteComment, toggleCommentUpvote,
};