const express = require("express");
const router = express.Router();
const db = require("../db");
const auth = require("../middleware/authMiddleware");

// Get admin details
router.get("/profile", auth, async (req, res) => {
  const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
  res.json(rows[0]);
});

// CRUD for announcements
router.get("/announcements", auth, async (req, res) => {
  const [rows] = await db.query("SELECT * FROM announcements ORDER BY created_at DESC");
  res.json(rows);
});

router.post("/announcements", auth, async (req, res) => {
  const { title, content } = req.body;
  await db.query("INSERT INTO announcements (title, content) VALUES (?, ?)", [title, content]);
  res.json({ message: "Announcement added." });
});

router.put("/announcements/:id", auth, async (req, res) => {
  const { title, content } = req.body;
  await db.query("UPDATE announcements SET title=?, content=? WHERE id=?", [title, content, req.params.id]);
  res.json({ message: "Announcement updated." });
});

router.delete("/announcements/:id", auth, async (req, res) => {
  await db.query("DELETE FROM announcements WHERE id=?", [req.params.id]);
  res.json({ message: "Announcement deleted." });
});

// View requests & appointments
router.get("/requests", auth, async (req, res) => {
  const [rows] = await db.query("SELECT * FROM document_requests");
  res.json(rows);
});

router.put("/requests/:id/approve", auth, async (req, res) => {
  await db.query("UPDATE document_requests SET status='Approved' WHERE id=?", [req.params.id]);
  res.json({ message: "Request approved." });
});

router.get("/appointments", auth, async (req, res) => {
  const [rows] = await db.query("SELECT * FROM appointments");
  res.json(rows);
});

module.exports = router;
