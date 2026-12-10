import type { ErrorRequestHandler } from "express";
import { OllamaError } from "../services/ollama.js";

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);

  if (err?.name === "MulterError") {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      error: tooLarge ? "File exceeds the upload limit." : "Upload rejected.",
    });
  }

  if (err instanceof OllamaError) {
    return res.status(503).json({ error: err.message });
  }

  return res.status(500).json({ error: "Request failed. Check server logs." });
};

export default errorHandler;
