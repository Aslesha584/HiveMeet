import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import aiRoutes from "./routes/aiRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import meetingRoutes from "./routes/meetingRoutes.js";
import hexyRoutes from "./routes/hexyRoutes.js";
import transcriptRoutes from "./routes/transcriptRoutes.js";

dotenv.config();
console.log(process.cwd());
console.log("OpenRouter Key exists:", !!process.env.OPENROUTER_API_KEY);
console.log(
  "Key prefix:",
  process.env.OPENROUTER_API_KEY?.substring(0, 10)
);

const app = express();

// Create HTTP Server
const server = http.createServer(app);

// Create Socket Server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// ================= SOCKET.IO =================

io.on("connection", (socket) => {
  console.log("🔌 User Connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("❌ User Disconnected:", socket.id);
  });
});

// =============================================

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/meetings", meetingRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/hexy", hexyRoutes);
app.use("/api/transcripts", transcriptRoutes);

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB Connected");
  })
  .catch((err) => {
    console.log(err);
  });

// Home Route
app.get("/", (req, res) => {
  res.send("🐝 HiveMeet Backend Running...");
});

const PORT = process.env.PORT || 5000;

// IMPORTANT: use server.listen()
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});