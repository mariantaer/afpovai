require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const authMiddleware = require("./middleware/authMiddleware");

const app = express();

// ======================
// Middleware
// ======================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "client")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ======================
// MySQL Connection
// ======================
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "afpovai",
});

pool
  .getConnection()
  .then((conn) => {
    console.log("✅ MySQL connected successfully!");
    conn.release();
  })
  .catch((err) => console.error("❌ MySQL connection failed:", err.message));

// ======================
// JWT Helper
// ======================
const JWT_SECRET = process.env.JWT_SECRET || "secret";
function genToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
    expiresIn: "12h",
  });
}

// Reserved admin email
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@afpovai.com";

// ======================
// AUTH ROUTES
// ======================
const authRouter = express.Router();

// SIGNUP (Residents)
authRouter.post("/signup", async (req, res) => {
  try {
    const { name, email, cellphone_number, password } = req.body;

    if (!name || !email || !cellphone_number || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All fields required." });
    }

    if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      return res
        .status(403)
        .json({ success: false, message: "Cannot sign up as admin." });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email=? OR cellphone_number=?",
      [email, cellphone_number]
    );
    if (existing.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "Email or phone already registered." });
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(password, 10);
    const role = "resident";

    const [result] = await pool.query(
      "INSERT INTO users (name,email,cellphone_number,password,role) VALUES (?,?,?,?,?)",
      [name, email, cellphone_number, hashedPassword, role]
    );

    const token = genToken({ id: result.insertId, role });
    res.status(201).json({ success: true, id: result.insertId, token });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// LOGIN
authRouter.post("/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Missing credentials." });
    }

    const [rows] = await pool.query(
      "SELECT * FROM users WHERE email = ? OR cellphone_number = ?",
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return res
        .status(401)
        .json({ success: false, message: "Account not found." });
    }

    const user = rows[0];
    const stored = user.password || "";

    let authenticated = false;
    let storedIsBcrypt = false;

    // Detect bcrypt
    if (stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$")) {
      storedIsBcrypt = true;
      authenticated = await bcrypt.compare(password, stored);
    } else if (/^[a-f0-9]{64}$/i.test(stored)) {
      const hashedInput = crypto.createHash("sha256").update(password).digest("hex");
      authenticated = hashedInput === stored;
    } else {
      authenticated = password === stored;
    }

    if (!authenticated) {
      return res.status(401).json({ success: false, message: "Incorrect password." });
    }

    if (!storedIsBcrypt) {
      try {
        const newHashed = await bcrypt.hash(password, 10);
        await pool.query("UPDATE users SET password=? WHERE id=?", [newHashed, user.id]);
      } catch (rehashErr) {
        console.error("Error re-hashing password for migration:", rehashErr);
      }
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      token,
      role: user.role,
      name: user.name,
      message: "Login successful",
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
});

// VERIFY TOKEN
authRouter.get("/verify", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.json({ success: false });

    const decoded = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query(
      "SELECT id, name, email, cellphone_number, role FROM users WHERE id=?",
      [decoded.id]
    );
    if (rows.length === 0) return res.json({ success: false });
    res.json({ success: true, user: rows[0] });
  } catch (err) {
    console.error("Verify token error:", err);
    res.json({ success: false });
  }
});

app.use("/api/auth", authRouter);

// ======================
// USER PROFILE ROUTES
// ======================
const userRouter = express.Router();

// GET PROFILE
userRouter.get("/profile", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await pool.query(
      `SELECT u.id AS user_id, u.name, u.email, u.cellphone_number, u.role,
              p.lastname, p.firstname, p.middlename, p.birthdate, p.age, p.gender,
              p.contact_number, p.province, p.municipality, p.barangay, p.full_address,
              p.citizenship, p.occupation, p.year_of_residency, p.profile_picture
       FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE u.id = ?`,
      [userId]
    );

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "Profile not found." });

    const profile = rows[0];
    if (profile.profile_picture && !profile.profile_picture.startsWith("http"))
      profile.profile_picture = `http://localhost:5000${profile.profile_picture}`;

    res.json({ success: true, profile });
  } catch (err) {
    console.error("Get profile error:", err);
    res.status(500).json({ success: false, message: "Server error while fetching profile." });
  }
});

