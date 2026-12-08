import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { departmentList } from "../../sampleData";
import { updateStudentProfile, updateStudentProfilePicture, changeStudentPassword, deleteStudentAccount } from "../userApi";
import { getLoggedInUser, saveLoggedInUser, logoutUser, isBackendError } from "../userFunctions";

// Profile page: the details are read-only until the student clicks Edit.
// The picture and the password can be changed too, and the account can be deleted.
export function ProfilePage() {
  const navigate = useNavigate();
  const savedUser = getLoggedInUser();
  const [profileValues, setProfileValues] = useState(savedUser);
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  // profile picture
  const [isPictureBusy, setIsPictureBusy] = useState(false);
  // password change
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isPasswordBusy, setIsPasswordBusy] = useState(false);
  // account deletion
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleteBusy, setIsDeleteBusy] = useState(false);

  // Update one profile field while typing
  function handleFieldChange(event) {
    setProfileValues({ ...profileValues, [event.target.name]: event.target.value });
  }

  // Unlock the fields
  function handleEditClick() {
    setStatusMessage("");
    setIsEditing(true);
  }

  // Throw the changes away and lock the fields again
  function handleCancelClick() {
    setProfileValues(savedUser);
    setStatusMessage("");
    setIsEditing(false);
  }

  // Upload a new profile picture right away
  async function handlePictureChange(event) {
    const pickedFile = event.target.files[0];
    event.target.value = ""; // lets the same file be picked again later
    if (!pickedFile) return;
    if (!pickedFile.type.startsWith("image/")) {
      setStatusMessage("Please choose an image file.");
      setIsStatusError(true);
      return;
    }
    setIsPictureBusy(true);
    try {
      const updatedUser = await updateStudentProfilePicture(savedUser.student_id, pickedFile);
      // only the picture changes here; unsaved text edits stay in the form
      saveLoggedInUser({ ...savedUser, Profile_Pic: updatedUser.Profile_Pic, token: updatedUser.token || savedUser.token, role: "student" });
      setProfileValues({ ...profileValues, Profile_Pic: updatedUser.Profile_Pic });
      setStatusMessage("Profile picture updated.");
      setIsStatusError(false);
    } catch (error) {
      if (isBackendError(error) && error.status === 401) {
        navigate("/login", { state: { message: error.message } });
        return;
      }
      setStatusMessage(isBackendError(error) ? error.message : "Could not reach the server, so the picture was NOT changed.");
      setIsStatusError(true);
    }
    setIsPictureBusy(false);
  }

  // Save the edited profile to the backend and localStorage
  async function handleSaveClick() {
    try {
      await updateStudentProfile(profileValues.student_id, profileValues);
    } catch (error) {
      if (isBackendError(error)) {
        setStatusMessage(error.message);
        setIsStatusError(true);
        if (error.status === 401) {
          navigate("/login", { state: { message: error.message } });
        }
        return;
      }
      console.log("Backend not connected, saved on this device only.");
    }
    saveLoggedInUser(profileValues);
    setStatusMessage("Profile saved.");
    setIsStatusError(false);
    setIsEditing(false);
  }

  // Show the change-password box
  function handlePasswordOpen() {
    setStatusMessage("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setIsChangingPassword(true);
  }

  // Hide the change-password box
  function handlePasswordCancel() {
    setIsChangingPassword(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
  }

  // Check the three boxes, then send them to the backend
  async function handlePasswordSave() {
    if (currentPassword === "" || newPassword === "" || confirmPassword === "") {
      setPasswordError("Please fill all three boxes.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new password and the confirmation do not match.");
      return;
    }
    setIsPasswordBusy(true);
    try {
      await changeStudentPassword(savedUser.student_id, currentPassword, newPassword);
    } catch (error) {
      setIsPasswordBusy(false);
      if (isBackendError(error)) {
        if (error.status === 401) {
          navigate("/login", { state: { message: error.message } });
          return;
        }
        setPasswordError(error.message); // e.g. "Current password is wrong."
        return;
      }
      setPasswordError("Could not reach the server, so your password was NOT changed.");
      return;
    }
    setIsPasswordBusy(false);
    handlePasswordCancel();
    setStatusMessage("Password changed.");
    setIsStatusError(false);
  }

  // Show the password box for account deletion
  function handleDeleteClick() {
    setStatusMessage("");
    setDeletePassword("");
    setDeleteError("");
    setIsDeleting(true);
  }

  // Hide the password box for account deletion
  function handleDeleteCancel() {
    setIsDeleting(false);
    setDeletePassword("");
    setDeleteError("");
  }

  // Delete the account on the backend, then log out and leave the profile page
  async function handleDeleteConfirm() {
    if (deletePassword === "") {
      setDeleteError("Please enter your password to confirm.");
      return;
    }
    setIsDeleteBusy(true);
    try {
      await deleteStudentAccount(savedUser.student_id, deletePassword);
    } catch (error) {
      setIsDeleteBusy(false);
      if (isBackendError(error)) {
        if (error.status === 401) {
          // the login expired (makeAuthApiError already cleared it)
          navigate("/login", { state: { message: error.message } });
          return;
        }
        setDeleteError(error.message); // e.g. "Wrong password."
        return;
      }
      // the request never reached the server: do NOT pretend the account was deleted
      setDeleteError("Could not reach the server, so your account was NOT deleted. Please make sure the server is running and try again.");
      return;
    }
    logoutUser();
    navigate("/signup");
  }

  if (savedUser === null) {
    return (
      <div className="message-empty">
        <p>Please log in to see your profile.</p>
        <button className="btn" onClick={function () { navigate("/login"); }}>Go to login</button>
      </div>
    );
  }

  return (
    <div className="form-box">
      <h2>My profile</h2>
      <img className="faculty-photo" src={profileValues.Profile_Pic} alt="Profile" />
      <div>
        <label className="btn" style={{ cursor: isPictureBusy ? "default" : "pointer", display: "inline-block" }}>
          {isPictureBusy ? "Uploading..." : "Change picture"}
          <input type="file" accept="image/*" style={{ display: "none" }} disabled={isPictureBusy} onChange={handlePictureChange} />
        </label>
      </div>
      <p className="muted">Student ID: {profileValues.student_id} (cannot be changed)</p>
      <label>Name</label>
      <input name="Name" value={profileValues.Name} onChange={handleFieldChange} disabled={!isEditing} />
      <label>Email</label>
      <input name="Email" value={profileValues.Email} onChange={handleFieldChange} disabled={!isEditing} />
      <label>Department</label>
      <select name="Department" value={profileValues.Department} onChange={handleFieldChange} disabled={!isEditing}>
        {departmentList.map(function (departmentName) {
          return <option key={departmentName}>{departmentName}</option>;
        })}
      </select>
      <label>Phone number</label>
      <input name="Phone_number" value={profileValues.Phone_number} onChange={handleFieldChange} disabled={!isEditing} />
      <label>Username</label>
      <input name="UserName" autoComplete="off" value={profileValues.UserName} onChange={handleFieldChange} disabled={!isEditing} />
      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}
      <div className="row-actions">
        {!isEditing && <button className="btn btn-yellow" onClick={handleEditClick}>Edit</button>}
        {!isEditing && <button className="btn" onClick={handlePasswordOpen} disabled={isChangingPassword}>Change password</button>}
        {!isEditing && (
          <button className="btn" style={{ background: "#dc2626", color: "#fff" }} onClick={handleDeleteClick} disabled={isDeleting}>
            Delete
          </button>
        )}
        {isEditing && <button className="btn btn-yellow" onClick={handleSaveClick}>Save changes</button>}
        {isEditing && <button className="btn" onClick={handleCancelClick}>Cancel</button>}
        <button className="btn" onClick={function () { navigate("/dashboard"); }}>My dashboard</button>
      </div>

      {isChangingPassword && (
        <div className="card" style={{ marginTop: "16px" }}>
          <h3>Change your password</h3>
          <label>Current password</label>
          <input type="password" autoComplete="current-password" value={currentPassword} onChange={function (event) { setCurrentPassword(event.target.value); }} />
          <label>New password</label>
          <input type="password" autoComplete="new-password" value={newPassword} onChange={function (event) { setNewPassword(event.target.value); }} />
          <label>Confirm new password</label>
          <input type="password" autoComplete="new-password" value={confirmPassword} onChange={function (event) { setConfirmPassword(event.target.value); }} />
          {passwordError !== "" && <div className="message-error">{passwordError}</div>}
          <div className="row-actions">
            <button className="btn btn-yellow" disabled={isPasswordBusy} onClick={handlePasswordSave}>
              {isPasswordBusy ? "Saving..." : "Save password"}
            </button>
            <button className="btn" disabled={isPasswordBusy} onClick={handlePasswordCancel}>Cancel</button>
          </div>
        </div>
      )}

      {isDeleting && (
        <div className="card" style={{ marginTop: "16px" }}>
          <h3>Delete your account?</h3>
          <p className="muted">
            This permanently removes your account and everything you posted: notes, question banks, books, equipment, discussions, comments, events, alumni card and CGPA records. It cannot be undone.
          </p>
          <label>Enter your password to confirm</label>
          <input
            type="password"
            autoComplete="current-password"
            value={deletePassword}
            onChange={function (event) { setDeletePassword(event.target.value); }}
          />
          {deleteError !== "" && <div className="message-error">{deleteError}</div>}
          <div className="row-actions">
            <button className="btn" style={{ background: "#dc2626", color: "#fff" }} disabled={isDeleteBusy} onClick={handleDeleteConfirm}>
              {isDeleteBusy ? "Deleting..." : "Yes, delete my account"}
            </button>
            <button className="btn" disabled={isDeleteBusy} onClick={handleDeleteCancel}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}