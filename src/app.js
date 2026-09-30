import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import env from "./config/env.js";
import apiRateLimiter from "./middlewares/rateLimitMiddleware.js";
import {
  errorMiddleware,
  notFoundMiddleware,
} from "./middlewares/errorMiddleware.js";
import messageRoutes from "./routes/messageRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

// ES Modules ke liye __dirname configure karein
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors({ origin: env.clientUrl }));
app.use(express.json());
app.use("/api", apiRateLimiter);

// 1. API Health Check
app.get("/api/health", (_request, response) =>
  response.json({ status: "ok", service: "portfolio-api" }),
);

// 2. API Routes
app.use("/api/messages", messageRoutes);
app.use("/api/chat", chatRoutes);

// 3. Serve Production React Build Static Files
if (env.nodeEnv === "production" || process.env.NODE_ENV === "production") {
  // Client folder ke build directory ka path
  // (Agar client folder root pe hai toh '../../client/dist' ya '../client/dist' check kar lein)
  const distPath = path.resolve(__dirname, "../client/dist");

  // Static assets (JS, CSS, Images) serve karein
  app.use(express.static(distPath));

  // SPA Catch-All Route: Baki sabhi non-API requests par index.html return karein
  app.get("*", (_request, response) => {
    response.sendFile(path.resolve(distPath, "index.html"));
  });
} else {
  // Development Mode Fallback
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
}

// Production mein API ke 404 aur Error handling ke liye (jab route match na ho):
if (env.nodeEnv === "production" || process.env.NODE_ENV === "production") {
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
}

export default app;