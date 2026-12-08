import React from "react";
import { useNavigate } from "react-router-dom";

// Options for a dropdown: the list from sampleData.js, plus the saved value if it is not in that list
// (so an older record is not shown blank)
export function getOptionList(optionList, currentValue) {
  if (currentValue && !optionList.includes(currentValue)) {
    return [currentValue, ...optionList];
  }
  return optionList;
}

// Shown when a non-admin opens an admin page
export function AdminOnlyMessage() {
  const navigate = useNavigate();
  return (
    <div className="message-empty">
      <p>Admins only. Please log in.</p>
      <button className="btn" onClick={function () { navigate("/admin/login"); }}>Admin login</button>
    </div>
  );
}