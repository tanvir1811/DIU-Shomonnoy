import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../community.css";
import { getLoggedInUser, isBackendError } from "../user/userFunctions";
import { filterDiscussions, getAllTags, getTagList, isDiscussionFormValid, isStudentOwner, canRemove, buildCommentTree } from "./discussionFunctions";
import {
  fetchAllDiscussions, fetchMyDiscussions, createDiscussion, updateDiscussion, deleteDiscussion,
  toggleDiscussionUpvote, reportDiscussion,
  fetchComments, addComment, updateComment, deleteComment, toggleCommentUpvote,
} from "./discussionApi";

const emptyForm = { Title: "", Content: "", Tags: "" };

// One comment with its replies underneath (calls itself for each reply)
function CommentNode({ node, depth, loggedInUser, actions }) {
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [editText, setEditText] = useState(node.Content);
  const isStudent = loggedInUser !== null && loggedInUser.role !== "admin";
  const isAdmin = loggedInUser !== null && loggedInUser.role === "admin";

  async function handleReplySubmit() {
    if (replyText.trim() === "") return;
    if (await actions.reply(node.Comment_id, replyText.trim())) {
      setReplyText("");
      setIsReplying(false);
    }
  }

  async function handleEditSave() {
    if (editText.trim() === "") return;
    if (await actions.edit(node.Comment_id, editText.trim())) {
      setIsEditing(false);
    }
  }

  return (
    <div className={"comment comment-depth-" + Math.min(depth, 3)}>
      <p className="muted"><strong>{node.Author_name}</strong> · {node.created_at}</p>
      {isEditing ? (
        <div>
          <textarea value={editText} onChange={function (event) { setEditText(event.target.value); }} />
          <div className="row-actions">
            <button className="btn btn-yellow" onClick={handleEditSave}>Save</button>
            <button className="btn" onClick={function () { setIsEditing(false); setEditText(node.Content); }}>Cancel</button>
          </div>
        </div>
      ) : (
        <p className="pre-text">{node.Content}</p>
      )}
      <div className="row-actions">
        <button className={node.Upvoted_by_me ? "btn btn-yellow" : "btn"} disabled={isAdmin} onClick={function () { actions.upvote(node.Comment_id); }}>
          ▲ {node.Upvote_count}
        </button>
        {!isAdmin && <button className="btn" onClick={function () { setIsReplying(!isReplying); }}>Reply</button>}
        {isStudentOwner(loggedInUser, node.Commented_by) && !isEditing && (
          <button className="btn" onClick={function () { setIsEditing(true); }}>Edit</button>
        )}
        {canRemove(loggedInUser, node.Commented_by) && (
          <button className="btn" onClick={function () { actions.remove(node.Comment_id); }}>Delete</button>
        )}
      </div>
      {isReplying && isStudent && (
        <div>
          <textarea placeholder="Write a reply" value={replyText} onChange={function (event) { setReplyText(event.target.value); }} />
          <div className="row-actions">
            <button className="btn btn-yellow" onClick={handleReplySubmit}>Send reply</button>
            <button className="btn" onClick={function () { setIsReplying(false); }}>Cancel</button>
          </div>
        </div>
      )}
      {node.replies.map(function (child) {
        return <CommentNode key={child.Comment_id} node={child} depth={depth + 1} loggedInUser={loggedInUser} actions={actions} />;
      })}
    </div>
  );
}

// The comments area under one post
function DiscussionThread({ discussion, loggedInUser, onProblem, onCountChange }) {
  const navigate = useNavigate();
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const isStudent = loggedInUser !== null && loggedInUser.role !== "admin";

  async function reload() {
    try {
      const data = await fetchComments(discussion.discussion_id);
      setComments(data);
      onCountChange(data.length);
    } catch (error) {
      onProblem(error, "Could not load comments.");
    }
    setIsLoading(false);
  }

  useEffect(function () { reload(); }, []);

  // Run one change, then reload the list. Returns true when it worked.
  async function run(apiCall) {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return false;
    }
    try {
      await apiCall();
      await reload();
      return true;
    } catch (error) {
      onProblem(error, "Something went wrong.");
      return false;
    }
  }

  const actions = {
    reply: function (parentId, text) { return run(function () { return addComment(discussion.discussion_id, text, parentId); }); },
    edit: function (commentId, text) { return run(function () { return updateComment(commentId, text); }); },
    upvote: function (commentId) { return run(function () { return toggleCommentUpvote(commentId); }); },
    remove: function (commentId) {
      if (!window.confirm("Delete this comment (and its replies)?")) return Promise.resolve(false);
      return run(function () { return deleteComment(commentId); });
    },
  };

  async function handleNewCommentSubmit() {
    if (newComment.trim() === "") return;
    if (await run(function () { return addComment(discussion.discussion_id, newComment.trim(), null); })) {
      setNewComment("");
    }
  }

  return (
    <div className="thread">
      {isLoading && <div className="spinner"></div>}
      {!isLoading && comments.length === 0 && <p className="muted">No comments yet. Be the first!</p>}
      {buildCommentTree(comments).map(function (node) {
        return <CommentNode key={node.Comment_id} node={node} depth={0} loggedInUser={loggedInUser} actions={actions} />;
      })}
      {isStudent && (
        <div>
          <textarea placeholder="Write a comment" value={newComment} onChange={function (event) { setNewComment(event.target.value); }} />
          <button className="btn btn-yellow" onClick={handleNewCommentSubmit}>Post comment</button>
        </div>
      )}
      {loggedInUser === null && <p className="muted">Log in to comment or reply.</p>}
    </div>
  );
}

