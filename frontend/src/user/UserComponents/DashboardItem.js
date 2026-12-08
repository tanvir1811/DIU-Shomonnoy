import React, { useState } from "react";

// A dropdown list plus the saved value if it is not in the list (so an older value is not shown blank)
function getOptionList(optionList, currentValue) {
  if (currentValue && !optionList.includes(currentValue)) {
    return [currentValue, ...optionList];
  }
  return optionList;
}

// Only the fields that are shown for these values (for example Price is hidden for Lend)
function getShownFields(kind, values) {
  return kind.fields.filter(function (field) {
    return !field.showWhen || field.showWhen(values);
  });
}

// One card in the dashboard (view mode and edit mode)
export function DashboardItem({ kind, item, onSaved, onDeleted, onProblem }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [editValues, setEditValues] = useState(kind.toFormValues(item));
  const [newFiles, setNewFiles] = useState({});

  // Open the edit form with the item's current values
  function handleEditClick() {
    setEditValues(kind.toFormValues(item));
    setNewFiles({});
    setIsEditing(true);
  }

  // Update one field while typing
  function handleFieldChange(event) {
    setEditValues({ ...editValues, [event.target.name]: event.target.value });
  }

  // Send the changes to the backend and update the card
  async function handleSaveClick() {
    const problemText = kind.validate(editValues);
    if (problemText !== "") {
      onProblem(problemText);
      return;
    }
    let payload;
    if (kind.sendAsJson) {
      payload = {};
      getShownFields(kind, editValues).forEach(function (field) {
        payload[field.name] = editValues[field.name];
      });
    } else {
      payload = new FormData();
      getShownFields(kind, editValues).forEach(function (field) {
        payload.append(field.name, editValues[field.name]);
      });
      kind.files.forEach(function (fileInput) {
        if (newFiles[fileInput.key]) {
          payload.append(fileInput.key, newFiles[fileInput.key]);
        }
      });
    }
    setIsBusy(true);
    try {
      const savedItem = await kind.updateItem(item[kind.idField], payload);
      onSaved({ ...item, ...editValues, ...(savedItem || {}) });
      setIsEditing(false);
      setNewFiles({});
    } catch (error) {
      onProblem(error);
    }
    setIsBusy(false);
  }

  // Ask first, then delete from the backend and remove the card
  async function handleDeleteClick() {
    if (!window.confirm("Delete this? This cannot be undone.")) {
      return;
    }
    setIsBusy(true);
    try {
      await kind.deleteItem(item[kind.idField]);
      onDeleted(item[kind.idField]);
    } catch (error) {
      onProblem(error);
      setIsBusy(false);
    }
  }

  const cardClassName = kind.cardClass ? "card " + kind.cardClass : "card";

  if (isEditing) {
    return (
      <div className={cardClassName}>
        {getShownFields(kind, editValues).map(function (field) {
          return (
            <div key={field.name}>
              <label>{field.label}</label>
              {field.type === "select" && (
                <select name={field.name} value={editValues[field.name]} onChange={handleFieldChange}>
                  {field.placeholder && <option value="">{field.placeholder}</option>}
                  {getOptionList(field.options, editValues[field.name]).map(function (option) {
                    return <option key={option}>{option}</option>;
                  })}
                </select>
              )}
              {field.type === "textarea" && (
                <textarea name={field.name} value={editValues[field.name]} onChange={handleFieldChange} />
              )}
              {field.type !== "select" && field.type !== "textarea" && (
                <input name={field.name} type={field.type} min={field.type === "number" ? "0" : undefined} value={editValues[field.name]} onChange={handleFieldChange} />
              )}
            </div>
          );
        })}
        {kind.files.map(function (fileInput) {
          return (
            <div key={fileInput.key}>
              <label>{fileInput.label}</label>
              <input
                type="file"
                onChange={function (event) { setNewFiles({ ...newFiles, [fileInput.key]: event.target.files[0] || null }); }}
              />
            </div>
          );
        })}
        <div className="row-actions">
          <button className="btn btn-yellow" disabled={isBusy} onClick={handleSaveClick}>{isBusy ? "Saving..." : "Save"}</button>
          <button className="btn" disabled={isBusy} onClick={function () { setIsEditing(false); }}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className={cardClassName}>
      {kind.renderView(item)}
      <div className="row-actions">
        <button className="btn" disabled={isBusy} onClick={handleEditClick}>Edit</button>
        <button className="btn" disabled={isBusy} onClick={handleDeleteClick}>Delete</button>
      </div>
    </div>
  );
}