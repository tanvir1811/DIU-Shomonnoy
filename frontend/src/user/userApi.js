import { getAuthHeader, makeApiError, makeAuthApiError } from "./userFunctions";

const BASE_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api/users";

// Send the signup form (with the picture) to the backend
export async function signupStudent(formData) {
  const response = await fetch(BASE_URL + "/signup", { method: "POST", body: formData });
  if (!response.ok) {
    throw await makeApiError(response, "Signup failed");
  }
  return response.json();
}

// Send email and password to the backend to log in
export async function loginStudent(email, password) {
  const response = await fetch(BASE_URL + "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Email: email, Password: password }),
  });
  if (!response.ok) {
    throw await makeApiError(response, "Login failed");
  }
  return response.json();
}

// Send the edited profile to the backend
export async function updateStudentProfile(studentId, profileValues) {
  const response = await fetch(BASE_URL + "/" + studentId, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(profileValues),
  });
  if (!response.ok) {
    throw await makeAuthApiError(response, "Profile update failed");
  }
  return response.json();
}

// NEW: change the logged-in student's profile picture
export async function updateStudentProfilePicture(studentId, pictureFile) {
  const formData = new FormData();
  formData.append("Profile_Pic", pictureFile);
  const response = await fetch(BASE_URL + "/" + studentId + "/picture", {
    method: "PUT",
    headers: { ...getAuthHeader() }, // no Content-Type: the browser sets it for FormData
    body: formData,
  });
  if (!response.ok) {
    throw await makeAuthApiError(response, "Could not change the picture");
  }
  return response.json();
}

// NEW: change the logged-in student's password
export async function changeStudentPassword(studentId, currentPassword, newPassword) {
  const response = await fetch(BASE_URL + "/" + studentId + "/password", {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ CurrentPassword: currentPassword, NewPassword: newPassword }),
  });
  if (!response.ok) {
    throw await makeAuthApiError(response, "Could not change the password");
  }
  return response.json();
}

// Delete the logged-in student's account (the password confirms it)
export async function deleteStudentAccount(studentId, password) {
  const response = await fetch(BASE_URL + "/" + studentId, {
    method: "DELETE",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ Password: password }),
  });
  if (!response.ok) {
    throw await makeAuthApiError(response, "Account deletion failed");
  }
  return response.json();
}