// Discussion page: feed, search, topic tags, create / edit / delete, upvote, comments, report
export function DiscussionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loggedInUser = getLoggedInUser();
  const isStudent = loggedInUser !== null && loggedInUser.role !== "admin";
  // The dashboard can open this page with the form open ("Post a discussion") or only the user's posts ("My discussions")
  const openFormFromDashboard = Boolean(location.state && location.state.openForm && isStudent);
  const viewMineFromDashboard = Boolean(location.state && location.state.viewMine && isStudent);

  const [discussionList, setDiscussionList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [viewMode, setViewMode] = useState(viewMineFromDashboard ? "mine" : "all");
  const [isFormOpen, setIsFormOpen] = useState(openFormFromDashboard);
  const [editingId, setEditingId] = useState(null); // null = creating a new post
  const [discussionForm, setDiscussionForm] = useState(emptyForm);
  const [openThreadId, setOpenThreadId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);

  // Show a backend problem, or go to login if the session expired
  function showProblem(error, fallbackText) {
    if (isBackendError(error)) {
      if (error.status === 401) {
        navigate("/login", { state: { message: error.message } });
        return;
      }
      setStatusMessage(error.message);
    } else {
      setStatusMessage(fallbackText);
    }
    setIsStatusError(true);
  }

  function showOk(text) {
    setStatusMessage(text);
    setIsStatusError(false);
  }

  // Load posts when the page opens or when "All posts / My posts" changes
  useEffect(function () {
    async function loadDiscussions() {
      setIsLoading(true);
      try {
        setDiscussionList(viewMode === "mine" ? await fetchMyDiscussions() : await fetchAllDiscussions());
      } catch (error) {
        showProblem(error, "Could not load discussions. Please make sure the server is running.");
        setDiscussionList([]);
      }
      setIsLoading(false);
    }
    loadDiscussions();
  }, [viewMode]);

  function replaceDiscussion(updated) {
    setDiscussionList(discussionList.map(function (item) { return item.discussion_id === updated.discussion_id ? updated : item; }));
  }

  function handleNewPostClick() {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    if (isFormOpen && editingId === null) {
      setIsFormOpen(false);
      return;
    }
    setEditingId(null);
    setDiscussionForm(emptyForm);
    setIsFormOpen(true);
  }

  function handleEditClick(discussion) {
    setEditingId(discussion.discussion_id);
    setDiscussionForm({ Title: discussion.Title, Content: discussion.Content, Tags: discussion.Tags });
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleFormFieldChange(event) {
    setDiscussionForm({ ...discussionForm, [event.target.name]: event.target.value });
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (!isDiscussionFormValid(discussionForm)) {
      setStatusMessage("Please write a title and some content.");
      setIsStatusError(true);
      return;
    }
    try {
      if (editingId === null) {
        const created = await createDiscussion(discussionForm);
        setDiscussionList([created, ...discussionList]);
        showOk("Post published.");
      } else {
        replaceDiscussion(await updateDiscussion(editingId, discussionForm));
        showOk("Post updated.");
      }
      setIsFormOpen(false);
      setEditingId(null);
      setDiscussionForm(emptyForm);
    } catch (error) {
      showProblem(error, "Could not save the post. Please make sure the server is running.");
    }
  }

  async function handleDeleteClick(discussion) {
    if (!window.confirm("Delete this post and all its comments?")) return;
    try {
      await deleteDiscussion(discussion.discussion_id);
      setDiscussionList(discussionList.filter(function (item) { return item.discussion_id !== discussion.discussion_id; }));
      showOk("Post deleted.");
    } catch (error) {
      showProblem(error, "Could not delete the post.");
    }
  }

  async function handleUpvoteClick(discussion) {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    try {
      replaceDiscussion(await toggleDiscussionUpvote(discussion.discussion_id));
    } catch (error) {
      showProblem(error, "Could not save your upvote.");
    }
  }

  async function handleReportClick(discussion) {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    const reason = window.prompt("Why is this post inappropriate? (optional)");
    if (reason === null) return;
    try {
      const result = await reportDiscussion(discussion.discussion_id, reason);
      showOk(result.message || "Reported.");
    } catch (error) {
      showProblem(error, "Could not send the report.");
    }
  }

  function handleCountChange(discussionId, count) {
    setDiscussionList(function (list) {
      return list.map(function (item) { return item.discussion_id === discussionId ? { ...item, Comment_count: count } : item; });
    });
  }

  const visibleDiscussions = filterDiscussions(discussionList, searchText, selectedTag);

  return (
    <div>
      <h2>Discussion</h2>
      <div className="toolbar">
        <input placeholder="Search posts" value={searchText} onChange={function (event) { setSearchText(event.target.value); }} />
        <select value={selectedTag} onChange={function (event) { setSelectedTag(event.target.value); }}>
          <option value="">All topics</option>
          {getAllTags(discussionList).map(function (tag) { return <option key={tag}>{tag}</option>; })}
        </select>
        {isStudent && (
          <select value={viewMode} onChange={function (event) { setViewMode(event.target.value); }}>
            <option value="all">All posts</option>
            <option value="mine">My posts</option>
          </select>
        )}
        {(loggedInUser === null || isStudent) && (
          <button className="btn btn-yellow" onClick={handleNewPostClick}>New post</button>
        )}
      </div>
      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}

      {isFormOpen && (
        <form className="form-box fade-in" onSubmit={handleFormSubmit}>
          <label>Title</label>
          <input name="Title" placeholder="What do you want to ask or share?" value={discussionForm.Title} onChange={handleFormFieldChange} />
          <label>Content</label>
          <textarea name="Content" placeholder="Explain in detail" value={discussionForm.Content} onChange={handleFormFieldChange} />
          <label>Topic tags (comma separated, max 5)</label>
          <input name="Tags" placeholder="CSE221, exam, help" value={discussionForm.Tags} onChange={handleFormFieldChange} />
          <br /><br />
          <button className="btn">{editingId === null ? "Publish" : "Save changes"}</button>
        </form>
      )}

      {isLoading && <div className="spinner"></div>}
      {!isLoading && visibleDiscussions.length === 0 && <p className="message-empty">No posts found. Try another search or start a new one.</p>}

      <div className="discussion-list">
        {visibleDiscussions.map(function (discussion) {
          const isThreadOpen = openThreadId === discussion.discussion_id;
          return (
            <div className="card" key={discussion.discussion_id}>
              <h3>{discussion.Title}</h3>
              {getTagList(discussion.Tags).map(function (tag) { return <span className="tag" key={tag}>{tag}</span>; })}
              <p className="pre-text">{discussion.Content}</p>
              <p className="muted">By {discussion.Author_name} · {discussion.created_at}</p>
              <div className="row-actions">
                <button className={discussion.Upvoted_by_me ? "btn btn-yellow" : "btn"} disabled={loggedInUser !== null && loggedInUser.role === "admin"} onClick={function () { handleUpvoteClick(discussion); }}>
                  ▲ {discussion.Upvote_count}
                </button>
                <button className="btn" onClick={function () { setOpenThreadId(isThreadOpen ? null : discussion.discussion_id); }}>
                  {isThreadOpen ? "Hide comments" : "Comments (" + discussion.Comment_count + ")"}
                </button>
                {isStudentOwner(loggedInUser, discussion.Posted_by) && (
                  <button className="btn" onClick={function () { handleEditClick(discussion); }}>Edit</button>
                )}
                {canRemove(loggedInUser, discussion.Posted_by) && (
                  <button className="btn" onClick={function () { handleDeleteClick(discussion); }}>Delete</button>
                )}
                {!isStudentOwner(loggedInUser, discussion.Posted_by) && (loggedInUser === null || isStudent) && (
                  <button className="btn" onClick={function () { handleReportClick(discussion); }}>Report</button>
                )}
              </div>
              {isThreadOpen && (
                <DiscussionThread
                  discussion={discussion}
                  loggedInUser={loggedInUser}
                  onProblem={showProblem}
                  onCountChange={function (count) { handleCountChange(discussion.discussion_id, count); }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}