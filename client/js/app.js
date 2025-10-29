// client/app.js

// -----------------------------
// 📦 Load face-api models
// -----------------------------
async function loadModels() {
  const MODEL_URL = '/models';
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  console.log("✅ Face model loaded successfully");
}

loadModels().catch(err => console.error("❌ Error loading models:", err));

// -----------------------------
// 🎥 Initialize Camera
// -----------------------------
async function startCamera(videoElementId) {
  const video = document.getElementById(videoElementId);
  if (!video) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
  } catch (err) {
    alert("Cannot access camera: " + err.message);
  }
}

// -----------------------------
// 😃 Capture Face Descriptor
// -----------------------------
async function captureFace(videoElementId) {
  const video = document.getElementById(videoElementId);
  const detection = await faceapi
    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    alert("⚠️ No face detected! Try again with better lighting.");
    return null;
  }

  return Array.from(detection.descriptor);
}

// -----------------------------
// 🧾 SIGNUP LOGIC
// -----------------------------
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  const video = document.getElementById("camera");
  startCamera("camera");

  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const role = document.getElementById("role").value;

    let faceDescriptor = null;
    if (video && video.srcObject) {
      faceDescriptor = await captureFace("camera");
    }

    const userData = { name, email, password, role, faceDescriptor };

    try {
      const res = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Registration failed");

      alert("🎉 Registration successful!");
      window.location.href = "login.html";
    } catch (err) {
      console.error(err);
      alert("❌ " + err.message);
    }
  });
}

// -----------------------------
// 🔑 LOGIN LOGIC
// -----------------------------
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      alert("✅ Login successful!");
      localStorage.setItem("token", data.token);
      if (data.role === "admin") {
        window.location.href = "admin.html";
      } else {
        window.location.href = "resident.html";
      }
    } catch (err) {
      console.error(err);
      alert("❌ " + err.message);
    }
  });

  // Face login setup
  const startBtn = document.getElementById("startFace");
  const captureBtn = document.getElementById("captureFace");
  const video = document.getElementById("video");
  const statusText = document.getElementById("faceStatus");

  if (startBtn && captureBtn && video) {
    startBtn.addEventListener("click", () => startCamera("video"));

    captureBtn.addEventListener("click", async () => {
      statusText.textContent = "Detecting face...";
      const faceDescriptor = await captureFace("video");

      if (!faceDescriptor) {
        statusText.textContent = "No face detected. Try again.";
        return;
      }

      try {
        const email = prompt("Enter your email for face login:");
        const res = await fetch("http://localhost:5000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, faceDescriptor }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message);

        alert("✅ Face login successful!");
        localStorage.setItem("token", data.token);
        if (data.role === "admin") {
          window.location.href = "admin.html";
        } else {
          window.location.href = "resident.html";
        }
      } catch (err) {
        statusText.textContent = "❌ " + err.message;
      }
    });
  }
}
