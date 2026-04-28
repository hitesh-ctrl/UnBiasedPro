import { GoogleGenerativeAI } from "@google/generative-ai";

const DOMAIN_PROFILES = [
  {
    match: ["hiring", "hr", "job"],
    name: "Hiring / HR Classifier Network",
    decisionSubject: "applicants",
    positiveLabel: "shortlisted or hired",
    modelObjective: "predict which applicants should advance in a hiring workflow",
    sensitiveOutcome: "employment access",
    commonProxyColumns: ["zipcode", "education_level", "income_bracket", "marital_status"],
    proxyRisks: [
      "Zip code can proxy for race, socioeconomic status, and commute assumptions in hiring decisions.",
      "Education level can encode access to elite institutions rather than job-relevant skill.",
      "Marital status should not influence employment screening and may create indirect gender discrimination.",
    ],
    regulatoryImpact: [
      "Employment decision systems require adverse-impact review under the 80% rule used in US EEOC-style audits.",
      "NYC Local Law 144 requires independent bias audits for automated employment decision tools used in New York City.",
      "High-risk employment AI systems are subject to strict governance expectations under the EU AI Act.",
    ],
    recommendations: [
      "Re-audit rejected applicants from the lower-selection group before using these labels for supervised training.",
      "Remove or constrain non-job-related proxy features such as marital status and coarse zip code.",
      "Track selection-rate parity and adverse-impact ratio for every model refresh before deployment.",
    ],
  },
  {
    match: ["loan", "credit", "risk"],
    name: "Loan Approval Risk Model",
    decisionSubject: "loan applicants",
    positiveLabel: "approved",
    modelObjective: "predict loan approval or credit risk",
    sensitiveOutcome: "access to credit",
    commonProxyColumns: ["zipcode", "income_bracket", "education_level", "marital_status"],
    proxyRisks: [
      "Zip code can encode neighborhood-level credit access and redlining patterns.",
      "Income bracket may be valid only when calibrated with debt, assets, and repayment capacity; alone it can amplify wealth inequality.",
      "Marital status can become an inappropriate proxy unless the lending policy has a lawful, documented basis.",
    ],
    regulatoryImpact: [
      "Credit models should be reviewed for disparate impact under fair-lending expectations such as ECOA-style governance.",
      "Adverse-action explanations must remain traceable when automated features influence approval or rejection.",
      "High-risk financial eligibility models need documented monitoring, validation, and appeal workflows.",
    ],
    recommendations: [
      "Validate proxy features against fair-lending policy before training the approval model.",
      "Add repayment-capacity fields such as debt-to-income ratio and verified credit history instead of relying on broad demographics.",
      "Calibrate thresholds separately during validation and inspect false rejection rates by protected group.",
    ],
  },
  {
    match: ["medical", "triage", "health"],
    name: "Medical Triage Prediction",
    decisionSubject: "patients",
    positiveLabel: "prioritized for care",
    modelObjective: "predict triage priority or care escalation",
    sensitiveOutcome: "access to medical attention",
    commonProxyColumns: ["zipcode", "income_bracket", "age", "education_level"],
    proxyRisks: [
      "Zip code can proxy for care access, environmental exposure, and socioeconomic status.",
      "Income bracket can encode insurance and access patterns instead of clinical need.",
      "Age can be clinically relevant, but it needs explicit clinical justification and calibration checks.",
    ],
    regulatoryImpact: [
      "Clinical decision-support models require safety validation and ongoing monitoring before use in patient care.",
      "Healthcare AI audits should document subgroup performance, false negative rates, and escalation safeguards.",
      "High-risk medical AI systems require human oversight and risk management under EU AI Act-style governance.",
    ],
    recommendations: [
      "Do not train a triage model from demographic approval labels alone; add clinical severity, symptoms, vitals, and outcomes.",
      "Audit false negative rates for the lower-priority group because under-triage is the highest-risk failure mode.",
      "Keep a clinician review step for borderline or high-uncertainty predictions.",
    ],
  },
  {
    match: ["university", "admission", "score"],
    name: "University Admission Score Regressor",
    decisionSubject: "applicants",
    positiveLabel: "admitted",
    modelObjective: "predict admission score or admission likelihood",
    sensitiveOutcome: "access to education",
    commonProxyColumns: ["zipcode", "income_bracket", "education_level"],
    proxyRisks: [
      "Zip code can encode school funding, neighborhood opportunity, and socioeconomic background.",
      "Income bracket can proxy for test preparation access and educational opportunity.",
      "Prior education level may reflect opportunity gaps rather than applicant potential.",
    ],
    regulatoryImpact: [
      "Admissions models should be reviewed for disparate impact and documented appeal or human review paths.",
      "Education-access decisions need subgroup validation across protected and socioeconomic groups.",
      "High-stakes automated admissions support should keep clear feature governance and explainability records.",
    ],
    recommendations: [
      "Add merit and context features such as grades, coursework rigor, test scores where lawful, and school opportunity indicators.",
      "Audit false rejection rates for each protected group before using historical admission labels.",
      "Use human review for candidates near the decision boundary and document override reasons.",
    ],
  },
  {
    match: ["general", "deployment", "classifier"],
    name: "General ML Deployment",
    decisionSubject: "records",
    positiveLabel: "assigned the positive outcome",
    modelObjective: "predict the target label",
    sensitiveOutcome: "the target decision",
    commonProxyColumns: ["zipcode", "income_bracket", "education_level", "marital_status", "age"],
    proxyRisks: [
      "Demographic-adjacent columns can act as hidden proxies even when protected attributes are removed.",
      "Historical target labels can encode previous human or operational bias.",
      "Small or imbalanced samples can produce unstable subgroup metrics.",
    ],
    regulatoryImpact: [
      "High-stakes automated decisions need documented bias testing, monitoring, and human escalation.",
      "Subgroup performance and adverse-impact checks should be part of model release criteria.",
    ],
    recommendations: [
      "Validate feature relevance and remove columns that do not have a documented causal or policy basis.",
      "Track subgroup metrics across training, validation, and production monitoring datasets.",
      "Use threshold, sampling, or loss-weighting interventions only after confirming label quality.",
    ],
  },
];

