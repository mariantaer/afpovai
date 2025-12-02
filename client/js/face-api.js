window.addEventListener('DOMContentLoaded', async () => {
  const faceLoginBtn = document.getElementById('faceLoginBtn');
  const faceLoginSection = document.getElementById('faceLoginSection');
  const video = document.getElementById('video');
  const startFaceBtn = document.getElementById('startFace');
  const captureFaceBtn = document.getElementById('captureFace');
  const faceStatus = document.getElementById('faceStatus');

  let modelsLoaded = false;
  let faceDescriptor = null;

  function setStatus(msg) {
    faceStatus.innerText = msg;
    console.log('[face-api] ' + msg);
  }

  // Show face login section
  faceLoginBtn.addEventListener('click', () => {
    faceLoginSection.style.display = 'flex';
  });

  // Start camera
  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      video.srcObject = stream;
      await video.play();
      setStatus('Camera started. Loading models...');
    } catch (err) {
      setStatus('⚠️ Could not access camera.');
      console.error(err);
    }
  }
  startFaceBtn.addEventListener('click', startCamera);

  // Load face-api models
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('./models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('./models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('./models'),
    ]);
    modelsLoaded = true;
    setStatus('✅ Face models loaded.');
  } catch (err) {
    setStatus('⚠️ Failed to load face models.');
    console.error(err);
  }

  // Capture face & login
  captureFaceBtn.addEventListener('click', async () => {
    if (!modelsLoaded) { alert('Models not loaded'); return; }

    const detection = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      alert('⚠️ No face detected');
      return;
    }

    faceDescriptor = Array.from(detection.descriptor);
    setStatus('✅ Face captured. Logging in...');

    // Send to backend for face login
    try {
      const res = await fetch('http://localhost:5000/api/auth/face-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descriptor: faceDescriptor })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        alert('⚠️ ' + (data.message || 'Face login failed'));
        setStatus('Face login failed.');
        return;
      }

      localStorage.setItem('token', data.token);

      // Redirect resident based on profile
      const profileRes = await fetch("http://localhost:5000/api/users/profile", {
        headers: { "Authorization": `Bearer ${data.token}` }
      });

      const profileData = await profileRes.json();
      const profile = profileData.profile || {};
      const isProfileComplete =
        profile.lastname &&
        profile.firstname &&
        profile.birthdate &&
        profile.cellphone_number;

      window.location.href = isProfileComplete
        ? "resident-dashboard.html"
        : "fillup.html";

    } catch (err) {
      console.error(err);
      alert('⚠️ Server error during face login.');
      setStatus('Server error.');
    }
  });
});
