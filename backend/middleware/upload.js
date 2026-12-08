const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const cloud = require("../utils/cloudStorage");

// All saved files of a request, for both .single() and .fields()
function getSavedFiles(req) {
  if (req.file) return [req.file];
  if (req.files) return Object.values(req.files).flat();
  return [];
}

// Make an uploader. multer saves into uploads/<folder>. When Cloudinary is
// configured, the file is then sent to the cloud and the local copy is deleted.
function makeUploader(folder, onlyImages) {
  const storage = multer.diskStorage({
    destination: path.join(__dirname, "..", "uploads", folder),
    filename: function (req, file, cb) {
      const uniqueName = crypto.randomBytes(12).toString("hex") + path.extname(file.originalname).toLowerCase();
      cb(null, uniqueName);
    },
  });
  const uploader = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
    fileFilter: function (req, file, cb) {
      if (onlyImages && !file.mimetype.startsWith("image/")) {
        return cb(new Error("Only image files are allowed."));
      }
      cb(null, true);
    },
  });

  // Run multer first, then move the saved files to the cloud
  function withCloud(multerMiddleware) {
    return function (req, res, next) {
      multerMiddleware(req, res, async function (error) {
        if (error) return next(error);
        if (!cloud.isEnabled()) return next(); // localhost: keep the local file

        const files = getSavedFiles(req);
        try {
          for (const file of files) {
            await cloud.uploadFile(file.path, folder + "/" + file.filename);
            fs.unlink(file.path, function () {});
          }
          next();
        } catch (cloudError) {
          console.error("Cloud upload failed:", cloudError);
          files.forEach(function (file) { cloud.deleteStored(folder + "/" + file.filename); });
          next(new Error("Could not save the file. Please try again."));
        }
      });
    };
  }

  return {
    single: function (fieldName) { return withCloud(uploader.single(fieldName)); },
    fields: function (fieldList) { return withCloud(uploader.fields(fieldList)); },
  };
}

module.exports = {
  uploadProfilePic: makeUploader("profile", true),
  uploadFacultyPic: makeUploader("faculty", true),
  uploadNoteFile: makeUploader("notes", false),
  uploadQuestionFiles: makeUploader("questions", false),
  uploadEquipmentFile: makeUploader("equipment", true),
  uploadBookPhoto: makeUploader("books", true),
  uploadEventPoster: makeUploader("events", true),
  uploadAlumniPhoto: makeUploader("alumni", true),
};