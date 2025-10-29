const express = require("express");
const router = express.Router();
const db = require("../db");
const auth = require("../middleware/authMiddleware");

router.get("/profile", auth, async (req, res) => {
  const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
  res.json(rows[0]);
});

router.post("/document-request", auth, async (req, res) => {
  const { docType, purpose } = req.body;
  await db.query("INSERT INTO document_requests (user_id, docType, purpose, status) VALUES (?, ?, ?, 'Pending')", [
    req.user.id,
    docType,
    purpose,
  ]);
  res.json({ message: "Document request submitted." });
});

router.post("/appointment", auth, async (req, res) => {
  const { date, purpose } = req.body;
  await db.query("INSERT INTO appointments (user_id, date, purpose, status) VALUES (?, ?, ?, 'Scheduled')", [
    req.user.id,
    date,
    purpose,
  ]);
  res.json({ message: "Appointment scheduled." });
});

router.get("/status", auth, async (req, res) => {
  const [requests] = await db.query("SELECT * FROM document_requests WHERE user_id=?", [req.user.id]);
  const [appointments] = await db.query("SELECT * FROM appointments WHERE user_id=?", [req.user.id]);
  res.json({ requests, appointments });
});

module.exports = router;