// UPDATE PROFILE
userRouter.put("/update-profile", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      lastname, firstname, middlename, birthdate, age, gender,
      contact_number, province, municipality, barangay, full_address,
      citizenship, occupation, year_of_residency
    } = req.body;

    const [existing] = await pool.query("SELECT id FROM profiles WHERE user_id = ?", [userId]);

    if (existing.length > 0) {
      await pool.query(
        `UPDATE profiles SET lastname=?, firstname=?, middlename=?, birthdate=?, age=?, gender=?,
          contact_number=?, province=?, municipality=?, barangay=?, full_address=?,
          citizenship=?, occupation=?, year_of_residency=? WHERE user_id=?`,
        [lastname, firstname, middlename, birthdate, age, gender,
         contact_number, province, municipality, barangay, full_address,
         citizenship, occupation, year_of_residency, userId]
      );
    } else {
      await pool.query(
        `INSERT INTO profiles
         (user_id, lastname, firstname, middlename, birthdate, age, gender,
          contact_number, province, municipality, barangay, full_address,
          citizenship, occupation, year_of_residency)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, lastname, firstname, middlename, birthdate, age, gender,
         contact_number, province, municipality, barangay, full_address,
         citizenship, occupation, year_of_residency]
      );
    }

    res.json({ success: true, message: "Profile saved successfully." });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ success: false, message: "Server error while saving profile." });
  }
});

// UPLOAD PROFILE PICTURE
const profileStorage = multer.diskStorage({
  destination: "./uploads/profile",
  filename: (req, file, cb) => {
    cb(null, "profile_" + Date.now() + path.extname(file.originalname));
  }
});
const uploadProfile = multer({ storage: profileStorage });

userRouter.post("/upload-profile-picture", authMiddleware, uploadProfile.single("profile_picture"), async (req, res) => {
  try {
    const userId = req.user.id;
    const imageUrl = `/uploads/profile/${req.file.filename}`;
    await pool.query("UPDATE profiles SET profile_picture=? WHERE user_id=?", [imageUrl, userId]);
    res.json({ success: true, imageUrl: `http://localhost:5000${imageUrl}` });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ success: false, message: "Error uploading image." });
  }
});

app.use("/api/users", userRouter);

// ======================
// DOCUMENT REQUEST ROUTES
// ======================
const documentRouter = express.Router();
documentRouter.post("/request", authMiddleware, async (req, res) => {
  try {
    const { docType, purpose } = req.body;
    const userId = req.user.id;
    if (!docType || !purpose)
      return res.status(400).json({ success: false, message: "Document type and purpose required" });

    await pool.query(
      "INSERT INTO document_requests (user_id, doc_Type, purpose, status, created_at) VALUES (?, ?, ?, 'Pending', NOW())",
      [userId, docType, purpose]
    );

    res.json({ success: true, message: "Request saved successfully." });
  } catch (err) {
    console.error("Document request error:", err);
    res.status(500).json({ success: false, message: "Server error while saving document request." });
  }
});
app.use("/api/documents", documentRouter);

// ======================
// APPOINTMENT ROUTES
// ======================
const appointmentRouter = express.Router();
appointmentRouter.post("/book", authMiddleware, async (req, res) => {
  try {
    const { date, purpose } = req.body;
    const userId = req.user.id;
    if (!date || !purpose)
      return res.status(400).json({ success: false, message: "Date and purpose are required." });

    await pool.query(
      "INSERT INTO appointments (user_id, date, purpose, status) VALUES (?, ?, ?, 'Pending')",
      [userId, date, purpose]
    );

    res.json({ success: true, message: "Appointment booked successfully." });
  } catch (err) {
    console.error("Appointment booking error:", err);
    res.status(500).json({ success: false, message: "Server error while booking appointment." });
  }
});
app.use("/api/appointments", appointmentRouter);

// ======================
// START SERVER
// ======================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
