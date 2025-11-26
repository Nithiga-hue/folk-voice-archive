// script.js - for Folk Voice Archive prototype
// Place this file alongside index.html

// UI elements
const startRecBtn = document.getElementById('startRec');
const stopRecBtn = document.getElementById('stopRec');
const startRecordBtn = document.getElementById('startRecord');
const stopRecordBtn = document.getElementById('stopRecord');
const status = document.getElementById('status');
const transcriptionBox = document.getElementById('transcription');
const detectedPre = document.getElementById('detected');
const audioPreview = document.getElementById('audioPreview');
const downloadLink = document.getElementById('downloadLink');
const generateBtn = document.getElementById('generate');
const speakBtn = document.getElementById('speak');
const slangButtons = document.querySelectorAll('.slang-btn');

let selectedSlang = null;
let generated = null;

// --- SpeechRecognition (auto-transcribe) ---
let recognition = null;
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    status.innerText = 'Status: Listening (SpeechRecognition) — speak now';
    startRecBtn.disabled = true;
    stopRecBtn.disabled = false;
  };
  recognition.onend = () => {
    status.innerText = 'Status: SpeechRecognition stopped';
    startRecBtn.disabled = false;
    stopRecBtn.disabled = true;
  };
  recognition.onerror = (e) => {
    status.innerText = 'SpeechRecognition error: ' + e.error;
    console.error('SpeechRecognition error', e);
  };
  recognition.onresult = (e) => {
    const txt = e.results[0][0].transcript;
    transcriptionBox.value = txt;
    status.innerText = 'Transcription received';
    analyzeAndPrepare(txt);
  };
} else {
  // Not supported
  status.innerText = "Status: SpeechRecognition not available in this browser. Use Chrome (desktop or Android) for auto transcription.";
  startRecBtn.disabled = true;
  stopRecBtn.disabled = true;
}

// Start/Stop SpeechRecognition
startRecBtn.onclick = () => {
  if (!recognition) {
    alert('SpeechRecognition not supported here. Use Chrome on desktop/Android.');
    return;
  }
  try {
    recognition.start();
  } catch (e) {
    console.warn('recognition.start() error', e);
  }
};
stopRecBtn.onclick = () => {
  if (recognition) recognition.stop();
};

// --- MediaRecorder fallback (records audio blob) ---
let mediaRecorder = null;
let recordedChunks = [];

startRecordBtn.onclick = async () => {
  // request microphone
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    recordedChunks = [];

    mediaRecorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) recordedChunks.push(evt.data);
    };
    mediaRecorder.onstart = () => {
      status.innerText = 'Recording audio (MediaRecorder)...';
      startRecordBtn.disabled = true;
      stopRecordBtn.disabled = false;
      downloadLink.style.display = 'none';
    };
    mediaRecorder.onstop = () => {
      status.innerText = 'Stopped recording. Audio ready below.';
      startRecordBtn.disabled = false;
      stopRecordBtn.disabled = true;

      const blob = new Blob(recordedChunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      audioPreview.src = url;
      audioPreview.style.display = 'block';

      // prepare download link
      const fname = 'folk_note_' + Date.now() + '.webm';
      downloadLink.href = url;
      downloadLink.download = fname;
      downloadLink.innerText = '⬇️ Download audio';
      downloadLink.style.display = 'inline-block';

      // Keep blob accessible for potential upload (not implemented)
      window._lastRecordedBlob = blob;
    };

    mediaRecorder.start();
  } catch (err) {
    console.error('getUserMedia error', err);
    alert('Microphone permission denied or not available.');
  }
};

stopRecordBtn.onclick = () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    // stop tracks to free mic
    mediaRecorder.stream?.getTracks()?.forEach(t => t.stop());
  }
};

// --- Simple detection + mock Tamil generator ---
function analyzeAndPrepare(text) {
  if (!text || text.trim().length === 0) {
    detectedPre.innerText = 'No transcription text to analyze.';
    return;
  }
  const lower = text.toLowerCase();

  const festival = ["diwali","deepavali","pongal","holi","eid","christmas"];
  const myth = ["ram","sita","krishna","hanuman","goddess","mahabharata","ramayana"];
  const moral = ["honest","kind","help","brave","share","respect"];
  const proverb = ["as the saying goes","proverb","old saying","kural","saying"];
  const history = ["king","ancient","temple","history","dynasty","palace","raj"];

  const find = (arr) => arr.filter(w => lower.includes(w));

  const out = {
    festival: find(festival),
    myth: find(myth),
    moral: find(moral),
    proverb: find(proverb),
    historical: find(history)
  };

  detectedPre.innerText = JSON.stringify(out, null, 2);

  // create mock Tamil-style outputs (placeholder)
  generated = {
    madurai: மதுரைக் கொள்ள முறை:\n${text}\n... (மதுரை ஸ்டைல்),
    kongu: கொங்கு சொல்றமா இப்போ:\n${text}\n... (கொங்கு ஸ்டைல்),
    nellai: நெல்லை பேசுற மாதிரி:\n${text}\n... (நெல்லை ஸ்டைல்)
  };
}

// If user manually edits transcription, allow regeneration
transcriptionBox.addEventListener('input', () => {
  const v = transcriptionBox.value;
  if (v && v.trim().length > 0) analyzeAndPrepare(v);
});

// slang selection
slangButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    slangButtons.forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedSlang = btn.dataset.s;
  });
});

// generate mock variants button (for demo)
generateBtn.onclick = () => {
  const txt = transcriptionBox.value.trim();
  if (!txt) return alert('Please record or type a transcription first.');
  analyzeAndPrepare(txt);
  alert('Mock variants generated. Choose a slang and press Speak.');
};

// speak result using SpeechSynthesis
speakBtn.onclick = () => {
  if (!generated) return alert('Generate variants first (or record/transcribe).');
  if (!selectedSlang) return alert('Choose a slang (Madurai/Kongu/Nellai) first.');

  const text = generated[selectedSlang];
  if (!text) return alert('No text for selected slang.');

  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ta-IN'; // prefer Tamil voice if available

  // try to pick a Tamil voice
  let voices = speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    // on some browsers voices load async, try to wait briefly
    speechSynthesis.onvoiceschanged = () => {
      voices = speechSynthesis.getVoices();
      applyVoiceAndSpeak(voices, u);
    };
    // also call immediately in case voices are present
    applyVoiceAndSpeak(voices, u);
  } else {
    applyVoiceAndSpeak(voices, u);
  }
};

function applyVoiceAndSpeak(voices, utter) {
  const ta = (voices || []).find(v => v.lang && v.lang.startsWith('ta'));
  if (ta) utter.voice = ta;
  try {
    speechSynthesis.cancel();
    speechSynthesis.speak(utter);
    status.innerText = 'Speaking...';
    utter.onend = () => status.innerText = 'Done speaking';
  } catch (e) {
    console.error('speechSynthesis error', e);
    alert('SpeechSynthesis not available or failed on this device.');
  }
}

// Helpful console hint
console.log('script.js loaded — SpeechRecognition supported?', !!recognition);
// create form data to send the audio file
const formData = new FormData();
formData.append("audio", blob);

// send audio to backend
fetch("http://localhost:3000/upload", {
    method: "POST",
    body: formData,
})
.then(res => res.json())
.then(data => {
    console.log("Server replied:", data.text);

    // you can show the transcription to user
    // e.g., display on website:
    document.getElementById("transcription").innerText = data.text;
})
.catch(err => console.error("Upload error:", err));