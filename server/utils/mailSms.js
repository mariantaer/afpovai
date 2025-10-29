// utils/mailSms.js
const nodemailer = require("nodemailer");
const twilio = require("twilio");

// Configure email transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,  // your Gmail
    pass: process.env.EMAIL_PASS,  // app password
  },
});

// Configure Twilio client (optional)
const smsClient = twilio(
  process.env.TWILIO_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Send OTP via Email
 */
async function sendEmailOTP(to, otp) {
  const mailOptions = {
    from: `"AFP OVAI System" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Your AFP OVAI OTP Code",
    text: `Your OTP code is: ${otp}\nThis code will expire in 5 minutes.`,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 OTP sent to ${to}`);
  } catch (err) {
    console.error("❌ Failed to send email OTP:", err.message);
  }
}

/**
 * Send OTP via SMS (Twilio)
 */
async function sendSmsOTP(phone, otp) {
  try {
    await smsClient.messages.create({
      body: `Your AFP OVAI OTP is ${otp}. It expires in 5 minutes.`,
      from: process.env.TWILIO_PHONE, // e.g. "+1234567890"
      to: phone, // must be verified number for trial accounts
    });
    console.log(`📱 OTP sent to ${phone}`);
  } catch (err) {
    console.error("❌ Failed to send SMS OTP:", err.message);
  }
}

module.exports = { sendEmailOTP, sendSmsOTP };
