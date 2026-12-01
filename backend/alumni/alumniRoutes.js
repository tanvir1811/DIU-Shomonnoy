// Connects the frontend's alumniApi.js to the backend  ->  /api/alumni/...
const express = require("express");
const { requireLogin } = require("../middleware/auth");
const { uploadAlumniPhoto } = require("../middleware/upload");
const alumniFunctions = require("./alumniFunctions");

const router = express.Router();

function readPhoto(req, res, next) {
  uploadAlumniPhoto.single("photo")(req, res, function (error) {
    if (error) return res.status(400).json({ message: error.message });
    next();
  });
}

// Contact details are only shown to logged-in people.
// To make the directory public, remove requireLogin from the first line below.
router.get("/", requireLogin, alumniFunctions.getAllCards);
router.get("/mine", requireLogin, alumniFunctions.getMyCard); // must stay above the /:id routes
router.post("/", requireLogin, readPhoto, alumniFunctions.createCard);
router.put("/:id", requireLogin, readPhoto, alumniFunctions.updateCard);   // owner only
router.delete("/:id", requireLogin, alumniFunctions.deleteCard);           // owner or admin

module.exports = router;