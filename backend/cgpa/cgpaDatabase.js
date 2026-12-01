// Everything that talks to the "sgpa_records" table
const pool = require("../config/database");

async function getRecordsByUser(studentId) {
  const [rows] = await pool.query(
    "SELECT * FROM sgpa_records WHERE student_id = ? ORDER BY Year ASC, FIELD(Semester, 'Spring', 'Summer', 'Fall') ASC",
    [studentId]
  );
  return rows;
}

async function getRecordById(recordId) {
  const [rows] = await pool.query("SELECT * FROM sgpa_records WHERE Record_id = ?", [recordId]);
  return rows[0] || null;
}

async function createRecord(record) {
  await pool.query(
    "INSERT INTO sgpa_records (student_id, Semester, Year, SGPA, Credits) VALUES (?, ?, ?, ?, ?)",
    [record.student_id, record.Semester, record.Year, record.SGPA, record.Credits]
  );
}

async function updateRecord(recordId, record) {
  await pool.query(
    "UPDATE sgpa_records SET Semester = ?, Year = ?, SGPA = ?, Credits = ? WHERE Record_id = ?",
    [record.Semester, record.Year, record.SGPA, record.Credits, recordId]
  );
}

async function deleteRecord(recordId) {
  await pool.query("DELETE FROM sgpa_records WHERE Record_id = ?", [recordId]);
}

module.exports = { getRecordsByUser, getRecordById, createRecord, updateRecord, deleteRecord };