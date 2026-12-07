// Logic for Alumni Connect: one card per account, verified by graduation year
const fs = require("fs");
const path = require("path");
const { makeFileUrl } = require("../utils/fileUrl");
const alumniDatabase = require("./alumniDatabase");

const FIRST_GRADUATION_YEAR = 2005; // nobody can have graduated before this

function isEmailValid(email) { return typeof email === "string" && email.includes("@") && email.includes("."); }

function toPublicCard(req, card) {
  return {
    Alumni_id: card.Alumni_id,
    student_id: card.student_id,
    Name: card.Name,
    Email: card.Contact_Email,
    Batch: card.Batch,
    Department: card.Department,
    Graduation_Year: Number(card.Graduation_Year),
    // no card photo uploaded -> use the account's profile picture
    Photo_url: makeFileUrl(req, card.Photo_Path || card.Profile_Pic),
  };
}

function removeFile(storedPath) {
  if (storedPath) fs.unlink(path.join(__dirname, "..", "uploads", storedPath), function () {});
}

function removeUploaded(req) {
  if (req.file) fs.unlink(req.file.path, function () {});
}

function isOwner(req, card) {
  return req.auth.role === "student" && String(card.student_id) === String(req.auth.id);
}

// Validate and clean the request body. Returns { error } or { data }
function readCardBody(body) {
  const Contact_Email = String(body.Contact_Email || "").trim().toLowerCase();
  const Batch = String(body.Batch || "").trim();
  const Department = String(body.Department || "").trim();
  const Graduation_Year = Number(body.Graduation_Year);
  const thisYear = new Date().getFullYear();

  if (!isEmailValid(Contact_Email)) return { error: "Please enter a valid contact email." };
  if (!Batch || Batch.length > 20) return { error: "Please enter your batch (20 characters max)." };
  if (!Department) return { error: "Please choose your department." };
  // The graduation year is how we check that the person is an alumnus/alumna:
  // it must be a real year that has already started (nobody can be an alumnus of a future year)
  if (!Number.isInteger(Graduation_Year) || Graduation_Year < FIRST_GRADUATION_YEAR || Graduation_Year > thisYear) {
    return { error: "Graduation year must be between " + FIRST_GRADUATION_YEAR + " and " + thisYear + ". Only graduates can create an alumni card." };
  }
  return { data: { Contact_Email, Batch, Department, Graduation_Year } };
}

async function getAllCards(req, res) {
  try {
    const cards = await alumniDatabase.getAllCards();
    res.json(cards.map(function (card) { return toPublicCard(req, card); }));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load alumni." });
  }
}

// The logged-in student's own card, or null
async function getMyCard(req, res) {
  try {
    if (req.auth.role !== "student") return res.json(null);
    const card = await alumniDatabase.getCardByUser(req.auth.id);
    res.json(card ? toPublicCard(req, card) : null);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load your alumni card." });
  }
}

async function createCard(req, res) {
  try {
    if (req.auth.role !== "student") {
      removeUploaded(req);
      return res.status(403).json({ message: "Only students can create an alumni card." });
    }
    const { error, data } = readCardBody(req.body);
    if (error) {
      removeUploaded(req);
      return res.status(400).json({ message: error });
    }
    // one account = one card
    if (await alumniDatabase.getCardByUser(req.auth.id)) {
      removeUploaded(req);
      return res.status(409).json({ message: "You already have an alumni card. Edit it instead." });
    }
    const cardId = await alumniDatabase.createCard({
      ...data,
      student_id: req.auth.id,
      Photo_Path: req.file ? "alumni/" + req.file.filename : "",
    });
    res.status(201).json(toPublicCard(req, await alumniDatabase.getCardById(cardId)));
  } catch (error) {
    removeUploaded(req);
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "You already have an alumni card." });
    console.error(error);
    res.status(500).json({ message: "Could not create the alumni card." });
  }
}

async function updateCard(req, res) {
  try {
    const card = await alumniDatabase.getCardById(req.params.id);
    if (!card) {
      removeUploaded(req);
      return res.status(404).json({ message: "Alumni card not found." });
    }
    if (!isOwner(req, card)) {
      removeUploaded(req);
      return res.status(403).json({ message: "Only the owner can edit this card." });
    }
    const { error, data } = readCardBody(req.body);
    if (error) {
      removeUploaded(req);
      return res.status(400).json({ message: error });
    }
    await alumniDatabase.updateCard(req.params.id, {
      ...data,
      Photo_Path: req.file ? "alumni/" + req.file.filename : card.Photo_Path,
    });
    if (req.file) removeFile(card.Photo_Path);
    res.json(toPublicCard(req, await alumniDatabase.getCardById(req.params.id)));
  } catch (error) {
    console.error(error);
    removeUploaded(req);
    res.status(500).json({ message: "Could not update the alumni card." });
  }
}

// Delete: owner or admin
async function deleteCard(req, res) {
  try {
    const card = await alumniDatabase.getCardById(req.params.id);
    if (!card) return res.status(404).json({ message: "Alumni card not found." });
    if (req.auth.role !== "admin" && !isOwner(req, card)) {
      return res.status(403).json({ message: "Only the owner or an admin can delete this card." });
    }
    await alumniDatabase.deleteCard(req.params.id);
    removeFile(card.Photo_Path);
    res.json({ message: "Alumni card deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete the alumni card." });
  }
}

module.exports = { getAllCards, getMyCard, createCard, updateCard, deleteCard };