// Connects the frontend's cgpaApi.js to the backend  ->  /api/cgpa/...
// Every route needs a login: nobody can see another person's results.
const express = require("express");
const { requireLogin } = require("../middleware/auth");
const cgpaFunctions = require("./cgpaFunctions");

const router = express.Router();

router.get("/", requireLogin, cgpaFunctions.getMyCgpa);
router.post("/", requireLogin, cgpaFunctions.addRecord);
router.put("/:id", requireLogin, cgpaFunctions.updateRecord);
router.delete("/:id", requireLogin, cgpaFunctions.deleteRecord);

module.exports = router;