// Everything that talks to the "users" table
const pool = require("../config/database");

async function findByEmail(email) {
  const [rows] = await pool.query("SELECT * FROM users WHERE Email = ?", [email]);
  return rows[0] || null;
}

async function findById(studentId) {
  const [rows] = await pool.query("SELECT * FROM users WHERE student_id = ?", [studentId]);
  return rows[0] || null;
}

async function createUser(user) {
  await pool.query(
    `INSERT INTO users (student_id, Name, Email, Department, Phone_number, UserName, Password_hash, Profile_Pic)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.student_id, user.Name, user.Email, user.Department, user.Phone_number, user.UserName, user.Password_hash, user.Profile_Pic]
  );
}

async function updateUser(studentId, values) {
  await pool.query(
    "UPDATE users SET Name = ?, Email = ?, Department = ?, Phone_number = ?, UserName = ? WHERE student_id = ?",
    [values.Name, values.Email, values.Department, values.Phone_number, values.UserName, studentId]
  );
}

// NEW: change only the profile picture path
async function updateProfilePic(studentId, picturePath) {
  await pool.query("UPDATE users SET Profile_Pic = ? WHERE student_id = ?", [picturePath, studentId]);
}

// NEW: change only the password hash
async function updatePasswordHash(studentId, passwordHash) {
  await pool.query("UPDATE users SET Password_hash = ? WHERE student_id = ?", [passwordHash, studentId]);
}

// Deletes the user AND everything they own, in one transaction.
// Nothing depends on ON DELETE CASCADE, so it works even if the foreign keys are missing in your database.
// Returns the stored file paths so the caller can delete the files from disk.
// The backend terminal prints how many rows were removed from each table, so you can see it working.
async function deleteUserAndContent(studentId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const removed = {}; // table name -> number of rows deleted
    async function remove(table, whereSql, params) {
      const [result] = await connection.query("DELETE FROM " + table + " WHERE " + whereSql, params);
      removed[table] = (removed[table] || 0) + result.affectedRows;
    }

    // 1. remember the files before the rows disappear
    const filePaths = [];
    function collect(rows, columns) {
      rows.forEach(function (row) {
        columns.forEach(function (column) {
          if (row[column]) filePaths.push(row[column]);
        });
      });
    }
    collect((await connection.query("SELECT * FROM notes WHERE Uploaded_by = ?", [studentId]))[0], ["File_Path", "Answer_File_Path"]);
    collect((await connection.query("SELECT * FROM question_bank WHERE Uploaded_by = ?", [studentId]))[0], ["File_Path", "Answer_note_Path"]);
    collect((await connection.query("SELECT * FROM books WHERE Uploaded_by = ?", [studentId]))[0], ["Photo_Path"]);
    collect((await connection.query("SELECT * FROM equipment WHERE Uploaded_by = ?", [studentId]))[0], ["Picture_Path"]);
    collect((await connection.query("SELECT * FROM events WHERE Created_by = ?", [studentId]))[0], ["Poster_Path"]);
    collect((await connection.query("SELECT * FROM alumni_cards WHERE student_id = ?", [studentId]))[0], ["Photo_Path"]);

    // 2. discussions: upvotes, reports and comments (also other people's comments on this user's discussions)
    const myDiscussions = "SELECT discussion_id FROM discussions WHERE Posted_by = ?";
    const myOrRelatedComments =
      "SELECT Comment_id FROM (SELECT Comment_id FROM discussion_comments WHERE Commented_by = ? OR discussion_id IN (" + myDiscussions + ")) AS c";
    await remove("comment_upvotes", "student_id = ? OR Comment_id IN (" + myOrRelatedComments + ")", [studentId, studentId, studentId]);
    await remove("discussion_upvotes", "student_id = ? OR discussion_id IN (" + myDiscussions + ")", [studentId, studentId]);
    await remove("discussion_reports", "Reported_by = ? OR discussion_id IN (" + myDiscussions + ")", [studentId, studentId]);
    await remove("discussion_comments", "Commented_by = ? OR discussion_id IN (" + myDiscussions + ")", [studentId, studentId]);
    await remove("discussions", "Posted_by = ?", [studentId]);

    // 3. events
    await remove(
      "event_interests",
      "student_id = ? OR event_id IN (SELECT event_id FROM (SELECT event_id FROM events WHERE Created_by = ?) AS e)",
      [studentId, studentId]
    );
    await remove("events", "Created_by = ?", [studentId]);

    // 4. everything else the user owns
    await remove("alumni_cards", "student_id = ?", [studentId]);
    await remove("sgpa_records", "student_id = ?", [studentId]);
    await remove("books", "Uploaded_by = ?", [studentId]);
    await remove("equipment", "Uploaded_by = ?", [studentId]);
    await remove("notes", "Uploaded_by = ?", [studentId]);
    await remove("question_bank", "Uploaded_by = ?", [studentId]);

    // 5. finally the user
    await remove("users", "student_id = ?", [studentId]);

    await connection.commit();
    console.log("Account " + studentId + " deleted. Rows removed:", removed);
    return filePaths;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Kept for older code: now deletes everything too, so no content can be left behind
async function deleteUser(studentId) {
  await deleteUserAndContent(studentId);
}

module.exports = { findByEmail, findById, createUser, updateUser, updateProfilePic, updatePasswordHash, deleteUser, deleteUserAndContent };