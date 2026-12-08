import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { semesterNameList, yearList, departmentList, examTypeList } from "../sampleData";
import { getLoggedInUser, isBackendError } from "../user/userFunctions";
import { filterQuestions, isQuestionFormValid } from "./questionFunctions";
import {
  fetchAllQuestions, fetchMyQuestions, downloadQuestionFile, downloadAnswerNote,
  uploadQuestion, updateQuestionById, deleteQuestionById,
} from "./questionApi";

// A dropdown list plus the saved value if it is not in the list (so an older value is not shown blank)
function getOptionList(optionList, currentValue) {
  if (currentValue && !optionList.map(String).includes(String(currentValue))) {
    return [currentValue, ...optionList];
  }
  return optionList;
}

// Question bank page: filter, download, upload, edit and delete past questions
export function QuestionBankPage() {
  const navigate = useNavigate();
  const loggedInUser = getLoggedInUser();
  const [questionList, setQuestionList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOwner, setSelectedOwner] = useState("all"); // "all" or "mine"
  const [selectedExamType, setSelectedExamType] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [isUploadFormOpen, setIsUploadFormOpen] = useState(false);
  // "Mid Term" is one of the exam types in examTypeList (sampleData.js)
  const [questionForm, setQuestionForm] = useState({ Course_Code: "", Course_Name: "", ExamType: "Mid Term", Department: "", Semester: "", Year: "", Details: "" });
  const [questionFile, setQuestionFile] = useState(null);
  const [answerFile, setAnswerFile] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);
  // editing one question
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [editForm, setEditForm] = useState({ Course_Code: "", Course_Name: "", ExamType: "", Department: "", Semester: "", Year: "", Details: "" });
  const [editQuestionFile, setEditQuestionFile] = useState(null);
  const [editAnswerFile, setEditAnswerFile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  // Load questions when the page opens or when "All questions / My uploads" changes
  useEffect(function () {
    async function loadQuestions() {
      setIsLoading(true);
      try {
        if (selectedOwner === "mine") {
          setQuestionList(await fetchMyQuestions());
        } else {
          setQuestionList(await fetchAllQuestions());
        }
      } catch (error) {
        if (isBackendError(error) && error.status === 401) {
          navigate("/login", { state: { message: error.message } });
          return;
        }
        setQuestionList([]);
        if (isBackendError(error)) {
          setStatusMessage(error.message);
        } else {
          setStatusMessage("Could not load questions. Please make sure the server is running.");
        }
        setIsStatusError(true);
      }
      setIsLoading(false);
    }
    loadQuestions();
  }, [selectedOwner]);

  // True when the logged-in student uploaded this question
  function isMyQuestion(question) {
    return (
      loggedInUser !== null &&
      loggedInUser.role === "student" &&
      question.Uploaded_by !== undefined &&
      question.Uploaded_by !== "" &&
      String(question.Uploaded_by) === String(loggedInUser.student_id)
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
  function handleUploadQuestionClick() {
    if (getLoggedInUser() === null) {
      navigate("/login");
      return;
    }
    setIsUploadFormOpen(!isUploadFormOpen);
  }

  // Update one upload form field
  function handleFormFieldChange(event) {
    setQuestionForm({ ...questionForm, [event.target.name]: event.target.value });
  }

  // Send the new question to the backend and show it in the list
  async function handleQuestionSubmit(event) {
    event.preventDefault();
    if (!isQuestionFormValid(questionForm, questionFile)) {
      setStatusMessage("Please fill course code, course name, department, semester, year and choose a file.");
      setIsStatusError(true);
      return;
    }
    const formData = new FormData();
    Object.keys(questionForm).forEach(function (fieldName) {
      formData.append(fieldName, questionForm[fieldName]);
    });
    formData.append("file", questionFile);
    if (answerFile !== null) {
      formData.append("answerFile", answerFile);
    }
    let newQuestion = {
      ...questionForm,
      Title: questionForm.Course_Code + " - " + questionForm.Course_Name,
      QuestionBankId: Date.now(),
      Answer_note_Url: answerFile ? "#" : "",
      posted_at: new Date().toISOString().slice(0, 10),
      Uploaded_by: loggedInUser ? loggedInUser.student_id : "",
    };
    try {
      // use the saved question from the backend (it has the real id and the file links)
      newQuestion = await uploadQuestion(formData);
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
      console.log("Backend not connected, showing question locally only.");
    }
    setQuestionList([newQuestion, ...questionList]);
    setStatusMessage("Question uploaded.");
    setIsStatusError(false);
    setIsUploadFormOpen(false);
  }

  // Download the question file
  async function handleDownloadClick(question) {
    try {
      await downloadQuestionFile(question);
      setStatusMessage("Download started successfully.");
      setIsStatusError(false);
    } catch (error) {
      setStatusMessage(error.message);
      setIsStatusError(true);
    }
  }

  // Download the optional answer note
  async function handleAnswerClick(question) {
    try {
      await downloadAnswerNote(question);
      setStatusMessage("Answer note download started successfully.");
      setIsStatusError(false);
    } catch (error) {
      setStatusMessage(error.message);
      setIsStatusError(true);
    }
  }

  // Open the edit form of one question
  function handleEditClick(question) {
    setEditingQuestionId(question.QuestionBankId);
    setEditForm({
      Course_Code: question.Course_Code || "",
      Course_Name: question.Course_Name || "",
      ExamType: question.ExamType || "",
      Department: question.Department || "",
      Semester: question.Semester || "",
      Year: String(question.Year || ""),
      Details: question.Details || "",
    });
    setEditQuestionFile(null);
    setEditAnswerFile(null);
    setStatusMessage("");
  }

  // Close the edit form without saving
  function handleEditCancel() {
    setEditingQuestionId(null);
    setEditQuestionFile(null);
    setEditAnswerFile(null);
  }

  // Update one edit form field
  function handleEditFieldChange(event) {
    setEditForm({ ...editForm, [event.target.name]: event.target.value });
  }

  // Send the edited question to the backend and update the card
  async function handleEditSave(question) {
    if (
      editForm.Course_Code.trim() === "" || editForm.Course_Name.trim() === "" ||
      editForm.Department === "" || editForm.Semester === "" || editForm.Year === ""
    ) {
      setStatusMessage("Course code, course name, department, semester and year cannot be empty.");
      setIsStatusError(true);
      return;
    }
    const formData = new FormData();
    Object.keys(editForm).forEach(function (fieldName) {
      formData.append(fieldName, editForm[fieldName]);
    });
    if (editQuestionFile) {
      formData.append("file", editQuestionFile);
    }
    if (editAnswerFile) {
      formData.append("answerFile", editAnswerFile);
    }
    setIsBusy(true);
    try {
      const savedQuestion = await updateQuestionById(question.QuestionBankId, formData);
      setQuestionList(questionList.map(function (item) {
        return item.QuestionBankId === question.QuestionBankId ? { ...item, ...savedQuestion } : item;
      }));
      setStatusMessage("Question updated.");
      setIsStatusError(false);
      setEditingQuestionId(null);
      setEditQuestionFile(null);
      setEditAnswerFile(null);
    } catch (error) {
      if (showProblem(error)) {
        return;
      }
    }
    setIsBusy(false);
  }

  // Ask first, then delete the question from the backend and remove the card
  async function handleDeleteClick(question) {
    if (!window.confirm("Delete this question? This cannot be undone.")) {
      return;
    }
    setIsBusy(true);
    try {
      await deleteQuestionById(question.QuestionBankId);
      setQuestionList(questionList.filter(function (item) { return item.QuestionBankId !== question.QuestionBankId; }));
      setStatusMessage("Question deleted.");
      setIsStatusError(false);
    } catch (error) {
      if (showProblem(error)) {
        return;
      }
    }
    setIsBusy(false);
  }

  const visibleQuestions = filterQuestions(questionList, selectedDepartment, selectedSemester, selectedYear, selectedExamType);

  return (
    <div>
      <h2>Question Bank</h2>
      {/* Filters follow the ERD order: ExamType, Department, Semester (then Year) */}
      <div className="toolbar">
        {loggedInUser !== null && (
          <select value={selectedOwner} onChange={function (event) { setSelectedOwner(event.target.value); }}>
            <option value="all">All questions</option>
            <option value="mine">My uploads</option>
          </select>
        )}
        <select value={selectedExamType} onChange={function (event) { setSelectedExamType(event.target.value); }}>
          <option value="">All exam types</option>
          {examTypeList.map(function (name) { return <option key={name}>{name}</option>; })}
        </select>
        <select value={selectedDepartment} onChange={function (event) { setSelectedDepartment(event.target.value); }}>
          <option value="">All departments</option>
          {departmentList.map(function (name) { return <option key={name}>{name}</option>; })}
        </select>
        <select value={selectedSemester} onChange={function (event) { setSelectedSemester(event.target.value); }}>
          <option value="">All semesters</option>
          {semesterNameList.map(function (name) { return <option key={name}>{name}</option>; })}
        </select>
        <select value={selectedYear} onChange={function (event) { setSelectedYear(event.target.value); }}>
          <option value="">All years</option>
          {yearList.map(function (year) { return <option key={year}>{year}</option>; })}
        </select>
        <button className="btn btn-yellow" onClick={handleUploadQuestionClick}>Upload question</button>
      </div>
      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}
      {isUploadFormOpen && (
        <form className="form-box fade-in" onSubmit={handleQuestionSubmit}>
          <label>Course code</label>
          <input name="Course_Code" placeholder="e.g. CSE101" value={questionForm.Course_Code} onChange={handleFormFieldChange} />
          <label>Course name</label>
          <input name="Course_Name" placeholder="e.g. Data Structures" value={questionForm.Course_Name} onChange={handleFormFieldChange} />
          <label>Exam type</label>
          <select name="ExamType" value={questionForm.ExamType} onChange={handleFormFieldChange}>
            {examTypeList.map(function (name) { return <option key={name}>{name}</option>; })}
          </select>
          <label>Department</label>
          <select name="Department" value={questionForm.Department} onChange={handleFormFieldChange}>
            <option value="">Choose department</option>
            {departmentList.map(function (name) { return <option key={name}>{name}</option>; })}
          </select>
          <label>Semester</label>
          <select name="Semester" value={questionForm.Semester} onChange={handleFormFieldChange}>
            <option value="">Choose semester</option>
            {semesterNameList.map(function (name) { return <option key={name}>{name}</option>; })}
          </select>
          <label>Year</label>
          <select name="Year" value={questionForm.Year} onChange={handleFormFieldChange}>
            <option value="">Choose year</option>
            {yearList.map(function (year) { return <option key={year}>{year}</option>; })}
          </select>
          <label>Details</label>
          <textarea name="Details" value={questionForm.Details} onChange={handleFormFieldChange} />
          <label>Question file</label>
          <input type="file" onChange={function (event) { setQuestionFile(event.target.files[0]); }} />
          <label>Answer note (optional)</label>
          <input type="file" onChange={function (event) { setAnswerFile(event.target.files[0]); }} />
          <br /><br />
          <button className="btn">Share question</button>
        </form>
      )}
      {isLoading && <div className="spinner"></div>}
      {!isLoading && visibleQuestions.length === 0 && <p className="message-empty">No questions match these filters.</p>}
      <div className="grid">
        {visibleQuestions.map(function (question) {
          // edit mode of one card
          if (editingQuestionId === question.QuestionBankId) {
            return (
              <div className="card" key={question.QuestionBankId}>
                <label>Course code</label>
                <input name="Course_Code" value={editForm.Course_Code} onChange={handleEditFieldChange} />
                <label>Course name</label>
                <input name="Course_Name" value={editForm.Course_Name} onChange={handleEditFieldChange} />
                <label>Exam type</label>
                <select name="ExamType" value={editForm.ExamType} onChange={handleEditFieldChange}>
                  {getOptionList(examTypeList, editForm.ExamType).map(function (name) { return <option key={name}>{name}</option>; })}
                </select>
                <label>Department</label>
                <select name="Department" value={editForm.Department} onChange={handleEditFieldChange}>
                  {getOptionList(departmentList, editForm.Department).map(function (name) { return <option key={name}>{name}</option>; })}
                </select>
                <label>Semester</label>
                <select name="Semester" value={editForm.Semester} onChange={handleEditFieldChange}>
                  {getOptionList(semesterNameList, editForm.Semester).map(function (name) { return <option key={name}>{name}</option>; })}
                </select>
                <label>Year</label>
                <select name="Year" value={editForm.Year} onChange={handleEditFieldChange}>
                  {getOptionList(yearList, editForm.Year).map(function (year) { return <option key={year}>{year}</option>; })}
                </select>
                <label>Details</label>
                <textarea name="Details" value={editForm.Details} onChange={handleEditFieldChange} />
                <label>Replace question file (optional)</label>
                <input type="file" onChange={function (event) { setEditQuestionFile(event.target.files[0] || null); }} />
                <label>Replace answer note (optional)</label>
                <input type="file" onChange={function (event) { setEditAnswerFile(event.target.files[0] || null); }} />
                <div className="row-actions">
                  <button className="btn btn-yellow" disabled={isBusy} onClick={function () { handleEditSave(question); }}>{isBusy ? "Saving..." : "Save"}</button>
                  <button className="btn" disabled={isBusy} onClick={handleEditCancel}>Cancel</button>
                </div>
              </div>
            );
          }

          // normal view of one card
          return (
            <div className="card" key={question.QuestionBankId}>
              <h3>{question.Course_Code ? question.Course_Code + " - " + question.Course_Name : question.Title}</h3>
              <span className="tag">{question.ExamType}</span>
              <span className="tag">{question.Department}</span>
              <span className="tag">{question.Semester} {question.Year}</span>
              <p>{question.Details}</p>
              <p className="muted">{question.posted_at}</p>
              <div className="row-actions">
                <button className="btn" onClick={function () { handleDownloadClick(question); }}>Download</button>
                {question.Answer_note_Url && <button className="btn btn-yellow" onClick={function () { handleAnswerClick(question); }}>Download answer note</button>}
                {isMyQuestion(question) && (
                  <button className="btn" disabled={isBusy} onClick={function () { handleEditClick(question); }}>Edit</button>
                )}
                {isMyQuestion(question) && (
                  <button className="btn" disabled={isBusy} onClick={function () { handleDeleteClick(question); }}>Delete</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}