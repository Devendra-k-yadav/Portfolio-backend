import {
  generateAIResponse,
  generateAIResponseStream,
} from "../services/aiService.js";


const validateMessage = (message) => {
  if (!message || typeof message !== "string") {
    return "Message is required";
  }

  const trimmedMessage = message.trim();

  if (!trimmedMessage) {
    return "Message cannot be empty";
  }

  if (trimmedMessage.length > 1000) {
    return "Message cannot exceed 1000 characters";
  }

  return null;
};


const sanitizeHistory = (history) => {
  if (!Array.isArray(history)) {
    return [];
  }

  return history
    .filter(
      (item) =>
        item &&
        (item.role === "user" ||
          item.role === "model") &&
        Array.isArray(item.parts)
    )
    .map((item) => ({
      role: item.role,
      parts: item.parts
        .filter(
          (part) =>
            part &&
            typeof part.text === "string"
        )
        .map((part) => ({
          text: part.text.slice(0, 5000),
        })),
    }))
    .filter((item) => item.parts.length > 0)
    .slice(-20);
};


/**
 * Normal Chat
 */
export const chatController = async (req, res) => {
  try {
    const { message, history } = req.body;

    const validationError =
      validateMessage(message);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const trimmedMessage = message.trim();

    const safeHistory =
      sanitizeHistory(history);

    const response = await generateAIResponse(
      trimmedMessage,
      safeHistory
    );

    return res.status(200).json({
      success: true,
      message: response,
    });
  } catch (error) {
    console.error(
      "Chat Controller Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "AI service is currently unavailable",
    });
  }
};


/**
 * Streaming Chat
 */
export const chatStreamController = async (
  req,
  res
) => {
  try {
    const { message, history } = req.body;

    const validationError =
      validateMessage(message);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const trimmedMessage = message.trim();

    const safeHistory =
      sanitizeHistory(history);

    // ================================
    // SSE Headers
    // ================================

    res.setHeader(
      "Content-Type",
      "text/event-stream"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader(
      "Connection",
      "keep-alive"
    );

    res.setHeader(
      "X-Accel-Buffering",
      "no"
    );

    res.flushHeaders();


    // ================================
    // Gemini Stream
    // ================================

    const stream =
      await generateAIResponseStream(
        trimmedMessage,
        safeHistory
      );


    // ================================
    // Send Chunks
    // ================================

    for await (const chunk of stream) {
      const text = chunk.text;

      if (!text) {
        continue;
      }

      res.write(
        `data: ${JSON.stringify({
          type: "chunk",
          text,
        })}\n\n`
      );
    }


    // ================================
    // Stream Complete
    // ================================

    res.write(
      `data: ${JSON.stringify({
        type: "done",
      })}\n\n`
    );

    res.end();

  } catch (error) {
    console.error(
      "Chat Stream Controller Error:",
      error
    );

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message:
          "AI streaming service is currently unavailable",
      });
    }

    res.write(
      `data: ${JSON.stringify({
        type: "error",
        message:
          "AI streaming service is currently unavailable",
      })}\n\n`
    );

    res.end();
  }
};