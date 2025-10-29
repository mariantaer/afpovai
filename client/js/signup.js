window.addEventListener('DOMContentLoaded', async () => {
  const camera = document.getElementById('camera');
  const overlay = document.getElementById('overlay');
  const captureBtn = document.getElementById('captureFace');
  const faceStatus = document.getElementById('faceStatus');
  const ctx = overlay.getContext('2d');

  let faceDescriptor = null;
  let modelsLoaded = false;

  function setStatus(msg) {
    faceStatus.innerText = msg;
    console.log('[face-api]', msg);
  }

  // =============================
  // CAMERA SETUP
  // =============================
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    camera.srcObject = stream;
    await camera.play();
    setStatus('🎥 Camera started. Loading models...');
  } catch (err) {
    setStatus('⚠️ Could not access camera.');
    console.error(err);
    return;
  }

  // =============================
  // LOAD FACE-API MODELS
  // =============================
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('/models')
    ]);
    modelsLoaded = true;
    setStatus('✅ Face models loaded successfully.');
  } catch (err) {
    setStatus('⚠️ Failed to load face models.');
    console.error(err);
  }

  // =============================
  // FACE DETECTION LOOP
  // =============================
  async function detectFaces() {
    if (!modelsLoaded) return;
    const detections = await faceapi
      .detectAllFaces(camera, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks();

    ctx.clearRect(0, 0, overlay.width, overlay.height);
    detections.forEach(d => {
      const { x, y, width, height } = d.detection.box;
      ctx.strokeStyle = '#00FF00';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);
    });
    requestAnimationFrame(detectFaces);
  }
  detectFaces();

  // =============================
  // CAPTURE FACE DESCRIPTOR
  // =============================
  captureBtn.addEventListener('click', async () => {
    if (!modelsLoaded) {
      alert('⚠️ Models not loaded yet');
      return;
    }

    const detection = await faceapi
      .detectSingleFace(camera, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      alert('⚠️ No face detected. Try again.');
      return;
    }

    faceDescriptor = Array.from(detection.descriptor);
    alert('✅ Face captured successfully!');
  });

  // =============================
  // SIGNUP FORM SUBMISSION
  // =============================
  document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim().toLowerCase();
    const cellphone_number = document.getElementById('cellphone_number').value.trim();
    const password = document.getElementById('password').value.trim();

    // Determine role automatically
    const role = 'resident';

    if (!name || !email || !cellphone_number || !password) {
      alert('⚠️ Please fill in all required fields.');
      return;
    }

    try {
      // 1️⃣ Create account
      const res = await fetch('http://localhost:5000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, cellphone_number, password, role })
      });

      const data = await res.json();
      console.log('[SIGNUP RESPONSE]', data);

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Signup failed');
      }

      // 2️⃣ Save face data if available
      if (faceDescriptor) {
        const faceRes = await fetch('http://localhost:5000/api/auth/save-face', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: data.id, descriptor: faceDescriptor })
        });
        const faceData = await faceRes.json();
        console.log('[SAVE FACE RESPONSE]', faceData);

        if (!faceRes.ok || !faceData.success) {
          console.warn('⚠️ Face data not saved:', faceData.message);
        }
      }

      // 3️⃣ Success feedback
      if (role === 'admin') {
        alert('🎉 Admin account created successfully!');
      } else {
        alert('🎉 Resident signup successful!');
      }

      window.location.href = 'index.html';
    } catch (err) {
      console.error('Signup error:', err);
      alert('⚠️ ' + err.message);
    }
  });
});
