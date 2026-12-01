export const eventTypeList = ["Seminar", "Workshop", "Contest", "Club Event", "Cultural", "Sports", "Career Fair", "Other"];

// "2026-12-01 10:00:00" -> a Date
export function parseEventDate(dateText) {
  return new Date(String(dateText).replace(" ", "T"));
}

// "2026-12-01 10:00:00" -> "2026-12-01"
export function getDatePart(dateText) {
  return String(dateText).slice(0, 10);
}

// "Tue, 1 Dec 2026, 10:00 AM"
export function formatEventDate(dateText) {
  const date = parseEventDate(dateText);
  return (
    date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) +
    ", " +
    date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  );
}

// "2026-12-01 10:00:00" -> "2026-12-01T10:00" (what <input type="datetime-local"> wants)
export function toInputDate(dateText) {
  return String(dateText).slice(0, 16).replace(" ", "T");
}

export function isUpcoming(event) {
  return parseEventDate(event.Event_Date) >= new Date();
}

// True when the event starts within the next 7 days
export function isThisWeek(event) {
  const now = new Date();
  const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const date = parseEventDate(event.Event_Date);
  return date >= now && date <= weekEnd;
}

// timeFilter: "upcoming" | "week" | "past" | "interested" | "all"
// selectedDay ("2026-12-01") shows only that day and ignores the time filter. Empty values mean "any".
export function filterEvents(eventList, searchText, timeFilter, selectedType, selectedDay) {
  const lowerSearchText = searchText.toLowerCase();
  const filtered = eventList.filter(function (event) {
    const textMatches =
      String(event.Title || "").toLowerCase().includes(lowerSearchText) ||
      String(event.Place || "").toLowerCase().includes(lowerSearchText) ||
      String(event.Organizer || "").toLowerCase().includes(lowerSearchText);
    const typeMatches = selectedType === "" || event.Event_Type === selectedType;
    let timeMatches = true;
    if (selectedDay !== "") {
      timeMatches = getDatePart(event.Event_Date) === selectedDay;
    } else if (timeFilter === "upcoming") {
      timeMatches = isUpcoming(event);
    } else if (timeFilter === "week") {
      timeMatches = isThisWeek(event);
    } else if (timeFilter === "past") {
      timeMatches = !isUpcoming(event);
    } else if (timeFilter === "interested") {
      timeMatches = event.Interested_by_me && isUpcoming(event);
    }
    return textMatches && typeMatches && timeMatches;
  });
  // soonest first, but newest first for past events
  filtered.sort(function (a, b) {
    const difference = parseEventDate(a.Event_Date) - parseEventDate(b.Event_Date);
    return timeFilter === "past" ? -difference : difference;
  });
  return filtered;
}

// Cells for one month of the calendar: null for empty slots, "YYYY-MM-DD" for real days (month is 0-11)
export function buildMonthGrid(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0"));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

// { "2026-12-01": 2, ... }  how many events fall on each day
export function getEventCountByDay(eventList) {
  const counts = {};
  eventList.forEach(function (event) {
    const day = getDatePart(event.Event_Date);
    counts[day] = (counts[day] || 0) + 1;
  });
  return counts;
}

// Today as "YYYY-MM-DD" (local time)
export function getTodayText() {
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

// Check that the event form has all required values
export function isEventFormValid(eventForm) {
  return (
    eventForm.Title.trim() !== "" &&
    eventForm.Event_Type !== "" &&
    eventForm.Event_Date !== "" &&
    eventForm.Place.trim() !== "" &&
    eventForm.Organizer.trim() !== ""
  );
}

// True only when the logged-in student created this event
export function isEventOwner(loggedInUser, event) {
  if (loggedInUser === null || loggedInUser.role === "admin") return false;
  const userId = loggedInUser.student_id || loggedInUser.id;
  return String(userId) === String(event.Created_by);
}