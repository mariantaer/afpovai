// routes/documentRouter.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const pool = require("../db"); // your MySQL pool connection

// POST /api/documents/request
router.post("/request", authMiddleware, async (req, res) => {
  try {
    const { docType, purpose } = req.body;
    const userId = req.user.id;

    if (!docType || !purpose) {
      return res.status(400).json({ success: false, message: "Document type and purpose are required." });
    }

    await pool.query(
      "INSERT INTO document_requests (user_id, docType, purpose, status, created_at) VALUES (?, ?, ?, 'Pending', NOW())",
      [userId, docType, purpose]
    );

    res.json({ success: true, message: "Document request saved successfully." });
  } catch (err) {
    console.error("Document request error:", err);
    res.status(500).json({ success: false, message: "Server error while saving document request." });
  }
});

// GET /api/documents/history
router.get("/history", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      "SELECT docType, purpose, status, created_at FROM document_requests WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );

    res.json({ success: true, requests: rows });
  } catch (err) {
    console.error("Document requests history error:", err);
    res.status(500).json({ success: false, message: "Server error while fetching document requests." });
  }
});

module.exports = router;
