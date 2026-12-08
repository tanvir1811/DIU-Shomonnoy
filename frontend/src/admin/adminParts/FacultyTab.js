import React, { useState } from "react";
import { departmentList, teacherDesignationList } from "../../sampleData";
import { getEmptyFacultyForm, removeItemFromList } from "../adminFunctions";
import { fetchAllFaculty, addFaculty, updateFaculty, deleteFacultyById } from "../../faculty/facultyApi";
import { isFacultyFormValid } from "../../faculty/facultyFunctions";
import { getOptionList } from "./adminShared";

export function FacultyTab({ facultyList, setFacultyList, setStatusMessage, stopOnBackendError }) {
  const [facultyForm, setFacultyForm] = useState(getEmptyFacultyForm());
  const [editingFacultyId, setEditingFacultyId] = useState(null);
  // faculty photo upload
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [fileInputKey, setFileInputKey] = useState(0); // changing this clears the file input
  // the "Created faculties" bar opens and closes the list
  const [isFacultyListOpen, setIsFacultyListOpen] = useState(false);

  // Update one faculty form field
  function handleFacultyFieldChange(event) {
    setFacultyForm({ ...facultyForm, [event.target.name]: event.target.value });
  }

  // The admin picked a photo file from the computer
  function handlePhotoChange(event) {
    const chosenFile = event.target.files[0];
    if (!chosenFile) {
      setPhotoFile(null);
      setPhotoPreview("");
      return;
    }
    if (!chosenFile.type.startsWith("image/")) {
      setStatusMessage("Please choose an image file (jpg, png, webp...).");
      event.target.value = "";
      return;
    }
    setPhotoFile(chosenFile);
    setPhotoPreview(URL.createObjectURL(chosenFile));
  }

  // Empty the faculty form, the chosen photo and the edit mode
  function resetFacultyForm() {
    setFacultyForm(getEmptyFacultyForm());
    setEditingFacultyId(null);
    setPhotoFile(null);
    setPhotoPreview("");
    setFileInputKey(fileInputKey + 1);
  }

  // Add a new faculty or save changes to the one being edited
  async function handleFacultySubmit(event) {
    event.preventDefault();
    if (!isFacultyFormValid(facultyForm)) {
      setStatusMessage("Please fill name, designation, a valid email and department.");
      return;
    }

    let savedOnBackend = false;
    try {
      if (editingFacultyId === null) {
        await addFaculty(facultyForm, photoFile);
      } else {
        await updateFaculty(editingFacultyId, facultyForm, photoFile);
      }
      savedOnBackend = true;
    } catch (error) {
      if (stopOnBackendError(error)) { return; }
      console.log("Backend off, local only.");
    }

    if (savedOnBackend) {
      // reload so the list has the real ids and the uploaded photo links
      try { setFacultyList(await fetchAllFaculty()); } catch (error) { console.log("Could not reload faculty."); }
    } else if (editingFacultyId === null) {
      const newFaculty = { ...facultyForm, Image: photoPreview || facultyForm.Image, Faculty_listing_id: Date.now() };
      setFacultyList([...facultyList, newFaculty]);
    } else {
      setFacultyList(facultyList.map(function (faculty) {
        if (faculty.Faculty_listing_id === editingFacultyId) {
          return { ...facultyForm, Image: photoPreview || facultyForm.Image, Faculty_listing_id: editingFacultyId };
        }
        return faculty;
      }));
    }

    resetFacultyForm();
    setIsFacultyListOpen(true);
    setStatusMessage("Faculty saved.");
  }

  // Put a faculty's details into the form so it can be edited
  function handleEditFacultyClick(faculty) {
    setFacultyForm(faculty);
    setEditingFacultyId(faculty.Faculty_listing_id);
    setPhotoFile(null);
    setPhotoPreview("");
    setFileInputKey(fileInputKey + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Delete a faculty after the admin confirms
  async function handleDeleteFacultyClick(facultyId) {
    if (!window.confirm("Delete this faculty member?")) { return; }
    try { await deleteFacultyById(facultyId); } catch (error) { if (stopOnBackendError(error)) { return; } console.log("Backend off, local only."); }
    setFacultyList(removeItemFromList(facultyList, "Faculty_listing_id", facultyId));
  }

  // the photo shown in the form: the newly chosen one, or the saved one while editing
  const shownPhoto = photoPreview || facultyForm.Image;

  return (
    <div>
      {/* Faculty form fields follow the ERD order: Name, Designation, Email, Department, Image, Counseling_Hour */}
      <form className="form-box" onSubmit={handleFacultySubmit}>
        <h3>{editingFacultyId === null ? "Add faculty" : "Edit faculty"}</h3>
        <input name="Name" placeholder="Name" value={facultyForm.Name} onChange={handleFacultyFieldChange} />
        <select name="Designation" value={facultyForm.Designation} onChange={handleFacultyFieldChange}>
          <option value="">Choose designation</option>
          {getOptionList(teacherDesignationList, facultyForm.Designation).map(function (name) {
            return <option key={name}>{name}</option>;
          })}
        </select>
        <input name="Email" placeholder="Email" value={facultyForm.Email} onChange={handleFacultyFieldChange} />
        <select name="Department" value={facultyForm.Department} onChange={handleFacultyFieldChange}>
          <option value="">Choose department</option>
          {getOptionList(departmentList, facultyForm.Department).map(function (name) {
            return <option key={name}>{name}</option>;
          })}
        </select>

        <label>Profile picture</label>
        {shownPhoto && <img className="faculty-photo" src={shownPhoto} alt="Faculty preview" />}
        <input key={fileInputKey} type="file" accept="image/*" onChange={handlePhotoChange} />
        {editingFacultyId !== null && <p className="muted">Leave the file empty to keep the current picture.</p>}

        <input name="Counseling_Hour" placeholder="Counseling hour" value={facultyForm.Counseling_Hour} onChange={handleFacultyFieldChange} />

        <br /><br />
        <button className="btn">{editingFacultyId === null ? "Add faculty" : "Save changes"}</button>
        {editingFacultyId !== null && (
          <button type="button" className="btn" onClick={resetFacultyForm}>Cancel edit</button>
        )}
      </form>

      {/* Click this bar to show or hide every created faculty */}
      <button
        type="button"
        className="btn"
        style={{ width: "100%", display: "flex", justifyContent: "space-between", marginTop: "16px" }}
        onClick={function () { setIsFacultyListOpen(!isFacultyListOpen); }}
        aria-expanded={isFacultyListOpen}
      >
        <span>Created faculties ({facultyList.length})</span>
        <span aria-hidden="true">{isFacultyListOpen ? "▲" : "▼"}</span>
      </button>

      {isFacultyListOpen && (
        <div className="grid">
          {facultyList.length === 0 && <p className="message-empty">No faculty added yet.</p>}
          {facultyList.map(function (faculty) {
            return (
              <div className="card" key={faculty.Faculty_listing_id}>
                {faculty.Image && <img className="faculty-photo" src={faculty.Image} alt={faculty.Name} />}
                <h3>{faculty.Name}</h3>
                <p className="muted">{faculty.Designation}</p>
                <p className="muted">{faculty.Email}</p>
                <p className="muted">{faculty.Department}</p>
                {faculty.Counseling_Hour && <p className="muted">Counseling: {faculty.Counseling_Hour}</p>}
                <div className="row-actions">
                  <button className="btn" onClick={function () { handleEditFacultyClick(faculty); }}>Edit</button>
                  <button className="btn btn-danger" onClick={function () { handleDeleteFacultyClick(faculty.Faculty_listing_id); }}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}