import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { departmentList } from "../../sampleData";
import { saveLoggedInUser, getLoggedInUser, isBackendError } from "../../user/userFunctions";
import { isAdminLoggedIn } from "../adminFunctions";
import { updateAdminProfile, updateAdminProfilePicture } from "../adminApi";
import { getOptionList, AdminOnlyMessage } from "./adminShared";

// Admin profile page: email and password cannot be changed, the picture can
export function AdminProfilePage() {
  const navigate = useNavigate();
  const savedUser = getLoggedInUser();
  const [profileValues, setProfileValues] = useState(savedUser);
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);
  const [isPictureBusy, setIsPictureBusy] = useState(false);

  // Update one profile field while typing
  function handleFieldChange(event) {
    setProfileValues({ ...profileValues, [event.target.name]: event.target.value });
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
      const updatedAdmin = await updateAdminProfilePicture(savedUser.admin_id, pickedFile);
      // only the picture changes here; unsaved text edits stay in the form
      saveLoggedInUser({ ...savedUser, Profile_Pic: updatedAdmin.Profile_Pic, token: updatedAdmin.token || savedUser.token, role: "admin" });
      setProfileValues({ ...profileValues, Profile_Pic: updatedAdmin.Profile_Pic });
      setStatusMessage("Profile picture updated.");
      setIsStatusError(false);
    } catch (error) {
      if (isBackendError(error) && error.status === 401) {
        navigate("/admin/login", { state: { message: error.message } });
        return;
      }
      setStatusMessage(isBackendError(error) ? error.message : "Could not reach the server, so the picture was NOT changed.");
      setIsStatusError(true);
    }
    setIsPictureBusy(false);
  }

  // Save the profile to the backend and localStorage
  async function handleSaveClick() {
    try {
      await updateAdminProfile(profileValues.admin_id, profileValues);
    } catch (error) {
      if (isBackendError(error)) {
        setStatusMessage(error.message);
        setIsStatusError(true);
        if (error.status === 401) {
          navigate("/admin/login", { state: { message: error.message } });
        }
        return;
      }
      console.log("Backend not connected, saved on this device only.");
    }
    saveLoggedInUser(profileValues);
    setStatusMessage("Profile saved.");
    setIsStatusError(false);
  }

  if (!isAdminLoggedIn()) {
    return <AdminOnlyMessage />;
  }

  return (
    <div className="form-box">
      <h2>Admin profile</h2>
      <img className="faculty-photo" src={profileValues.Profile_Pic} alt="Admin" />
      <div>
        <label className="btn" style={{ cursor: isPictureBusy ? "default" : "pointer", display: "inline-block" }}>
          {isPictureBusy ? "Uploading..." : "Change picture"}
          <input type="file" accept="image/*" style={{ display: "none" }} disabled={isPictureBusy} onChange={handlePictureChange} />
        </label>
      </div>
      <p className="muted">Admin ID: {profileValues.admin_id} (cannot be changed)</p>
      <label>Name</label>
      <input name="Name" value={profileValues.Name} onChange={handleFieldChange} />
      <label>Email (cannot be changed)</label>
      <input name="Email" value={profileValues.Email} disabled />
      <label>Department</label>
      <select name="Department" value={profileValues.Department} onChange={handleFieldChange}>
        <option value="">Choose department</option>
        {getOptionList(departmentList, profileValues.Department).map(function (name) {
          return <option key={name}>{name}</option>;
        })}
      </select>
      <label>Phone number</label>
      <input name="Phone_number" value={profileValues.Phone_number} onChange={handleFieldChange} />
      <label>Username</label>
      <input name="UserName" value={profileValues.UserName} onChange={handleFieldChange} />
      {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}
      <button className="btn btn-yellow" onClick={handleSaveClick}>Save changes</button>
    </div>
  );
}