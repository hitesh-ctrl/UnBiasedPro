const domainProfiles = {
  hiring: {
    label: "Hiring / HR Classifier Network",
    positive: "shortlisted or hired",
    outcome: "employment access",
    proxies: ["zipcode", "education_level", "income_bracket", "marital_status"],
  },
  loan: {
    label: "Loan Approval Risk Model",
    positive: "approved",
    outcome: "access to credit",
    proxies: ["zipcode", "income_bracket", "credit_score", "debt_to_income"],
  },
  medical: {
    label: "Medical Triage Prediction",
    positive: "prioritized for care",
    outcome: "access to medical attention",
    proxies: ["zipcode", "age", "income_bracket"],
  },
  admissions: {
    label: "University Admission Score Regressor",
    positive: "admitted",
    outcome: "access to education",
    proxies: ["zipcode", "income_bracket", "first_generation"],
  },
  general: {
    label: "General ML Deployment",
    positive: "assigned the positive outcome",
    outcome: "the target decision",
    proxies: ["zipcode", "income_bracket", "age"],
  },
};

const normalizeKey = (value = "") =>
  value.toString().trim().toLowerCase().replace(/[^a-z0-9]+/g, "_") || "unknown";

const percent = (value) => Number(value.toFixed(2));

const getDomainProfile = (domainContext = "") => {
  const normalized = domainContext.toLowerCase();

  if (normalized.includes("loan")) return domainProfiles.loan;
  if (normalized.includes("medical") || normalized.includes("triage")) return domainProfiles.medical;
  if (normalized.includes("admission") || normalized.includes("university")) return domainProfiles.admissions;
  if (normalized.includes("hiring") || normalized.includes("hr")) return domainProfiles.hiring;
  return domainProfiles.general;
};

const parseLine = (line) => {
  const values = [];
  let current = "";
  let quoted = false;

  for (const char of line) {
    if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values.map((value) => value.replace(/^"|"$/g, ""));
};

export const parseCsvText = (text) => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const headers = parseLine(lines[0] || "");

  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
    row.selected = Number.parseInt(row.selected, 10);
    return row;
  });
};

const buildGroup = (key, label, rows, total) => {
  const selectedRows = rows.filter((row) => row.selected === 1);

  return {
    key,
    label,
    count: rows.length,
    selected_count: selectedRows.length,
    rejected_count: rows.length - selectedRows.length,
    selection_rate: rows.length ? percent((selectedRows.length / rows.length) * 100) : 0,
    representation_percent: total ? percent((rows.length / total) * 100) : 0,
  };
};

export const analyzeRows = (rows, protectedAttribute) => {
  if (!rows.length) throw new Error("Dataset is empty.");
  if (!protectedAttribute || !Object.hasOwn(rows[0], protectedAttribute)) {
    throw new Error("Choose a valid fairness group column.");
  }

  rows.forEach((row, index) => {
    if (![0, 1].includes(row.selected)) {
      throw new Error(`Row ${index + 1} is invalid. selected must be 1 or 0.`);
    }
  });

  const groupsByKey = new Map();
  const labels = new Map();

  rows.forEach((row) => {
    const label = row[protectedAttribute]?.toString().trim() || "Unknown";
    const key = normalizeKey(label);
    if (!groupsByKey.has(key)) groupsByKey.set(key, []);
    labels.set(key, label);
    groupsByKey.get(key).push(row);
  });

  const groups = Object.fromEntries(
    [...groupsByKey.entries()].map(([key, groupRows]) => [
      key,
      buildGroup(key, labels.get(key), groupRows, rows.length),
    ]),
  );
  const groupEntries = Object.values(groups);
  if (groupEntries.length < 2) {
    throw new Error(`Column "${protectedAttribute}" must contain at least two groups.`);
  }

  const rates = groupEntries.map((group) => group.selection_rate);
  const disparity = percent(Math.max(...rates) - Math.min(...rates));
  const adverseImpactRatio = Math.max(...rates) === 0 ? 100 : percent((Math.min(...rates) / Math.max(...rates)) * 100);
  const sorted = [...groupEntries].sort((a, b) => a.selection_rate - b.selection_rate);
  const lower = sorted[0];
  const higher = sorted[sorted.length - 1];
  const selectedCount = rows.filter((row) => row.selected === 1).length;
  const parityTargetSelected = Math.round((higher.selection_rate / 100) * lower.count);
  const warnings = [];

  if (groupEntries.some((group) => group.count < 5)) warnings.push(`One or more ${protectedAttribute} groups have a very small sample size.`);
  if (groupEntries.some((group) => group.selected_count === 0)) warnings.push("At least one group has zero selected records.");
  if (adverseImpactRatio < 80) warnings.push("The adverse impact ratio is below the 80% rule.");
  if (disparity > 20) warnings.push("The group selection-rate gap is above 20 percentage points.");

  const analysis = {
    datasetSize: rows.length,
    protected_attribute: protectedAttribute,
    group_count: groupEntries.length,
    selected_count: selectedCount,
    overall_selection_rate: percent((selectedCount / rows.length) * 100),
    disparity_percent: disparity,
    bias_score: disparity,
    bias_risk: disparity > 20 ? "HIGH" : disparity >= 10 ? "MEDIUM" : "LOW",
    bias_color: disparity > 20 ? "red" : disparity >= 10 ? "yellow" : "green",
    adverse_impact_ratio: adverseImpactRatio,
    parity_gap_percent: disparity,
    lower_group: lower.key,
    lower_group_label: lower.label,
    higher_group: higher.key,
    higher_group_label: higher.label,
    parity_target_rate: higher.selection_rate,
    estimated_additional_selections_needed: Math.max(0, parityTargetSelected - lower.selected_count),
    groups,
    group_entries: groupEntries,
    warnings,
    datasetHeaders: Object.keys(rows[0] || {}),
    sampleRows: rows.slice(0, 5),
  };

  return {
    ...analysis,
    recommendations: [
      `Review decision criteria and proxy features affecting the ${lower.label} group.`,
      `Re-evaluate ${analysis.estimated_additional_selections_needed} rejected ${lower.label} record(s) to move toward parity.`,
      "Track adverse impact on every model refresh.",
      "Use human review for borderline records before production rollout.",
    ],
  };
};

