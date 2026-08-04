import express from "express";

import {
  saveTranscript,
  getMeetingTranscripts,
} from "../controllers/transcriptController.js";

const router = express.Router();

router.post("/save", saveTranscript);

router.get("/:meetingCode", getMeetingTranscripts);

export default router;