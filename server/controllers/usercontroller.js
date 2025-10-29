// controllers/userController.js
const db = require("../config/db");

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      lastname,
      firstname,
      middlename,
      birthdate,
      age,
      gender,
      contact_number,
      province,
      municipality,
      barangay,
      full_address,
      citizenship,
      occupation,
      year_of_residency,
    } = req.body;

    // Check if profile exists
    const [existing] = await db.query("SELECT id FROM profiles WHERE user_id = ?", [userId]);

    if (existing.length > 0) {
      // Update existing profile
      await db.query(
        `UPDATE profiles SET lastname=?, firstname=?, middlename=?, birthdate=?, age=?, gender=?,
          contact_number=?, province=?, municipality=?, barangay=?, full_address=?, 
          citizenship=?, occupation=?, year_of_residency=? WHERE user_id=?`,
        [
          lastname, firstname, middlename, birthdate, age, gender,
          contact_number, province, municipality, barangay, full_address,
          citizenship, occupation, year_of_residency, userId
        ]
      );
    } else {
      // Insert new profile
      await db.query(
        `INSERT INTO profiles (user_id, lastname, firstname, middlename, birthdate, age, gender, 
          contact_number, province, municipality, barangay, full_address, 
          citizenship, occupation, year_of_residency)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId, lastname, firstname, middlename, birthdate, age, gender,
          contact_number, province, municipality, barangay, full_address,
          citizenship, occupation, year_of_residency
        ]
      );
    }

    res.json({ success: true, message: "Profile saved successfully." });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ success: false, message: "Server error while saving profile." });
  }
};

// Optional: GET full profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(`
      SELECT 
        u.id AS user_id, u.name, u.email, u.cellphone_number, u.role,
        p.lastname, p.firstname, p.middlename, p.birthdate, p.age, p.gender,
        p.contact_number, p.province, p.municipality, p.barangay, p.full_address,
        p.citizenship, p.occupation, p.year_of_residency
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id = ?`, [userId]);

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "Profile not found." });

    res.json({ success: true, profile: rows[0] });
  } catch (err) {
    console.error("Get profile error:", err);
    res.status(500).json({ success: false, message: "Server error while fetching profile." });
  }
};
