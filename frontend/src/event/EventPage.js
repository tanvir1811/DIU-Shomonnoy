import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../community.css";
import { getLoggedInUser, isBackendError } from "../user/userFunctions";
import {
  eventTypeList, filterEvents, formatEventDate, toInputDate, buildMonthGrid, getEventCountByDay,
  getTodayText, isEventFormValid, isEventOwner,
} from "./eventFunctions";
import { fetchAllEvents, fetchMyEvents, createEvent, updateEvent, deleteEvent, toggleEventInterest } from "./eventApi";

const emptyForm = { Title: "", Event_Type: "", Event_Date: "", Place: "", Organizer: "", Description: "" };
const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// DIU Upcoming Events: upcoming panel, calendar, filters, interested, create / edit / delete
export function EventPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loggedInUser = getLoggedInUser();
  const isStudent = loggedInUser !== null && loggedInUser.role !== "admin";
  const openFormFromDashboard = Boolean(location.state && location.state.openForm && isStudent);
  const viewMineFromDashboard = Boolean(location.state && location.state.viewMine && isStudent);
  const today = new Date();

  const [eventList, setEventList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [timeFilter, setTimeFilter] = useState(viewMineFromDashboard ? "all" : "upcoming");
  const [selectedType, setSelectedType] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [viewMode, setViewMode] = useState(viewMineFromDashboard ? "mine" : "all");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [isFormOpen, setIsFormOpen] = useState(openFormFromDashboard);
  const [editingId, setEditingId] = useState(null); // null = creating a new event
  const [eventForm, setEventForm] = useState(emptyForm);
  const [posterFile, setPosterFile] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);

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

  // Load events when the page opens or when "All events / My events" changes
  useEffect(function () {
    async function loadEvents() {
      setIsLoading(true);
      try {
        setEventList(viewMode === "mine" ? await fetchMyEvents() : await fetchAllEvents());
      } catch (error) {
        showProblem(error, "Could not load events. Please make sure the server is running.");
        setEventList([]);
      }
      setIsLoading(false);
    }
    loadEvents();
  }, [viewMode]);

  function replaceEvent(updated) {
    setEventList(eventList.map(function (item) { return item.event_id === updated.event_id ? updated : item; }));
  }

  function handleCreateClick() {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    if (isFormOpen && editingId === null) {
      setIsFormOpen(false);
      return;
    }
    setEditingId(null);
    setEventForm(emptyForm);
    setPosterFile(null);
    setIsFormOpen(true);
  }

  function handleEditClick(event) {
    setEditingId(event.event_id);
    setEventForm({
      Title: event.Title,
      Event_Type: event.Event_Type,
      Event_Date: toInputDate(event.Event_Date),
      Place: event.Place,
      Organizer: event.Organizer,
      Description: event.Description,
    });
    setPosterFile(null);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleFormFieldChange(event) {
    setEventForm({ ...eventForm, [event.target.name]: event.target.value });
  }

  async function handleEventSubmit(submitEvent) {
    submitEvent.preventDefault();
    if (!isEventFormValid(eventForm)) {
      setStatusMessage("Please fill title, type, date and time, place and organizer.");
      setIsStatusError(true);
      return;
    }
    const formData = new FormData();
    Object.keys(eventForm).forEach(function (fieldName) { formData.append(fieldName, eventForm[fieldName]); });
    if (posterFile !== null) formData.append("poster", posterFile);

    try {
      if (editingId === null) {
        const created = await createEvent(formData);
        setEventList([...eventList, created]);
        showOk("Event created.");
      } else {
        replaceEvent(await updateEvent(editingId, formData));
        showOk("Event updated.");
      }
      setIsFormOpen(false);
      setEditingId(null);
      setEventForm(emptyForm);
      setPosterFile(null);
    } catch (error) {
      showProblem(error, "Could not save the event. Please make sure the server is running.");
    }
  }

  async function handleDeleteClick(event) {
    if (!window.confirm("Delete this event?")) return;
    try {
      await deleteEvent(event.event_id);
      setEventList(eventList.filter(function (item) { return item.event_id !== event.event_id; }));
      showOk("Event deleted.");
    } catch (error) {
      showProblem(error, "Could not delete the event.");
    }
  }

  async function handleInterestClick(event) {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    try {
      replaceEvent(await toggleEventInterest(event.event_id));
    } catch (error) {
      showProblem(error, "Could not save your choice.");
    }
  }

  // Move the calendar one month back (-1) or forward (+1)
  function handleMonthMove(step) {
    const moved = new Date(calendarMonth.year, calendarMonth.month + step, 1);
    setCalendarMonth({ year: moved.getFullYear(), month: moved.getMonth() });
  }

  const visibleEvents = filterEvents(eventList, searchText, timeFilter, selectedType, selectedDay);
  const monthCells = buildMonthGrid(calendarMonth.year, calendarMonth.month);
  const countByDay = getEventCountByDay(eventList);
  const todayText = getTodayText();
  const monthTitle = new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div>
      <h2>DIU Upcoming Events</h2>
      <div className="toolbar">
        <input placeholder="Search by title, place or organizer" value={searchText} onChange={function (event) { setSearchText(event.target.value); }} />
        <select value={timeFilter} onChange={function (event) { setTimeFilter(event.target.value); setSelectedDay(""); }}>
          <option value="upcoming">Upcoming</option>
          <option value="week">This week</option>
          {isStudent && <option value="interested">Interested</option>}
          <option value="past">Past</option>
          <option value="all">All dates</option>
        </select>
        <select value={selectedType} onChange={function (event) { setSelectedType(event.target.value); }}>
          <option value="">All categories</option>
          {eventTypeList.map(function (type) { return <option key={type}>{type}</option>; })}
        </select>
        {isStudent && (
          <select value={viewMode} onChange={function (event) { setViewMode(event.target.value); }}>
            <option value="all">All events</option>
            <option value="mine">My events</option>
          </select>
        )}
        <button className="btn" onClick={function () { setIsCalendarOpen(!isCalendarOpen); }}>
          {isCalendarOpen ? "Hide calendar" : "Show calendar"}
        </button>
        {(loggedInUser === null || isStudent) && (
          <button className="btn btn-yellow" onClick={handleCreateClick}>Create event</button>
        )}
      </div>
      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}

      {isFormOpen && (
        <form className="form-box fade-in" onSubmit={handleEventSubmit}>
          <label>Event title</label>
          <input name="Title" placeholder="Inter-department Programming Contest" value={eventForm.Title} onChange={handleFormFieldChange} />
          <label>Category</label>
          <select name="Event_Type" value={eventForm.Event_Type} onChange={handleFormFieldChange}>
            <option value="">Choose category</option>
            {eventTypeList.map(function (type) { return <option key={type}>{type}</option>; })}
          </select>
          <label>Date and time</label>
          <input name="Event_Date" type="datetime-local" value={eventForm.Event_Date} onChange={handleFormFieldChange} />
          <label>Place / venue</label>
          <input name="Place" placeholder="Auditorium, Permanent Campus" value={eventForm.Place} onChange={handleFormFieldChange} />
          <label>Organizer</label>
          <input name="Organizer" placeholder="DIU Computer Club" value={eventForm.Organizer} onChange={handleFormFieldChange} />
          <label>Description</label>
          <textarea name="Description" placeholder="What is it about? Who can join?" value={eventForm.Description} onChange={handleFormFieldChange} />
          <label>Poster {editingId !== null && "(leave empty to keep the current one)"}</label>
          <input type="file" accept="image/*" onChange={function (event) { setPosterFile(event.target.files[0] || null); }} />
          <br /><br />
          <button className="btn">{editingId === null ? "Create event" : "Save changes"}</button>
        </form>
      )}

      {isCalendarOpen && (
        <div className="calendar-box fade-in">
          <div className="calendar-title">
            <button className="btn" onClick={function () { handleMonthMove(-1); }}>‹</button>
            <h3>{monthTitle}</h3>
            <button className="btn" onClick={function () { handleMonthMove(1); }}>›</button>
          </div>
          <div className="calendar">
            {weekdayNames.map(function (name) { return <div className="calendar-head" key={name}>{name}</div>; })}
            {monthCells.map(function (cell, index) {
              if (cell === null) return <div className="calendar-day empty" key={"empty-" + index}></div>;
              let dayClass = "calendar-day";
              if (countByDay[cell]) dayClass += " has-events";
              if (cell === todayText) dayClass += " today";
              if (cell === selectedDay) dayClass += " selected";
              return (
                <button
                  type="button"
                  key={cell}
                  className={dayClass}
                  onClick={function () { setSelectedDay(cell === selectedDay ? "" : cell); }}
                >
                  {Number(cell.slice(8))}
                  {countByDay[cell] && <span className="calendar-count">{countByDay[cell]} event{countByDay[cell] > 1 ? "s" : ""}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedDay !== "" && (
        <p className="muted">
          Showing events on {selectedDay}.{" "}
          <button type="button" className="btn" onClick={function () { setSelectedDay(""); }}>Show all</button>
        </p>
      )}

      {isLoading && <div className="spinner"></div>}
      {!isLoading && visibleEvents.length === 0 && <p className="message-empty">No events found for this filter.</p>}

      <div className="grid">
        {visibleEvents.map(function (event) {
          return (
            <div className="card" key={event.event_id}>
              {event.Poster_url !== "" && <img className="event-poster" src={event.Poster_url} alt={event.Title} />}
              <h3>{event.Title}</h3>
              <span className="tag">{event.Event_Type}</span>
              <p><strong>{formatEventDate(event.Event_Date)}</strong></p>
              <p>📍 {event.Place}</p>
              <p className="muted">Organized by {event.Organizer}</p>
              {event.Description !== "" && <p className="pre-text">{event.Description}</p>}
              <p className="muted">{event.Interest_count} interested · posted by {event.Creator_name}</p>
              <div className="row-actions">
                {(loggedInUser === null || isStudent) && (
                  <button className={event.Interested_by_me ? "btn btn-yellow" : "btn"} onClick={function () { handleInterestClick(event); }}>
                    {event.Interested_by_me ? "✓ Interested" : "Interested"}
                  </button>
                )}
                {isEventOwner(loggedInUser, event) && <button className="btn" onClick={function () { handleEditClick(event); }}>Edit</button>}
                {(isEventOwner(loggedInUser, event) || (loggedInUser !== null && loggedInUser.role === "admin")) && (
                  <button className="btn" onClick={function () { handleDeleteClick(event); }}>Delete</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}