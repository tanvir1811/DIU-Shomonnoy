// Logic for storing SGPA per semester and calculating the CGPA
const cgpaDatabase = require("./cgpaDatabase");

const SEMESTERS = ["Spring", "Summer", "Fall"];

function toPublicRecord(record) {
  return {
    Record_id: record.Record_id,
    Semester: record.Semester,
    Year: record.Year,
    SGPA: Number(record.SGPA),
    Credits: record.Credits === null ? null : Number(record.Credits),
  };
}

// CGPA = credit-weighted when EVERY semester has credits, otherwise a simple average of the SGPAs
function calculateCgpa(records) {
  if (records.length === 0) {
    return { cgpa: null, method: "none", semesters: 0, totalCredits: 0 };
  }
  const allHaveCredits = records.every(function (r) { return r.Credits !== null && r.Credits > 0; });
  let cgpa;
  let totalCredits = 0;
  if (allHaveCredits) {
    let points = 0;
    records.forEach(function (r) {
      points += r.SGPA * r.Credits;
      totalCredits += r.Credits;
    });
    cgpa = points / totalCredits;
  } else {
    cgpa = records.reduce(function (sum, r) { return sum + r.SGPA; }, 0) / records.length;
    totalCredits = records.reduce(function (sum, r) { return sum + (r.Credits || 0); }, 0);
  }
  return {
    cgpa: Math.round(cgpa * 100) / 100,
    method: allHaveCredits ? "weighted" : "simple",
    semesters: records.length,
    totalCredits: Math.round(totalCredits * 10) / 10,
  };
}

// Send the student's full list plus the CGPA summary
async function sendAll(req, res, statusCode) {
  const rows = await cgpaDatabase.getRecordsByUser(req.auth.id);
  const records = rows.map(toPublicRecord);
  res.status(statusCode || 200).json({ records, summary: calculateCgpa(records) });
}

function onlyStudents(req, res) {
  if (req.auth.role !== "student") {
    res.status(403).json({ message: "Only students can use the CGPA tracker." });
    return false;
  }
  return true;
}

// Validate and clean the request body. Returns { error } or { data }
function readRecordBody(body) {
  const Semester = String(body.Semester || "").trim();
  const Year = String(body.Year || "").trim();
  if (!SEMESTERS.includes(Semester)) return { error: "Please choose Spring, Summer or Fall." };
  if (!/^\d{4}$/.test(Year)) return { error: "Please choose a valid year." };

  const SGPA = Number(body.SGPA);
  if (body.SGPA === "" || body.SGPA === null || body.SGPA === undefined || isNaN(SGPA) || SGPA < 0 || SGPA > 4) {
    return { error: "SGPA must be a number between 0.00 and 4.00." };
  }

  let Credits = null; // optional
  if (body.Credits !== "" && body.Credits !== null && body.Credits !== undefined) {
    Credits = Number(body.Credits);
    if (isNaN(Credits) || Credits <= 0 || Credits > 30) {
      return { error: "Credits must be a number between 0 and 30 (or leave it empty)." };
    }
  }
  return { data: { Semester, Year, SGPA: Math.round(SGPA * 100) / 100, Credits } };
}

async function getMyCgpa(req, res) {
  try {
    if (!onlyStudents(req, res)) return;
    await sendAll(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load your results." });
  }
}

async function addRecord(req, res) {
  try {
    if (!onlyStudents(req, res)) return;
    const { error, data } = readRecordBody(req.body);
    if (error) return res.status(400).json({ message: error });
    await cgpaDatabase.createRecord({ ...data, student_id: req.auth.id });
    await sendAll(req, res, 201);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "You already saved that semester. Edit it instead." });
    console.error(error);
    res.status(500).json({ message: "Could not save the SGPA." });
  }
}

async function updateRecord(req, res) {
  try {
    if (!onlyStudents(req, res)) return;
    const record = await cgpaDatabase.getRecordById(req.params.id);
    if (!record || String(record.student_id) !== String(req.auth.id)) {
      return res.status(404).json({ message: "Record not found." });
    }
    const { error, data } = readRecordBody(req.body);
    if (error) return res.status(400).json({ message: error });
    await cgpaDatabase.updateRecord(req.params.id, data);
    await sendAll(req, res);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "You already saved that semester." });
    console.error(error);
    res.status(500).json({ message: "Could not update the SGPA." });
  }
}

async function deleteRecord(req, res) {
  try {
    if (!onlyStudents(req, res)) return;
    const record = await cgpaDatabase.getRecordById(req.params.id);
    if (!record || String(record.student_id) !== String(req.auth.id)) {
      return res.status(404).json({ message: "Record not found." });
    }
    await cgpaDatabase.deleteRecord(req.params.id);
    await sendAll(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete the SGPA." });
  }
}

module.exports = { getMyCgpa, addRecord, updateRecord, deleteRecord };