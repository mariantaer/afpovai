import express from "express";
import pool from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const documentRouter = express.Router();

// Create a new document request
documentRouter.post("/request", authMiddleware, async (req, res) => {
  try {
    const { docType, purpose } = req.body;
    const userId = req.user?.id;

    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!docType || !purpose) return res.status(400).json({ success: false, message: "Document type and purpose required" });

    await pool.query(
      `INSERT INTO document_requests 
       (user_id, doc_Type, purpose, status, created_at) 
       VALUES (?, ?, ?, 'Pending', NOW())`,
      [userId, docType, purpose]
    );

    res.json({ success: true, message: "Request submitted successfully!" });
  } catch (err) {
    console.error("Document request error:", err.sqlMessage || err.message);
    res.status(500).json({ success: false, message: "Server error while saving document request." });
  }
});

// Get document request history
documentRouter.get("/history", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const [rows] = await pool.query(
      `SELECT doc_Type AS docType, purpose, status, created_at 
       FROM document_requests 
       WHERE user_id=? 
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({ success: true, requests: rows });
  } catch (err) {
    console.error("Document requests history error:", err.sqlMessage || err.message);
    res.status(500).json({ success: false, message: "Server error while fetching document requests." });
  }
});

export default documentRouter;
