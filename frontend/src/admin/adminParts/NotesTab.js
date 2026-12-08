import React from "react";

export function NotesTab({ noteList, onDelete }) {
  return (
    <div className="grid">
      {noteList.length === 0 && <p className="message-empty">No notes to review.</p>}
      {noteList.map(function (note) {
        return (
          <div className="card" key={note.Note_id}>
            <h3>{note.Title}</h3>
            <p className="muted">{note.Course} · {note.Semester} {note.Year}</p>
            <button className="btn btn-danger" onClick={function () { onDelete(note.Note_id); }}>Remove note</button>
          </div>
        );
      })}
    </div>
  );
}