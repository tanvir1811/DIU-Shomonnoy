import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { saveLoggedInUser, isEmailValid, isBackendError } from "../../user/userFunctions";
import { loginAdmin } from "../adminApi";

// Admin login page
export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // starts with a message when we were sent here because the old login expired
  const [errorMessage, setErrorMessage] = useState((location.state && location.state.message) || "");

  // Log in with the backend, or use a demo admin if it is offline
  async function handleAdminLoginSubmit(event) {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isEmailValid(cleanEmail) || password === "") {
      setErrorMessage("Please enter your email and password.");
      return;
    }
    let adminUser = { admin_id: "A-1", Name: "Demo Admin", Email: cleanEmail, Department: "CSE", Phone_number: "", UserName: "admin", Profile_Pic: "https://i.pravatar.cc/150?img=15", role: "admin" };
    try {
      adminUser = await loginAdmin(cleanEmail, password);
      adminUser.role = "admin";
    } catch (error) {
      if (isBackendError(error)) {
        // wrong email or password, etc. Stay on this page (a demo admin has no token and cannot change anything)
        setErrorMessage(error.message);
        return;
      }
      console.log("Backend not connected, using demo admin.");
    }
    saveLoggedInUser(adminUser);
    navigate("/admin/dashboard");
  }

  return (
    <form className="form-box" onSubmit={handleAdminLoginSubmit}>
      <h2>Admin login</h2>
      <label>Email</label>
      <input value={email} onChange={function (event) { setEmail(event.target.value); }} />
      <label>Password</label>
      <input type="password" value={password} onChange={function (event) { setPassword(event.target.value); }} />
      {errorMessage !== "" && <div className="message-error">{errorMessage}</div>}
      <button className="btn btn-yellow">Log in</button>
    </form>
  );
}