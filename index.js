const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");

const app = express();
app.use(cors());

const upload = multer({ dest: "uploads/" });

app.post("/upload", upload.single("audio"), (req, res) => {
  console.log("Audio received:", req.file);

  // In future: send audio to AI model for transcription
  res.json({ text: "Sample transcription (backend working!)" });
});

app.listen(3000, () => {
  console.log("Backend running at http://localhost:3000");
});