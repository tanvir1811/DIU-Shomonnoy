import React from "react";
import { departmentList, semesterNameList, yearList, examTypeList } from "../../sampleData";
import { getNoteHeading } from "../../note/noteFunctions";
import { fetchMyNotes, updateNoteById, deleteNoteById } from "../../note/noteApi";
import { fetchMyQuestions, updateQuestionById, deleteQuestionById } from "../../questionBank/questionApi";
import { fetchMyBooks, updateBook, deleteBook } from "../../book/bookApi";
import { askingTypeList, conditionList, isPriceNeeded, isBookFormValid, getPriceText as getBookPriceText } from "../../book/bookFunctions";
import { fetchMyEquipment, updateEquipment, deleteEquipment } from "../../equipment/equipmentApi";
import { isEquipmentFormValid, getPriceText as getEquipmentPriceText } from "../../equipment/equipmentFunctions";
import { fetchMyDiscussions, updateDiscussion, deleteDiscussion } from "../../discussion/discussionApi";
import { getTagList, isDiscussionFormValid } from "../../discussion/discussionFunctions";
import { fetchMyEvents, updateEvent, deleteEvent } from "../../event/eventApi";
import { eventTypeList, formatEventDate, toInputDate, isEventFormValid } from "../../event/eventFunctions";
import { fetchMyAlumniCard, updateAlumniCard, deleteAlumniCard } from "../../alumni/alumniApi";
import { getGraduationYearList, isAlumniFormValid } from "../../alumni/alumniFunctions";

// ---------------------------------------------------------------------------
// Everything that differs between notes, question banks, books, equipment,
// discussions, events and the alumni card lives in one "kind" object below:
//   idField     the id column of the item
//   fetchList   loads the student's own items (a list)
//   updateItem  sends the edited values (FormData, or a plain object when sendAsJson is true)
//   deleteItem  deletes the item
//   fields      the edit form: { name, label, type, options?, placeholder?, showWhen? }
//   files       optional file inputs of the edit form: { key, label }
//   toFormValues(item)  the item's values as text for the edit form
//   validate(values)    returns "" or a problem message
//   renderView(item)    what the card shows
// ---------------------------------------------------------------------------

const noteKind = {
  idField: "Note_id",
  fetchList: fetchMyNotes,
  updateItem: updateNoteById,
  deleteItem: deleteNoteById,
  fields: [
    { name: "Course_Code", label: "Course code", type: "text" },
    { name: "Course_Name", label: "Course name", type: "text" },
    { name: "Semester", label: "Semester", type: "select", options: semesterNameList },
    { name: "Year", label: "Year", type: "select", options: yearList },
    { name: "Description", label: "Description", type: "textarea" },
  ],
  files: [{ key: "file", label: "Replace file (optional)" }],
  toFormValues: function (item) {
    return {
      Course_Code: item.Course_Code || "",
      Course_Name: item.Course_Name || "",
      Semester: item.Semester || "",
      Year: String(item.Year || ""),
      Description: item.Description || "",
    };
  },
  validate: function (values) {
    if (values.Course_Code.trim() === "" || values.Course_Name.trim() === "") {
      return "Course code and course name cannot be empty.";
    }
    return "";
  },
  emptyText: "You have not uploaded any notes yet.",
  renderView: function (item) {
    return (
      <>
        <h3>{getNoteHeading(item)}</h3>
        <span className="tag">{item.Semester} {item.Year}</span>
        <p>{item.Description}</p>
        <p className="muted">{item.created_at}</p>
      </>
    );
  },
};

const questionKind = {
  idField: "QuestionBankId",
  fetchList: fetchMyQuestions,
  updateItem: updateQuestionById,
  deleteItem: deleteQuestionById,
  fields: [
    { name: "Course_Code", label: "Course code", type: "text" },
    { name: "Course_Name", label: "Course name", type: "text" },
    { name: "ExamType", label: "Exam type", type: "select", options: examTypeList },
    { name: "Department", label: "Department", type: "select", options: departmentList },
    { name: "Semester", label: "Semester", type: "select", options: semesterNameList },
    { name: "Year", label: "Year", type: "select", options: yearList },
    { name: "Details", label: "Details", type: "textarea" },
  ],
  files: [
    { key: "file", label: "Replace file (optional)" },
    { key: "answerFile", label: "Replace answer note (optional)" },
  ],
  toFormValues: function (item) {
    return {
      Course_Code: item.Course_Code || "",
      Course_Name: item.Course_Name || "",
      ExamType: item.ExamType || "",
      Department: item.Department || "",
      Semester: item.Semester || "",
      Year: String(item.Year || ""),
      Details: item.Details || "",
    };
  },
  validate: function (values) {
    if (values.Course_Code.trim() === "" || values.Course_Name.trim() === "") {
      return "Course code and course name cannot be empty.";
    }
    return "";
  },
  emptyText: "You have not uploaded any question banks yet.",
  renderView: function (item) {
    return (
      <>
        <h3>{item.Course_Code ? item.Course_Code + " - " + item.Course_Name : item.Title}</h3>
        <span className="tag">{item.ExamType}</span>
        <span className="tag">{item.Department}</span>
        <span className="tag">{item.Semester} {item.Year}</span>
        <p>{item.Details}</p>
        <p className="muted">{item.posted_at}</p>
      </>
    );
  },
};

