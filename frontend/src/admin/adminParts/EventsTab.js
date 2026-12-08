import React from "react";
import { formatEventDate } from "../../event/eventFunctions";

export function EventsTab({ eventList, onDelete }) {
  return (
    <div className="grid">
      {eventList.length === 0 && <p className="message-empty">No events to review.</p>}
      {eventList.map(function (event) {
        return (
          <div className="card" key={event.event_id}>
            {event.Poster_url !== "" && <img className="event-poster" src={event.Poster_url} alt={event.Title} />}
            <h3>{event.Title}</h3>
            <span className="tag">{event.Event_Type}</span>
            <p className="muted">{formatEventDate(event.Event_Date)} · {event.Place}</p>
            <p className="muted">Organizer: {event.Organizer} · posted by {event.Creator_name}</p>
            <button className="btn btn-danger" onClick={function () { onDelete(event.event_id); }}>Remove event</button>
          </div>
        );
      })}
    </div>
  );
}