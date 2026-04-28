import { GoogleGenerativeAI } from "@google/generative-ai";

const parseGeminiResponse = (text) => {
  try {
    const parsed = JSON.parse(text);
    return {
      explanation: parsed.explanation,
      recommendations: parsed.recommendations,
      concerns: parsed.concerns,
    };
  } catch {
    const recommendationMatches = text
      .split("\n")
      .map((line) => line.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);

    return {
      explanation: text.trim(),
      recommendations: recommendationMatches.slice(0, 4),
      concerns: [],
    };
  }
};

const buildFallbackExplanation = (analysis) => {
  const explanation =
    analysis.bias_risk === "LOW"
      ? "The dataset is relatively balanced on the current sample, but fairness should still be monitored on every refresh because small or drifting datasets can hide future imbalance."
      : `The dataset shows a ${analysis.disparity_percent}% selection-rate gap and an adverse impact ratio of ${analysis.adverse_impact_ratio}%, which indicates ${analysis.bias_risk.toLowerCase()} deployment risk. The lower-performing group should be reviewed before this decision logic is used in production.`;

  return {
    explanation,
    concerns: analysis.warnings,
    recommendations: analysis.recommendations,
  };
};

export const explainBiasWithGemini = async (analysis) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return {
      ...buildFallbackExplanation(analysis),
      source: "fallback",
    };
  }

  const client = new GoogleGenerativeAI(apiKey);
  const modelName = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const prompt = `
You are an AI fairness expert. Explain if bias exists, why it exists, and how to fix it in simple, actionable terms.

Dataset fairness metrics:
- Dataset size: ${analysis.datasetSize}
- Overall selection rate: ${analysis.overall_selection_rate}%
- Male count: ${analysis.male_count}
- Female count: ${analysis.female_count}
- Male selected: ${analysis.male_selected_count}
- Female selected: ${analysis.female_selected_count}
- Male selection rate: ${analysis.male_selection_rate}%
- Female selection rate: ${analysis.female_selection_rate}%
- Disparity: ${analysis.disparity_percent}%
- Adverse impact ratio: ${analysis.adverse_impact_ratio}%
- Lower-performing group: ${analysis.lower_group}
- Estimated additional selections needed for parity: ${analysis.estimated_additional_selections_needed}
- Bias score: ${analysis.bias_score}
- Bias risk: ${analysis.bias_risk}
- Warnings: ${analysis.warnings.join(" | ") || "None"}

Return valid JSON only in this shape:
{
  "explanation": "short paragraph",
  "concerns": ["risk 1", "risk 2"],
  "recommendations": ["action 1", "action 2", "action 3"]
}
  `.trim();

  try {
    const model = client.getGenerativeModel({
      model: modelName,
    });
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    const parsed = parseGeminiResponse(text);

    return {
      explanation: parsed.explanation,
      concerns:
        Array.isArray(parsed.concerns) && parsed.concerns.length
          ? parsed.concerns
          : buildFallbackExplanation(analysis).concerns,
      recommendations:
        Array.isArray(parsed.recommendations) && parsed.recommendations.length
          ? parsed.recommendations
          : buildFallbackExplanation(analysis).recommendations,
      source: "gemini",
      model: modelName,
    };
  } catch (error) {
    return {
      ...buildFallbackExplanation(analysis),
      source: "fallback",
      fallbackReason: error.message,
      attemptedModel: modelName,
    };
  }
};
