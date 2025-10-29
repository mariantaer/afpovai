// routes/otp.js
const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const { sendEmailOTP, sendSmsOTP } = require("../utils/mailSms");
const mysql = require("mysql2/promise");

// Create pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "afpovai",
});

/**
 * Generate and send OTP
 */
router.post("/generate", async (req, res) => {
  const { email, phone } = req.body;
  if (!email && !phone)
    return res.status(400).json({ message: "Email or phone required" });

  const otp = Math.floor(100000 + Math.random() * 900000); // 6-digit OTP
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

  try {
    // Store OTP in DB
    await pool.query(
      "INSERT INTO otps (email, phone, otp, expires_at) VALUES (?, ?, ?, ?)",
      [email || null, phone || null, otp, expiresAt]
    );

    // Send OTP via both channels (if provided)
    if (email) await sendEmailOTP(email, otp);
    if (phone) await sendSmsOTP(phone, otp);

    res.json({ success: true, message: "OTP sent successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error generating OTP" });
  }
});

/**
 * Verify OTP
 */
router.post("/verify", async (req, res) => {
  const { email, phone, otp } = req.body;
  if (!otp) return res.status(400).json({ message: "OTP required" });

  try {
    const [rows] = await pool.query(
      "SELECT * FROM otps WHERE (email=? OR phone=?) AND otp=? ORDER BY id DESC LIMIT 1",
      [email || null, phone || null, otp]
    );

    if (!rows.length) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const record = rows[0];
    if (new Date(record.expires_at) < new Date()) {
      return res.status(400).json({ message: "OTP expired" });
    }

    // ✅ Verified
    res.json({ success: true, message: "OTP verified successfully" });

    // Optional: delete OTP after use
    await pool.query("DELETE FROM otps WHERE id=?", [record.id]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error verifying OTP" });
  }
});

module.exports = router;
