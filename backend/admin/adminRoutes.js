// Connects the frontend's adminApi.js to the backend  ->  /api/admin/...
const express = require("express");
const { requireAdmin } = require("../middleware/auth");
const { uploadProfilePic } = require("../middleware/upload"); // NEW: use the real path of your upload file
const adminFunctions = require("./adminFunctions");

const router = express.Router();

router.post("/login", adminFunctions.login);
router.put("/:id", requireAdmin, adminFunctions.updateProfile);
// NEW: change the profile picture (use the same field name as your student picture route)
router.put("/:id/picture", requireAdmin, uploadProfilePic.single("Profile_Pic"), adminFunctions.updateProfilePicture);

// Save the admin from .env into the admins table when the backend starts
adminFunctions.seedAdminFromEnv();

module.exports = router;