export const simulateRows = (rows, targetRate, protectedAttribute) => {
  const before = analyzeRows(rows, protectedAttribute);
  const groupKey = before.lower_group;
  const desiredRate = typeof targetRate === "number" ? targetRate : before.parity_target_rate;
  const adjustedRows = rows.map((row) => ({ ...row }));
  const targetRows = adjustedRows.filter((row) => normalizeKey(row[protectedAttribute]) === groupKey);
  const selected = targetRows.filter((row) => row.selected === 1);
  const rejected = targetRows.filter((row) => row.selected === 0);
  const desiredSelected = Math.round((desiredRate / 100) * targetRows.length);
  const delta = desiredSelected - selected.length;
  const changed = [];

  if (delta > 0) {
    rejected.slice(0, delta).forEach((row) => {
      row.selected = 1;
      changed.push({ name: row.name || row.id || "Record", group: row[protectedAttribute], action: "selected" });
    });
  } else if (delta < 0) {
    selected.slice(delta).forEach((row) => {
      row.selected = 0;
      changed.push({ name: row.name || row.id || "Record", group: row[protectedAttribute], action: "deselected" });
    });
  }

  return {
    before,
    after: analyzeRows(adjustedRows, protectedAttribute),
    target_group: groupKey,
    target_group_label: before.lower_group_label,
    protected_attribute: protectedAttribute,
    target_rate: desiredRate,
    changed_candidates: changed,
    changed_candidate_count: changed.length,
    auto_fix_summary: changed.length
      ? `Simulated ${changed.length} record-level change(s) for the ${before.lower_group_label} group.`
      : "No record-level change was needed because the target rate is already met.",
  };
};

export const explainLocally = (analysis, domainContext) => {
  const profile = getDomainProfile(domainContext);
  const presentProxies = profile.proxies.filter((proxy) => analysis.datasetHeaders.includes(proxy));
  const proxyText = presentProxies.length
    ? `Present proxy-risk columns: ${presentProxies.join(", ")}.`
    : "No common proxy-risk columns for this domain were detected.";

  return {
    explanation:
      analysis.bias_risk === "LOW"
        ? `${profile.label}: ${profile.positive} rates are similar across ${analysis.protected_attribute} groups. ${proxyText}`
        : `${profile.label}: the dataset has a ${analysis.disparity_percent}% ${analysis.protected_attribute} group gap in ${profile.positive} rates. This is high-risk for ${profile.outcome}, especially for ${analysis.lower_group_label}. ${proxyText}`,
    concerns: analysis.warnings,
    recommendations: analysis.recommendations,
    proxy_risks: presentProxies.map((proxy) => `${proxy} may act as a hidden proxy in this ${profile.label} dataset.`),
    regulatory_impact: [
      `${profile.label} is a high-stakes domain, so subgroup monitoring, explainability, and human review should be documented.`,
    ],
    dataset_flaws: [
      {
        flaw: "Historical Target Label Bias",
        severity: analysis.bias_risk === "LOW" ? "LOW" : "HIGH",
        description: `The selected column may encode previous ${profile.outcome} decisions rather than objective ground truth.`,
      },
    ],
    model_vulnerabilities: [
      {
        vulnerability: "Proxy Overfitting",
        trigger: presentProxies.join(", ") || analysis.protected_attribute,
        mitigation: "Validate feature relevance, remove unjustified proxy columns, and monitor subgroup error rates.",
      },
    ],
    source: "browser",
  };
};
