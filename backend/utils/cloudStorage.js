// Cloud file storage (Cloudinary). Used only when the 3 CLOUDINARY_* keys are set.
// Without the keys (localhost) files stay in backend/uploads.
const fs = require("fs");
const path = require("path");
const { v2: cloudinary } = require("cloudinary");

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

function isEnabled() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

// Configure at the time of use, so it does not matter when .env is loaded
function getClient() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

function isImagePath(storedPath) {
  return IMAGE_EXTENSIONS.includes(path.extname(storedPath).toLowerCase());
}

function withoutExtension(storedPath) {
  return storedPath.slice(0, storedPath.length - path.extname(storedPath).length);
}

// The public link of a stored path such as "notes/abc.pdf" or "books/abc.png"
function getUrl(storedPath) {
  const base = "https://res.cloudinary.com/" + process.env.CLOUDINARY_CLOUD_NAME;
  return base + (isImagePath(storedPath) ? "/image/upload/" : "/raw/upload/") + storedPath;
}

// Send one saved file to Cloudinary
async function uploadFile(localPath, storedPath) {
  const image = isImagePath(storedPath);
  await getClient().uploader.upload(localPath, {
    resource_type: image ? "image" : "raw",
    public_id: image ? withoutExtension(storedPath) : storedPath,
    overwrite: true,
  });
}

// Delete a file from the local folder and from the cloud (errors are ignored)
function deleteStored(storedPath) {
  if (!storedPath || String(storedPath).startsWith("http")) return;
  fs.unlink(path.join(__dirname, "..", "uploads", storedPath), function () {});
  if (!isEnabled()) return;
  const image = isImagePath(storedPath);
  getClient()
    .uploader.destroy(image ? withoutExtension(storedPath) : storedPath, {
      resource_type: image ? "image" : "raw",
    })
    .catch(function (error) {
      console.error("Cloud delete failed:", error.message);
    });
}

// Send a cloud file to the browser as a download. Returns false if it is not available.
async function sendStoredFile(res, storedPath, downloadName) {
  const response = await fetch(getUrl(storedPath));
  if (!response.ok) {
    console.error("Cloud file not available (" + response.status + "):", getUrl(storedPath));
    return false;
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  res.setHeader("Content-Type", response.headers.get("content-type") || "application/octet-stream");
  res.setHeader("Content-Disposition", 'attachment; filename="' + String(downloadName).replace(/"/g, "") + '"');
  res.send(buffer);
  return true;
}

module.exports = { isEnabled, getUrl, uploadFile, deleteStored, sendStoredFile };