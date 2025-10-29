const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

const SECRET_KEY = process.env.JWT_SECRET || "your_secret_key";

// 🟢 SIGNUP
exports.signup = async (req, res) => {
  const { name, email, cellphone_number, password, role } = req.body;

  if (!name || !email || !cellphone_number || !password || !role)
    return res.status(400).json({ message: "All fields are required." });

  try {
    const [existing] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: "Email already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO users (name, email, cellphone_number, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [name, email, cellphone_number, hashedPassword, role]
    );

    res.json({ success: true, id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Signup failed", error: err.message });
  }
};

// 🟢 LOGIN
exports.login = async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password)
    return res.status(400).json({ message: "Email/Phone and password required." });

  try {
    const [users] = await db.query(
      "SELECT * FROM users WHERE email = ? OR cellphone_number = ?",
      [identifier, identifier]
    );

    if (users.length === 0)
      return res.status(404).json({ message: "User not found." });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials." });

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      SECRET_KEY,
      { expiresIn: "1h" }
    );

    res.json({ success: true, token, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Login failed", error: err.message });
  }
};

// 🟢 VERIFY TOKEN
exports.verifyToken = (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader)
    return res.status(401).json({ success: false, message: "No token provided." });

  const token = authHeader.split(" ")[1];
  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err)
      return res.status(401).json({ success: false, message: "Invalid or expired token." });

    res.json({ success: true, user: decoded });
  });
};

// 🟢 UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {
    const { cellphone_number, address, birthdate, gender } = req.body;
    const userId = req.user.id; // comes from authMiddleware

    // Update user info in the database
    await db.query(
      "UPDATE users SET cellphone_number=?, address=?, birthdate=?, gender=? WHERE id=?",
      [cellphone_number, address, birthdate, gender, userId]
    );

    res.json({ success: true, message: "Profile updated successfully." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};
