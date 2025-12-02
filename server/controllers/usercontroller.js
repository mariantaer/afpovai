const db = require("../config/db");

// =========================================
// Upload profile picture
// =========================================
exports.uploadProfilePicture = async (req, res) => {
  try {
    const userId = req.user.id;
    const filename = req.file.filename;

    // Update picture in profiles table
    await db.query(
      `UPDATE profiles SET profile_picture=? WHERE user_id=?`,
      [filename, userId]
    );

    res.json({
      success: true,
      message: "Profile picture updated successfully.",
      filename
    });
  } catch (err) {
    console.error("Upload picture error:", err);
    res.status(500).json({ success: false, message: "Server error while uploading profile picture." });
  }
};

// =========================================
// Update Full Profile (users + profiles)
// =========================================
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      name,
      email,
      cellphone_number,

      // profiles table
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
      year_of_residency
    } = req.body;

    // ======================
    // Update users table
    // ======================
    await db.query(
      `UPDATE users SET name=?, email=?, cellphone_number=? WHERE id=?`,
      [name, email, cellphone_number, userId]
    );

    // ======================
    // Check if profile exists
    // ======================
    const [existing] = await db.query(
      "SELECT id FROM profiles WHERE user_id=?",
      [userId]
    );

    if (existing.length > 0) {
      // Update existing profile
      await db.query(
        `UPDATE profiles SET lastname=?, firstname=?, middlename=?, birthdate=?, age=?, gender=?,
         contact_number=?, province=?, municipality=?, barangay=?, full_address=?, 
         citizenship=?, occupation=?, year_of_residency=? 
         WHERE user_id=?`,
        [
          lastname, firstname, middlename, birthdate, age, gender,
          contact_number, province, municipality, barangay, full_address,
          citizenship, occupation, year_of_residency, userId
        ]
      );
    } else {
      // Insert new profile entry
      await db.query(
        `INSERT INTO profiles (user_id, lastname, firstname, middlename, birthdate, age, gender,
         contact_number, province, municipality, barangay, full_address, citizenship, occupation,
         year_of_residency)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId, lastname, firstname, middlename, birthdate, age, gender,
          contact_number, province, municipality, barangay, full_address,
          citizenship, occupation, year_of_residency
        ]
      );
    }

    res.json({ success: true, message: "Profile updated successfully." });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ success: false, message: "Server error while saving profile." });
  }
};

// =========================================
// Get Full Profile (users + profiles)
// =========================================
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT
        u.id AS user_id, u.name, u.email, u.cellphone_number, u.role,
        p.lastname, p.firstname, p.middlename, p.birthdate, p.age, p.gender,
        p.contact_number, p.province, p.municipality, p.barangay,
        p.full_address, p.citizenship, p.occupation, p.year_of_residency,
        p.profile_picture
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id=?`,
      [userId]
    );

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: "Profile not found." });

    res.json({ success: true, profile: rows[0] });

  } catch (err) {
    console.error("Get profile error:", err);
    res.status(500).json({ success: false, message: "Server error while fetching profile." });
  }
};
