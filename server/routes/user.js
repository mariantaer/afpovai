const express = require("express");
const router = express.Router();
const path = require("path");
const multer = require("multer");
const authMiddleware = require("../middleware/authMiddleware");
const {
  updateProfile,
  getProfile,
  uploadProfilePicture
} = require("../controllers/userController");

// =======================
// Multer Setup
// =======================
const storage = multer.diskStorage({
  destination: "./uploads/profile/",
  filename: (req, file, cb) => {
    cb(null, "profile_" + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// =======================
// Routes
// =======================

// Update full profile (users + profiles)
router.put("/update-profile", authMiddleware, updateProfile);

// Get full profile merged (users + profiles)
router.get("/profile", authMiddleware, getProfile);

// Upload profile picture
router.post(
  "/upload-profile-picture",
  authMiddleware,
  upload.single("profile_picture"),
  uploadProfilePicture
);

module.exports = router;
