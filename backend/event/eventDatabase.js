// Everything that talks to the "events" and "event_interests" tables
const pool = require("../config/database");

const EVENT_SELECT = `
  SELECT e.*, u.Name AS Creator_name,
    (SELECT COUNT(*) FROM event_interests i WHERE i.event_id = e.event_id) AS Interest_count,
    (SELECT COUNT(*) FROM event_interests m WHERE m.event_id = e.event_id AND m.student_id = ?) AS Interested_by_me
  FROM events e
  JOIN users u ON u.student_id = e.Created_by`;

async function getAllEvents(viewerId) {
  const [rows] = await pool.query(EVENT_SELECT + " ORDER BY e.Event_Date ASC, e.event_id ASC", [viewerId]);
  return rows;
}

async function getEventsByUser(userId) {
  const [rows] = await pool.query(
    EVENT_SELECT + " WHERE e.Created_by = ? ORDER BY e.Event_Date ASC, e.event_id ASC",
    [userId, userId]
  );
  return rows;
}

async function getEventById(eventId, viewerId) {
  const [rows] = await pool.query(EVENT_SELECT + " WHERE e.event_id = ?", [viewerId, eventId]);
  return rows[0] || null;
}

async function createEvent(e) {
  const [result] = await pool.query(
    "INSERT INTO events (Title, Description, Event_Date, Place, Organizer, Event_Type, Poster_Path, Created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [e.Title, e.Description, e.Event_Date, e.Place, e.Organizer, e.Event_Type, e.Poster_Path, e.Created_by]
  );
  return result.insertId;
}

async function updateEvent(eventId, e) {
  await pool.query(
    "UPDATE events SET Title = ?, Description = ?, Event_Date = ?, Place = ?, Organizer = ?, Event_Type = ?, Poster_Path = ? WHERE event_id = ?",
    [e.Title, e.Description, e.Event_Date, e.Place, e.Organizer, e.Event_Type, e.Poster_Path, eventId]
  );
}

async function deleteEvent(eventId) {
  await pool.query("DELETE FROM events WHERE event_id = ?", [eventId]);
}

async function hasInterest(eventId, studentId) {
  const [rows] = await pool.query("SELECT 1 FROM event_interests WHERE event_id = ? AND student_id = ?", [eventId, studentId]);
  return rows.length > 0;
}
async function addInterest(eventId, studentId) {
  await pool.query("INSERT IGNORE INTO event_interests (event_id, student_id) VALUES (?, ?)", [eventId, studentId]);
}
async function removeInterest(eventId, studentId) {
  await pool.query("DELETE FROM event_interests WHERE event_id = ? AND student_id = ?", [eventId, studentId]);
}

module.exports = { getAllEvents, getEventsByUser, getEventById, createEvent, updateEvent, deleteEvent, hasInterest, addInterest, removeInterest };