import express from "express";
import { getAISummary } from "../controllers/aiController.js";

const router = express.Router();

router.post("/summary", getAISummary);

export default router;