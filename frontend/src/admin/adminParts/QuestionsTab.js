import React from "react";

export function QuestionsTab({ questionList, onDelete }) {
  return (
    <div className="grid">
      {questionList.length === 0 && <p className="message-empty">No questions to review.</p>}
      {questionList.map(function (question) {
        return (
          <div className="card" key={question.QuestionBankId}>
            <h3>{question.Title}</h3>
            <p className="muted">{question.ExamType} · {question.Department}</p>
            <button className="btn btn-danger" onClick={function () { onDelete(question.QuestionBankId); }}>Remove question</button>
          </div>
        );
      })}
    </div>
  );
}