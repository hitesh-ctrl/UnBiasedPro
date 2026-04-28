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
    validateDatasetRows(rows, { requireGroup: false });

    return res.json({
      message: "Dataset uploaded successfully.",
      fields: Object.keys(rows[0] || {}),
      rows,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/analyze", async (req, res, next) => {
  try {
    const { rows, domainContext, protectedAttribute } = req.body;
    validateDatasetRows(rows, { protectedAttribute });

    const baseAnalysis = analyzeBias(rows, { protectedAttribute });
    // Attach sample data for Gemini proxy detection.
    baseAnalysis.sampleRows = rows.slice(0, 5);
    baseAnalysis.datasetHeaders = Object.keys(rows[0] || {});

    return res.json({
      analysis: baseAnalysis,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/explain", async (req, res, next) => {
  try {
    const { analysis, domainContext } = req.body;

    if (!analysis) {
      return res.status(400).json({ error: "Analysis payload is required." });
    }

    const explanation = await explainBiasWithGemini(analysis, domainContext);
    return res.json(explanation);
  } catch (error) {
    return next(error);
  }
});

router.post("/simulate-fix", async (req, res, next) => {
  try {
    const { rows, targetFemaleRate, targetRate, protectedAttribute } = req.body;
    validateDatasetRows(rows, { protectedAttribute });

    return res.json({
      simulation: simulateBiasFix(rows, {
        targetRate,
        targetFemaleRate,
        protectedAttribute,
      }),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
