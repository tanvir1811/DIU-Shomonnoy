// Everything that talks to the "alumni_cards" table
const pool = require("../config/database");

const CARD_SELECT = `
  SELECT a.*, u.Name, u.Profile_Pic
  FROM alumni_cards a
  JOIN users u ON u.student_id = a.student_id`;

async function getAllCards() {
  const [rows] = await pool.query(CARD_SELECT + " ORDER BY a.Graduation_Year DESC, a.Alumni_id DESC");
  return rows;
}

async function getCardByUser(studentId) {
  const [rows] = await pool.query(CARD_SELECT + " WHERE a.student_id = ?", [studentId]);
  return rows[0] || null;
}

async function getCardById(cardId) {
  const [rows] = await pool.query(CARD_SELECT + " WHERE a.Alumni_id = ?", [cardId]);
  return rows[0] || null;
}

async function createCard(card) {
  const [result] = await pool.query(
    "INSERT INTO alumni_cards (student_id, Photo_Path, Contact_Email, Batch, Department, Graduation_Year) VALUES (?, ?, ?, ?, ?, ?)",
    [card.student_id, card.Photo_Path, card.Contact_Email, card.Batch, card.Department, card.Graduation_Year]
  );
  return result.insertId;
}

async function updateCard(cardId, card) {
  await pool.query(
    "UPDATE alumni_cards SET Photo_Path = ?, Contact_Email = ?, Batch = ?, Department = ?, Graduation_Year = ? WHERE Alumni_id = ?",
    [card.Photo_Path, card.Contact_Email, card.Batch, card.Department, card.Graduation_Year, cardId]
  );
}

async function deleteCard(cardId) {
  await pool.query("DELETE FROM alumni_cards WHERE Alumni_id = ?", [cardId]);
}

module.exports = { getAllCards, getCardByUser, getCardById, createCard, updateCard, deleteCard };