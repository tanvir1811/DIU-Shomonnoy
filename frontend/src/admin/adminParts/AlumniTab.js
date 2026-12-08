import React from "react";

export function AlumniTab({ alumniList, onDelete }) {
  return (
    <div className="grid">
      {alumniList.length === 0 && <p className="message-empty">No alumni cards to review.</p>}
      {alumniList.map(function (card) {
        return (
          <div className="card alumni-card" key={card.Alumni_id}>
            <img className="alumni-photo" src={card.Photo_url} alt={card.Name} />
            <h3>{card.Name}</h3>
            <span className="tag">Batch {card.Batch}</span> <span className="tag">Class of {card.Graduation_Year}</span>
            <p className="muted">{card.Department} · {card.Email}</p>
            <button className="btn btn-danger" onClick={function () { onDelete(card.Alumni_id); }}>Remove card</button>
          </div>
        );
      })}
    </div>
  );
}