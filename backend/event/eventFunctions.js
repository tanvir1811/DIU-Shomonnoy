// Logic for the DIU Upcoming Events panel
const fs = require("fs");
const path = require("path");
const { makeFileUrl } = require("../utils/fileUrl");
const eventDatabase = require("./eventDatabase");

const EVENT_TYPES = ["Seminar", "Workshop", "Contest", "Club Event", "Cultural", "Sports", "Career Fair", "Other"];

function viewerIdOf(req) {
  return req.auth && req.auth.role === "student" ? String(req.auth.id) : "";
}

function isOwner(req, event) {
  return req.auth.role === "student" && String(event.Created_by) === String(req.auth.id);
}

// The shape the frontend expects. Event_Date looks like "2026-12-01 10:00:00".
function toPublicEvent(req, event) {
  return {
    event_id: event.event_id,
    Title: event.Title,
    Description: event.Description || "",
    Event_Date: String(event.Event_Date),
    Place: event.Place,
    Organizer: event.Organizer,
    Event_Type: event.Event_Type,
    Poster_url: makeFileUrl(req, event.Poster_Path),
    Created_by: event.Created_by,
    Creator_name: event.Creator_name,
    Interest_count: Number(event.Interest_count),
    Interested_by_me: Number(event.Interested_by_me) > 0,
    created_at: String(event.created_at).slice(0, 10),
  };
}

function removeFile(storedPath) {
  if (storedPath) fs.unlink(path.join(__dirname, "..", "uploads", storedPath), function () {});
}

function removeUploaded(req) {
  if (req.file) fs.unlink(req.file.path, function () {});
}

// Validate and clean the request body. Returns { error } or { data }
function readEventBody(body) {
  const Title = String(body.Title || "").trim();
  const Place = String(body.Place || "").trim();
  const Organizer = String(body.Organizer || "").trim();
  const Description = String(body.Description || "").trim();
  const { Event_Type } = body;
  let dateText = String(body.Event_Date || "").trim().replace("T", " ");

  if (!Title || !Place || !Organizer || !Event_Type || !dateText) {
    return { error: "Title, date and time, place, organizer and type are required." };
  }
  if (!EVENT_TYPES.includes(Event_Type)) return { error: "Invalid event type." };
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(dateText) || isNaN(new Date(dateText.replace(" ", "T")).getTime())) {
    return { error: "Please enter a valid date and time." };
  }
  if (dateText.length === 16) dateText += ":00";
  return { data: { Title, Description, Event_Date: dateText, Place, Organizer, Event_Type } };
}

async function getAllEvents(req, res) {
  try {
    const events = await eventDatabase.getAllEvents(viewerIdOf(req));
    res.json(events.map(function (event) { return toPublicEvent(req, event); }));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load events." });
  }
}

async function getMyEvents(req, res) {
  try {
    if (req.auth.role !== "student") return res.json([]);
    const events = await eventDatabase.getEventsByUser(req.auth.id);
    res.json(events.map(function (event) { return toPublicEvent(req, event); }));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load your events." });
  }
}

// Any logged-in student can create an event (poster is optional)
async function createEvent(req, res) {
  try {
    if (req.auth.role !== "student") {
      removeUploaded(req);
      return res.status(403).json({ message: "Only students can create events." });
    }
    const { error, data } = readEventBody(req.body);
    if (error) {
      removeUploaded(req);
      return res.status(400).json({ message: error });
    }
    const eventId = await eventDatabase.createEvent({
      ...data,
      Poster_Path: req.file ? "events/" + req.file.filename : "",
      Created_by: req.auth.id,
    });
    res.status(201).json(toPublicEvent(req, await eventDatabase.getEventById(eventId, req.auth.id)));
  } catch (error) {
    console.error(error);
    removeUploaded(req);
    res.status(500).json({ message: "Could not create the event." });
  }
}

// Edit: owner only. A new poster is optional.
async function updateEvent(req, res) {
  try {
    const event = await eventDatabase.getEventById(req.params.id, "");
    if (!event) {
      removeUploaded(req);
      return res.status(404).json({ message: "Event not found." });
    }
    if (!isOwner(req, event)) {
      removeUploaded(req);
      return res.status(403).json({ message: "Only the owner can edit this event." });
    }
    const { error, data } = readEventBody(req.body);
    if (error) {
      removeUploaded(req);
      return res.status(400).json({ message: error });
    }
    await eventDatabase.updateEvent(req.params.id, {
      ...data,
      Poster_Path: req.file ? "events/" + req.file.filename : event.Poster_Path,
    });
    if (req.file) removeFile(event.Poster_Path); // the old poster is replaced
    res.json(toPublicEvent(req, await eventDatabase.getEventById(req.params.id, req.auth.id)));
  } catch (error) {
    console.error(error);
    removeUploaded(req);
    res.status(500).json({ message: "Could not update the event." });
  }
}

// Delete: owner or admin
async function deleteEvent(req, res) {
  try {
    const event = await eventDatabase.getEventById(req.params.id, "");
    if (!event) return res.status(404).json({ message: "Event not found." });
    if (req.auth.role !== "admin" && !isOwner(req, event)) {
      return res.status(403).json({ message: "Only the owner or an admin can delete this event." });
    }
    await eventDatabase.deleteEvent(req.params.id);
    removeFile(event.Poster_Path);
    res.json({ message: "Event deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete the event." });
  }
}

// "Interested" on / off
async function toggleInterest(req, res) {
  try {
    if (req.auth.role !== "student") return res.status(403).json({ message: "Only students can mark events as interested." });
    const event = await eventDatabase.getEventById(req.params.id, "");
    if (!event) return res.status(404).json({ message: "Event not found." });
    if (await eventDatabase.hasInterest(req.params.id, req.auth.id)) {
      await eventDatabase.removeInterest(req.params.id, req.auth.id);
    } else {
      await eventDatabase.addInterest(req.params.id, req.auth.id);
    }
    res.json(toPublicEvent(req, await eventDatabase.getEventById(req.params.id, req.auth.id)));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not save your choice." });
  }
}

module.exports = { getAllEvents, getMyEvents, createEvent, updateEvent, deleteEvent, toggleInterest };