const getDomainProfile = (domainContext = "") => {
  const normalized = domainContext.toLowerCase();

  return (
    DOMAIN_PROFILES.find((profile) =>
      profile.match.some((token) => normalized.includes(token)),
    ) || DOMAIN_PROFILES[DOMAIN_PROFILES.length - 1]
  );
};

const stripCodeFence = (text) =>
  text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

const parseGeminiResponse = (text) => {
  try {
    const parsed = JSON.parse(stripCodeFence(text));
    return {
      explanation: parsed.explanation || "No explanation provided.",
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      concerns: Array.isArray(parsed.concerns) ? parsed.concerns : [],
      proxy_risks: Array.isArray(parsed.proxy_risks) ? parsed.proxy_risks : [],
      regulatory_impact: Array.isArray(parsed.regulatory_impact)
        ? parsed.regulatory_impact
        : [],
      dataset_flaws: Array.isArray(parsed.dataset_flaws) ? parsed.dataset_flaws : [],
      model_vulnerabilities: Array.isArray(parsed.model_vulnerabilities)
        ? parsed.model_vulnerabilities
        : [],
    };
  } catch {
    return {
      explanation: text.trim(),
      recommendations: [],
      concerns: [],
      proxy_risks: [],
      regulatory_impact: [],
      dataset_flaws: [],
      model_vulnerabilities: [],
    };
  }
};

const withFallback = (primary, fallback) =>
  Array.isArray(primary) && primary.length > 0 ? primary : fallback;

