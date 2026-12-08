import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getLoggedInUser, isBackendError } from "../userFunctions";
import { CgpaSection } from "../../cgpa/CgpaSection";
import { tabKinds } from "./dashboardKinds";
import { DashboardItem } from "./DashboardItem";

// Dashboard where the student sees, edits and deletes everything they have uploaded:
// notes, question banks, books, equipment, discussions, events and their alumni card
export function DashboardPage() {
  const navigate = useNavigate();
  const loggedInUser = getLoggedInUser();
  const isStudent = loggedInUser !== null && loggedInUser.role === "student";
  const [activeTab, setActiveTab] = useState("notes");
  // tab name -> the student's items; a tab that is missing here has not been loaded yet
  const [lists, setLists] = useState({});
  const [statusMessage, setStatusMessage] = useState("");
  const [isStatusError, setIsStatusError] = useState(false);

  // Show a backend problem, or go to login if the session expired
  function handleProblem(error) {
    if (typeof error === "string") {
      setStatusMessage(error);
    } else if (isBackendError(error)) {
      if (error.status === 401) {
        navigate("/login", { state: { message: error.message } });
        return;
      }
      setStatusMessage(error.message);
    } else {
      setStatusMessage("Could not reach the server. Please make sure it is running.");
    }
    setIsStatusError(true);
  }

  // Load one tab's items (only once)
  async function loadTab(tabName) {
    if (lists[tabName] !== undefined) {
      return;
    }
    let loadedList = [];
    try {
      loadedList = await tabKinds[tabName].fetchList();
    } catch (error) {
      handleProblem(error);
    }
    setLists(function (oldLists) { return { ...oldLists, [tabName]: loadedList }; });
  }

  // Load notes and question banks when the page opens
  useEffect(function () {
    if (!isStudent) {
      return;
    }
    loadTab("notes");
    loadTab("questions");
  }, []);

  // Switch tab and load its items the first time
  function handleTabClick(tabName) {
    setActiveTab(tabName);
    setStatusMessage("");
    if (tabName !== "cgpa") {
      loadTab(tabName);
    }
  }

  // Replace one saved item in its list
  function handleItemSaved(tabName, savedItem) {
    const idField = tabKinds[tabName].idField;
    setLists(function (oldLists) {
      return {
        ...oldLists,
        [tabName]: oldLists[tabName].map(function (item) { return item[idField] === savedItem[idField] ? savedItem : item; }),
      };
    });
    setStatusMessage("Changes saved.");
    setIsStatusError(false);
  }

  // Remove one deleted item from its list
  function handleItemDeleted(tabName, itemId) {
    const idField = tabKinds[tabName].idField;
    setLists(function (oldLists) {
      return { ...oldLists, [tabName]: oldLists[tabName].filter(function (item) { return item[idField] !== itemId; }) };
    });
    setStatusMessage("Deleted.");
    setIsStatusError(false);
  }

  // One pill button of the dashboard menu (yellow when it is the open tab)
  function renderTabButton(tabName, label, showCount) {
    const list = lists[tabName];
    const countText = showCount && list !== undefined ? " (" + list.length + ")" : "";
    return (
      <button className={activeTab === tabName ? "btn btn-yellow" : "btn"} onClick={function () { handleTabClick(tabName); }}>
        {label}{countText}
      </button>
    );
  }

  // Only logged-in students can see the dashboard
  if (!isStudent) {
    return (
      <div className="message-empty">
        <p>Please log in as a student to see your dashboard.</p>
        <button className="btn" onClick={function () { navigate("/login"); }}>Go to login</button>
      </div>
    );
  }

  const activeKind = tabKinds[activeTab];
  const activeList = lists[activeTab];

  return (
    <div>
      <h2>My dashboard</h2>
      <div className="toolbar">
        {renderTabButton("notes", "My notes", true)}
        {renderTabButton("questions", "My question banks", true)}
        <button className={activeTab === "cgpa" ? "btn btn-yellow" : "btn"} onClick={function () { handleTabClick("cgpa"); }}>
          My CGPA
        </button>
        {renderTabButton("books", "My books", true)}
        {renderTabButton("equipment", "My equipment", true)}
      </div>
      <div className="toolbar">
        {renderTabButton("discussions", "My discussions", true)}
        {renderTabButton("events", "My events", true)}
        {renderTabButton("alumni", "My alumni card", false)}
      </div>

      {activeTab === "cgpa" && <CgpaSection />}

      {activeTab !== "cgpa" && (
        <>
          {statusMessage !== "" && <div className={isStatusError ? "message-error" : "message-ok"}>{statusMessage}</div>}
          {activeList === undefined && <div className="spinner"></div>}
          {activeList !== undefined && activeList.length === 0 && (
            <div className="message-empty">
              <p>{activeKind.emptyText}</p>
              {activeKind.emptyButton && (
                <button className="btn btn-yellow" onClick={function () { navigate(activeKind.emptyButton.path); }}>
                  {activeKind.emptyButton.text}
                </button>
              )}
            </div>
          )}
          <div className="grid">
            {(activeList || []).map(function (item) {
              return (
                <DashboardItem
                  key={activeTab + "-" + item[activeKind.idField]}
                  kind={activeKind}
                  item={item}
                  onSaved={function (savedItem) { handleItemSaved(activeTab, savedItem); }}
                  onDeleted={function (itemId) { handleItemDeleted(activeTab, itemId); }}
                  onProblem={handleProblem}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}