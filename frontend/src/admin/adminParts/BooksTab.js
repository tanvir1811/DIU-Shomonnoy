import React from "react";

export function BooksTab({ bookList, onDelete }) {
  return (
    <div className="grid">
      {bookList.length === 0 && <p className="message-empty">No book listings to review.</p>}
      {bookList.map(function (book) {
        return (
          <div className="card book-card" key={book.Listing_id}>
            {book.Photo_url !== "" ? (
              <img className="book-image" src={book.Photo_url} alt={book.Title} />
            ) : (
              <div className="book-image book-no-image">No photo</div>
            )}
            <h3>{book.Title}</h3>
            <span className="tag">{book.Asking_Type}</span> <span className="tag">{book.Book_Condition}</span>
            <p className="muted">{book.Course}{book.Edition ? " · " + book.Edition + " edition" : ""}</p>
            <p><strong>{book.Asking_Type === "Lend" || book.Price === null ? "Free" : "৳ " + book.Price}</strong></p>
            <button className="btn btn-danger" onClick={function () { onDelete(book.Listing_id); }}>Remove book</button>
          </div>
        );
      })}
    </div>
  );
}