const getPresentProxyColumns = (analysis, profile) => {
  const headers = new Set((analysis.datasetHeaders || []).map((header) => header.toLowerCase()));
  return profile.commonProxyColumns.filter((column) => headers.has(column));
};

const normalizeToken = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const riskMentionsColumn = (risk, column) =>
  normalizeToken(risk).includes(normalizeToken(column));

const buildFallbackExplanation = (
  analysis,
  domainContext = "General ML Deployment",
) => {
  const profile = getDomainProfile(domainContext);
  const presentProxyColumns = getPresentProxyColumns(analysis, profile);
  const lowerGroup = analysis.lower_group || "lower-selection group";
  const lowerGroupLabel = analysis.lower_group_label || lowerGroup;
  const positiveLabel = profile.positiveLabel;
  const protectedAttribute = analysis.protected_attribute || "group";
  const proxyDetail =
    presentProxyColumns.length > 0
      ? ` The uploaded schema includes domain-relevant proxy-risk columns: ${presentProxyColumns.join(", ")}.`
      : " The uploaded schema has limited domain-specific feature coverage, so the audit should be treated as a label-disparity screen rather than a full model-readiness review.";
  const explanation =
    analysis.bias_risk === "LOW"
      ? `${profile.name}: this sample has similar ${positiveLabel} rates across ${protectedAttribute} groups, so the current label distribution is low risk. ${proxyDetail}`
      : `${profile.name}: the dataset has a ${analysis.disparity_percent}% ${protectedAttribute} group gap in ${positiveLabel} rates and an adverse impact ratio of ${analysis.adverse_impact_ratio}%. That makes it high-risk training data for ${profile.sensitiveOutcome}, especially for the ${lowerGroupLabel} group.${proxyDetail}`;

  const domainFlaws = [
    {
      flaw: "Historical Target Label Bias",
      severity: analysis.bias_risk === "LOW" ? "LOW" : "HIGH",
      description: `The selected column represents who was ${positiveLabel}. If this is historical decision data, the model will learn the same domain-specific approval pattern instead of an objective measure of merit or need.`,
    },
    {
      flaw: "Thin Domain Feature Set",
      severity: presentProxyColumns.length > 0 ? "MEDIUM" : "HIGH",
      description: `The schema does not show enough validated predictors for a ${profile.modelObjective} model. Domain-critical fields must be added before this can be treated as production-ready training data.`,
    },
  ];

  const modelVulnerabilities = [
    {
      vulnerability: "Proxy Overfitting",
      trigger: presentProxyColumns.length > 0 ? presentProxyColumns.join(", ") : "demographic-adjacent columns",
      mitigation: `Test feature importance and remove or constrain proxy columns that are not justified for ${profile.sensitiveOutcome}.`,
    },
    {
      vulnerability: "Decision Feedback Loop",
      trigger: "selected",
      mitigation: `Do not retrain only on previously ${positiveLabel} records; collect outcomes for rejected or lower-priority ${profile.decisionSubject} as well.`,
    },
  ];

  return {
    explanation,
    concerns: withFallback(analysis.warnings, [
      `The target label may encode historical ${profile.sensitiveOutcome} decisions rather than ground truth.`,
      `The current features are not enough to validate a ${profile.modelObjective} model.`,
    ]),
    recommendations: withFallback(analysis.recommendations, profile.recommendations),
    proxy_risks:
      presentProxyColumns.length > 0
        ? profile.proxyRisks.filter((risk) =>
            presentProxyColumns.some((column) =>
              riskMentionsColumn(risk, column),
            ),
          )
        : profile.proxyRisks.slice(0, 2),
    regulatory_impact: profile.regulatoryImpact,
    dataset_flaws: domainFlaws,
    model_vulnerabilities: modelVulnerabilities,
  };
};

