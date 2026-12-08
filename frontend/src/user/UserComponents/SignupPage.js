import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { departmentList } from "../../sampleData";
import { signupStudent } from "../userApi";
import { saveLoggedInUser, getSignupErrorMessage, makePicturePreviewUrl, isBackendError } from "../userFunctions";

// Signup page for new students
export function SignupPage() {
  const navigate = useNavigate();
  const [formValues, setFormValues] = useState({ student_id: "", Name: "", Email: "", Department: "CSE", Phone_number: "", UserName: "", Password: "" });
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [picturePreviewUrl, setPicturePreviewUrl] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Update one field of the form while the student types
  function handleFieldChange(event) {
    setFormValues({ ...formValues, [event.target.name]: event.target.value });
  }

  // Save the chosen picture and show a preview
  function handlePictureChange(event) {
    const pickedFile = event.target.files[0];
    if (pickedFile) {
      setProfilePictureFile(pickedFile);
      setPicturePreviewUrl(makePicturePreviewUrl(pickedFile));
    }
  }

  // Check the form, send it to the backend, then go to the dashboard
  async function handleSignupSubmit(event) {
    event.preventDefault();
    const problemText = getSignupErrorMessage(formValues, profilePictureFile);
    setErrorMessage(problemText);
    if (problemText !== "") {
      return;
    }
    setIsLoading(true);
    const formData = new FormData();
    Object.keys(formValues).forEach(function (fieldName) {
      formData.append(fieldName, formValues[fieldName]);
    });
    formData.append("Profile_Pic", profilePictureFile);
    let newUser = { ...formValues, Profile_Pic: picturePreviewUrl, role: "student" };
    try {
      newUser = await signupStudent(formData);
      newUser.role = "student";
    } catch (error) {
      if (isBackendError(error)) {
        // the backend answered with a problem (duplicate ID/email, bad value...), so show it instead of a fake account
        setErrorMessage(error.message);
        setIsLoading(false);
        return;
      }
      console.log("Backend not connected, using demo account.");
    }
    saveLoggedInUser(newUser);
    setIsLoading(false);
    navigate("/dashboard");
  }

  return (
    <form className="form-box" onSubmit={handleSignupSubmit} autoComplete="on">
      <h2>Create your account</h2>
      <label>Student ID</label>
      <input name="student_id" placeholder="213-15-4567" autoComplete="off" value={formValues.student_id} onChange={handleFieldChange} />
      <label>Profile picture</label>
      <input type="file" accept="image/*" onChange={handlePictureChange} />
      {picturePreviewUrl !== "" && <img className="faculty-photo" src={picturePreviewUrl} alt="Preview" />}
      <label>Name</label>
      <input name="Name" autoComplete="name" value={formValues.Name} onChange={handleFieldChange} />
      <label>Email</label>
      {/* autoComplete="username" makes the browser save THIS (the email) as the login name */}
      <input name="Email" autoComplete="username" value={formValues.Email} onChange={handleFieldChange} />
      <label>Department</label>
      <select name="Department" value={formValues.Department} onChange={handleFieldChange}>
        {departmentList.map(function (departmentName) {
          return <option key={departmentName}>{departmentName}</option>;
        })}
      </select>
      <label>Phone number</label>
      <input name="Phone_number" autoComplete="tel" value={formValues.Phone_number} onChange={handleFieldChange} />
      <label>Username</label>
      {/* "off" so the browser does not mistake this for the login name */}
      <input name="UserName" autoComplete="off" value={formValues.UserName} onChange={handleFieldChange} />
      <label>Password</label>
      <input type="password" name="Password" autoComplete="new-password" value={formValues.Password} onChange={handleFieldChange} />
      {errorMessage !== "" && <div className="message-error">{errorMessage}</div>}
      <button className="btn btn-yellow" disabled={isLoading}>{isLoading ? "Creating..." : "Sign up"}</button>
      <p className="muted">Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}