const bookKind = {
  idField: "Listing_id",
  cardClass: "book-card",
  fetchList: fetchMyBooks,
  updateItem: updateBook,
  deleteItem: deleteBook,
  fields: [
    { name: "Title", label: "Book title", type: "text" },
    { name: "Course", label: "Course", type: "text" },
    { name: "Edition", label: "Edition", type: "text" },
    { name: "Asking_Type", label: "Asking type", type: "select", options: askingTypeList, placeholder: "Choose Rent, Buy or Lend" },
    { name: "Book_Condition", label: "Condition", type: "select", options: conditionList, placeholder: "Choose condition" },
    { name: "Price", label: "Price (৳)", type: "number", showWhen: function (values) { return isPriceNeeded(values.Asking_Type); } },
    { name: "Review", label: "Review", type: "textarea" },
  ],
  files: [{ key: "photo", label: "Replace photo (optional)" }],
  toFormValues: function (item) {
    return {
      Title: item.Title || "",
      Course: item.Course || "",
      Edition: item.Edition || "",
      Asking_Type: item.Asking_Type || "",
      Book_Condition: item.Book_Condition || "",
      Price: item.Price === null || item.Price === undefined ? "" : String(item.Price),
      Review: item.Review || "",
    };
  },
  validate: function (values) {
    return isBookFormValid(values) ? "" : "Please fill title, course, asking type, condition and a price (not needed for Lend).";
  },
  emptyText: "You have not listed any books yet.",
  renderView: function (item) {
    return (
      <>
        {item.Photo_url ? (
          <img className="book-image" src={item.Photo_url} alt={item.Title} />
        ) : (
          <div className="book-image book-no-image">No photo</div>
        )}
        <h3>{item.Title}</h3>
        <span className="tag">{item.Asking_Type}</span> <span className="tag">{item.Book_Condition}</span>
        <p>{item.Course}{item.Edition ? " · " + item.Edition + " edition" : ""}</p>
        <p><strong>{getBookPriceText(item)}</strong></p>
        {item.Review && <p>{item.Review}</p>}
        <p className="muted">{item.created_at}</p>
      </>
    );
  },
};

const equipmentKind = {
  idField: "Equipment_id",
  cardClass: "equipment-card",
  fetchList: fetchMyEquipment,
  updateItem: updateEquipment,
  deleteItem: deleteEquipment,
  fields: [
    { name: "Title", label: "Equipment name", type: "text" },
    { name: "Asking_Type", label: "Asking type", type: "select", options: askingTypeList, placeholder: "Choose Rent, Buy or Lend" },
    { name: "Equipment_Condition", label: "Condition", type: "select", options: conditionList, placeholder: "Choose condition" },
    { name: "Price", label: "Price (৳)", type: "number", showWhen: function (values) { return isPriceNeeded(values.Asking_Type); } },
    { name: "Description", label: "Description", type: "textarea" },
  ],
  files: [{ key: "picture", label: "Replace picture (optional)" }],
  toFormValues: function (item) {
    return {
      Title: item.Title || "",
      Asking_Type: item.Asking_Type || "",
      Equipment_Condition: item.Equipment_Condition || "",
      Price: item.Price === null || item.Price === undefined ? "" : String(item.Price),
      Description: item.Description || "",
    };
  },
  validate: function (values) {
    return isEquipmentFormValid(values) ? "" : "Please fill title, asking type, condition and a price (not needed for Lend).";
  },
  emptyText: "You have not listed any equipment yet.",
  renderView: function (item) {
    return (
      <>
        {item.Picture_url ? (
          <img className="equipment-image" src={item.Picture_url} alt={item.Title} />
        ) : (
          <div className="equipment-image equipment-no-image">No picture</div>
        )}
        <h3>{item.Title}</h3>
        <span className="tag">{item.Asking_Type}</span> <span className="tag">{item.Equipment_Condition}</span>
        <p><strong>{getEquipmentPriceText(item)}</strong></p>
        {item.Description && <p>{item.Description}</p>}
        <p className="muted">{item.created_at}</p>
      </>
    );
  },
};

