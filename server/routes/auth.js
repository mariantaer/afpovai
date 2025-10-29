const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const authcontrollers = require("../controllers/authcontrollers");

// Public routes
router.post("/signup", authcontrollers.signup);
router.post("/login", authcontrollers.login);
router.get("/verify", authcontrollers.verifyToken);

// Protected route
router.put("/update-profile", authMiddleware, authcontrollers.updateProfile);

module.exports = router;
