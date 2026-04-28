import express from "express";
import multer from "multer";
import {
  analyzeBias,
  simulateBiasFix,
  validateDatasetRows,
} from "../services/biasService.js";
import { explainBiasWithGemini } from "../services/geminiService.js";
import { parseCsvBuffer } from "../utils/csvParser.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post("/upload", upload.single("dataset"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload a CSV file." });
    }

    const rows = parseCsvBuffer(req.file.buffer);
    validateDatasetRows(rows);

    return res.json({
      message: "Dataset uploaded successfully.",
      fields: ["name", "gender", "selected"],
      rows,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/analyze", async (req, res, next) => {
  try {
    const { rows } = req.body;
    validateDatasetRows(rows);

    return res.json({
      analysis: analyzeBias(rows),
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/explain", async (req, res, next) => {
  try {
    const { analysis } = req.body;

    if (!analysis) {
      return res.status(400).json({ error: "Analysis payload is required." });
    }

    const explanation = await explainBiasWithGemini(analysis);
    return res.json(explanation);
  } catch (error) {
    return next(error);
  }
});

router.post("/simulate-fix", async (req, res, next) => {
  try {
    const { rows, targetFemaleRate } = req.body;
    validateDatasetRows(rows);

    return res.json({
      simulation: simulateBiasFix(rows, { targetFemaleRate }),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
