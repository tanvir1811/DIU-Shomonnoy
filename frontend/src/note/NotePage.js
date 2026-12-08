import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { semesterNameList, yearList } from "../sampleData";
import { getLoggedInUser, isBackendError } from "../user/userFunctions";
import { filterNotes, isNoteFormValid, getNoteHeading } from "./noteFunctions";
import { fetchAllNotes, fetchMyNotes, uploadNote, updateNoteById, deleteNoteById } from "./noteApi";

// Notes page: search, filter, download, upload, edit and delete notes
export function NotesPage() {
  const navigate = useNavigate();
  const loggedInUser = getLoggedInUser();
  const [noteList, setNoteList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [viewMode, setViewMode] = useState("all");
  const [isUploadFormOpen, setIsUploadFormOpen] = useState(false);
  const [noteForm, setNoteForm] = useState({ Course_Code: "", Course_Name: "", Semester: "", Year: "", Description: "" });
  const [noteFile, setNoteFile] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);
  // editing one note
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editForm, setEditForm] = useState({ Course_Code: "", Course_Name: "", Semester: "", Year: "", Description: "" });
  const [editFile, setEditFile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  // Load notes when the page opens or when "All notes / My uploads" changes
  useEffect(function () {
    async function loadNotes() {
      setIsLoading(true);
      try {
        if (viewMode === "mine") {
          setNoteList(await fetchMyNotes());
        } else {
          setNoteList(await fetchAllNotes());
        }
      } catch (error) {
        if (isBackendError(error)) {
          // the backend refused it (for example the login expired)
          if (error.status === 401) {
            navigate("/login", { state: { message: error.message } });
            return;
          }
          setStatusMessage(error.message);
        } else {
          setStatusMessage("Could not load notes. Please make sure the server is running.");
        }
        setIsStatusError(true);
        setNoteList([]);
      }
      setIsLoading(false);
    }
    loadNotes();
  }, [viewMode]);

  // True when the logged-in student uploaded this note
  function isMyNote(note) {
    return (
      loggedInUser !== null &&
      loggedInUser.role === "student" &&
      note.Uploaded_by !== undefined &&
      note.Uploaded_by !== "" &&
      String(note.Uploaded_by) === String(loggedInUser.student_id)
    );
  }

  // Show a backend problem, or go to login if the session expired. Returns true when the page was left.
  function showProblem(error) {
    if (isBackendError(error)) {
      if (error.status === 401) {
        navigate("/login", { state: { message: error.message } });
        return true;
      }
      setStatusMessage(error.message);
    } else {
      setStatusMessage("Could not reach the server. Please make sure it is running.");
    }
    setIsStatusError(true);
    return false;
  }

  // Open the upload form, or send visitors to login first
  function handleUploadNoteClick() {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    setIsUploadFormOpen(!isUploadFormOpen);
  }

  // Update one upload form field
  function handleFormFieldChange(event) {
    setNoteForm({ ...noteForm, [event.target.name]: event.target.value });
  }

  // Send the new note to the backend and show it in the list
  async function handleNoteSubmit(event) {
    event.preventDefault();
    if (!isNoteFormValid(noteForm, noteFile)) {
      setStatusMessage("Please fill course code, course name, semester, year and choose a file.");
      setIsStatusError(true);
      return;
    }
    const formData = new FormData();
    Object.keys(noteForm).forEach(function (fieldName) {
      formData.append(fieldName, noteForm[fieldName]);
    });
    formData.append("file", noteFile);
    const courseCode = noteForm.Course_Code.trim();
    const courseName = noteForm.Course_Name.trim();
    let newNote = {
      ...noteForm,
      Course_Code: courseCode,
      Course_Name: courseName,
      Title: courseCode + " - " + courseName,
      Note_id: Date.now(),
      created_at: new Date().toISOString().slice(0, 10),
      file_url: "#",
      Uploaded_by: loggedInUser ? loggedInUser.student_id : "",
    };
    try {
      // use the saved note from the backend (it has the real id and the file link)
      newNote = await uploadNote(formData);
    } catch (error) {
      if (isBackendError(error)) {
        // the backend refused it (for example the login expired), so do not say it was uploaded
        if (error.status === 401) {
          navigate("/login", { state: { message: error.message } });
          return;
        }
        setStatusMessage(error.message);
        setIsStatusError(true);
        return;
      }
      console.log("Backend not connected, showing note locally only.");
    }
    setNoteList([newNote, ...noteList]);
    setStatusMessage("Note uploaded.");
    setIsStatusError(false);
    setIsUploadFormOpen(false);
  }

  // Open the file
  function handleDownloadClick(note) {
    window.open(note.file_url, "_blank");
  }

  // Open the edit form of one note
  function handleEditClick(note) {
    setEditingNoteId(note.Note_id);
    setEditForm({
      Course_Code: note.Course_Code || "",
      Course_Name: note.Course_Name || "",
      Semester: note.Semester || "",
      Year: String(note.Year || ""),
      Description: note.Description || "",
    });
    setEditFile(null);
    setStatusMessage("");
  }

  // Close the edit form without saving
  function handleEditCancel() {
    setEditingNoteId(null);
    setEditFile(null);
  }

  // Update one edit form field
  function handleEditFieldChange(event) {
    setEditForm({ ...editForm, [event.target.name]: event.target.value });
  }

  // Send the edited note to the backend and update the card
  async function handleEditSave(note) {
    if (editForm.Course_Code.trim() === "" || editForm.Course_Name.trim() === "" || editForm.Semester === "" || editForm.Year === "") {
      setStatusMessage("Course code, course name, semester and year cannot be empty.");
      setIsStatusError(true);
      return;
    }
    const formData = new FormData();
    Object.keys(editForm).forEach(function (fieldName) {
      formData.append(fieldName, editForm[fieldName]);
    });
    if (editFile) {
      formData.append("file", editFile);
    }
    setIsBusy(true);
    try {
      const savedNote = await updateNoteById(note.Note_id, formData);
      setNoteList(noteList.map(function (item) { return item.Note_id === note.Note_id ? { ...item, ...savedNote } : item; }));
      setStatusMessage("Note updated.");
      setIsStatusError(false);
      setEditingNoteId(null);
      setEditFile(null);
    } catch (error) {
      if (showProblem(error)) {
        return;
      }
    }
    setIsBusy(false);
  }

  // Ask first, then delete the note from the backend and remove the card
  async function handleDeleteClick(note) {
    if (!window.confirm("Delete this note? This cannot be undone.")) {
      return;
    }
    setIsBusy(true);
    try {
      await deleteNoteById(note.Note_id);
      setNoteList(noteList.filter(function (item) { return item.Note_id !== note.Note_id; }));
      setStatusMessage("Note deleted.");
      setIsStatusError(false);
    } catch (error) {
      if (showProblem(error)) {
        return;
      }
    }
    setIsBusy(false);
  }

  const visibleNotes = filterNotes(noteList, searchText, selectedSemester, selectedYear);

  return (
    <div>
      <h2>Notes</h2>
      <div className="toolbar">
        <input placeholder="Search by course code or name" value={searchText} onChange={function (event) { setSearchText(event.target.value); }} />
        {loggedInUser !== null && (
          <select value={viewMode} onChange={function (event) { setViewMode(event.target.value); }}>
            <option value="all">All notes</option>
            <option value="mine">My uploads</option>
          </select>
        )}
        <select value={selectedSemester} onChange={function (event) { setSelectedSemester(event.target.value); }}>
          <option value="">All semesters</option>
          {semesterNameList.map(function (semesterName) {
            return <option key={semesterName}>{semesterName}</option>;
          })}
        </select>
        <select value={selectedYear} onChange={function (event) { setSelectedYear(event.target.value); }}>
          <option value="">All years</option>
          {yearList.map(function (year) {
            return <option key={year}>{year}</option>;
          })}
        </select>
        <button className="btn btn-yellow" onClick={handleUploadNoteClick}>Upload note</button>
      </div>
      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}
      {isUploadFormOpen && (
        <form className="form-box fade-in" onSubmit={handleNoteSubmit}>
          <label>Course code</label>
          <input name="Course_Code" placeholder="CSE 221" value={noteForm.Course_Code} onChange={handleFormFieldChange} />
          <label>Course name</label>
          <input name="Course_Name" placeholder="Algorithms" value={noteForm.Course_Name} onChange={handleFormFieldChange} />
          <label>Semester</label>
          <select name="Semester" value={noteForm.Semester} onChange={handleFormFieldChange}>
            <option value="">Choose semester</option>
            {semesterNameList.map(function (semesterName) {
              return <option key={semesterName}>{semesterName}</option>;
            })}
          </select>
          <label>Year</label>
          <select name="Year" value={noteForm.Year} onChange={handleFormFieldChange}>
            <option value="">Choose year</option>
            {yearList.map(function (year) {
              return <option key={year}>{year}</option>;
            })}
          </select>
          <label>Description</label>
          <textarea name="Description" value={noteForm.Description} onChange={handleFormFieldChange} />
          <label>File</label>
          <input type="file" onChange={function (event) { setNoteFile(event.target.files[0]); }} />
          <br /><br />
          <button className="btn">Share note</button>
        </form>
      )}
      {isLoading && <div className="spinner"></div>}
      {!isLoading && visibleNotes.length === 0 && <p className="message-empty">No notes found. Try another search or upload one.</p>}
      <div className="grid">
        {visibleNotes.map(function (note) {
          // edit mode of one card
          if (editingNoteId === note.Note_id) {
            return (
              <div className="card" key={note.Note_id}>
                <label>Course code</label>
                <input name="Course_Code" value={editForm.Course_Code} onChange={handleEditFieldChange} />
                <label>Course name</label>
                <input name="Course_Name" value={editForm.Course_Name} onChange={handleEditFieldChange} />
                <label>Semester</label>
                <select name="Semester" value={editForm.Semester} onChange={handleEditFieldChange}>
                  {(semesterNameList.includes(editForm.Semester) ? semesterNameList : [editForm.Semester, ...semesterNameList]).map(function (semesterName) {
                    return <option key={semesterName}>{semesterName}</option>;
                  })}
                </select>
                <label>Year</label>
                <select name="Year" value={editForm.Year} onChange={handleEditFieldChange}>
                  {(yearList.map(String).includes(editForm.Year) ? yearList : [editForm.Year, ...yearList]).map(function (year) {
                    return <option key={year}>{year}</option>;
                  })}
                </select>
                <label>Description</label>
                <textarea name="Description" value={editForm.Description} onChange={handleEditFieldChange} />
                <label>Replace file (optional)</label>
                <input type="file" onChange={function (event) { setEditFile(event.target.files[0] || null); }} />
                <div className="row-actions">
                  <button className="btn btn-yellow" disabled={isBusy} onClick={function () { handleEditSave(note); }}>{isBusy ? "Saving..." : "Save"}</button>
                  <button className="btn" disabled={isBusy} onClick={handleEditCancel}>Cancel</button>
                </div>
              </div>
            );
          }

          // normal view of one card
          return (
            <div className="card" key={note.Note_id}>
              <h3>{getNoteHeading(note)}</h3>
              <span className="tag">{note.Semester} {note.Year}</span>
              <p>{note.Description}</p>
              <p className="muted">{note.created_at}</p>
              <div className="row-actions">
                <button className="btn" onClick={function () { handleDownloadClick(note); }}>Download</button>
                {isMyNote(note) && (
                  <button className="btn" disabled={isBusy} onClick={function () { handleEditClick(note); }}>Edit</button>
                )}
                {isMyNote(note) && (
                  <button className="btn" disabled={isBusy} onClick={function () { handleDeleteClick(note); }}>Delete</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}