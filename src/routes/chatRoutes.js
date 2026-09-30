import express from "express";
import { chatController,chatStreamController, } from "../controllers/chatController.js";

const router = express.Router();

router.post("/", chatController);
router.post("/stream", chatStreamController);

export default router;