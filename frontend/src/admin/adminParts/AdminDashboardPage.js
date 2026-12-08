import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isBackendError } from "../../user/userFunctions";
import { isAdminLoggedIn, removeItemFromList } from "../adminFunctions";
import { fetchAllNotes, deleteNoteById } from "../../note/noteApi";
import { fetchAllQuestions, deleteQuestionById } from "../../questionBank/questionApi";
import { fetchAllFaculty } from "../../faculty/facultyApi";
import { fetchAllBooks, deleteBook } from "../../book/bookApi";
import { fetchAllEquipment, deleteEquipment } from "../../equipment/equipmentApi";
import { fetchAllDiscussions, deleteDiscussion } from "../../discussion/discussionApi";
import { fetchAllEvents, deleteEvent } from "../../event/eventApi";
import { fetchAllAlumni, deleteAlumniCard } from "../../alumni/alumniApi";
import { AdminOnlyMessage } from "./adminShared";
import { FacultyTab } from "./FacultyTab";
import { NotesTab } from "./NotesTab";
import { QuestionsTab } from "./QuestionsTab";
import { BooksTab } from "./BooksTab";
import { EquipmentTab } from "./EquipmentTab";
import { DiscussionsTab } from "./DiscussionsTab";
import { EventsTab } from "./EventsTab";
import { AlumniTab } from "./AlumniTab";

// Admin dashboard: manage faculty, remove notes, questions, books and equipment
export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("faculty");
  const [facultyList, setFacultyList] = useState([]);
  const [noteList, setNoteList] = useState([]);
  const [questionList, setQuestionList] = useState([]);
  const [bookList, setBookList] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]);
  const [discussionList, setDiscussionList] = useState([]);
  const [eventList, setEventList] = useState([]);
  const [alumniList, setAlumniList] = useState([]);
  const [statusMessage, setStatusMessage] = useState("");

  // Load all lists when the dashboard opens
  useEffect(function () {
    async function loadEverything() {
      try { setFacultyList(await fetchAllFaculty()); } catch (error) { setFacultyList([]); }
      try { setNoteList(await fetchAllNotes()); } catch (error) { setNoteList([]); }
      try { setQuestionList(await fetchAllQuestions()); } catch (error) { setQuestionList([]); }
      try { setBookList(await fetchAllBooks()); } catch (error) { setBookList([]); }
      try { setEquipmentList(await fetchAllEquipment()); } catch (error) { setEquipmentList([]); }
      try { setDiscussionList(await fetchAllDiscussions()); } catch (error) { setDiscussionList([]); }
      try { setEventList(await fetchAllEvents()); } catch (error) { setEventList([]); }
      try { setAlumniList(await fetchAllAlumni()); } catch (error) { setAlumniList([]); }
    }
    loadEverything();
  }, []);

  // True (and shows the problem) when the backend refused the request, so we never pretend it worked.
  // False when the backend is simply off, so the local-only demo behaviour still works.
  function stopOnBackendError(error) {
    if (!isBackendError(error)) {
      return false;
    }
    if (error.status === 401) {
      navigate("/admin/login", { state: { message: error.message } });
    } else {
      setStatusMessage(error.message);
    }
    return true;
  }

  // One delete routine for every simple tab: confirm, call the backend, then remove from the list
  async function deleteFromList(confirmText, deleteApi, itemId, list, setList, idName) {
    if (!window.confirm(confirmText)) { return; }
    try { await deleteApi(itemId); } catch (error) { if (stopOnBackendError(error)) { return; } console.log("Backend off, local only."); }
    setList(removeItemFromList(list, idName, itemId));
  }

  if (!isAdminLoggedIn()) {
    return <AdminOnlyMessage />;
  }

  return (
    <div>
      <h2>Admin dashboard</h2>
      <div className="tab-row">
        <button className="btn" onClick={function () { setActiveTab("faculty"); }}>Faculty</button>
        <button className="btn" onClick={function () { setActiveTab("notes"); }}>Notes</button>
        <button className="btn" onClick={function () { setActiveTab("questions"); }}>Questions</button>
        <button className="btn" onClick={function () { setActiveTab("books"); }}>Books</button>
        <button className="btn" onClick={function () { setActiveTab("equipment"); }}>Equipment</button>
        <button className="btn" onClick={function () { setActiveTab("discussions"); }}>Discussions</button>
        <button className="btn" onClick={function () { setActiveTab("events"); }}>Events</button>
        <button className="btn" onClick={function () { setActiveTab("alumni"); }}>Alumni</button>
      </div>
      {statusMessage !== "" && <div className="message-ok">{statusMessage}</div>}

      {/* Faculty stays mounted (only hidden) so a half-filled form is kept when switching tabs */}
      <div style={{ display: activeTab === "faculty" ? "block" : "none" }}>
        <FacultyTab
          facultyList={facultyList}
          setFacultyList={setFacultyList}
          setStatusMessage={setStatusMessage}
          stopOnBackendError={stopOnBackendError}
        />
      </div>

      {activeTab === "notes" && (
        <NotesTab
          noteList={noteList}
          onDelete={function (id) { deleteFromList("Remove this note?", deleteNoteById, id, noteList, setNoteList, "Note_id"); }}
        />
      )}

      {activeTab === "questions" && (
        <QuestionsTab
          questionList={questionList}
          onDelete={function (id) { deleteFromList("Remove this question?", deleteQuestionById, id, questionList, setQuestionList, "QuestionBankId"); }}
        />
      )}

      {activeTab === "books" && (
        <BooksTab
          bookList={bookList}
          onDelete={function (id) { deleteFromList("Remove this book listing?", deleteBook, id, bookList, setBookList, "Listing_id"); }}
        />
      )}

      {activeTab === "equipment" && (
        <EquipmentTab
          equipmentList={equipmentList}
          onDelete={function (id) { deleteFromList("Remove this equipment listing?", deleteEquipment, id, equipmentList, setEquipmentList, "Equipment_id"); }}
        />
      )}

      {activeTab === "discussions" && (
        <DiscussionsTab
          discussionList={discussionList}
          onDelete={function (id) { deleteFromList("Remove this post and all its comments?", deleteDiscussion, id, discussionList, setDiscussionList, "discussion_id"); }}
        />
      )}

      {activeTab === "events" && (
        <EventsTab
          eventList={eventList}
          onDelete={function (id) { deleteFromList("Remove this event?", deleteEvent, id, eventList, setEventList, "event_id"); }}
        />
      )}

      {activeTab === "alumni" && (
        <AlumniTab
          alumniList={alumniList}
          onDelete={function (id) { deleteFromList("Remove this alumni card?", deleteAlumniCard, id, alumniList, setAlumniList, "Alumni_id"); }}
        />
      )}
    </div>
  );
}