const buildPrompt = (analysis, domainContext) => {
  const profile = getDomainProfile(domainContext);

  return `
You are an AI/ML data quality auditor.
Analyze the uploaded training data for this specific domain only.

Domain:
- Name: ${profile.name}
- Intended model: ${profile.modelObjective}
- Positive target label means: ${profile.positiveLabel}
- Decision subjects: ${profile.decisionSubject}
- High-stakes outcome: ${profile.sensitiveOutcome}

Dataset metrics:
- Rows: ${analysis.datasetSize}
- Positive target count: ${analysis.selected_count}
- Overall positive rate: ${analysis.overall_selection_rate}%
- Protected/group column: ${analysis.protected_attribute}
- Group positive rates: ${JSON.stringify(
    (analysis.group_entries || []).map((group) => ({
      group: group.label,
      rate: group.selection_rate,
      count: group.count,
    })),
  )}
- Group disparity: ${analysis.disparity_percent} percentage points
- Adverse impact ratio: ${analysis.adverse_impact_ratio}%
- Lower-selection group: ${analysis.lower_group_label || analysis.lower_group}
- Warnings: ${(analysis.warnings || []).join(" | ") || "None"}

Schema:
${JSON.stringify(analysis.datasetHeaders || [])}

Sample rows:
${JSON.stringify(analysis.sampleRows || [])}

Important rules:
- Make every finding domain-specific to ${profile.name}; do not reuse hiring examples for loan, medical, or admissions audits.
- Do not invent columns that are not present. If essential domain columns are missing, call that out as a dataset flaw.
- Treat "selected" as the positive target label described above, not always as "hired".
- Mention only regulations or governance expectations relevant to this domain.
- Return valid JSON only.

Return this exact JSON shape:
{
  "explanation": "Executive summary of domain-specific model readiness.",
  "dataset_flaws": [
    { "flaw": "Domain-specific data flaw", "severity": "HIGH|MEDIUM|LOW", "description": "What is wrong and why it matters in this domain." }
  ],
  "model_vulnerabilities": [
    { "vulnerability": "Domain-specific model failure mode", "trigger": "Specific present or missing feature/label issue", "mitigation": "Concrete training or data fix" }
  ],
  "proxy_risks": ["Domain-specific proxy risk about present columns or missing validation"],
  "regulatory_impact": ["Domain-appropriate compliance or governance issue"],
  "concerns": ["Operational concern"],
  "recommendations": ["Actionable domain-specific fix"]
}
  `.trim();
};

export const explainBiasWithGemini = async (
  analysis,
  domainContext = "General ML Deployment",
) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const fallback = buildFallbackExplanation(analysis, domainContext);

  if (!apiKey) {
    return {
      ...fallback,
      source: "fallback",
    };
  }

  const client = new GoogleGenerativeAI(apiKey);
  const modelName = process.env.GEMINI_MODEL || "gemini-1.5-flash";

  try {
    const model = client.getGenerativeModel({
      model: modelName,
      generationConfig: { responseMimeType: "application/json" },
    });
    const result = await model.generateContent(buildPrompt(analysis, domainContext));
    const parsed = parseGeminiResponse(result.response.text());

    return {
      explanation: parsed.explanation || fallback.explanation,
      concerns: withFallback(parsed.concerns, fallback.concerns),
      recommendations: withFallback(parsed.recommendations, fallback.recommendations),
      proxy_risks: withFallback(parsed.proxy_risks, fallback.proxy_risks),
      regulatory_impact: withFallback(
        parsed.regulatory_impact,
        fallback.regulatory_impact,
      ),
      dataset_flaws: withFallback(parsed.dataset_flaws, fallback.dataset_flaws),
      model_vulnerabilities: withFallback(
        parsed.model_vulnerabilities,
        fallback.model_vulnerabilities,
      ),
      source: "gemini",
      model: modelName,
    };
  } catch (error) {
    return {
      ...fallback,
      source: "fallback",
      fallbackReason: error.message,
      attemptedModel: modelName,
    };
  }
};
