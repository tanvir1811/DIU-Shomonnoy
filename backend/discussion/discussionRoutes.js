// Connects the frontend's discussionApi.js to the backend  ->  /api/discussions/...
const express = require("express");
const { requireLogin, optionalLogin } = require("../middleware/auth");
const discussionFunctions = require("./discussionFunctions");

const router = express.Router();

// Browsing is public (optionalLogin only adds "did I upvote this")
router.get("/", optionalLogin, discussionFunctions.getAllDiscussions);
router.get("/mine", requireLogin, discussionFunctions.getMyDiscussions); // must stay above the /:id routes
router.post("/", requireLogin, discussionFunctions.createDiscussion);

// Comments and replies
router.put("/comments/:commentId", requireLogin, discussionFunctions.updateComment);
router.delete("/comments/:commentId", requireLogin, discussionFunctions.deleteComment);
router.post("/comments/:commentId/upvote", requireLogin, discussionFunctions.toggleCommentUpvote);
router.get("/:id/comments", optionalLogin, discussionFunctions.getComments);
router.post("/:id/comments", requireLogin, discussionFunctions.addComment);

// Posts
router.put("/:id", requireLogin, discussionFunctions.updateDiscussion);       // owner only
router.delete("/:id", requireLogin, discussionFunctions.deleteDiscussion);    // owner or admin
router.post("/:id/upvote", requireLogin, discussionFunctions.toggleUpvote);
router.post("/:id/report", requireLogin, discussionFunctions.reportDiscussion);

module.exports = router;