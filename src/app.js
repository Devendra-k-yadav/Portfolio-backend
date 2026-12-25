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

// 3. Agar Production ya Staging hai aur aap React build bhi sath hi serve kar rahe hain:
if (env.nodeEnv === "production" || process.env.NODE_ENV === "production") {
  const distPath = path.resolve(__dirname, "../client/dist");

  // Static assets serve karein
  app.use(express.static(distPath));

  // React ke routes ke liye catch-all (Lekin dhyan rahe yeh API routes ke baad hona chahiye)
  app.get("*", (request, response, next) => {
    // Agar request /api se shuru hoti hai aur match nahi hui, toh use 404 API error bhejo
    if (request.path.startsWith("/api")) {
      return next(); // Yeh neeche wale notFoundMiddleware par chala jayega
    }
    response.sendFile(path.resolve(distPath, "index.html"));
  });
}

// 4. Global 404 aur Error Handlers (Hamesha sabse last mein honge)
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;