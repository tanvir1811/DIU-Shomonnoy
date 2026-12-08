import React from "react";

// Reported posts come first so the admin sees them straight away
export function DiscussionsTab({ discussionList, onDelete }) {
  return (
    <div className="grid">
      {discussionList.length === 0 && <p className="message-empty">No discussion posts to review.</p>}
      {[...discussionList].sort(function (a, b) { return b.Report_count - a.Report_count; }).map(function (post) {
        return (
          <div className="card" key={post.discussion_id}>
            <h3>{post.Title}</h3>
            {post.Report_count > 0 && <span className="tag">⚠ {post.Report_count} report{post.Report_count > 1 ? "s" : ""}</span>}
            <p className="pre-text">{post.Content}</p>
            <p className="muted">By {post.Author_name} · {post.created_at} · {post.Comment_count} comments</p>
            <button className="btn btn-danger" onClick={function () { onDelete(post.discussion_id); }}>Remove post</button>
          </div>
        );
      })}
    </div>
  );
}