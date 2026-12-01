// "exam, CSE221" -> ["exam", "CSE221"]
export function getTagList(tagsText) {
  return String(tagsText || "").split(",").map(function (tag) { return tag.trim(); }).filter(function (tag) { return tag !== ""; });
}

// Every different tag used in the list (for the tag filter dropdown)
export function getAllTags(discussionList) {
  const tags = new Set();
  discussionList.forEach(function (discussion) {
    getTagList(discussion.Tags).forEach(function (tag) { tags.add(tag); });
  });
  return Array.from(tags).sort();
}

// Keep only the posts that match the search text and the chosen tag (empty = any)
export function filterDiscussions(discussionList, searchText, selectedTag) {
  const lowerSearchText = searchText.toLowerCase();
  return discussionList.filter(function (discussion) {
    const titleMatches = String(discussion.Title || "").toLowerCase().includes(lowerSearchText);
    const contentMatches = String(discussion.Content || "").toLowerCase().includes(lowerSearchText);
    const tagMatches = selectedTag === "" || getTagList(discussion.Tags).includes(selectedTag);
    return (titleMatches || contentMatches) && tagMatches;
  });
}

// Check that the post form has all required values
export function isDiscussionFormValid(discussionForm) {
  return discussionForm.Title.trim() !== "" && discussionForm.Content.trim() !== "";
}

// True only when the logged-in student owns the post or comment
export function isStudentOwner(loggedInUser, ownerId) {
  if (loggedInUser === null || loggedInUser.role === "admin") return false;
  const userId = loggedInUser.student_id || loggedInUser.id;
  return String(userId) === String(ownerId);
}

// Owner can delete their own post or comment, admin can delete any
export function canRemove(loggedInUser, ownerId) {
  if (loggedInUser === null) return false;
  return loggedInUser.role === "admin" || isStudentOwner(loggedInUser, ownerId);
}

// Turn the flat comment list into a tree: each comment gets a "replies" list
export function buildCommentTree(flatComments) {
  const byId = {};
  flatComments.forEach(function (comment) { byId[comment.Comment_id] = { ...comment, replies: [] }; });
  const roots = [];
  flatComments.forEach(function (comment) {
    const node = byId[comment.Comment_id];
    if (comment.Parent_id && byId[comment.Parent_id]) {
      byId[comment.Parent_id].replies.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}