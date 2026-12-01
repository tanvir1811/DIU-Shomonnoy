import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../community.css";
import { departmentList } from "../sampleData";
import { getLoggedInUser, isBackendError } from "../user/userFunctions";
import { getGraduationYearList, isAlumniFormValid, filterAlumni, getDepartmentOptions } from "./alumniFunctions";
import { fetchAllAlumni, fetchMyAlumniCard, createAlumniCard, updateAlumniCard, deleteAlumniCard } from "./alumniApi";

// One alumni card
function AlumniCard({ card, children }) {
  return (
    <div className="card alumni-card">
      <img className="alumni-photo" src={card.Photo_url} alt={card.Name} />
      <h3>{card.Name}</h3>
      <span className="tag">Batch {card.Batch}</span> <span className="tag">Class of {card.Graduation_Year}</span>
      <p>{card.Department}</p>
      <p><a href={"mailto:" + card.Email}>{card.Email}</a></p>
      {children}
    </div>
  );
}

// Alumni Connect: graduates share one contact card each; everyone logged in can browse them
export function AlumniPage() {
  const navigate = useNavigate();
  const loggedInUser = getLoggedInUser();
  const isStudent = loggedInUser !== null && loggedInUser.role !== "admin";
  const isAdmin = loggedInUser !== null && loggedInUser.role === "admin";

  const [cardList, setCardList] = useState([]);
  const [myCard, setMyCard] = useState(null);
  const [isLoading, setIsLoading] = useState(loggedInUser !== null);
  const [searchText, setSearchText] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [alumniForm, setAlumniForm] = useState({ Contact_Email: "", Batch: "", Department: "", Graduation_Year: "" });
  const [photoFile, setPhotoFile] = useState(null);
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

  // Load everyone's cards (and my own card) when the page opens
  useEffect(function () {
    if (loggedInUser === null) return;
    async function loadAlumni() {
      try {
        setCardList(await fetchAllAlumni());
        if (isStudent) setMyCard(await fetchMyAlumniCard());
      } catch (error) {
        showProblem(error, "Could not load alumni. Please make sure the server is running.");
      }
      setIsLoading(false);
    }
    loadAlumni();
  }, []);

  // Open the form: empty (with the account's email and department) or filled with my card
  function openForm(card) {
    setAlumniForm({
      Contact_Email: card ? card.Email : loggedInUser.Email || "",
      Batch: card ? card.Batch : "",
      Department: card ? card.Department : loggedInUser.Department || "",
      Graduation_Year: card ? String(card.Graduation_Year) : "",
    });
    setPhotoFile(null);
    setIsFormOpen(true);
  }

  function handleFormFieldChange(event) {
    setAlumniForm({ ...alumniForm, [event.target.name]: event.target.value });
  }

  async function handleAlumniSubmit(event) {
    event.preventDefault();
    if (!isAlumniFormValid(alumniForm)) {
      setStatusMessage("Please fill a valid email, batch, department and a graduation year (only past or current years).");
      setIsStatusError(true);
      return;
    }
    const formData = new FormData();
    Object.keys(alumniForm).forEach(function (fieldName) { formData.append(fieldName, alumniForm[fieldName]); });
    if (photoFile !== null) formData.append("photo", photoFile);

    try {
      const saved = myCard === null ? await createAlumniCard(formData) : await updateAlumniCard(myCard.Alumni_id, formData);
      setMyCard(saved);
      setCardList(await fetchAllAlumni());
      setIsFormOpen(false);
      showOk(myCard === null ? "Your alumni card is live." : "Your alumni card was updated.");
    } catch (error) {
      showProblem(error, "Could not save your card. Please make sure the server is running.");
    }
  }

  async function handleDeleteClick(card) {
    if (!window.confirm("Delete this alumni card?")) return;
    try {
      await deleteAlumniCard(card.Alumni_id);
      setCardList(cardList.filter(function (item) { return item.Alumni_id !== card.Alumni_id; }));
      if (myCard !== null && myCard.Alumni_id === card.Alumni_id) setMyCard(null);
      showOk("Alumni card deleted.");
    } catch (error) {
      showProblem(error, "Could not delete the card.");
    }
  }

  // Contact details are only for logged-in people
  if (loggedInUser === null) {
    return (
      <div className="message-empty">
        <p>Please log in to see alumni contact cards.</p>
        <button className="btn" onClick={function () { navigate("/login"); }}>Go to login</button>
      </div>
    );
  }

  const visibleCards = filterAlumni(cardList, searchText, selectedDepartment, selectedYear);

  return (
    <div>
      <h2>Alumni Connect</h2>
      <p className="muted">Graduates share their contact details here so current students can reach out for guidance.</p>

      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}

      {isStudent && (
        <div className="toolbar">
          {myCard === null ? (
            <button className="btn btn-yellow" onClick={function () { isFormOpen ? setIsFormOpen(false) : openForm(null); }}>
              I am an alumnus / alumna: create my card
            </button>
          ) : (
            <>
              <button className="btn" onClick={function () { openForm(myCard); }}>Edit my card</button>
              <button className="btn" onClick={function () { handleDeleteClick(myCard); }}>Delete my card</button>
            </>
          )}
        </div>
      )}

      {isFormOpen && (
        <form className="form-box fade-in" onSubmit={handleAlumniSubmit}>
          <h3>{myCard === null ? "Create your alumni card" : "Edit your alumni card"}</h3>
          <p className="muted">One account can have one card. Your graduation year confirms that you are an alumnus / alumna.</p>
          <label>Contact email</label>
          <input name="Contact_Email" value={alumniForm.Contact_Email} onChange={handleFormFieldChange} />
          <label>Batch</label>
          <input name="Batch" placeholder="e.g. 45" value={alumniForm.Batch} onChange={handleFormFieldChange} />
          <label>Department</label>
          <select name="Department" value={alumniForm.Department} onChange={handleFormFieldChange}>
            <option value="">Choose department</option>
            {getDepartmentOptions(departmentList, alumniForm.Department).map(function (name) { return <option key={name}>{name}</option>; })}
          </select>
          <label>Graduation year</label>
          <select name="Graduation_Year" value={alumniForm.Graduation_Year} onChange={handleFormFieldChange}>
            <option value="">Choose graduation year</option>
            {getGraduationYearList().map(function (year) { return <option key={year}>{year}</option>; })}
          </select>
          <label>Photo (optional, your profile picture is used if you skip this)</label>
          <input type="file" accept="image/*" onChange={function (event) { setPhotoFile(event.target.files[0] || null); }} />
          <br /><br />
          <button className="btn">{myCard === null ? "Create card" : "Save changes"}</button>
        </form>
      )}

      <div className="toolbar">
        <input placeholder="Search by name, batch or department" value={searchText} onChange={function (event) { setSearchText(event.target.value); }} />
        <select value={selectedDepartment} onChange={function (event) { setSelectedDepartment(event.target.value); }}>
          <option value="">All departments</option>
          {departmentList.map(function (name) { return <option key={name}>{name}</option>; })}
        </select>
        <select value={selectedYear} onChange={function (event) { setSelectedYear(event.target.value); }}>
          <option value="">All graduation years</option>
          {getGraduationYearList().map(function (year) { return <option key={year}>{year}</option>; })}
        </select>
      </div>

      {isLoading && <div className="spinner"></div>}
      {!isLoading && visibleCards.length === 0 && <p className="message-empty">No alumni cards found.</p>}

      <div className="grid">
        {visibleCards.map(function (card) {
          return (
            <AlumniCard key={card.Alumni_id} card={card}>
              {isAdmin && <button className="btn btn-danger" onClick={function () { handleDeleteClick(card); }}>Remove card</button>}
            </AlumniCard>
          );
        })}
      </div>
    </div>
  );
}
