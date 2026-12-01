// Connects the frontend's eventApi.js to the backend  ->  /api/events/...
const express = require("express");
const { requireLogin, optionalLogin } = require("../middleware/auth");
const { uploadEventPoster } = require("../middleware/upload");
const eventFunctions = require("./eventFunctions");

const router = express.Router();

// Run multer, and turn its errors (wrong type, too big) into a JSON message
function readPoster(req, res, next) {
  uploadEventPoster.single("poster")(req, res, function (error) {
    if (error) return res.status(400).json({ message: error.message });
    next();
  });
}

router.get("/", optionalLogin, eventFunctions.getAllEvents);
router.get("/mine", requireLogin, eventFunctions.getMyEvents); // must stay above the /:id routes
router.post("/", requireLogin, readPoster, eventFunctions.createEvent);
router.post("/:id/interest", requireLogin, eventFunctions.toggleInterest);

// Edit: owner only (checked inside updateEvent)
router.put("/:id", requireLogin, readPoster, eventFunctions.updateEvent);

// Delete: owner or admin (checked inside deleteEvent)
router.delete("/:id", requireLogin, eventFunctions.deleteEvent);

module.exports = router;