const discussionKind = {
  idField: "discussion_id",
  sendAsJson: true,
  fetchList: fetchMyDiscussions,
  updateItem: updateDiscussion,
  deleteItem: deleteDiscussion,
  fields: [
    { name: "Title", label: "Title", type: "text" },
    { name: "Content", label: "Content", type: "textarea" },
    { name: "Tags", label: "Topic tags (comma separated, max 5)", type: "text" },
  ],
  files: [],
  toFormValues: function (item) {
    return { Title: item.Title || "", Content: item.Content || "", Tags: item.Tags || "" };
  },
  validate: function (values) {
    return isDiscussionFormValid(values) ? "" : "Please write a title and some content.";
  },
  emptyText: "You have not posted any discussions yet.",
  renderView: function (item) {
    return (
      <>
        <h3>{item.Title}</h3>
        {getTagList(item.Tags).map(function (tag) { return <span className="tag" key={tag}>{tag}</span>; })}
        <p className="pre-text">{item.Content}</p>
        <p className="muted">{item.created_at} · ▲ {item.Upvote_count} · {item.Comment_count} comments</p>
      </>
    );
  },
};

const eventKind = {
  idField: "event_id",
  fetchList: fetchMyEvents,
  updateItem: updateEvent,
  deleteItem: deleteEvent,
  fields: [
    { name: "Title", label: "Event title", type: "text" },
    { name: "Event_Type", label: "Category", type: "select", options: eventTypeList, placeholder: "Choose category" },
    { name: "Event_Date", label: "Date and time", type: "datetime-local" },
    { name: "Place", label: "Place / venue", type: "text" },
    { name: "Organizer", label: "Organizer", type: "text" },
    { name: "Description", label: "Description", type: "textarea" },
  ],
  files: [{ key: "poster", label: "Replace poster (optional)" }],
  toFormValues: function (item) {
    return {
      Title: item.Title || "",
      Event_Type: item.Event_Type || "",
      Event_Date: item.Event_Date ? toInputDate(item.Event_Date) : "",
      Place: item.Place || "",
      Organizer: item.Organizer || "",
      Description: item.Description || "",
    };
  },
  validate: function (values) {
    return isEventFormValid(values) ? "" : "Please fill title, type, date and time, place and organizer.";
  },
  emptyText: "You have not created any events yet.",
  renderView: function (item) {
    return (
      <>
        {item.Poster_url && <img className="event-poster" src={item.Poster_url} alt={item.Title} />}
        <h3>{item.Title}</h3>
        <span className="tag">{item.Event_Type}</span>
        <p><strong>{formatEventDate(item.Event_Date)}</strong></p>
        <p>📍 {item.Place}</p>
        <p className="muted">Organized by {item.Organizer}</p>
        {item.Description && <p className="pre-text">{item.Description}</p>}
        <p className="muted">{item.Interest_count} interested</p>
      </>
    );
  },
};

const alumniKind = {
  idField: "Alumni_id",
  cardClass: "alumni-card",
  // a student has at most one alumni card, so the list holds that card or nothing
  fetchList: async function () {
    const card = await fetchMyAlumniCard();
    return card ? [card] : [];
  },
  updateItem: updateAlumniCard,
  deleteItem: deleteAlumniCard,
  fields: [
    { name: "Contact_Email", label: "Contact email", type: "text" },
    { name: "Batch", label: "Batch", type: "text" },
    { name: "Department", label: "Department", type: "select", options: departmentList, placeholder: "Choose department" },
    { name: "Graduation_Year", label: "Graduation year", type: "select", options: getGraduationYearList(), placeholder: "Choose graduation year" },
  ],
  files: [{ key: "photo", label: "Replace photo (optional)" }],
  toFormValues: function (item) {
    return {
      Contact_Email: item.Email || "",
      Batch: item.Batch || "",
      Department: item.Department || "",
      Graduation_Year: String(item.Graduation_Year || ""),
    };
  },
  validate: function (values) {
    return isAlumniFormValid(values) ? "" : "Please fill a valid email, batch, department and a graduation year (only past or current years).";
  },
  emptyText: "You have not created an alumni card yet.",
  emptyButton: { text: "Create my alumni card", path: "/alumni" },
  renderView: function (item) {
    return (
      <>
        <img className="alumni-photo" src={item.Photo_url} alt={item.Name} />
        <h3>{item.Name}</h3>
        <span className="tag">Batch {item.Batch}</span> <span className="tag">Class of {item.Graduation_Year}</span>
        <p>{item.Department}</p>
        <p>{item.Email}</p>
      </>
    );
  },
};

// Which kind belongs to which dashboard tab
export const tabKinds = {
  notes: noteKind,
  questions: questionKind,
  books: bookKind,
  equipment: equipmentKind,
  discussions: discussionKind,
  events: eventKind,
  alumni: alumniKind,
};