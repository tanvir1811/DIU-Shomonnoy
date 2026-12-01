import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../community.css";
import { semesterNameList, yearList } from "../sampleData";
import { isBackendError } from "../user/userFunctions";
import { fetchMyCgpa, addSgpa, updateSgpa, deleteSgpa } from "./cgpaApi";
import { getEmptySgpaForm, getSgpaErrorMessage, formatGpa, getMethodText } from "./cgpaFunctions";

// "My CGPA" section of the student dashboard.
// The dashboard itself only opens for logged-in students and every backend call needs a login,
// so visitors can never see this.
export function CgpaSection() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ cgpa: null, method: "none", semesters: 0, totalCredits: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState(getEmptySgpaForm());
  const [editingId, setEditingId] = useState(null); // null = adding a new semester
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);

  function showProblem(error) {
    if (isBackendError(error)) {
      if (error.status === 401) {
        navigate("/login", { state: { message: error.message } });
        return;
      }
      setStatusMessage(error.message);
    } else {
      setStatusMessage("Could not reach the server. Please make sure it is running.");
    }
    setIsStatusError(true);
  }

  // Every backend answer holds the full list and the new CGPA
  function applyData(data) {
    setRecords(data.records);
    setSummary(data.summary);
  }

  useEffect(function () {
    async function loadCgpa() {
      try {
        applyData(await fetchMyCgpa());
      } catch (error) {
        showProblem(error);
      }
      setIsLoading(false);
    }
    loadCgpa();
  }, []);

  function handleFieldChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function resetForm() {
    setForm(getEmptySgpaForm());
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const problemText = getSgpaErrorMessage(form);
    if (problemText !== "") {
      setStatusMessage(problemText);
      setIsStatusError(true);
      return;
    }
    try {
      const data = editingId === null ? await addSgpa(form) : await updateSgpa(editingId, form);
      applyData(data);
      setStatusMessage(editingId === null ? "Semester saved." : "Semester updated.");
      setIsStatusError(false);
      resetForm();
    } catch (error) {
      showProblem(error);
    }
  }

  function handleEditClick(record) {
    setEditingId(record.Record_id);
    setForm({
      Semester: record.Semester,
      Year: record.Year,
      SGPA: String(record.SGPA),
      Credits: record.Credits === null ? "" : String(record.Credits),
    });
  }

  async function handleDeleteClick(record) {
    if (!window.confirm("Delete " + record.Semester + " " + record.Year + "?")) return;
    try {
      applyData(await deleteSgpa(record.Record_id));
      setStatusMessage("Semester deleted.");
      setIsStatusError(false);
      if (editingId === record.Record_id) resetForm();
    } catch (error) {
      showProblem(error);
    }
  }

  return (
    <div>
      <h3>My CGPA</h3>
      <p className="muted">Only you can see these results.</p>

      <div className="stat-row">
        <div className="stat-box main"><strong>{formatGpa(summary.cgpa)}</strong>Current CGPA</div>
        <div className="stat-box"><strong>{summary.semesters}</strong>Semesters saved</div>
        <div className="stat-box"><strong>{summary.totalCredits}</strong>Total credits</div>
      </div>
      <p className="muted">{getMethodText(summary.method)}</p>

      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}

      <form className="form-box" onSubmit={handleSubmit}>
        <h3>{editingId === null ? "Add a semester" : "Edit semester"}</h3>
        <label>Semester</label>
        <select name="Semester" value={form.Semester} onChange={handleFieldChange}>
          <option value="">Choose semester</option>
          {semesterNameList.map(function (name) { return <option key={name}>{name}</option>; })}
        </select>
        <label>Year</label>
        <select name="Year" value={form.Year} onChange={handleFieldChange}>
          <option value="">Choose year</option>
          {yearList.map(function (year) { return <option key={year}>{year}</option>; })}
        </select>
        <label>SGPA (0.00 - 4.00)</label>
        <input name="SGPA" type="number" step="0.01" min="0" max="4" placeholder="3.50" value={form.SGPA} onChange={handleFieldChange} />
        <label>Credits taken (optional, gives a more accurate CGPA)</label>
        <input name="Credits" type="number" step="0.5" min="0" max="30" placeholder="15" value={form.Credits} onChange={handleFieldChange} />
        <br /><br />
        <button className="btn btn-yellow">{editingId === null ? "Save semester" : "Save changes"}</button>
        {editingId !== null && <button type="button" className="btn" onClick={resetForm}>Cancel edit</button>}
      </form>

      {isLoading && <div className="spinner"></div>}
      {!isLoading && records.length === 0 && <p className="message-empty">No semesters saved yet.</p>}

      {records.length > 0 && (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Semester</th><th>Year</th><th>SGPA</th><th>Credits</th><th></th></tr>
            </thead>
            <tbody>
              {records.map(function (record) {
                return (
                  <tr key={record.Record_id}>
                    <td>{record.Semester}</td>
                    <td>{record.Year}</td>
                    <td>{formatGpa(record.SGPA)}</td>
                    <td>{record.Credits === null ? "-" : record.Credits}</td>
                    <td>
                      <button className="btn" onClick={function () { handleEditClick(record); }}>Edit</button>{" "}
                      <button className="btn" onClick={function () { handleDeleteClick(record); }}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}