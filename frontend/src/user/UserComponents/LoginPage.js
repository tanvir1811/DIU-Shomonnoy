import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { loginStudent } from "../userApi";
import { saveLoggedInUser, isEmailValid, isBackendError } from "../userFunctions";

// Login page for students
export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // starts with a message when we were sent here because the old login expired
  const [errorMessage, setErrorMessage] = useState((location.state && location.state.message) || "");

  // Try to log in with the backend, or use a demo user if it is offline
  async function handleLoginSubmit(event) {
    event.preventDefault();
    if (!isEmailValid(email) || password === "") {
      setErrorMessage("Please enter your email and password.");
      return;
    }
    let loggedInUser = { student_id: "000-00-0000", Name: "Demo Student", Email: email, Department: "CSE", Phone_number: "", UserName: "demo", Profile_Pic: "https://i.pravatar.cc/150?img=5", role: "student" };
    try {
      loggedInUser = await loginStudent(email, password);
      loggedInUser.role = "student";
    } catch (error) {
      if (isBackendError(error)) {
        // wrong email or password, etc. Stay on this page (a demo user has no token and cannot upload)
        setErrorMessage(error.message);
        return;
      }
      console.log("Backend not connected, using demo user.");
    }
    saveLoggedInUser(loggedInUser);
    navigate("/dashboard");
  }

  return (
    <form className="form-box" onSubmit={handleLoginSubmit} autoComplete="on">
      <h2>Welcome back</h2>
      <label>Email</label>
      <input name="email" autoComplete="username" value={email} onChange={function (event) { setEmail(event.target.value); }} />
      <label>Password</label>
      <input type="password" name="password" autoComplete="current-password" value={password} onChange={function (event) { setPassword(event.target.value); }} />
      {errorMessage !== "" && <div className="message-error">{errorMessage}</div>}
      <button className="btn btn-yellow">Log in</button>
      <p className="muted">New here? <Link to="/signup">Create an account</Link></p>
    </form>
  );
}